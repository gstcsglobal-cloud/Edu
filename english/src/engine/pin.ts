// 부모 PIN — 기기 안에 PBKDF2-SHA256(솔트, 10만 번) 결과만 남긴다(PIN 글자 자체는 저장하지 않는다).
// 옛 기록(SHA-256 한 번)도 열 수 있고, 열리면 화면 쪽에서 새 방식으로 바꿔 저장한다.
// 무차별 대입: 실패 수를 저장(pinGuard)하고 5번마다 30초 → 2분 → 10분 → 1시간 잠근다. 잊었을 때는 처음에 한 번 보여 준 복구 코드로.
import type { AppState, PinGuard, PinRecord } from './types';
import { appendLedger } from './wallet';
import { dayKey } from './time';

const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');

export const PIN_RE = /^\d{4,6}$/;
export const PBKDF2_ITER = 100_000;
export const RECOVERY_ITER = 20_000;

export function makeSalt(): string {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return hex(a.buffer);
}

/** 옛 방식(v1): SHA-256(eq|솔트|PIN) */
export async function hashPinLegacy(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`eq|${salt}|${pin}`);
  return hex(await crypto.subtle.digest('SHA-256', data));
}

export async function pbkdf2(secret: string, salt: string, iter: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(`eq|${salt}`), iterations: iter }, key, 256);
  return hex(bits);
}

export async function makePinRecord(pin: string, opts: { salt?: string; iter?: number; now?: Date } = {}): Promise<PinRecord> {
  if (!PIN_RE.test(pin)) throw new Error('PIN 은 숫자 4–6자리');
  const salt = opts.salt ?? makeSalt();
  const iter = opts.iter ?? PBKDF2_ITER;
  return { salt, hash: await pbkdf2(pin, salt, iter), algo: 'pbkdf2', iter, setAt: (opts.now ?? new Date()).toISOString() };
}

/** 길이가 같은 두 글자를 끝까지 비교(일찍 끝나지 않게) */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function verifyPin(pin: string, rec: Pick<PinRecord, 'salt' | 'hash' | 'algo' | 'iter'> | undefined): Promise<boolean> {
  if (!rec || !PIN_RE.test(pin)) return false;
  const h = rec.algo === 'pbkdf2' ? await pbkdf2(pin, rec.salt, rec.iter ?? PBKDF2_ITER) : await hashPinLegacy(pin, rec.salt);
  return same(h, rec.hash);
}

/** 옛 SHA-256 기록인가(열리면 새 방식으로 바꿔 저장) */
export const isLegacyPin = (rec: PinRecord | undefined) => !!rec && rec.algo !== 'pbkdf2';

/** PIN 정하기·바꾸기·복구 — 장부에 코인 0 인 기록 한 줄(언제 바뀌었는지 부모가 볼 수 있게). upgrade(옛 해시 → PBKDF2)는 기록 없이. */
export function setPin(s: AppState, rec: PinRecord, now: Date, kind: 'set' | 'change' | 'recover' | 'upgrade'): AppState {
  const recovery = rec.recovery ?? s.pin?.recovery;
  const setAt = kind === 'upgrade' ? s.pin?.setAt ?? rec.setAt : rec.setAt ?? now.toISOString();
  const t: AppState = { ...s, pin: { ...rec, setAt, recovery }, pinGuard: kind === 'upgrade' ? s.pinGuard : guardOk(s.pinGuard ?? freshGuard()) };
  if (kind === 'upgrade') return t;
  const note = { set: 'PIN 설정', change: 'PIN 변경', recover: 'PIN 복구(복구 코드)' }[kind];
  return appendLedger(t, { at: now.toISOString(), day: dayKey(now), profileId: '', type: 'audit', coins: 0, note });
}

// ── 실패 횟수 잠금 ──
export const GUARD_STEP = 5;
export const GUARD_WAITS = [30_000, 120_000, 600_000, 3_600_000];
export const freshGuard = (): PinGuard => ({ fails: 0, until: 0, total: 0, sinceOk: 0 });
export const guardLocked = (g: PinGuard, nowMs: number) => nowMs < g.until;
export const guardWaitMs = (g: PinGuard, nowMs: number) => Math.max(0, g.until - nowMs);

export function guardFail(g: PinGuard, nowMs: number): PinGuard {
  const fails = g.fails + 1;
  const n: PinGuard = { ...g, fails, total: g.total + 1, sinceOk: g.sinceOk + 1 };
  if (fails % GUARD_STEP === 0) n.until = nowMs + GUARD_WAITS[Math.min(GUARD_WAITS.length - 1, fails / GUARD_STEP - 1)];
  return n;
}
/** 맞혔다 — 잠금 단계를 처음으로(전체 실패 수는 남긴다). sinceOk 는 화면이 «지난번 이후 실패 N회»를 보여 준 뒤 0 으로. */
export const guardOk = (g: PinGuard): PinGuard => ({ ...g, fails: 0, until: 0, sinceOk: 0 });

// ── 복구 코드 — 헷갈리는 글자(0/O, 1/I/L)를 뺀 12자, 4자씩 ──
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function makeRecoveryCode(): string {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  const s = Array.from(a, (b) => ALPHA[b % ALPHA.length]).join('');
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}
const normCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
export type RecoveryRecord = { salt: string; hash: string; iter?: number };
export async function makeRecoveryRecord(code: string, iter = RECOVERY_ITER): Promise<RecoveryRecord> {
  const salt = makeSalt();
  return { salt, hash: await pbkdf2(normCode(code), salt, iter), iter };
}
export async function verifyRecovery(code: string, rec: RecoveryRecord | undefined): Promise<boolean> {
  if (!rec) return false;
  return same(await pbkdf2(normCode(code), rec.salt, rec.iter ?? RECOVERY_ITER), rec.hash);
}
