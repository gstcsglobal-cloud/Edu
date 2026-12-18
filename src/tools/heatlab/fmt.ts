// 열 계산기 묶음 공용 — 화면용 숫자 모양과 실패 꼴. 계산 모듈 여럿이 같이 쓴다.

/** 소수 maxFrac 자리까지, 천 단위 쉼표, 음수는 진짜 빼기 부호 */
export function f(v: number, maxFrac = 3): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(maxFrac));
  const s = Math.abs(r).toLocaleString('ko-KR', { maximumFractionDigits: maxFrac });
  return r < 0 ? `−${s}` : s;
}
const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = (n: number) => String(n).split('').map((c) => SUP[c] ?? c).join('');
/** 유효 숫자 n 자리(아주 크거나 작은 값은 ×10ⁿ) */
export function g(v: number, n = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e7) {
    const d = Math.max(0, n - 1 - Math.floor(Math.log10(a)));
    return f(v, Math.min(d, 9));
  }
  const [m, e] = v.toExponential(n - 1).split('e');
  return `${m.replace('-', '−')}×10${sup(Number(e))}`;
}

export interface Fail { ok: false; errors: string[] }
export const fin = (x: number) => Number.isFinite(x);
export const pos = (x: number) => Number.isFinite(x) && x > 0;
export const K0 = 273.15;
export const K = (c: number) => c + K0;

/** f(x) = 0 의 근을 [lo, hi] 이분법으로(부호가 바뀌는 구간이어야 한다) */
export function bisect(fn: (x: number) => number, lo: number, hi: number): number {
  let flo = fn(lo);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, fm = fn(mid);
    if ((fm < 0) === (flo < 0)) { lo = mid; flo = fm; } else hi = mid;
  }
  return (lo + hi) / 2;
}
