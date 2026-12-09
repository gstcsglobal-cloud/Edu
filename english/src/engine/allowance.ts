// 용돈 요청 — 아이가 코인을 골라 요청 → 대기(코인 잠김) → 부모가 승인/보류/거절(+메시지).
// 승인되면 장부에 «용돈»(−코인, +원) 한 줄. 주간 지급 상한은 «아이마다»(학년 기본 6학년 4,000원 · 3학년 3,000원, 부모가 아이별로 바꿈).
// 부모 PIN 이 없는 기기에서는 요청서를 만들지 않는다 — 먼저 PIN 을 정한 사람이 «부모»가 되는 길을 막는다.
import type { AppState, AllowanceRequest } from './types';
import { appendLedger, available, auditLedger, balance } from './wallet';
import { clockTrust, observeClock } from './clock';
import { getProfile } from './profile';
import { dayKey, weekKey } from './time';
import { uid } from './rng';

/** 아이별 환율(1코인 = ?원) */
export const rateFor = (s: AppState, pid: string) => getProfile(s, pid)?.wonPerCoin ?? s.settings.wonPerCoin;
export const toWon = (s: AppState, coins: number, pid?: string) => Math.round(coins * (pid ? rateFor(s, pid) : s.settings.wonPerCoin));

/** 학년 기본 주간 지급 상한 */
export const defaultPayoutCap = (grade: number) => (grade >= 5 ? 4000 : 3000);
export function payoutCapFor(s: AppState, pid: string): number {
  const p = getProfile(s, pid);
  return p?.payoutCapWon ?? defaultPayoutCap(p?.grade ?? 3);
}

export class AllowanceError extends Error {
  constructor(public code: 'min' | 'funds' | 'pending' | 'status' | 'weekly-cap' | 'not-found' | 'no-pin' | 'clock', msg: string) {
    super(msg);
  }
}

export const isOpen = (r: AllowanceRequest) => r.status === 'pending' || r.status === 'held';

export function openRequest(s: AppState, pid: string): AllowanceRequest | undefined {
  return s.requests.find((r) => r.profileId === pid && isOpen(r));
}

export function createRequest(s: AppState, pid: string, coins: number, now: Date, id = uid()): { state: AppState; request: AllowanceRequest } {
  if (!s.pin) throw new AllowanceError('no-pin', '부모님이 먼저 PIN 을 정해야 요청할 수 있어요');
  if (!Number.isInteger(coins) || coins < s.settings.minRequestCoins) throw new AllowanceError('min', `${s.settings.minRequestCoins}코인 이상부터 요청할 수 있어요`);
  if (openRequest(s, pid)) throw new AllowanceError('pending', '이미 기다리는 요청이 있어요');
  if (coins > available(s, pid)) throw new AllowanceError('funds', '코인이 모자라요');
  const rate = rateFor(s, pid);
  const request: AllowanceRequest = { id, profileId: pid, coins, won: Math.round(coins * rate), rate, createdAt: now.toISOString(), status: 'pending' };
  return { state: observeClock({ ...s, requests: [...s.requests, request] }, now), request };
}

/** 아이가 기다리는 요청을 거둔다(코인 잠금 풀림) */
export function cancelRequest(s: AppState, requestId: string, now: Date): AppState {
  const r = s.requests.find((x) => x.id === requestId);
  if (!r) throw new AllowanceError('not-found', '요청을 찾을 수 없어요');
  if (!isOpen(r)) throw new AllowanceError('status', '이미 처리한 요청이에요');
  return { ...s, requests: s.requests.map((x) => (x.id === requestId ? { ...x, status: 'cancelled', decidedAt: now.toISOString(), seen: true } : x)) };
}

/** 이번 주(월요일 시작)에 이미 준 금액 — pid 를 주면 그 아이 몫만 */
export function paidThisWeek(s: AppState, now: Date, pid?: string): number {
  const wk = weekKey(dayKey(now));
  return s.ledger.filter((e) => e.type === 'payout' && weekKey(e.day) === wk && (!pid || e.profileId === pid)).reduce((a, e) => a + (e.won ?? 0), 0);
}
/** 이번 주 이 아이에게 더 줄 수 있는 원 */
export const payoutRoom = (s: AppState, pid: string, now: Date) => Math.max(0, payoutCapFor(s, pid) - paidThisWeek(s, now, pid));

