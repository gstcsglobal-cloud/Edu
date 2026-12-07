/**
 * 연소(폭발) 한계 — LFL/UFL, 르샤틀리에 혼합칙, 한계산소농도(LOC), %LEL.
 *
 * 왜 표를 두 벌 보이나: 같은 메탄도 출처마다 5.0/15.0(미국 광산국)과 4.4/17.0(IEC)으로 다르다.
 * 측정 장치(관 지름·점화원·«불꽃이 퍼졌다»의 판정 기준)가 달라서다. 숫자가 하나뿐이면 학습자가
 * 시험·현장 자료와 다른 값을 보고 «틀렸다»고 오해한다. 기본은 교과서·NFPA 가 쓰는 Zabetakis 값이다.
 *
 * 출처
 *  - Zabetakis, M. G., «Flammability Characteristics of Combustible Gases and Vapors»,
 *    U.S. Bureau of Mines Bulletin 627 (1965) — LFL/UFL(공기 중, 상온·상압), LOC(N2·CO2 희석).
 *    같은 값이 NFPA 69 (Standard on Explosion Prevention Systems) 부록 표·Perry's Handbook 에 실린다.
 *  - IEC 60079-20-1:2010 (Explosive atmospheres — Material characteristics for gas and vapour classification) — 유럽·국제 방폭 규격 값.
 */

import { COMBUSTIBLES, normalizeMix, type Combustible, type FuelMix } from './fuel';

export interface FlammabilityLimit {
  /** 하한 [vol % in air] */
  lfl: number;
  /** 상한 [vol % in air] */
  ufl: number;
}

/** 기본 표 — Zabetakis(USBM Bulletin 627) / NFPA, 공기 중 25 °C 부근·1 atm, 상향 전파. */
export const FLAMMABILITY: Readonly<Record<Combustible, FlammabilityLimit>> = {
  CH4: { lfl: 5.0, ufl: 15.0 },
  C2H6: { lfl: 3.0, ufl: 12.4 },
  C3H8: { lfl: 2.1, ufl: 9.5 },
  C4H10: { lfl: 1.8, ufl: 8.4 },
};

/** 대조용 표 — IEC 60079-20-1. 가스 감지기 %LEL 눈금은 이 값으로 교정된 경우가 많다(장비 설명서 확인). */
export const FLAMMABILITY_IEC: Readonly<Record<Combustible, FlammabilityLimit>> = {
  CH4: { lfl: 4.4, ufl: 17.0 },
  C2H6: { lfl: 2.4, ufl: 15.5 },
  C3H8: { lfl: 1.7, ufl: 10.9 },
  C4H10: { lfl: 1.4, ufl: 9.3 },
};

export const FLAMMABILITY_SOURCE =
  'Zabetakis, U.S. Bureau of Mines Bulletin 627 (1965) / NFPA 69 — 공기 중, 상온·1 atm. ' +
  'IEC 60079-20-1 값은 다르다(예: CH4 4.4/17.0 vol%).';

/**
 * 한계산소농도 LOC [vol % O2] — 이보다 O2 가 낮으면 연료 농도와 상관없이 불꽃이 퍼지지 않는다.
 * 희석제에 따라 다르다(CO2 가 열용량이 커서 N2 보다 높은 O2 에서도 막는다).
 * 출처: Zabetakis Bulletin 627 / NFPA 69 부록 표. 메탄 N2 12 %, 에탄 11 %, 프로판 11.5 %, n-부탄 12 %.
 * 주의: NFPA 69 는 산소를 연속 감시할 때도 LOC 보다 여유(대개 2 vol% 이상 낮게)를 두라고 한다 —
 * 이 값을 운전 설정점으로 쓰지 않는다.
 */
export const LOC: Readonly<Record<Combustible, { n2: number; co2: number }>> = {
  CH4: { n2: 12, co2: 14.5 },
  C2H6: { n2: 11, co2: 13.5 },
  C3H8: { n2: 11.5, co2: 14.5 },
  C4H10: { n2: 12, co2: 14.5 },
};

export type LimitBasis = 'fuel' | 'asSupplied';

interface MixOpts {
  /** 기본 FLAMMABILITY(Zabetakis). FLAMMABILITY_IEC 를 넘길 수 있다. */
  table?: Readonly<Record<Combustible, FlammabilityLimit>>;
  /**
   * 'fuel'(기본): N2·CO2 를 빼고 가연분만 다시 정규화한 «가연 혼합물»의 한계.
   * 'asSupplied': 공급 가스(희석분 포함) 그대로의 한계 ≈ fuel 값 ÷ 가연분율.
   */
  basis?: LimitBasis;
}

function leChatelier(mix: FuelMix, pick: (l: FlammabilityLimit) => number, opts: MixOpts): number {
  const table = opts.table ?? FLAMMABILITY;
  const m = normalizeMix(mix);
  let fuel = 0;
  for (const k of COMBUSTIBLES) fuel += m[k];
  if (!(fuel > 0)) return NaN; // 가연분이 없으면 한계가 없다 — 지어내지 않는다.
  let s = 0;
  for (const k of COMBUSTIBLES) if (m[k] > 0) s += m[k] / fuel / pick(table[k]);
  const limFuel = 1 / s;
  return opts.basis === 'asSupplied' ? limFuel / fuel : limFuel;
}

/**
 * 르샤틀리에 혼합칙 LFL = 1 / Σ(y_i / LFL_i) [vol %], y_i = 가연분 안에서의 분율.
 *
 * 근사 두 가지(화면에 밝힌다):
 *  1) 르샤틀리에 식 자체가 «각 성분의 하한 혼합물은 단열화염온도가 비슷하다»는 가정이다 —
 *     탄화수소끼리는 LFL 에서 수 % 안으로 맞고, UFL 에서는 오차가 더 크다.
 *  2) 연료 속 N2·CO2 는 «아무 영향 없는 부피»로 보고 가연분을 다시 정규화한다. 실제로는
 *     희석제가 열을 빼앗아 범위를 좁힌다(특히 UFL 쪽, Zabetakis 의 희석 곡선 참고).
 *     LNG 처럼 희석분이 1 % 안팎이면 차이는 무시할 만하다.
 */
export function lflMix(mix: FuelMix, opts: MixOpts = {}): number {
  return leChatelier(mix, (l) => l.lfl, opts);
}

/** 르샤틀리에 UFL [vol %] — lflMix 와 같은 근사, UFL 에서는 오차가 더 크다. */
export function uflMix(mix: FuelMix, opts: MixOpts = {}): number {
  return leChatelier(mix, (l) => l.ufl, opts);
}

/**
 * %LEL = 농도 / LFL × 100. 가스 감지기 눈금(«20 %LEL 경보»)이 이 단위다.
 * unit: 'pct'(vol %, 기본) 또는 'ppm'(1 vol % = 10,000 ppm).
 * 예: CH4 5,000 ppm = 0.5 vol% → LFL 5.0 기준 10 %LEL, LFL 4.4(IEC) 기준 11.4 %LEL.
 */
export function percentLEL(ppmOrPct: number, lfl: number, unit: 'pct' | 'ppm' = 'pct'): number {
  if (!(ppmOrPct >= 0) || !Number.isFinite(ppmOrPct)) throw new Error('농도는 0 이상의 유한수');
  if (!(lfl > 0)) throw new Error('LFL 은 양수');
  const pct = unit === 'ppm' ? ppmOrPct / 1e4 : ppmOrPct;
  return (pct / lfl) * 100;
}
