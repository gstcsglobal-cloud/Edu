// 코인 — «진짜 배운 것»에만, 빼앗지 않는다. 잔액은 장부(ledger)의 합이다(장부가 정본).
// 장부는 덧붙이기만 한다: 지우거나 고치는 함수가 없다. 조정은 부모의 «정정» 항목으로만. 줄마다 앞 줄을 잇는 해시(h)가 붙는다.
// 하루 상한은 «익힘» 코인에만 걸린다 — 완주·복습·주간·연속 보너스는 하루·주 한 번이라 상한이 삼키면 약속이 깨진다(검토 C).
import type { AppState, LedgerEntry, LedgerType } from './types';
import { dayKey, weekKey, addDays } from './time';
import { clockTrust, noteAnomaly, observeClock, CLOCK_SLACK_MS } from './clock';

export const COIN = {
  mastered: 2, // 새 항목을 처음 «익힘»(2칸) — SRS 열쇠마다 평생 한 번
  reviewDone: 10, // 오늘 복습 다 하기
  adventure: 10, // 오늘의 모험 완주
  weekly: 50, // 주간 도전 80 % 이상
  streak7: 30 // 7일 연속
} as const;
export type CoinReason = keyof typeof COIN;
/** 하루 상한이 걸리는 이유 */
export const CAPPED: readonly CoinReason[] = ['mastered'];

/** 너무 빠른 답(0.4초 미만, 스피드 퀴즈는 0.25초) 판정 */
export const FAST_MS = 400;
export const RUSH_FAST_MS = 250;
export const FAST_MIN = 3;
export const FAST_RATIO = 0.3;

/** 같은 항목은 첫 답만 본다(스피드 퀴즈에서 아는 문제가 되풀이되면 빠른 게 당연하다) */
export function isTapFlagged(answers: { itemId?: string; ms?: number }[], fastMs = FAST_MS): boolean {
  const seen = new Set<string>();
  const timed = answers.filter((a) => {
    if (typeof a.ms !== 'number') return false;
    if (a.itemId !== undefined) { if (seen.has(a.itemId)) return false; seen.add(a.itemId); }
    return true;
  });
  if (!timed.length) return false;
  const fast = timed.filter((a) => (a.ms as number) < fastMs).length;
  return fast >= FAST_MIN && fast / timed.length >= FAST_RATIO;
}

/** 오늘의 모험 완주 코인을 없앨까 — 점수 난 판이 «모두» 빨랐을 때만(한 판 때문에 하루를 날리지 않는다) */
export const adventureVoid = (roundFlags: boolean[]) => roundFlags.length > 0 && roundFlags.every(Boolean);

// ── 장부 해시 사슬 ──
/** cyrb53 — 짧고 빠른 53비트 해시(암호용 아님: 손으로 고친 흔적을 드러내는 용도) */
export function cyrb53(str: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}
const canonical = (e: Omit<LedgerEntry, 'h'>) =>
  JSON.stringify([e.seq, e.at, e.day, e.profileId, e.type, e.coins, e.won ?? null, e.reason ?? null, e.note ?? null, e.requestId ?? null]);
export const entryHash = (prevH: string, e: Omit<LedgerEntry, 'h'>) => cyrb53(`${prevH}|${canonical(e)}`);

/** 해시가 맞지 않는 줄의 번호들 */
export function verifyChain(ledger: readonly LedgerEntry[]): number[] {
  const bad: number[] = [];
  let prev = '';
  for (const e of ledger) {
    if (e.h !== entryHash(prev, e)) bad.push(e.seq);
    prev = e.h ?? '';
  }
  return bad;
}

/** 해시 사슬을 처음부터 다시 잇는다(옛 v1 장부를 옮길 때만) */
export function rechain(ledger: readonly LedgerEntry[]): LedgerEntry[] {
  let prev = '';
  return ledger.map((e) => {
    const { h: _h, ...rest } = e;
    void _h;
    const h = entryHash(prev, rest);
    prev = h;
    return Object.freeze({ ...rest, h }) as LedgerEntry;
  });
}

export function appendLedger(state: AppState, e: Omit<LedgerEntry, 'seq' | 'h'>): AppState {
  const last = state.ledger[state.ledger.length - 1];
  const seq = last ? last.seq + 1 : 1;
  const body = { ...e, seq };
  const entry = Object.freeze({ ...body, h: entryHash(last?.h ?? '', body) }) as LedgerEntry;
  return { ...state, ledger: [...state.ledger, entry] };
}

export const ledgerOf = (s: AppState, pid: string) => s.ledger.filter((e) => e.profileId === pid);
export const balance = (s: AppState, pid: string) => ledgerOf(s, pid).reduce((a, e) => a + e.coins, 0);
/** 대기·보류 중인 요청에 묶인 코인 */
export const locked = (s: AppState, pid: string) =>
  s.requests.filter((r) => r.profileId === pid && (r.status === 'pending' || r.status === 'held')).reduce((a, r) => a + r.coins, 0);
export const available = (s: AppState, pid: string) => Math.max(0, balance(s, pid) - locked(s, pid));

export const earnedOn = (s: AppState, pid: string, day: string) =>
  s.ledger.filter((e) => e.profileId === pid && e.type === 'earn' && e.day === day).reduce((a, e) => a + e.coins, 0);
/** 그날 상한에 걸리는 코인(익힘) */
export const cappedOn = (s: AppState, pid: string, day: string) =>
  s.ledger.filter((e) => e.profileId === pid && e.type === 'earn' && e.day === day && (CAPPED as readonly string[]).includes(e.reason ?? '')).reduce((a, e) => a + e.coins, 0);
