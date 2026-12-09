// 가족 계정과 «이 기기»를 잇는 일 — 올리기(옛 기록 옮기기)와 받기(새 기기).
import type { AppState, Profile, Settings } from '../engine/types';
import { available } from '../engine/wallet';
import { newProfile } from '../engine/profile';
import { MIGRATE_MAX } from './config';
import { fromServer, linkProfile, type SyncMeta } from './sync';
import type { FamilyApi, Overview, ServerState } from './api';

export type UploadLine = { id: string; name: string; local: number; carry: number; granted?: number; error?: string };

/** 올리기 전에 보여 줄 계획 — 아이마다 «이 기기 코인 → 옮겨질 코인(상한)» */
export function uploadPlan(s: AppState): UploadLine[] {
  return s.profiles.map((p) => {
    const local = available(s, p.id);
    return { id: p.id, name: p.name, local, carry: Math.max(0, Math.min(MIGRATE_MAX, local)) };
  });
}

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * 이 기기 기록을 가족 계정으로 올린다(PIN 은 미리 확인됨).
 * 아이마다: 프로필 등록 → 코인을 «옮김» 한 줄로(서버가 상한·한 번만 검사, 아빠에게 보인다) → 동기화 대상으로 잇는다.
 * 진도 덩어리는 이어진 뒤 첫 동기화가 올린다(hash 를 비워 둔다).
 * settings: 가족 계정이 «처음»일 때만 이 기기 설정을 가족 설정으로.
 */
export async function uploadDevice(api: FamilyApi, s: AppState, meta: SyncMeta, pin: string, opts: { settings?: Settings } = {}): Promise<{ meta: SyncMeta; lines: UploadLine[] }> {
  await api.rpc('ensure_family');
  if (opts.settings) {
    const { wonPerCoin, minRequestCoins, dailyCoinCap } = opts.settings;
    await api.rpc('set_settings', { p_pin: pin, p_settings: { wonPerCoin, minRequestCoins, dailyCoinCap } });
  }
  let m: SyncMeta = { ...meta, linked: true };
  const lines = uploadPlan(s);
  for (const line of lines) {
    const p = s.profiles.find((x) => x.id === line.id)!;
    try {
      await api.rpc('upsert_profile', { p_id: p.id, p_name: p.name, p_avatar: p.avatar, p_grade: p.grade });
      if (p.wonPerCoin !== undefined || p.payoutCapWon !== undefined)
        await api.rpc('set_profile_money', { p_pin: pin, p_id: p.id, p_grade: p.grade, p_won_per_coin: p.wonPerCoin ?? null, p_payout_cap_won: p.payoutCapWon ?? null });
      if (line.carry > 0) {
        const r = await api.rpc<{ ok?: boolean; granted?: number; error?: string }>('migrate_coins', { p_pin: pin, p_profile: p.id, p_coins: line.carry, p_note: '이 기기 기록 옮김' });
        if (r.error === 'already') line.error = '이미 옮긴 아이예요(코인은 다시 옮기지 않아요)';
        else if (r.ok === false) line.error = r.error ?? '옮기지 못했어요';
        line.granted = r.granted ?? 0;
      } else line.granted = 0;
      // 지금까지의 장부·익힌 열쇠는 «옮김» 한 줄로 갈음했다 → 사건으로 다시 보내지 않는다
      const linked = linkProfile(m, s, p, 0);
      m = { ...linked, profiles: { ...linked.profiles, [p.id]: { ...linked.profiles[p.id], hash: undefined } } };
    } catch (e) {
      line.error = errText(e);
    }
  }
  return { meta: m, lines };
}

/**
 * 가족 계정의 아이들을 이 기기로 받는다(새 기기·폰 바꿈). 이 기기에 없는 아이는 서버 진도 덩어리로 만들고,
 * 이미 있는 아이(같은 id)는 잇기만 한다 — 진도는 다음 동기화가 합친다.
 */
export function adoptFromServer(s: AppState, meta: SyncMeta, ov: Overview, states: ServerState[], now: Date): { state: AppState; meta: SyncMeta; added: string[] } {
  const byId = new Map(states.map((r) => [r.profile_id, r]));
  let state = s;
  let m: SyncMeta = { ...meta, linked: true };
  const added: string[] = [];
  for (const sp of ov.profiles ?? []) {
    const have = state.profiles.find((p) => p.id === sp.id);
    const st = byId.get(sp.id);
    if (!have) {
      if (state.profiles.length >= 6) continue;
      const p: Profile = (st && fromServer(st.state, sp.id)) || newProfile({ name: sp.name, avatar: sp.avatar, grade: sp.grade, pet: 'dragon' }, now, sp.id);
      p.name = sp.name; p.avatar = sp.avatar; p.grade = sp.grade;
      state = { ...state, profiles: [...state.profiles, p] };
      added.push(sp.name);
      m = linkProfile(m, state, p, st?.rev ?? 0);
    } else if (!m.profiles[sp.id]) {
      // 이 기기에도 같은 아이가 있다 — 잇되 rev 를 -1 로 두어 다음 동기화가 서버 쪽을 받아 합치게
      m = linkProfile(m, state, have, -1);
      m = { ...m, profiles: { ...m.profiles, [sp.id]: { ...m.profiles[sp.id], hash: undefined } } };
    }
  }
  if (ov.settings) state = { ...state, settings: applyServerSettings(state.settings, ov.settings) };
  return { state, meta: m, added };
}

/** 가족(서버) 설정 중 돈 규칙 셋을 기기 설정에 — 낙관적 화면이 서버와 같은 규칙을 쓰게 */
export function applyServerSettings(local: Settings, sv: NonNullable<Overview['settings']>): Settings {
  const out = { ...local };
  if (typeof sv.wonPerCoin === 'number') out.wonPerCoin = sv.wonPerCoin;
  if (typeof sv.minRequestCoins === 'number') out.minRequestCoins = sv.minRequestCoins;
  if (typeof sv.dailyCoinCap === 'number') out.dailyCoinCap = sv.dailyCoinCap;
  return out;
}

export const sameMoneySettings = (a: Settings, b: Settings) => a.wonPerCoin === b.wonPerCoin && a.minRequestCoins === b.minRequestCoins && a.dailyCoinCap === b.dailyCoinCap;
