// 계측 실험실 — 화면용 숫자 꼴과 작은 공용 상수(계산 모듈 모두가 쓴다).

/** 표준 중력 가속도(m/s²) — 레슨 IN04·IN09 와 같은 값 */
export const G0 = 9.80665;
/** 표준 대기압(kPa) */
export const ATM_KPA = 101.325;

/** 소수 maxFrac 자리까지, 천 단위 쉼표, 음수는 진짜 빼기 부호(−) */
export function f(v: number, maxFrac = 3): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(maxFrac));
  const s = Math.abs(r).toLocaleString('ko-KR', { maximumFractionDigits: maxFrac });
  return r < 0 && Math.abs(r) > 0 ? `−${s}` : s;
}
/** 부호를 늘 붙인다(+0.6 · −0.3) — 오차 표시용 */
export function sf(v: number, maxFrac = 3): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(maxFrac));
  return r > 0 ? `+${f(r, maxFrac)}` : f(r, maxFrac);
}
/** 유효 숫자 n 자리 */
export function g(v: number, n = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-4 && a < 1e7) return f(v, Math.min(Math.max(0, n - 1 - Math.floor(Math.log10(a))), 9));
  const [m, e] = v.toExponential(n - 1).split('e');
  return `${m.replace('-', '−')}×10${String(Number(e)).split('').map((c) => SUP[c] ?? c).join('')}`;
}
const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

export interface Fail { ok: false; errors: string[] }
export const fin = (x: number) => Number.isFinite(x);
export const pos = (x: number) => Number.isFinite(x) && x > 0;
export const nonneg = (x: number) => Number.isFinite(x) && x >= 0;
