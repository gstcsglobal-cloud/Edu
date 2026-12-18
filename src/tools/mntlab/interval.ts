// 교체 주기 비용 곡선(MN10) — 와이블 β·η 와 비용 두 개(계획 교체 Cp, 고장 1회 Cf)로 «1,000 h 당 비용»을 그린다.
// 레슨 본문의 모델 = 최소 수리 주기 교체(고장 나면 그 자리만 고치고, 주기 T 마다 새것으로):
//   C(T) = (Cp + Cf·(T/η)^β) ÷ T,  최적 T⋆ = η·(Cp / ((β − 1)·Cf))^(1/β)  (β > 1 일 때만)
// 전문 카드의 연령 교체(고장 나면 새것, 아니면 T 에 교체)는 수치 적분으로 같이 보인다.
import { f, fx, type Fail } from './fmt';

const PER = 1000; // «1,000 h 당»

/** 최소 수리 모델의 1,000 h 당 비용 */
export const blockRate = (Cp: number, Cf: number, T: number, eta: number, beta: number) => (Cp + Cf * (T / eta) ** beta) / T * PER;
/** 최소 수리 모델의 최적 주기 — β ≤ 1 이면 없음(NaN) */
export const tStar = (Cp: number, Cf: number, eta: number, beta: number) =>
  beta > 1 ? eta * (Cp / ((beta - 1) * Cf)) ** (1 / beta) : NaN;

/** Γ(z) — 란초스 근사(g = 7, 9항), z > 0 에서 상대 오차 ~1e-15 */
export function gamma(z: number): number {
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  z -= 1;
  let x = c[0];
  for (let i = 1; i < 9; i++) x += c[i] / (z + i);
  const t = z + 7.5;
  return Math.sqrt(2 * Math.PI) * t ** (z + 0.5) * Math.exp(-t) * x;
}
/** 평균 수명 MTTF = η·Γ(1 + 1/β) */
export const mttf = (eta: number, beta: number) => eta * gamma(1 + 1 / beta);

/** ∫₀ᵀ R(t) dt — 심프슨(짝수 칸) */
export function integR(T: number, eta: number, beta: number, n = 2000): number {
  const h = T / n;
  let s = 0;
  for (let i = 0; i <= n; i++) {
    const w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2;
    s += w * Math.exp(-(((i * h) / eta) ** beta));
  }
  return (s * h) / 3;
}
/** 연령 교체의 1,000 h 당 비용 */
export function ageRate(Cp: number, Cf: number, T: number, eta: number, beta: number): number {
  const R = Math.exp(-((T / eta) ** beta));
  return (Cp * R + Cf * (1 - R)) / integR(T, eta, beta) * PER;
}
/** 연령 교체 최적(격자 → 황금분할) — 범위 끝에서 최소면 «최적 없음(고장 때만 교체)» */
export function ageOptimum(Cp: number, Cf: number, eta: number, beta: number): { T: number; rate: number } | null {
  const lo = 0.02 * eta, hi = 3 * eta, N = 150;
  let bi = 0, bv = Infinity;
  for (let i = 0; i <= N; i++) {
    const v = ageRate(Cp, Cf, lo + ((hi - lo) * i) / N, eta, beta);
    if (v < bv) { bv = v; bi = i; }
  }
  if (bi === N) return null;
  let a = lo + ((hi - lo) * Math.max(0, bi - 1)) / N, b = lo + ((hi - lo) * Math.min(N, bi + 1)) / N;
  const gr = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < 60; k++) {
    const c = b - gr * (b - a), d = a + gr * (b - a);
    if (ageRate(Cp, Cf, c, eta, beta) < ageRate(Cp, Cf, d, eta, beta)) b = d; else a = c;
  }
  const T = (a + b) / 2;
  return { T, rate: ageRate(Cp, Cf, T, eta, beta) };
}

export interface IntervalIn { Cp: number; Cf: number; eta: number; beta: number; compare: number[] }
export interface IntervalOk {
  ok: true; tStar: number; rateStar: number; runToFail: number; mttf: number;
  age: { T: number; rate: number } | null; rows: { T: number; rate: number; over: number }[];
  steps: string[]; verdict: string;
}

