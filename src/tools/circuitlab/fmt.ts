// 회로 실험실 공용 숫자 글자 — 화면·풀이 문장이 같은 모양으로 쓰도록 한 곳에.

/** 소수 d 자리까지(끝 0 은 지움), 천 단위 쉼표, 음수는 진짜 빼기 부호 */
export function f(v: number, d = 3): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(d));
  const s = Math.abs(r).toLocaleString('ko-KR', { maximumFractionDigits: d });
  return r < 0 ? `−${s}` : s;
}
/** 소수 d 자리 고정(끝 0 도 남김) — 계기 표시처럼 */
export function fx(v: number, d: number): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(d));
  const s = Math.abs(r).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
  return r < 0 && r !== 0 ? `−${s}` : s;
}
const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = (n: number) => String(n).split('').map((c) => SUP[c] ?? c).join('');
/** 3.12×10¹⁸ 꼴(가수 d 자리) */
export function sci(v: number, d = 2): string {
  if (!Number.isFinite(v) || v === 0) return f(v);
  let e = Math.floor(Math.log10(Math.abs(v)));
  let m = v / 10 ** e;
  if (Number(Math.abs(m).toFixed(d)) >= 10) { m /= 10; e += 1; }
  return `${m.toFixed(d).replace('-', '−')}×10${sup(e)}`;
}
/** 유효 숫자 n 자리 */
export function g(v: number, n = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e7) return f(v, Math.min(9, Math.max(0, n - 1 - Math.floor(Math.log10(a)))));
  return sci(v, n - 1);
}
/** 전류를 읽기 쉬운 단위로 */
export const amp = (I: number) => (Math.abs(I) < 1 ? `${g(I * 1000, 3)} mA` : `${g(I, 4)} A`);
/** 저항을 읽기 쉬운 단위로 */
export const ohm = (R: number) => (R >= 1e6 ? `${g(R / 1e6, 4)} MΩ` : R >= 1e3 ? `${g(R / 1e3, 4)} kΩ` : `${g(R, 4)} Ω`);
