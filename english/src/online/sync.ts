// 오프라인 우선 동기화 — 순수 함수 + FamilyApi 만 쓴다(검사에서 가짜 api 로 돈다).
//
// 돈(코인)은 «서버가 정본»: 기기는 지금처럼 장부에 코인을 적어 바로 보여 주고(낙관적), 같은 일을 «받기 사건»으로 줄 세워 서버에 보낸다.
// 사건마다 기기가 만든 uuid 가 붙어 몇 번을 다시 보내도 서버는 한 번만 센다(earn_event). 서버는 같은 규칙(KST 날짜·상한·하루 한 번)을 다시 적용한다.
//  · 익힘: 장부 줄이 아니라 «익힌 열쇠»(coinedKeys)를 보낸다 — 서버가 열쇠마다 평생 한 번 · 하루 상한을 센다.
//  · 완주·복습·주간·연속: 장부의 «받음» 줄 하나가 사건 하나.
//  · 공부한 날: 'day' 사건(서버의 7일 연속 판정 근거).
// 진도(SRS·별·펫·통계)는 «덩어리»(profile_state) — rev 로 낙관적 동시성, 부딪히면 mergeProfile 로 합쳐 다시 올린다.
import type { AppState, Profile, SrsCard, DayStat, GameId } from '../engine/types';
import { cyrb53 } from '../engine/wallet';
import { addDays } from '../engine/time';
import { fillProfile } from '../engine/store';
import { NetError, type FamilyApi, type Json, type ServerState } from './api';

export type EarnReason = 'mastered' | 'adventure' | 'reviewDone' | 'weekly' | 'streak7' | 'day';
export type EarnEvent = { id: string; profile: string; reason: EarnReason; day: string; keys?: string[] };
export type ProfileSync = {
  /** 서버 덩어리의 rev(내가 마지막으로 본 것) */
  rev: number;
  /** 이 장부 번호까지는 사건으로 줄 세웠다 */
  seq: number;
  /** 서버로 보낸(또는 옮기기로 갈음한) 익힘 열쇠 */
  sentKeys: string[];
  /** 'day' 사건을 보낸 날 */
  days: string[];
  /** 마지막으로 올린 덩어리의 해시(바뀐 게 없으면 올리지 않는다) */
  hash?: string;
};
export type SyncMeta = {
  v: 1;
  /** 이 기기가 가족 계정과 이어져 있나(로그인만 하고 잇지 않은 «부모 폰»은 false) */
  linked: boolean;
  profiles: Record<string, ProfileSync>;
  queue: EarnEvent[];
  lastSync?: string;
  lastError?: string;
  /** 서버가 거절해 버린 사건 수(형식 오류 등 — 다시 보내도 같은 것) */
  dropped: number;
};

export const freshMeta = (): SyncMeta => ({ v: 1, linked: false, profiles: {}, queue: [], dropped: 0 });

export function parseMeta(raw: string | null): SyncMeta {
  if (!raw) return freshMeta();
  try {
    const m = JSON.parse(raw) as Partial<SyncMeta>;
    if (m?.v !== 1 || typeof m.profiles !== 'object' || !Array.isArray(m.queue)) return freshMeta();
    return { ...freshMeta(), ...m, profiles: m.profiles ?? {}, queue: m.queue.filter((e) => e && typeof e.id === 'string') };
  } catch { return freshMeta(); }
}

export function newId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const lastSeq = (s: AppState) => s.ledger[s.ledger.length - 1]?.seq ?? 0;
const ONCE: readonly EarnReason[] = ['adventure', 'reviewDone', 'weekly', 'streak7'];
/** 서버가 받는 'day' 는 오늘·어제뿐 — 그 앞은 보내지 않는다 */
const DAY_KEEP = 14;
/** 한 사건에 실을 익힘 열쇠 수(서버 상한 200) */
export const KEYS_PER_EVENT = 200;

/** 프로필을 «이어진» 상태로 — 지금까지의 장부·열쇠는 이미 옮겼다(또는 서버에서 받았다)고 본다 */
export function linkProfile(meta: SyncMeta, s: AppState, p: Profile, rev: number): SyncMeta {
  return { ...meta, profiles: { ...meta.profiles, [p.id]: { rev, seq: lastSeq(s), sentKeys: [...p.coinedKeys], days: [], hash: profileHash(p) } } };
}

