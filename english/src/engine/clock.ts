// 기기 시계 — 코인·지급 상한·밤 잠금이 모두 기기 날짜를 믿는다. 아이가 시계를 돌려 «새 날»을 만들 수 있으니
// 지금까지 본 가장 늦은 시각(maxAt)보다 10분 넘게 «뒤로» 가면 믿지 않는다(코인 0 · 별은 준다).
// 앞으로 돌렸다 돌아와도 그 늦은 시각이 지날 때까지 믿지 않는다(스스로 잠긴다). 온라인이면 서버 Date 와 2시간 넘게 다를 때도.
// 부모 «시계 재설정»만 기준을 지금으로 되돌리고, 장부에 기록 한 줄을 남긴다.
import type { AppState, ClockAnomaly } from './types';
import { appendLedger } from './wallet';
import { dayKey } from './time';

export const CLOCK_SLACK_MS = 10 * 60 * 1000;
export const SERVER_GAP_MS = 2 * 60 * 60 * 1000;
const MAX_ANOMALIES = 50;

const ms = (iso: string | undefined) => (iso ? Date.parse(iso) : NaN);

export type Trust = { ok: boolean; reason?: ClockAnomaly['kind'] };

export function clockTrust(s: AppState, now: Date): Trust {
  const max = ms(s.clock?.maxAt);
  if (Number.isFinite(max) && now.getTime() < max - CLOCK_SLACK_MS) return { ok: false, reason: 'back' };
  const sv = s.clock?.server;
  if (sv && Math.abs(sv.gapMs) > SERVER_GAP_MS) return { ok: false, reason: 'server' };
  return { ok: true };
}

/** 본 시각을 기억한다(더 늦을 때만) — 상태를 바꾸는 모든 길에서 부른다 */
export function observeClock(s: AppState, now: Date): AppState {
  const max = ms(s.clock?.maxAt);
  if (Number.isFinite(max) && now.getTime() <= max) return s;
  return { ...s, clock: { ...s.clock, maxAt: now.toISOString() } };
}

/** 믿지 못한 순간을 남긴다(같은 날·같은 종류는 한 번) */
export function noteAnomaly(s: AppState, now: Date, kind: ClockAnomaly['kind']): AppState {
  const list = s.clock.anomalies;
  const last = list[list.length - 1];
  if (last && last.kind === kind && last.at.slice(0, 10) === now.toISOString().slice(0, 10)) return s;
  const a: ClockAnomaly = { at: now.toISOString(), maxAt: s.clock.maxAt, kind };
  return { ...s, clock: { ...s.clock, anomalies: [...list, a].slice(-MAX_ANOMALIES) } };
}

/** 온라인일 때 서버 Date 머리글과 대조한 결과를 남긴다 */
export function setServerTime(s: AppState, server: Date, now: Date): AppState {
  const gapMs = now.getTime() - server.getTime();
  let t: AppState = { ...s, clock: { ...s.clock, server: { at: now.toISOString(), gapMs } } };
  if (Math.abs(gapMs) > SERVER_GAP_MS) t = noteAnomaly(t, now, 'server');
  return t;
}

/** 부모 «시계 재설정» — 기준을 지금으로, 장부에 기록 */
export function resetClock(s: AppState, now: Date): AppState {
  const was = s.clock.maxAt;
  const t: AppState = { ...s, clock: { ...s.clock, maxAt: now.toISOString(), server: undefined } };
  return appendLedger(t, { at: now.toISOString(), day: dayKey(now), profileId: '', type: 'audit', coins: 0, note: `시계 재설정(기준 ${was ? new Date(was).toLocaleString('ko-KR') : '-'} → 지금)` });
}
