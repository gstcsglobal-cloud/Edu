// 보전 실험실 공용 — 화면용 숫자 모양·실패 꼴·씨앗 있는 난수(퀴즈가 다시 열어도 같은 문제를 만들 수 있게).

/** 소수 maxFrac 자리까지, 천 단위 쉼표, 음수는 진짜 빼기 부호 */
export function f(v: number, maxFrac = 3): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(maxFrac));
  const s = Math.abs(r).toLocaleString('ko-KR', { maximumFractionDigits: maxFrac });
  return r < 0 ? `−${s}` : s;
}
/** 소수 d 자리 고정(끝 0 유지) + 천 단위 쉼표 — 레슨 글과 같은 모양(35.0 %) */
export function fx(v: number, d: number): string {
  if (!Number.isFinite(v)) return '—';
  const s = Math.abs(v).toFixed(d);
  const [i, fr] = s.split('.');
  const out = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (fr ? '.' + fr : '');
  return v < 0 && Number(s) !== 0 ? `−${out}` : out;
}
/** 유효 숫자 n 자리 */
export function g(v: number, n = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-4 && a < 1e9) {
    const d = Math.max(0, n - 1 - Math.floor(Math.log10(a)));
    return f(v, Math.min(d, 9));
  }
  const [m, e] = v.toExponential(n - 1).split('e');
  return `${m.replace('-', '−')}×10^${Number(e)}`;
}

export interface Fail { ok: false; errors: string[] }
export const fin = (x: number) => Number.isFinite(x);
export const pos = (x: number) => Number.isFinite(x) && x > 0;

/** mulberry32 — 작고 빠른 씨앗 난수. 같은 씨앗이면 같은 수열(검사가 문제를 다시 만든다). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 피셔–예이츠 섞기(새 배열) */
export function shuffle<T>(arr: readonly T[], r: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const newSeed = () => Math.floor(Math.random() * 2 ** 31);
