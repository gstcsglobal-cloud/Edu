// c_p(T) — 온도에 따라 변하는 비열(TH05 전문 층). 물성은 chem 엔진(NASA 7계수, GRI-Mech 3.0)을 그대로 부른다.
// 같은 엔진이라 TH05 가 적은 29.12 · 32.68 · 36.01 J/(mol·K), 288.8 · 1,091 kJ/kg 가 글자 그대로 다시 나온다(cpt.test.ts).
import { cp as cpMol, sensibleH, inFitRange, R as RBAR, type Species } from '../../engine';
import { f, g, K, fin, pos, type Fail } from './fmt';

export interface Sp { id: Species; label: string; M: number }
/** 몰질량 [g/mol] — TH05 가 쓰는 값(N2 28.014 · CO2 44.009 · H2O 18.015 · H2 2.016), 나머지는 IUPAC 원자량 합 */
export const SPECIES: readonly Sp[] = [
  { id: 'N2', label: 'N2', M: 28.014 },
  { id: 'O2', label: 'O2', M: 31.998 },
  { id: 'CO2', label: 'CO2', M: 44.009 },
  { id: 'H2O', label: 'H2O(기체)', M: 18.015 },
  { id: 'Ar', label: 'Ar', M: 39.95 },
  { id: 'CH4', label: 'CH4', M: 16.043 },
];
export const spOf = (id: Species) => SPECIES.find((s) => s.id === id)!;
export const T_REF = 298.15;

/** 몰비열 [J/(mol·K)] 과 질량비열 [kJ/(kg·K)], 비열비 k = c_p/(c_p − R̄) */
export function cpAt(id: Species, TK: number) {
  const c = cpMol(id, TK), M = spOf(id).M;
  // 298.15 K(기준 상태)는 맞춘 범위 아래 끝(300 K)과 붙어 있어 외삽으로 치지 않는다
  return { mol: c, mass: c / M, k: c / (c - RBAR), inFit: inFitRange(id, TK >= T_REF && TK < 300 ? 300 : TK) };
}

/** 그림용 [T(K), c_p(kJ/kg·K)] */
export function cpCurve(id: Species, T0 = 300, T1 = 2500, n = 110): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const T = T0 + ((T1 - T0) * i) / n; out.push([T, cpAt(id, T).mass]); }
  return out;
}

export interface HeatOk {
  ok: true; T1: number; T2: number; qPoly: number; qConst: number; err: number; cpMean: number;
  a: ReturnType<typeof cpAt>; b: ReturnType<typeof cpAt>; outOfFit: boolean; steps: string[];
}

/**
 * T₁ → T₂(°C) 로 데우는 데 드는 열 [kJ/kg]: 다항식 적분(엔진 현열 차) vs 상수 c_p × ΔT.
 * 오차 = (다항식 − 상수) ÷ 다항식.
 */
export function heatUp(id: Species, T1c: number, T2c: number, cpConst: number): HeatOk | Fail {
  const errors: string[] = [];
  if (!fin(T1c) || !fin(T2c)) errors.push('두 온도를 넣어 주세요.');
  else {
    if (T2c <= T1c) errors.push('나중 온도가 처음보다 높아야 해요(데우는 열).');
    if (K(T1c) < 200 || K(T2c) > 3500) errors.push('이 물성식은 200 ~ 3,500 K(약 −73 ~ 3,227 °C) 안에서만 써요.');
  }
  if (!pos(cpConst)) errors.push('비교할 상수 c_p 를 0보다 크게 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const sp = spOf(id), T1 = K(T1c), T2 = K(T2c);
  const qPoly = (sensibleH(id, T2) - sensibleH(id, T1)) / sp.M; // J/mol ÷ g/mol = kJ/kg
  const qConst = cpConst * (T2 - T1);
  const err = (qPoly - qConst) / qPoly;
  const a = cpAt(id, T1), b = cpAt(id, T2);
  const outOfFit = !a.inFit || !b.inFit;
  const cpMean = qPoly / (T2 - T1);
  const steps = [
    `${sp.label} c_p: ${f(T1, 2)} K 에서 ${f(a.mol, 2)} J/(mol·K) = ${f(a.mass, 3)} kJ/(kg·K), ${f(T2, 2)} K 에서 ${f(b.mol, 2)} J/(mol·K) = ${f(b.mass, 3)} kJ/(kg·K)`,
    `다항식으로 적분한 열 = [h(T₂) − h(T₁)] ÷ M = ${g(sensibleH(id, T2) - sensibleH(id, T1), 5)} J/mol ÷ ${f(sp.M, 3)} g/mol ≈ **${f(qPoly, 1)} kJ/kg**`,
    `상수 c_p 로 = ${f(cpConst, 3)} × ${f(T2 - T1, 2)} ≈ **${f(qConst, 1)} kJ/kg**`,
    `차이 (${f(qPoly, 1)} − ${f(qConst, 1)}) ÷ ${f(qPoly, 1)} ≈ **${f(err * 100, 1)} %**${err > 0 ? ' — 상수 비열이 열을 적게 잡아요' : ''}`,
    `이 구간의 평균 비열 = ${f(qPoly, 1)} ÷ ${f(T2 - T1, 2)} ≈ **${f(cpMean, 3)} kJ/(kg·K)** — 상수 대신 이 값을 쓰면 열이 맞아요`,
    `비열비 k = c_p ÷ (c_p − R̄): ${f(T1, 0)} K ${f(a.k, 2)} → ${f(T2, 0)} K ${f(b.k, 2)} (뜨거울수록 작아져요)`,
  ];
  if (outOfFit) steps.push('⚠ 한쪽 온도가 이 화학종 다항식의 맞춘 범위 밖이라 외삽값이에요.');
  return { ok: true, T1, T2, qPoly, qConst, err, cpMean, a, b, outOfFit, steps };
}