/**
 * 새로 생긴 일을 사건으로 줄 세운다. today = 기기 날짜(한국 기기면 KST 와 같다 — 서버가 다시 KST 로 판정).
 * 순서: 공부한 날 → 익힘 → 완주·복습·주간 → 연속(연속은 «공부한 날»이 먼저 서버에 있어야 맞게 센다).
 */
export function collectEvents(s: AppState, meta: SyncMeta, today: string, mkId: () => string = newId): SyncMeta {
  if (!meta.linked) return meta;
  const queue = [...meta.queue];
  const profiles = { ...meta.profiles };
  const yesterday = addDays(today, -1);
  const tail: EarnEvent[] = [];
  const last: EarnEvent[] = [];
  for (const [pid, ps0] of Object.entries(meta.profiles)) {
    const p = s.profiles.find((x) => x.id === pid);
    if (!p) continue;
    const ps = { ...ps0, sentKeys: ps0.sentKeys, days: [...ps0.days] };
    // 공부한 날(오늘·어제)
    for (const day of [yesterday, today]) {
      const st = p.stats[day];
      if (st && (st.answered > 0 || st.adventure) && !ps.days.includes(day)) {
        queue.push({ id: mkId(), profile: pid, reason: 'day', day });
        ps.days.push(day);
      }
    }
    ps.days = ps.days.filter((d) => d >= addDays(today, -DAY_KEEP));
    // 익힘 열쇠
    const sent = new Set(ps.sentKeys);
    const fresh = p.coinedKeys.filter((k) => !sent.has(k));
    for (let i = 0; i < fresh.length; i += KEYS_PER_EVENT)
      tail.push({ id: mkId(), profile: pid, reason: 'mastered', day: today, keys: fresh.slice(i, i + KEYS_PER_EVENT) });
    if (fresh.length) ps.sentKeys = [...ps.sentKeys, ...fresh];
    // 장부의 «받음» 줄(하루·주 한 번짜리)
    for (const e of s.ledger) {
      if (e.seq <= ps.seq || e.profileId !== pid || e.type !== 'earn') continue;
      const r = e.reason as EarnReason;
      if (!ONCE.includes(r)) continue;
      const ev = { id: mkId(), profile: pid, reason: r, day: e.day };
      (r === 'streak7' ? last : tail).push(ev);
    }
    ps.seq = Math.max(ps.seq, lastSeq(s));
    profiles[pid] = ps;
  }
  return { ...meta, profiles, queue: [...queue, ...tail, ...last] };
}

export type FlushResult = { meta: SyncMeta; sent: number; granted: number; offline: boolean };

/**
 * 대기열을 앞에서부터 보낸다. 인터넷이 끊기면 거기서 멈추고 남은 것은 다음에(같은 uuid — 서버가 겹쳐 세지 않는다).
 * 서버가 «거절»한 사건(형식·권한)은 버리고 센다 — 다시 보내도 같아 대기열이 막히기만 한다.
 */
export async function flush(api: FamilyApi, meta: SyncMeta): Promise<FlushResult> {
  let queue = [...meta.queue];
  let sent = 0, granted = 0, dropped = meta.dropped, lastError: string | undefined;
  while (queue.length) {
    const e = queue[0];
    try {
      const r = await api.rpc<{ granted?: number }>('earn', { p_event: e.id, p_profile: e.profile, p_reason: e.reason, p_keys: e.keys ?? [], p_day: e.day });
      granted += Number(r?.granted ?? 0);
      sent++;
    } catch (err) {
      if (err instanceof NetError) return { meta: { ...meta, queue, dropped, lastError: 'offline' }, sent, granted, offline: true };
      dropped++;
      lastError = err instanceof Error ? err.message : String(err);
    }
    queue = queue.slice(1);
  }
  return { meta: { ...meta, queue, dropped, lastError }, sent, granted, offline: false };
}

// ── 진도 덩어리 합치기 ──

