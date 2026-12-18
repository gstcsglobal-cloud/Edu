// 신뢰성 지표(MN02) — 대수·기간·고장·수리 시간 → MTBF·MTTR·가용도, 직렬·병렬, 이중화의 공통 원인.
// 일정 고장률(지수 분포) 가정은 R(t)·λ 에만 쓴다 — MTBF·MTTR·A 자체는 «합 ÷ 건수» 정의라 분포와 무관하다.
import { f, fx, type Fail } from './fmt';

export interface RelIn {
  units: number;      // 설비 대수
  hours: number;      // 대당 관찰 기간 (h) — 1년 = 8,760
  failures: number;   // 기간 중 고장(BM) 건수
  repair: number;     // 수리(정지) 시간 합 (h)
  basis: 'calendar' | 'operating'; // 분모: 달력 시간 / 운전 시간(달력 − 정지)
  t: number;          // R(t) 를 볼 시간 (h)
}
export interface RelOk {
  ok: true; T: number; up: number; mtbf: number; mttr: number; A: number; lambda: number;
  perUnitYear: number; R: number; downPerUnitYear: number; steps: string[];
}

export function reliability(p: RelIn): RelOk | Fail {
  const e: string[] = [];
  if (!(p.units >= 1)) e.push('대수는 1 이상이어야 해요.');
  if (!(p.hours > 0)) e.push('기간은 0보다 커야 해요.');
  if (!(p.failures >= 1)) e.push('고장이 1건 이상이어야 MTBF 를 나눌 수 있어요(0건이면 «아직 모른다»).');
  if (!(p.repair >= 0)) e.push('수리 시간 합은 0 이상이어야 해요.');
  if (!(p.t >= 0)) e.push('R(t) 의 시간은 0 이상이어야 해요.');
  const T = p.units * p.hours;
  if (e.length === 0 && p.repair >= T) e.push('수리 시간 합이 전체 시간보다 커요.');
  if (e.length) return { ok: false, errors: e };
  const up = p.basis === 'operating' ? T - p.repair : T;
  const mtbf = up / p.failures;
  const mttr = p.repair / p.failures;
  const A = mtbf / (mtbf + mttr);
  const lambda = 1 / mtbf;
  const years = p.hours / 8760;
  const perUnitYear = p.failures / (p.units * years);
  const R = Math.exp(-p.t / mtbf);
  const steps = [
    `전체 시간 = ${f(p.units)}대 × ${f(p.hours)} h = **${f(T)} 대·h**`,
    p.basis === 'operating'
      ? `운전 시간 = ${f(T)} − 정지 ${f(p.repair)} = ${f(up)} h → MTBF = ${f(up)} ÷ ${f(p.failures)} = **${f(mtbf, 1)} h**`
      : `MTBF = ${f(T)} ÷ ${f(p.failures)}건 = **${f(mtbf, 1)} h**`,
    `MTTR = ${f(p.repair)} h ÷ ${f(p.failures)}건 = **${f(mttr, 2)} h**`,
    `A = MTBF ÷ (MTBF + MTTR) = ${f(mtbf, 1)} ÷ ${f(mtbf + mttr, 1)} = **${fx(A, 5)}** (${fx(A * 100, 2)} %)`,
    `대당 고장 = ${f(p.failures)} ÷ (${f(p.units)}대 × ${f(years, 3)}년) = **${f(perUnitYear, 2)} 회/대·년**`,
    `λ = 1 ÷ MTBF = ${f(lambda, 6)} 회/h (일정 고장률 가정)`,
    `R(${f(p.t)} h) = e^(−${f(p.t)} ÷ ${f(mtbf, 1)}) = e^(−${f(p.t / mtbf, 3)}) = **${fx(R, 3)}**`,
  ];
  return { ok: true, T, up, mtbf, mttr, A, lambda, perUnitYear, R, downPerUnitYear: perUnitYear * mttr, steps };
}

/** 직렬(모두 살아야) R = ΠRᵢ · 병렬(하나만 살면) R = 1 − Π(1 − Rᵢ) */
export function system(rs: number[], kind: 'series' | 'parallel'): { ok: true; R: number; steps: string[] } | Fail {
  if (rs.length === 0) return { ok: false, errors: ['신뢰도를 하나 이상 넣어요.'] };
  if (rs.some((r) => !(r >= 0 && r <= 1))) return { ok: false, errors: ['신뢰도는 0 ~ 1 사이 값이에요(예: 0.95).'] };
  if (kind === 'series') {
    const R = rs.reduce((a, b) => a * b, 1);
    return { ok: true, R, steps: [`직렬 R = ${rs.map((r) => f(r, 4)).join(' × ')} = **${fx(R, 3)}**`, `가장 약한 것(${f(Math.min(...rs), 4)})보다도 낮아요.`] };
  }
  const q = rs.reduce((a, r) => a * (1 - r), 1);
  const R = 1 - q;
  return { ok: true, R, steps: [`모두 고장 날 확률 = ${rs.map((r) => f(1 - r, 4)).join(' × ')} = ${f(q, 8)}`, `병렬 R = 1 − ${f(q, 8)} = **${f(R, 5)}**`] };
}

/** 직렬 부품 MTBF → 일정 고장률이면 λ 를 더한다 */
export function seriesMtbf(ms: number[]): { ok: true; lambda: number; mtbf: number; steps: string[] } | Fail {
  if (ms.length === 0 || ms.some((m) => !(m > 0))) return { ok: false, errors: ['MTBF 는 0보다 큰 값이어야 해요.'] };
  const lambda = ms.reduce((a, m) => a + 1 / m, 0);
  const mtbf = 1 / lambda;
  return { ok: true, lambda, mtbf, steps: [`λ 합 = ${ms.map((m) => `1/${f(m)}`).join(' + ')} = ${f(lambda, 6)} /h`, `MTBF = 1 ÷ ${f(lambda, 6)} = **${f(mtbf, 0)} h** (MTBF 끼리 더하거나 평균 내지 않아요)`] };
}

/** 같은 두 대 이중화, 한 대 고장 확률 q, 공통 원인 몫 β: 시스템 고장 ≈ ((1−β)q)² + βq */
export function redundancy(q: number, beta: number): { ok: true; indep: number; sys: number; ratio: number; steps: string[] } | Fail {
  if (!(q > 0 && q < 1)) return { ok: false, errors: ['한 대 고장 확률은 0과 1 사이예요(예: 0.01).'] };
  if (!(beta >= 0 && beta <= 1)) return { ok: false, errors: ['β 는 0 ~ 1 사이예요(예: 0.1).'] };
  const indep = q * q;
  const sys = ((1 - beta) * q) ** 2 + beta * q;
  return {
    ok: true, indep, sys, ratio: sys / indep,
    steps: [
      `독립이라면 = ${f(q, 4)}² = ${f(indep, 6)}`,
      `공통 원인 = ((1 − ${f(beta, 3)}) × ${f(q, 4)})² + ${f(beta, 3)} × ${f(q, 4)} = ${f(((1 - beta) * q) ** 2, 6)} + ${f(beta * q, 6)} = **${f(sys, 6)}**`,
      `독립 가정보다 약 ${f(sys / indep, 1)}배, 한 대(${f(q, 4)})보다는 약 ${f(q / sys, 1)}배 좋아요.`,
    ],
  };
}
