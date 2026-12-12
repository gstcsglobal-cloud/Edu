// 저장 — localStorage['eq.v1'] 한 덩어리 + 버전 이전(migrate) + 백업 코드(JSON 내보내기·가져오기).
// 저장·백업에서 읽은 값은 «검사»한다: 정수만, 아는 종류·이유만, 장부 번호는 1씩 오르기만, 설정은 화면 범위 안으로(검토 F).
// 여러 창: 저장할 때마다 rev 를 올리고, 내가 읽은 rev 와 저장된 rev 가 다르면 덮어쓰지 않는다(saveChecked — 검토 N).
import { STATE_VERSION, DEFAULT_SETTINGS, type AppState, type Profile, type LedgerEntry, type Settings, type AllowanceRequest, type PinRecord, type ClockState, type PinGuard } from './types';
import { newProfile } from './profile';
import { dayKey } from './time';
import { rechain, COIN } from './wallet';
import { freshGuard } from './pin';

export const STORAGE_KEY = 'eq.v1';
export const REV_KEY = 'eq.v1.rev';
/** v0(시험판) 코인을 장부로 옮길 때 아이마다 최대 */
export const V0_MAX_COINS = 500;

export function freshState(): AppState {
  return {
    version: STATE_VERSION, rev: 0, profiles: [], settings: { ...DEFAULT_SETTINGS, nightLock: { ...DEFAULT_SETTINGS.nightLock } },
    requests: [], ledger: [], family: { week: '', claimed: false, badges: 0 }, pinGuard: freshGuard(), clock: { maxAt: '', anomalies: [] }
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isInt = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const HM_RE = /^\d{2}:\d{2}$/;
const clampInt = (x: unknown, min: number, max: number, dflt: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(min, Math.min(max, Math.round(x))) : dflt);

/** 설정 칸의 화면 범위(부모 설정 화면과 같은 값) */
export const SETTING_RANGE = {
  wonPerCoin: [1, 1000], minRequestCoins: [1, 1000], dailyCoinCap: [0, 1000], recommendedMinutes: [5, 120], familyGoalStars: [50, 100000]
} as const;
export const PROFILE_RANGE = { wonPerCoin: [1, 1000], payoutCapWon: [0, 1_000_000] } as const;

function cleanSettings(raw: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  const r = isObj(raw) ? raw : {};
  const nl = isObj(r.nightLock) ? r.nightLock : {};
  const out = { ...d, nightLock: { ...d.nightLock } } as Settings;
  for (const [k, [min, max]] of Object.entries(SETTING_RANGE) as [keyof typeof SETTING_RANGE, readonly [number, number]][]) out[k] = clampInt(r[k], min, max, d[k]);
  out.sound = typeof r.sound === 'boolean' ? r.sound : d.sound;
  out.nightLock = {
    enabled: typeof nl.enabled === 'boolean' ? nl.enabled : d.nightLock.enabled,
    start: isStr(nl.start) && HM_RE.test(nl.start) ? nl.start : d.nightLock.start,
    end: isStr(nl.end) && HM_RE.test(nl.end) ? nl.end : d.nightLock.end
  };
  return out;
}

/** 빠진 칸을 기본값으로 채운다(앞으로 칸이 늘어도 옛 저장이 깨지지 않게) */
export function fillProfile(raw: Record<string, unknown>): Profile {
  const base = newProfile({ name: String(raw.name || '친구'), avatar: String(raw.avatar || '🦊'), grade: Number(raw.grade) || 3, pet: 'dragon' }, new Date(0), String(raw.id || Math.random().toString(36).slice(2)));
  const p = { ...base, ...raw } as Profile;
  p.grade = base.grade;
  p.prefs = { ...base.prefs, ...(isObj(raw.prefs) ? raw.prefs : {}) };
  p.pet = { ...base.pet, ...(isObj(raw.pet) ? raw.pet : {}) } as Profile['pet'];
  p.streak = { ...base.streak, ...(isObj(raw.streak) ? raw.streak : {}) } as Profile['streak'];
  p.equipped = isObj(raw.equipped) ? (raw.equipped as Profile['equipped']) : {};
  for (const k of ['srs', 'stats', 'bests'] as const) if (!isObj(p[k])) (p as Record<string, unknown>)[k] = {};
  for (const k of ['unlocked', 'inventory', 'badges', 'recent', 'storiesRead'] as const) if (!Array.isArray(p[k])) (p as Record<string, unknown>)[k] = [];
  p.coinedKeys = Array.isArray(raw.coinedKeys) ? [...new Set(raw.coinedKeys.filter(isStr))] : [];
  if (!isObj(raw.storyLast)) delete p.storyLast;
  if (Array.isArray(raw.bossDex)) p.bossDex = [...new Set(raw.bossDex.filter(isStr))]; else delete p.bossDex;
  if (!isStr(raw.chestDay)) delete p.chestDay;
  if (isObj(raw.ladder)) {
    const acc: Record<string, number> = {};
    if (isObj(raw.ladder.acc)) for (const [k, v] of Object.entries(raw.ladder.acc)) if (/^[1-6]$/.test(k)) acc[k] = clampInt(v, 0, 100, 0);
    p.ladder = { top: clampInt(raw.ladder.top, 0, 6, 0), acc, plays: clampInt(raw.ladder.plays, 0, 1_000_000, 0) };
  } else delete p.ladder;
  // 만든 날이 없으면(옛 자료) 비워 두고 화면은 «모름» — 1970년으로 보이지 않게
  if (!isStr(raw.createdAt) || !raw.createdAt) p.createdAt = '';
  for (const k of ['wonPerCoin', 'payoutCapWon'] as const) {
    if (raw[k] === undefined || raw[k] === null) delete p[k];
    else p[k] = clampInt(raw[k], PROFILE_RANGE[k][0], PROFILE_RANGE[k][1], PROFILE_RANGE[k][0]);
  }
  return p;
}

/** «받음» 한 줄의 최대 코인(이유별) */
const EARN_MAX: Record<string, number> = { ...COIN, mastered: SETTING_RANGE.dailyCoinCap[1], migration: V0_MAX_COINS };

/** 장부 한 줄 검사 — 틀린 곳을 글로(맞으면 '') */
function badEntry(e: Record<string, unknown>, prevSeq: number): string {
  if (!isInt(e.seq) || e.seq <= prevSeq) return `번호(${String(e.seq)})가 앞 줄보다 커야 해요`;
  if (!isStr(e.at) || !Number.isFinite(Date.parse(e.at))) return '시각이 없어요';
  if (!isStr(e.day) || !DAY_RE.test(e.day)) return '날짜 형식';
  if (!isStr(e.profileId)) return '아이 칸';
  if (!isInt(e.coins)) return '코인은 정수만';
  if (e.won !== undefined && !(isInt(e.won) && e.won >= 0)) return '원은 0 이상 정수만';
  for (const k of ['reason', 'note', 'requestId', 'h'] as const) if (e[k] !== undefined && !isStr(e[k])) return `${k} 형식`;
  switch (e.type) {
    case 'earn': {
      const max = EARN_MAX[String(e.reason)];
      if (!max) return `모르는 이유(${String(e.reason)})`;
      return e.coins >= 1 && e.coins <= max ? '' : `«${String(e.reason)}» 한 줄에 ${e.coins}코인은 너무 많아요`;
    }
    case 'payout': return e.coins < 0 && e.coins >= -1_000_000 && isInt(e.won) ? '' : '용돈 줄 형식';
    case 'correction': return e.coins !== 0 && Math.abs(e.coins) <= 100_000 ? '' : '정정 코인 범위';
    case 'audit': return e.coins === 0 ? '' : '기록 줄은 코인 0';
    default: return `모르는 종류(${String(e.type)})`;
  }
}

const STATUSES = ['pending', 'held', 'approved', 'rejected', 'cancelled'];
function cleanRequest(r: Record<string, unknown>): AllowanceRequest | null {
  if (!isStr(r.id) || !isStr(r.profileId) || !isInt(r.coins) || r.coins <= 0 || !isInt(r.won) || r.won < 0 || !STATUSES.includes(String(r.status)) || !isStr(r.createdAt)) return null;
  const rate = typeof r.rate === 'number' && r.rate > 0 && r.rate <= 1000 ? r.rate : r.won / r.coins;
  return { ...(r as unknown as AllowanceRequest), rate };
}

function cleanPin(x: unknown): PinRecord | undefined {
  if (!isObj(x) || !isStr(x.salt) || !isStr(x.hash)) return undefined;
  const rec: PinRecord = { salt: x.salt, hash: x.hash, algo: x.algo === 'pbkdf2' ? 'pbkdf2' : 'sha256' };
  if (rec.algo === 'pbkdf2') rec.iter = clampInt(x.iter, 1, 10_000_000, 100_000);
  if (isStr(x.setAt)) rec.setAt = x.setAt;
  if (isObj(x.recovery) && isStr(x.recovery.salt) && isStr(x.recovery.hash))
    rec.recovery = { salt: x.recovery.salt, hash: x.recovery.hash, iter: clampInt(x.recovery.iter, 1, 10_000_000, 20_000) };
  return rec;
}
function cleanGuard(x: unknown): PinGuard {
  const g = isObj(x) ? x : {};
  const n = (v: unknown) => (isInt(v) && v >= 0 ? v : 0);
  return { fails: n(g.fails), until: n(g.until), total: n(g.total), sinceOk: n(g.sinceOk) };
}
function cleanClock(x: unknown): ClockState {
  const c = isObj(x) ? x : {};
  const maxAt = isStr(c.maxAt) && Number.isFinite(Date.parse(c.maxAt)) ? c.maxAt : '';
  const anomalies = (Array.isArray(c.anomalies) ? c.anomalies : []).filter((a): a is ClockState['anomalies'][number] => isObj(a) && isStr(a.at) && isStr(a.maxAt) && (a.kind === 'back' || a.kind === 'server')).slice(-50);
  const server = isObj(c.server) && isStr(c.server.at) && typeof c.server.gapMs === 'number' ? { at: c.server.at, gapMs: c.server.gapMs } : undefined;
  return { maxAt, anomalies, server };
}

export type Migrated = { state: AppState; problems: string[] };

/**
 * 옛 저장 → 지금 형식 + 검사. 모르는 미래 버전이면 null(덮어쓰지 않는다).
 * v0(시험판): { profiles: [{ coins }] } — 장부가 «없을 때만» 아이마다 최대 500 코인을 장부 한 줄(«옛 기록 옮김»)로.
 * v1 → v2: 장부 해시 사슬을 처음으로 잇고, 익힌 열쇠 목록·시계 기준을 채운다.
 */
export function migrateChecked(raw: unknown, now = new Date()): Migrated | null {
  if (!isObj(raw)) return { state: freshState(), problems: [] };
  const v = typeof raw.version === 'number' ? raw.version : 0;
  if (v > STATE_VERSION) return null;
  const problems: string[] = [];
  let s: Record<string, unknown> = { ...raw };
  if (v === 0) {
    const hasLedger = Array.isArray(raw.ledger);
    const ledger: Record<string, unknown>[] = hasLedger ? (raw.ledger as Record<string, unknown>[]) : [];
    const profiles = (Array.isArray(raw.profiles) ? raw.profiles : []).filter(isObj).map((p) => {
      const coins = Math.max(0, Math.min(V0_MAX_COINS, Math.floor(Number(p.coins) || 0)));
      const id = String(p.id || Math.random().toString(36).slice(2));
      if (!hasLedger && coins > 0) ledger.push({ seq: ledger.length + 1, at: now.toISOString(), day: dayKey(now), profileId: id, type: 'earn', coins, reason: 'migration' });
      const { coins: _c, ...rest } = p;
      void _c;
      return { ...rest, id, placementDone: true };
    });
    s = { ...raw, profiles, ledger, version: 1 };
  }
  // 장부 검사(번호는 1씩 오르기만 — 같은 번호·거꾸로는 버리고 문제로 남긴다)
  const ledger: LedgerEntry[] = [];
  let prevSeq = 0;
  for (const e of Array.isArray(s.ledger) ? s.ledger : []) {
    if (!isObj(e)) { problems.push('장부 줄이 객체가 아니에요'); continue; }
    const bad = badEntry(e, prevSeq);
    if (bad) { problems.push(`장부 #${String(e.seq)}: ${bad}`); continue; }
    prevSeq = e.seq as number;
    const { seq, at, day, profileId, type, coins, won, reason, note, requestId, h } = e as unknown as LedgerEntry;
    const clean: Record<string, unknown> = { seq, at, day, profileId, type, coins };
    if (won !== undefined) clean.won = won;
    if (reason !== undefined) clean.reason = reason;
    if (note !== undefined) clean.note = note.slice(0, 200);
    if (requestId !== undefined) clean.requestId = requestId;
    if (h !== undefined) clean.h = h;
    ledger.push(Object.freeze(clean) as LedgerEntry);
  }
  const requests: AllowanceRequest[] = [];
  for (const r of Array.isArray(s.requests) ? s.requests : []) {
    const c = isObj(r) ? cleanRequest(r) : null;
    if (c) requests.push(c); else problems.push('요청 한 건의 형식이 틀려요');
  }
  const profiles = (Array.isArray(s.profiles) ? s.profiles : []).filter(isObj).map(fillProfile);
  const f = freshState();
  const v1 = v < 2;
  const state: AppState = {
    version: STATE_VERSION,
    rev: isInt(s.rev) && s.rev >= 0 ? s.rev : 0,
    profiles,
    activeId: typeof s.activeId === 'string' ? s.activeId : undefined,
    settings: cleanSettings(s.settings),
    pin: cleanPin(s.pin),
    pinGuard: cleanGuard(s.pinGuard),
    clock: cleanClock(s.clock),
    requests,
    ledger: v1 ? rechain(ledger) : ledger,
    family: isObj(s.family) ? { ...f.family, ...(s.family as AppState['family']) } : f.family
  };
  if (v1) {
    for (const p of state.profiles) if (!p.coinedKeys.length) p.coinedKeys = Object.keys(p.srs).filter((k) => p.srs[k]?.mastered);
    const lastAt = state.ledger.reduce((m, e) => (e.at > m ? e.at : m), '');
    if (!state.clock.maxAt) state.clock.maxAt = lastAt;
  }
  if (state.activeId && !state.profiles.some((p) => p.id === state.activeId)) state.activeId = undefined;
  return { state, problems };
}

export function migrate(raw: unknown, now = new Date()): AppState | null {
  return migrateChecked(raw, now)?.state ?? null;
}

export type StorageLike = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };

export function load(st: StorageLike): { state: AppState; error?: string } {
  const txt = st.getItem(STORAGE_KEY);
  if (!txt) return { state: freshState() };
  try {
    const m = migrateChecked(JSON.parse(txt));
    if (!m) return { state: freshState(), error: '더 새 버전 앱의 저장이에요 — 앱을 새로 고쳐 주세요' };
    const rev = Number(st.getItem(REV_KEY));
    if (Number.isInteger(rev) && rev > m.state.rev) m.state.rev = rev;
    if (m.problems.length) {
      st.setItem(`${STORAGE_KEY}.broken.${Date.now()}`, txt);
      return { state: m.state, error: `저장에서 이상한 줄 ${m.problems.length}개를 뺐어요(원본은 따로 보관) — 부모 모드 장부를 확인해 주세요` };
    }
    return { state: m.state };
  } catch {
    // 깨진 저장은 지우지 않고 옆에 남겨 둔다(부모가 백업으로 살릴 수 있게)
    st.setItem(`${STORAGE_KEY}.broken.${Date.now()}`, txt);
    return { state: freshState(), error: '저장이 깨져서 새로 시작했어요(옛 저장은 따로 보관)' };
  }
}

/** 저장된 rev(다른 창이 쓴 것까지) */
export function storedRev(st: StorageLike): number {
  const r = st.getItem(REV_KEY);
  if (r !== null && Number.isInteger(Number(r))) return Number(r);
  const txt = st.getItem(STORAGE_KEY);
  if (!txt) return 0;
  try { const o = JSON.parse(txt); return isInt(o?.rev) ? o.rev : 0; } catch { return 0; }
}

/** 무조건 쓴다(초기화·백업 가져오기처럼 «이 상태로 바꾼다»가 뜻일 때) */
export function save(st: StorageLike, s: AppState): void {
  st.setItem(STORAGE_KEY, JSON.stringify(s));
  st.setItem(REV_KEY, String(s.rev));
}

/** 내가 읽은 rev 그대로일 때만 쓴다 — 다른 창이 먼저 썼으면 ok:false(부른 쪽이 새로 읽어 다시 계산한다) */
export function saveChecked(st: StorageLike, s: AppState, baseRev: number): { ok: true; state: AppState } | { ok: false } {
  if (storedRev(st) !== baseRev) return { ok: false };
  const next = { ...s, rev: baseRev + 1 };
  save(st, next);
  return { ok: true, state: next };
}

export const BACKUP_APP = 'english-quest';

export function exportBackup(s: AppState, now = new Date()): string {
  return JSON.stringify({ app: BACKUP_APP, exportedAt: now.toISOString(), state: s });
}

function parseBackup(text: string): Migrated {
  let obj: unknown;
  try { obj = JSON.parse(text); } catch { throw new Error('백업 코드가 JSON 이 아니에요'); }
  if (!isObj(obj) || obj.app !== BACKUP_APP || !isObj(obj.state)) throw new Error('영어 모험 백업 코드가 아니에요');
  const m = migrateChecked(obj.state);
  if (!m) throw new Error('더 새 버전 앱의 백업이에요');
  if (m.problems.length) throw new Error(`백업이 이상해요(${m.problems.length}건): ${m.problems.slice(0, 3).join(' / ')}`);
  return m;
}

/**
 * 백업 가져오기 — 검사에 걸리면 통째로 거절한다. current(지금 기기 상태)를 주면:
 * 백업에 PIN 이 없을 때 기기 PIN 을 지키고(PIN 을 지운 백업으로 부모 자리를 뺏는 길 막기), rev 는 기기 것 다음으로.
 */
export function importBackup(text: string, current?: AppState): AppState {
  const { state } = parseBackup(text);
  if (current) {
    if (!state.pin && current.pin) { state.pin = current.pin; state.pinGuard = current.pinGuard; }
    state.rev = current.rev;
  }
  return state;
}