/** 두 카드 중 «더 나아간/더 최근» 것 — 마지막으로 본 날이 늦은 쪽, 같으면 칸이 높은 쪽. 익힘·희귀는 한쪽이라도 그랬으면 그렇다 */
export function mergeCard(a: SrsCard | undefined, b: SrsCard | undefined): SrsCard {
  if (!a) return b!;
  if (!b) return a;
  const win = a.last > b.last ? a : b.last > a.last ? b : a.box >= b.box ? a : b;
  const out: SrsCard = { ...win };
  out.mastered = a.mastered || b.mastered;
  const at = [a.masteredAt, b.masteredAt].filter(Boolean).sort()[0];
  if (at) out.masteredAt = at; else delete out.masteredAt;
  if (a.rare || b.rare) out.rare = true;
  out.first = a.first < b.first ? a.first : b.first;
  return out;
}

const union = (a: readonly string[] = [], b: readonly string[] = []) => [...new Set([...a, ...b])];

function mergeDay(a: DayStat | undefined, b: DayStat | undefined): DayStat {
  if (!a) return b!;
  if (!b) return a;
  const out: DayStat = {
    answered: Math.max(a.answered, b.answered), correct: Math.max(a.correct, b.correct), learned: Math.max(a.learned, b.learned),
    newSeen: Math.max(a.newSeen, b.newSeen), ms: Math.max(a.ms, b.ms), coins: Math.max(a.coins, b.coins), stars: Math.max(a.stars, b.stars)
  };
  if (a.adventure || b.adventure) out.adventure = true;
  if (a.reviewDone || b.reviewDone) out.reviewDone = true;
  return out;
}

/** 어느 쪽이 더 최근에 쓰였나 — 마지막 공부한 날·카드 날짜 중 가장 늦은 것 */
export function profileStamp(p: Profile): string {
  let m = p.streak?.last ?? '';
  for (const d of Object.keys(p.stats ?? {})) if (d > m) m = d;
  for (const c of Object.values(p.srs ?? {})) if (c.last > m) m = c.last;
  return m;
}

/**
 * 같은 아이의 두 기기 진도를 합친다. 모으는 것(카드·익힌 열쇠·배지·읽은 이야기·보스·가진 물건)은 합집합,
 * 날마다 통계·최고 기록은 큰 쪽, 나머지(별·펫·설정 등 한 값)는 «더 최근» 쪽. 같으면 local 쪽.
 */
export function mergeProfile(local: Profile, remote: Profile): Profile {
  const newer = profileStamp(remote) > profileStamp(local) ? remote : local;
  const older = newer === local ? remote : local;
  const out: Profile = { ...older, ...newer };
  const srs: Record<string, SrsCard> = {};
  for (const k of new Set([...Object.keys(local.srs), ...Object.keys(remote.srs)])) srs[k] = mergeCard(local.srs[k], remote.srs[k]);
  out.srs = srs;
  const stats: Record<string, DayStat> = {};
  for (const d of new Set([...Object.keys(local.stats), ...Object.keys(remote.stats)])) stats[d] = mergeDay(local.stats[d], remote.stats[d]);
  out.stats = stats;
  const bests: Partial<Record<GameId, number>> = { ...local.bests };
  for (const [g, v] of Object.entries(remote.bests) as [GameId, number][]) bests[g] = Math.max(bests[g] ?? 0, v);
  out.bests = bests;
  out.coinedKeys = union(local.coinedKeys, remote.coinedKeys);
  out.badges = union(local.badges, remote.badges);
  out.storiesRead = union(local.storiesRead, remote.storiesRead);
  out.inventory = union(local.inventory, remote.inventory);
  out.unlocked = [...new Set([...(local.unlocked ?? []), ...(remote.unlocked ?? [])])].sort((a, b) => a - b);
  if (local.bossDex || remote.bossDex) out.bossDex = union(local.bossDex, remote.bossDex);
  if (local.storyLast || remote.storyLast) {
    const sl: Record<string, string> = { ...(older.storyLast ?? {}) };
    for (const [k, v] of Object.entries(newer.storyLast ?? {})) if (!sl[k] || v > sl[k]) sl[k] = v;
    out.storyLast = sl;
  }
  out.starsTotal = Math.max(local.starsTotal, remote.starsTotal);
  out.bossesBeaten = Math.max(local.bossesBeaten, remote.bossesBeaten);
  out.streak = { ...newer.streak, best: Math.max(local.streak.best, remote.streak.best) };
  out.pet = { ...newer.pet, xp: Math.max(local.pet.xp, remote.pet.xp) };
  out.placementDone = local.placementDone || remote.placementDone;
  if (local.ladder || remote.ladder) {
    const a = local.ladder ?? { top: 0, acc: {}, plays: 0 }, b = remote.ladder ?? { top: 0, acc: {}, plays: 0 };
    const acc: Record<string, number> = { ...a.acc };
    for (const [k, v] of Object.entries(b.acc)) acc[k] = Math.max(acc[k] ?? 0, v);
    out.ladder = { top: Math.max(a.top, b.top), acc, plays: Math.max(a.plays, b.plays) };
  }
  // 돈은 서버 장부가 정본이라 덩어리에 싣지 않는다 — 기기마다의 환율·상한은 local 그대로
  out.wonPerCoin = local.wonPerCoin; out.payoutCapWon = local.payoutCapWon;
  if (out.wonPerCoin === undefined) delete out.wonPerCoin;
  if (out.payoutCapWon === undefined) delete out.payoutCapWon;
  out.id = local.id;
  return out;
}

