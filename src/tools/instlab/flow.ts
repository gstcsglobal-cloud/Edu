// IN07 차압식 유량 — 오리피스 Q = C·A·√(2ΔP/ρ), 개평 연산, 낮은 유량의 오차, 로타미터 압력 보정.
import { ATM_KPA, f, fin, pos, type Fail } from './fmt';

export interface OrificeOk { ok: true; beta: number; area: number; v: number; q: number; qh: number; steps: string[] }

/** 오리피스 유량(액체·비압축) — D·d 는 mm, ΔP 는 Pa, ρ 는 kg/m³ */
export function orificeFlow(Dmm: number, dmm: number, C: number, rho: number, dpPa: number): OrificeOk | Fail {
  const errors: string[] = [];
  if (!pos(Dmm) || !pos(dmm)) errors.push('관 지름과 구멍 지름은 0 보다 커야 해요.');
  else if (dmm >= Dmm) errors.push('구멍 지름은 관 지름보다 작아야 해요.');
  if (!pos(C)) errors.push('유출 계수는 0 보다 커야 해요.');
  if (!pos(rho)) errors.push('밀도는 0 보다 커야 해요.');
  if (!(fin(dpPa) && dpPa >= 0)) errors.push('차압은 0 이상이어야 해요.');
  if (errors.length) return { ok: false, errors };
  const beta = dmm / Dmm;
  const d = dmm / 1000;
  const area = (Math.PI / 4) * d * d;
  const v = Math.sqrt((2 * dpPa) / rho);
  const q = C * area * v;
  const qh = q * 3600;
  const steps = [
    `β = ${f(dmm, 2)} ÷ ${f(Dmm, 2)} = ${f(beta, 3)}`,
    `A = π ÷ 4 × ${f(d, 4)}² = ${(area * 1e3).toFixed(4)}×10⁻³ m²`,
    `√(2 × ${f(dpPa, 1)} ÷ ${f(rho, 1)}) = √${f((2 * dpPa) / rho, 2)} = ${f(v, 3)} m/s`,
    `Q = ${f(C, 3)} × ${(area * 1e3).toFixed(4)}×10⁻³ × ${f(v, 3)} = ${(q * 1e3).toFixed(3)}×10⁻³ m³/s × 3,600 = ${f(qh, 2)} m³/h`,
  ];
  return { ok: true, beta, area, v, q, qh, steps };
}

/** 같은 오리피스에서 다른 유량의 차압: ΔP₂ = ΔP₁ × (Q₂/Q₁)² */
export const dpForFlow = (dp1: number, q1: number, q2: number) => dp1 * (q2 / q1) ** 2;
/** 다른 차압의 유량: Q₂ = Q₁ × √(ΔP₂/ΔP₁) */
export const flowForDp = (q1: number, dp1: number, dp2: number) => q1 * Math.sqrt(dp2 / dp1);

/** 개평 연산 없는 출력 mA → 유량 % (차압 % 의 제곱근) */
export const flowPctFromMa = (mA: number) => Math.sqrt(Math.max(0, (mA - 4) / 16)) * 100;
/** 유량 % → 차압 전송기 출력 mA */
export const maFromFlowPct = (p: number) => 4 + 16 * (p / 100) ** 2;

/**
 * 차압 전송기 오차 ±e % 스팬이 유량 p % 에서 만드는 유량 오차(읽음값 %) — 1차 어림(√ 로 반)
 * 차압 몫 = e ÷ (p/100)² % → 유량 ≈ 그 절반
 */
export const flowErrPct = (spanErrPct: number, flowPct: number) => (spanErrPct / (flowPct / 100) ** 2) / 2;

export interface RotaOk { ok: true; factor: number; qStd: number; under: number; steps: string[] }
/** 로타미터 — 교정 압력과 다른 압력에서 표준상태 유량 = 눈금 × √(P실제/P교정)(절대압, 온도 같을 때) */
export function rotameter(scale: number, pGaugeCalKPa: number, pGaugeActKPa: number, atm = ATM_KPA): RotaOk | Fail {
  const pc = pGaugeCalKPa + atm, pa = pGaugeActKPa + atm;
  if (!pos(scale) || !pos(pc) || !pos(pa)) return { ok: false, errors: ['눈금은 0 보다 크게, 압력은 절대압이 0 보다 크게 넣어 주세요.'] };
  const factor = Math.sqrt(pa / pc);
  const qStd = scale * factor;
  const under = (1 - scale / qStd) * 100;
  const steps = [
    `절대압: 교정 ${f(pGaugeCalKPa, 3)} + ${f(atm, 3)} = ${f(pc, 3)} kPa · 실제 ${f(pGaugeActKPa, 3)} + ${f(atm, 3)} = ${f(pa, 3)} kPa`,
    `보정 = √(${f(pa, 3)} ÷ ${f(pc, 3)}) = ${f(factor, 3)}`,
    `표준 유량 ≈ ${f(scale, 2)} × ${f(factor, 3)} = ${f(qStd, 1)}`,
    under > 0 ? `눈금이 실제(표준)보다 약 ${f(under, 0)} % 적게 보여 줌` : `눈금이 실제(표준)보다 약 ${f(-under, 0)} % 많게 보여 줌`,
  ];
  return { ok: true, factor, qStd, under, steps };
}
