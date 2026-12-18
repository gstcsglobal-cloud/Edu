// 퀜치(물 분사 급랭) — TH21 장부 그대로: 배기가 잃는 열 = 물이 받는 열(데우기 + 증발 + 수증기 데우기).
// 물 쪽 값은 TH04·TH09·TH21 과 같은 글자: 물 c 4.18, 잠열 2,257 kJ/kg(100 °C 에서 증발로 본다), 수증기 c_p 2.0.
import { bisect, f, g, K, K0, pos, fin, type Fail } from './fmt';
import { psat } from './steam';

export const CW = 4.18, HFG = 2257, CPV = 2.0, M_W = 18.015;

export interface QuenchIn {
  /** 배기 질량 유량 [kg/s] */ mg: number;
  /** 배기 평균 비열 [kJ/(kg·K)] (TH21 1.15) */ cpg: number;
  /** 배기 평균 몰질량 [g/mol] (공기 28.96 로 어림) */ Mg: number;
  Tin: number;
  /** 물 온도 [°C] */ Tw: number;
  /** 전체 압력 [kPa] */ P: number;
}
/** 물 1 kg 이 Tw → T(수증기)까지 받는 열 [kJ/kg] */
export const waterTakes = (Tw: number, T: number) => CW * (100 - Tw) + HFG + CPV * (T - 100);

function check(p: QuenchIn): string[] {
  const e: string[] = [];
  if (!pos(p.mg)) e.push('배기 유량을 0보다 크게 넣어 주세요.');
  if (!pos(p.cpg)) e.push('배기 비열을 넣어 주세요.');
  if (!pos(p.Mg)) e.push('배기 몰질량을 넣어 주세요.');
  if (!fin(p.Tin) || p.Tin <= 100) e.push('배기 입구 온도는 100 °C 보다 높게 넣어 주세요.');
  if (!fin(p.Tw) || p.Tw < 0 || p.Tw >= 100) e.push('물 온도는 0 ~ 100 °C 사이로 넣어 주세요.');
  if (!pos(p.P)) e.push('전체 압력을 넣어 주세요.');
  return e;
}

/** 출구 기체 속 수증기 몰분율·분압·이슬점 */
function vapour(p: QuenchIn, mw: number) {
  const nw = mw / M_W, ng = p.mg / p.Mg; // kmol/s
  const y = nw / (nw + ng), pv = y * p.P;
  const Td = pv < psat(K0) ? NaN : bisect((T) => psat(T) - pv, K0 + 0.01, 640) - K0;
  return { nw, ng, y, pv, Td };
}