export const profileHash = (p: Profile) => cyrb53(JSON.stringify(p));

/** 서버 덩어리 → 화면이 쓰는 Profile(빠진 칸·이상한 값은 저장소와 같은 검사로) */
export function fromServer(raw: unknown, id: string): Profile | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return fillProfile({ ...(raw as Record<string, unknown>), id });
}

export type StateSync = { meta: SyncMeta; profiles: Profile[]; pushed: number; pulled: number };

/**
 * 진도 덩어리 맞추기 — 서버가 앞서 있으면 합쳐서 받고, 내 쪽이 바뀌었으면 올린다(rev 가 어긋나면 한 번 더 합쳐서).
 * profiles = 이 기기에 새로 써야 할(합쳐진) 프로필들.
 */
export async function syncStates(api: FamilyApi, s: AppState, meta: SyncMeta): Promise<StateSync> {
  const server = new Map<string, ServerState>((await api.states()).map((r) => [r.profile_id, r]));
  const profiles = { ...meta.profiles };
  const changed: Profile[] = [];
  let pushed = 0, pulled = 0;
  for (const [pid, ps0] of Object.entries(meta.profiles)) {
    let p = s.profiles.find((x) => x.id === pid);
    if (!p) continue;
    const ps = { ...ps0 };
    const sv = server.get(pid);
    if (sv && sv.rev !== ps.rev) {
      const remote = fromServer(sv.state, pid);
      if (remote) { p = mergeProfile(p, remote); changed.push(p); pulled++; }
      ps.rev = sv.rev;
      ps.hash = remote ? profileHash(remote) : ps.hash;
    }
    const h = profileHash(p);
    if (h !== ps.hash || !sv) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const r = await api.rpc<{ ok: boolean; rev?: number; error?: string; state?: unknown }>('put_state', { p_profile: pid, p_state: p as unknown as Json, p_base_rev: ps.rev });
        if (r.ok) { ps.rev = r.rev ?? ps.rev; ps.hash = profileHash(p); pushed++; break; }
        if (r.error !== 'conflict') break;
        const remote = fromServer(r.state, pid);
        ps.rev = r.rev ?? ps.rev;
        if (remote) { p = mergeProfile(p, remote); if (!changed.includes(p)) changed.push(p); }
      }
    }
    profiles[pid] = ps;
  }
  // 같은 프로필이 두 번 바뀌었으면 마지막 것만
  const last = new Map(changed.map((x) => [x.id, x]));
  return { meta: { ...meta, profiles }, profiles: [...last.values()], pushed, pulled };
}

/** 합쳐진 프로필을 기기 상태에 넣는다(다른 칸은 그대로) */
export function applyProfiles(s: AppState, ps: Profile[]): AppState {
  if (!ps.length) return s;
  const by = new Map(ps.map((p) => [p.id, p]));
  return { ...s, profiles: s.profiles.map((p) => by.get(p.id) ?? p) };
}
