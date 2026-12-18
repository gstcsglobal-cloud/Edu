// 기계 계산기 묶음의 숫자 글자 — 레슨과 같은 모양(천 단위 쉼표 · 유니코드 빼기 «−»)으로 찍는다.
// 레슨 검사(checks/*.test.ts)의 n() 과 같은 규칙이라, 도구 결과를 레슨 글자와 그대로 견줄 수 있다.

/** 소수 d 자리 고정. 반올림하면 0 이 되는 음수는 «−0» 대신 «0». */
export function n(v: number, d = 0): string {
  if (!Number.isFinite(v)) return '—';
  const r = Math.abs(v) < 0.5 * 10 ** -d ? 0 : v;
  return r.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
}

/** 유효 숫자 s 자리(끝의 0 은 떼고). 아주 크거나 작으면 × 10ⁿ 꼴. */
export function g(v: number, s = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e7 || a < 1e-3) return sci(v, s - 1);
  const p = Number(v.toPrecision(s));
  return p.toLocaleString('en-US', { maximumFractionDigits: 10 }).replace('-', '−');
}

const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
/** 3.183 × 10⁻⁴ 꼴(가수 소수 d 자리) */
export function sci(v: number, d = 3): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  let e = Math.floor(Math.log10(Math.abs(v)));
  let m = v / 10 ** e;
  if (Math.abs(Number(m.toFixed(d))) >= 10) { e += 1; m = v / 10 ** e; }
  const es = String(e).split('').map((c) => SUP[c] ?? c).join('');
  return `${m.toFixed(d).replace('-', '−')} × 10${es}`;
}

/** 괄호 안에 넣을 값: 음수면 (−30) */
export const par = (v: number, d = 0) => (v < 0 ? `(${n(v, d)})` : n(v, d));

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const G0 = 9.80665; // m/s², 표준 중력 가속도(약속값)