export const earnedReasonOn = (s: AppState, pid: string, day: string, reason: string) =>
  s.ledger.some((e) => e.profileId === pid && e.type === 'earn' && e.day === day && e.reason === reason);
export const earnedReasonInWeek = (s: AppState, pid: string, week: string, reason: string) =>
  s.ledger.some((e) => e.profileId === pid && e.type === 'earn' && weekKey(e.day) === week && e.reason === reason);

export type Award = { state: AppState; granted: number; capped: boolean; untrusted: boolean };

/**
 * 코인 주기 — 0 이하는 아무것도 하지 않는다(코인을 빼는 길은 여기 없다).
 * 기기 시계를 믿을 수 없으면 0(이상 기록만 남긴다). «익힘»만 하루 상한에 걸린다.
 * day: 그 코인이 속하는 날(모험은 «시작한 날» — 자정을 넘겨 끝나도)
 */
export function awardCoins(s: AppState, pid: string, reason: CoinReason, amount: number, now: Date, note?: string, day = dayKey(now)): Award {
  if (!(amount > 0)) return { state: s, granted: 0, capped: false, untrusted: false };
  const trust = clockTrust(s, now);
  if (!trust.ok) return { state: noteAnomaly(s, now, trust.reason!), granted: 0, capped: false, untrusted: true };
  let granted = Math.floor(amount);
  if (CAPPED.includes(reason)) granted = Math.min(granted, Math.max(0, s.settings.dailyCoinCap - cappedOn(s, pid, day)));
  if (granted <= 0) return { state: s, granted: 0, capped: true, untrusted: false };
  const state = appendLedger(observeClock(s, now), { at: now.toISOString(), day, profileId: pid, type: 'earn', coins: granted, reason, note });
  return { state, granted, capped: granted < amount, untrusted: false };
}

/** 부모 정정 — 잔액이 음수가 되게는 못 한다 */
export function addCorrection(s: AppState, pid: string, coins: number, note: string, now: Date): AppState {
  if (!Number.isInteger(coins) || coins === 0) throw new Error('정정 코인은 0 이 아닌 정수');
  if (!note.trim()) throw new Error('정정에는 이유를 적는다');
  if (balance(s, pid) - locked(s, pid) + coins < 0) throw new Error('잔액보다 많이 뺄 수 없다');
  return appendLedger(s, { at: now.toISOString(), day: dayKey(now), profileId: pid, type: 'correction', coins, note: note.trim() });
}

export const typeLabel: Record<LedgerType, string> = { earn: '받음', payout: '용돈', correction: '정정', audit: '기록' };
export const reasonLabel: Record<string, string> = {
  mastered: '새 단어 익힘', reviewDone: '오늘 복습 완료', adventure: '오늘의 모험 완주', weekly: '주간 도전 통과', streak7: '7일 연속 보너스', migration: '옛 기록 옮김'
};

// ── 장부 감사 — 부모가 요청 카드에서 «장부 이상 N건»으로 본다 ──
export type AuditIssue = { kind: 'hash' | 'gap' | 'back' | 'future' | 'day' | 'dup' | 'mastered'; seq?: number; pid?: string; msg: string };

export function auditLedger(s: AppState, now: Date): AuditIssue[] {
  const out: AuditIssue[] = [];
  for (const seq of verifyChain(s.ledger)) out.push({ kind: 'hash', seq, msg: `#${seq} 해시가 맞지 않아요(고친 흔적)` });
  let prev: LedgerEntry | undefined;
  const once = new Map<string, number>();
  const mastered = new Map<string, number>();
  for (const e of s.ledger) {
    const at = Date.parse(e.at);
    if (prev && e.seq !== prev.seq + 1) out.push({ kind: 'gap', seq: e.seq, msg: `#${prev.seq} 다음이 #${e.seq} — 줄이 빠졌어요` });
    if (prev && at < Date.parse(prev.at) - CLOCK_SLACK_MS) out.push({ kind: 'back', seq: e.seq, msg: `#${e.seq} 시각이 앞 줄보다 이르게 적혔어요(시계를 돌렸을 수 있어요)` });
    if (at > now.getTime() + CLOCK_SLACK_MS) out.push({ kind: 'future', seq: e.seq, msg: `#${e.seq} 시각이 지금보다 뒤예요(${e.day})` });
    if (Number.isFinite(at)) {
      const real = dayKey(new Date(at));
      if (e.day !== real && e.day !== addDays(real, -1)) out.push({ kind: 'day', seq: e.seq, msg: `#${e.seq} 날짜(${e.day})와 시각이 맞지 않아요` });
    }
    if (e.type === 'earn') {
      const k = e.reason === 'weekly' ? `${e.profileId}|weekly|${weekKey(e.day)}` : e.reason === 'adventure' || e.reason === 'reviewDone' ? `${e.profileId}|${e.reason}|${e.day}` : '';
      if (k) {
        const n = (once.get(k) ?? 0) + 1;
        once.set(k, n);
        if (n === 2) out.push({ kind: 'dup', seq: e.seq, pid: e.profileId, msg: `#${e.seq} 같은 ${e.reason === 'weekly' ? '주' : '날'}에 «${reasonLabel[e.reason ?? ''] ?? e.reason}»이 두 번` });
      }
      if (e.reason === 'mastered') mastered.set(e.profileId, (mastered.get(e.profileId) ?? 0) + e.coins);
    }
    prev = e;
  }
  for (const [pid, coins] of mastered) {
    const p = s.profiles.find((x) => x.id === pid);
    if (p && coins > COIN.mastered * p.coinedKeys.length)
      out.push({ kind: 'mastered', pid, msg: `${p.name}: 익힘 코인 ${coins}개 > 익힌 열쇠 ${p.coinedKeys.length}개 × ${COIN.mastered}` });
  }
  return out;
}