export type Decision = 'approve' | 'hold' | 'reject';
export type DecideOpts = {
  /** 일부만 승인(나머지 코인은 아이에게 돌아간다) */
  coins?: number;
  /** 요청 당시 환율 대신 지금 환율로 */
  reprice?: boolean;
};

export function decide(s: AppState, requestId: string, decision: Decision, message: string, now: Date, opts: DecideOpts = {}): AppState {
  const r = s.requests.find((x) => x.id === requestId);
  if (!r) throw new AllowanceError('not-found', '요청을 찾을 수 없어요');
  if (!isOpen(r)) throw new AllowanceError('status', '이미 처리한 요청이에요');
  const msg = message.trim().slice(0, 120) || undefined;
  const upd = (patch: Partial<AllowanceRequest>): AppState => ({
    ...s,
    requests: s.requests.map((x) => (x.id === requestId ? { ...x, ...patch, decidedAt: now.toISOString(), message: msg, seen: false } : x))
  });
  if (decision === 'hold') return upd({ status: 'held' });
  if (decision === 'reject') return upd({ status: 'rejected' });
  const trust = clockTrust(s, now);
  if (!trust.ok) throw new AllowanceError('clock', '기기 시계가 이상해요 — «설정 → 시계 재설정» 뒤에 승인해 주세요');
  const coins = opts.coins ?? r.coins;
  if (!Number.isInteger(coins) || coins <= 0 || coins > r.coins) throw new AllowanceError('min', `1–${r.coins}코인 사이로 승인해요`);
  if (coins > balance(s, r.profileId)) throw new AllowanceError('funds', '잔액이 모자라요');
  const rate = opts.reprice ? rateFor(s, r.profileId) : r.rate ?? r.won / r.coins;
  const won = Math.round(coins * rate);
  if (paidThisWeek(s, now, r.profileId) + won > payoutCapFor(s, r.profileId))
    throw new AllowanceError('weekly-cap', `이번 주 지급 상한(${payoutCapFor(s, r.profileId).toLocaleString()}원)을 넘어요 — 일부만 주거나 «다음 주로» 보류해요`);
  const next = upd({ status: 'approved', paidCoins: coins, paidWon: won, deviceDay: dayKey(now) });
  return observeClock(appendLedger(next, {
    at: now.toISOString(), day: dayKey(now), profileId: r.profileId, type: 'payout', coins: -coins, won, requestId: r.id, note: msg ?? (coins < r.coins ? `${r.coins}코인 중 ${coins}코인` : undefined)
  }), now);
}

/** 공유하기(카카오톡 등)로 보낼 요청서 글 — 장부 끝 번호·해시 앞 6자와 PIN 설정일을 붙여 부모가 «받은 코드 확인»으로 대조한다 */
export function requestText(s: AppState, r: AllowanceRequest, name: string): string {
  const last = s.ledger[s.ledger.length - 1];
  const issues = auditLedger(s, new Date()).length;
  return [
    `🪙 영어 모험 용돈 요청`,
    `${name}: ${r.coins}코인 → ${r.won.toLocaleString()}원`,
    `(${new Date(r.createdAt).toLocaleDateString('ko-KR')} · 환율 1코인 = ${r.rate}원)`,
    `장부 #${last?.seq ?? 0} · ${(last?.h ?? '000000').slice(0, 6)}${issues ? ` · 장부 이상 ${issues}건` : ''}`,
    `PIN 설정일 ${s.pin?.setAt ? new Date(s.pin.setAt).toLocaleDateString('ko-KR') : '없음'}`,
    `앱의 «부모 모드»에서 승인해 주세요!`
  ].join('\n');
}

/** 부모 «받은 코드 확인» — 요청서에 적힌 «#번호 · 해시6» 가 이 기기 장부와 맞나 */
export function checkReceipt(s: AppState, text: string): 'ok' | 'mismatch' | 'unknown' {
  const m = /#(\d+)\s*·\s*([0-9a-f]{6})/i.exec(text);
  if (!m) return 'unknown';
  const e = s.ledger.find((x) => x.seq === Number(m[1]));
  if (!e) return 'mismatch';
  return (e.h ?? '').slice(0, 6) === m[2].toLowerCase() ? 'ok' : 'mismatch';
}
