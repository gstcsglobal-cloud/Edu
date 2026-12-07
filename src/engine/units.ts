/**
 * 단위·기준상태 변환.
 *
 * 왜 기준상태를 매번 명시하나: «LPM» 하나로는 몰수가 정해지지 않는다.
 * MFC 제조사마다 표준이 0 °C(Nm3)·20 °C·25 °C 로 다르고, 같은 1 LPM 이 최대 9 % 차이 난다.
 * 그래서 이 모듈의 변환 함수는 기준상태를 인자로 받고, 기본값은 Nm3(0 °C, 101.325 kPa)로 둔다.
 */
import { R } from './thermo';

/** 표준 대기압 [Pa]. */
export const P_STD = 101325;

/** 이상기체 몰부피 [L/mol]. T [K], P [Pa]. */
export function molarVolume(T: number, P: number = P_STD): number {
  if (!(T > 0) || !(P > 0)) throw new Error('T·P 는 양수여야 한다');
  return (R * T / P) * 1000;
}

export interface RefCondition {
  /** 사람이 읽는 이름 */
  name: string;
  T: number;
  P: number;
  /** [L/mol] — 교과서 표기값(반올림)을 그대로 둔다. 계산값과의 차이는 1e-4 이하. */
  vm: number;
}

/** 0 °C, 101.325 kPa — Nm3 의 정의(배출 규제 mg/Nm3 도 이 기준). */
export const REF_NORMAL: RefCondition = { name: 'Nm3 (0 °C, 101.325 kPa)', T: 273.15, P: P_STD, vm: 22.414 };
/** 20 °C, 101.325 kPa — 일부 MFC 의 «표준». */
export const REF_20C: RefCondition = { name: '20 °C, 101.325 kPa', T: 293.15, P: P_STD, vm: 24.055 };
/** 25 °C, 101.325 kPa — SATP 계열. */
export const REF_25C: RefCondition = { name: '25 °C, 101.325 kPa', T: 298.15, P: P_STD, vm: 24.465 };

/** L/min → mol/s. 기준상태를 꼭 받는다(기본 Nm3). */
export function lpmToMolPerS(lpm: number, ref: RefCondition = REF_NORMAL): number {
  return lpm / 60 / ref.vm;
}

/** mol/s → L/min. */
export function molPerSToLpm(molPerS: number, ref: RefCondition = REF_NORMAL): number {
  return molPerS * 60 * ref.vm;
}

/** 한 기준상태의 LPM 을 다른 기준상태 LPM 으로 — 몰수는 같고 부피만 바뀐다. */
export function convertLpm(lpm: number, from: RefCondition, to: RefCondition): number {
  return lpm * to.vm / from.vm;
}

/** 몰질량 [g/mol] — 배출 농도 환산에 쓰는 것만. */
export const MOLAR_MASS = { CO: 28.010, NO: 30.006, NO2: 46.006, SO2: 64.066, CH4: 16.043 } as const;

/** ppm(부피) → mg/Nm3. 규제 단위는 0 °C 기준이라 기본 몰부피 22.414. */
export function ppmToMgNm3(ppm: number, molarMass: number, vm: number = REF_NORMAL.vm): number {
  return ppm * molarMass / vm;
}

/** mg/Nm3 → ppm(부피). */
export function mgNm3ToPpm(mg: number, molarMass: number, vm: number = REF_NORMAL.vm): number {
  return mg * vm / molarMass;
}

/**
 * 습가스 농도 → 건가스 농도. 분석기는 시료를 냉각·제습해서 재므로 보통 «건» 기준이다.
 * h2oFrac 은 습가스 중 수분 몰분율(0~1).
 */
export function wetToDry(cWet: number, h2oFrac: number): number {
  if (!(h2oFrac >= 0 && h2oFrac < 1)) throw new Error('수분 몰분율은 0 이상 1 미만');
  return cWet / (1 - h2oFrac);
}

/** 건가스 농도 → 습가스 농도. */
export function dryToWet(cDry: number, h2oFrac: number): number {
  if (!(h2oFrac >= 0 && h2oFrac < 1)) throw new Error('수분 몰분율은 0 이상 1 미만');
  return cDry * (1 - h2oFrac);
}

/** 산소 기준 보정의 «공기 중 O2 %» — 규제마다 다르다: 미국 EPA Method 19 는 20.9,
 *  한국 대기환경보전법 시행규칙(별표 8 비고)·EU 는 21. 기본값은 옛 호출과 맞추려 20.9 로 두고,
 *  한국 보고서와 비교할 때는 O2_AIR_PCT_KR(21)을 넘긴다(L27 참고). */
export const O2_AIR_PCT = 20.9;
export const O2_AIR_PCT_KR = 21;

/**
 * 표준산소 보정: C_ref = C_meas × (A − O2_ref)/(A − O2_meas), A = 공기 중 O2 % (20.9 또는 21).
 * 희석 공기를 많이 넣어 농도를 낮춰 보이게 하는 것을 막으려는 규제식이다. 건가스 기준 % 를 넣는다.
 */
export function o2Correct(cMeas: number, o2MeasPct: number, o2RefPct: number, airPct: number = O2_AIR_PCT): number {
  if (o2MeasPct >= airPct) throw new Error(`측정 O2 가 ${airPct} % 이상이면 보정식이 발산한다`);
  return cMeas * (airPct - o2RefPct) / (airPct - o2MeasPct);
}