export interface NeedOk {
  ok: true; Q: number; qw: number; mw: number; kgh: number; lpm: number; y: number; pv: number; Td: number;
  sensOnly: number; airKg: number; volRatio: number; volRatioWet: number; steps: string[];
}
/** 목표 출구 온도까지 식히는 데 필요한 물(전부 증발한다고 보고) */
export function quenchNeed(p: QuenchIn, Tout: number): NeedOk | Fail {
  const e = check(p);
  if (!fin(Tout) || Tout <= 100 || Tout >= p.Tin) e.push('목표 출구 온도는 100 °C 보다 높고 입구보다 낮게 넣어 주세요(이 장부는 물이 전부 증발해 수증기로 나간다고 봐요).');
  if (e.length) return { ok: false, errors: e };
  const Q = p.mg * p.cpg * (p.Tin - Tout);
  const qw = waterTakes(p.Tw, Tout);
  const mw = Q / qw;
  const v = vapour(p, mw);
  const perKg = p.cpg * (p.Tin - Tout);
  const sensOnly = perKg / (CW * (100 - p.Tw));
  const airKg = perKg / (1.005 * (Tout - p.Tw));
  const volRatio = K(Tout) / K(p.Tin);
  const volRatioWet = ((v.ng + v.nw) * K(Tout)) / (v.ng * K(p.Tin));
  const steps = [
    `배기가 잃는 열 Q = ṁc_p(T_in − T_out) = ${g(p.mg, 4)} × ${f(p.cpg, 3)} × (${f(p.Tin, 0)} − ${f(Tout, 0)}) = **${g(Q, 4)} kW**`,
    `물 1 kg 이 받는 열 = ${CW} × ${f(100 - p.Tw, 1)} + ${f(HFG, 0)} + ${CPV} × ${f(Tout - 100, 1)} = ${f(CW * (100 - p.Tw), 1)} + ${f(HFG, 0)} + ${f(CPV * (Tout - 100), 1)} = **${f(qw, 1)} kJ/kg**`,
    `물 = Q ÷ ${f(qw, 1)} ≈ **${g(mw, 3)} kg/s ≈ ${f(mw * 3600, 2)} kg/h (약 ${f(mw * 60, 2)} L/min)**`,
    `증발 몫: 잠열 ${f(HFG, 0)} ÷ ${f(qw, 1)} ≈ ${f((HFG / qw) * 100, 0)} % — 물로 식히는 힘의 대부분은 증발이에요`,
    `출구 수증기 몰분율 = ${g(v.nw * 1e4, 4)} ÷ (${g(v.nw * 1e4, 4)} + ${g(v.ng * 1e4, 4)}) [×10⁻⁴ kmol/s] ≈ ${f(v.y, 3)} → 분압 ${f(v.y, 3)} × ${f(p.P, 3)} ≈ ${f(v.pv, 2)} kPa`,
    `그 분압이 포화 압력이 되는 온도(IF⁠97) ≈ **${f(v.Td, 1)} °C = 이슬점** ${v.Td < Tout ? `< 출구 ${f(Tout, 0)} °C → 물이 다 증발할 수 있어요 ✔` : '≥ 출구 — 물이 다 증발하지 못해요!'}`,
    `비교(배기 1 kg 당 ${f(perKg, 1)} kJ): 증발 없이 데우기만 하면 물 ${f(sensOnly, 2)} kg(${f(sensOnly / (perKg / qw), 1)}배), 25 °C 공기로 희석하면 ${f(airKg, 1)} kg`,
    `부피: 온도만 보면 ${f(K(Tout), 2)} ÷ ${f(K(p.Tin), 2)} ≈ ${f(volRatio, 2)}배, 수증기 몰까지 더하면 약 ${f(volRatioWet, 2)}배`,
  ];
  return { ok: true, Q, qw, mw, kgh: mw * 3600, lpm: mw * 60, y: v.y, pv: v.pv, Td: v.Td, sensOnly, airKg, volRatio, volRatioWet, steps };
}

export interface OutOk { ok: true; Tout: number; Q: number; mw: number; y: number; Td: number; valid: boolean; steps: string[] }
/** 물이 이만큼(L/min ≈ kg/min)만 들어가면 출구 온도는? — TH21 풀이 ② */
export function quenchOut(p: QuenchIn, lpm: number): OutOk | Fail {
  const e = check(p);
  if (!fin(lpm) || lpm < 0) e.push('물 유량은 0 이상으로 넣어 주세요.');
  if (e.length) return { ok: false, errors: e };
  const mw = lpm / 60;
  const Cg = p.mg * p.cpg;
  // Cg(Tin − T) = mw[CW(100 − Tw) + HFG + CPV(T − 100)]
  const fixed = CW * (100 - p.Tw) + HFG - CPV * 100;
  const Tout = (Cg * p.Tin - mw * fixed) / (Cg + mw * CPV);
  const v = vapour(p, mw);
  const valid = Tout > 100 && (!fin(v.Td) || Tout > v.Td);
  const Q = Cg * (p.Tin - Tout);
  const steps = [
    `장부: ${g(p.mg, 4)} × ${f(p.cpg, 3)} × (${f(p.Tin, 0)} − T) = ${g(mw, 4)} × [${f(CW * (100 - p.Tw), 1)} + ${f(HFG, 0)} + ${CPV} × (T − 100)]`,
    `왼쪽 ${g(Cg * p.Tin, 4)} − ${g(Cg, 4)} T, 오른쪽 ${g(mw * fixed, 4)} + ${g(mw * CPV, 4)} T`,
    `${g(Cg * p.Tin - mw * fixed, 4)} = ${g(Cg + mw * CPV, 5)} T → **T ≈ ${f(Tout, 0)} °C**`,
    `빼는 열 = ${g(Cg, 4)} × ${f(p.Tin - Tout, 0)} ≈ ${g(Q, 3)} kW`,
  ];
  if (!valid) steps.push(`⚠ 이 물량이면 출구가 100 °C 또는 이슬점(${f(v.Td, 1)} °C) 아래로 계산돼요 — 물이 다 증발하지 못해 이 장부가 맞지 않아요(남은 물은 액체로 떨어져요).`);
  else steps.push(`이슬점 ≈ ${f(v.Td, 1)} °C < ${f(Tout, 0)} °C — 물이 다 증발해요`);
  return { ok: true, Tout, Q, mw, y: v.y, Td: v.Td, valid, steps };
}