export function interval(p: IntervalIn): IntervalOk | Fail {
  const e: string[] = [];
  if (!(p.Cp > 0)) e.push('계획 교체 비용은 0보다 커야 해요.');
  if (!(p.Cf > 0)) e.push('고장 1회 비용은 0보다 커야 해요.');
  if (!(p.eta > 0)) e.push('η 는 0보다 커야 해요.');
  if (!(p.beta > 0)) e.push('β 는 0보다 커야 해요.');
  if (e.length) return { ok: false, errors: e };
  const { Cp, Cf, eta, beta } = p;
  const T = tStar(Cp, Cf, eta, beta);
  const rs = Number.isFinite(T) ? blockRate(Cp, Cf, T, eta, beta) : NaN;
  const m = mttf(eta, beta);
  const rtf = Cf / m * PER;
  const age = ageOptimum(Cp, Cf, eta, beta);
  const rows = p.compare.filter((t) => t > 0).map((t) => {
    const rate = blockRate(Cp, Cf, t, eta, beta);
    return { T: t, rate, over: Number.isFinite(rs) ? (rate - rs) / rs * 100 : NaN };
  });
  const steps: string[] = [];
  if (Number.isFinite(T)) {
    const ratio = Cp / ((beta - 1) * Cf);
    steps.push(
      `T⋆ = η × (Cp ÷ ((β − 1) × Cf))^(1/β) = ${f(eta)} × (${f(Cp)} ÷ (${f(beta - 1, 3)} × ${f(Cf)}))^(1/${f(beta, 3)}) = ${f(eta)} × ${fx(ratio, 4)}^${fx(1 / beta, 3)} = **${f(T, 0)} h**`,
      `T⋆ 에서 비용 = (${f(Cp)} + ${f(Cf)} × ${fx((T / eta) ** beta, 4)}) ÷ ${f(T, 0)} × 1,000 = **${fx(rs, 1)}**만 원/1,000 h`,
    );
  } else {
    steps.push(`β = ${f(beta, 2)} ≤ 1 → 고장률이 나이와 함께 오르지 않아요. 최소 수리 모델에서 T 를 늘릴수록 비용이 줄어 «최적 주기»가 없어요(정기 교체 무의미).`);
  }
  for (const r of rows) steps.push(`T = ${f(r.T)} h: (${f(Cp)} + ${f(Cf)} × ${fx((r.T / eta) ** beta, 4)}) ÷ ${f(r.T)} × 1,000 = **${fx(r.rate, 1)}**${Number.isFinite(r.over) ? ` (최적보다 ${fx(r.over, 1)} % 비쌈)` : ''}`);
  steps.push(`고장 때만 교체(연령 교체의 끝) = Cf ÷ MTTF = ${f(Cf)} ÷ (${f(eta)} × Γ(1 + 1/${f(beta, 3)}) ≈ ${f(m, 0)} h) × 1,000 ≈ **${fx(rtf, 1)}**만 원/1,000 h`);
  if (age) steps.push(`연령 교체(고장 나면 새것) 최적 ≈ **${f(age.T, 0)} h**, ≈ **${fx(age.rate, 1)}**만 원/1,000 h (수치 적분)`);
  else steps.push('연령 교체: 범위 안에 최저점이 없어요 → 고장 때만 교체가 가장 싸요.');
  const verdict = !Number.isFinite(T)
    ? '정기 교체로 돈을 아낄 수 없어요 — 상태 감시나 고장 시 교체 + 예비품.'
    : rs < rtf * 0.95
      ? `T⋆ ≈ ${f(T, 0)} h 근처 교체가 «고장 때만»보다 ${fx((1 - rs / rtf) * 100, 0)} % 싸요.`
      : '예방 교체의 이득이 작아요(5 % 미만) — 비용비가 작거나 β 가 1에 가까워요.';
  return { ok: true, tStar: T, rateStar: rs, runToFail: rtf, mttf: m, age, rows, steps, verdict };
}
