/**
 * 메탄 발열량(LHV/HHV).
 *
 * 왜 NASA 다항식이 아니라 생성엔탈피 표값으로 계산하나: 발열량은 학습자가 교과서 표와
 * 손으로 대조하는 숫자다. 다항식 a6 에서 꺼낸 값은 소수점 아래가 조금 달라(≈0.1 %) 대조가 흐려진다.
 * 출처: NIST-JANAF Thermochemical Tables (4th ed., 1998) / NIST Chemistry WebBook, 298.15 K.
 */
import { REF_NORMAL, type RefCondition } from './units';

/** 표준 생성엔탈피 [kJ/mol] at 298.15 K. */
export const DHF = {
  CH4: -74.87,
  CO2: -393.51,
  H2O_g: -241.83,
  H2O_l: -285.83,
  O2: 0,
  // 혼합 연료용(fuel.ts). NIST-JANAF / Burcat(=TRC·Chen-Wilhoit-Zwolinski) 298.15 K 값.
  // C3H8 −104.68 은 Burcat «HF298=−25.02 kcal»(= −104.68 kJ). ATcT 최신값은 −104.4 ±0.3 — 차이 0.3 % 는 표 출처 차이로 둔다.
  /** 에탄 */
  C2H6: -83.85,
  /** 프로판 */
  C3H8: -104.68,
  /** n-부탄(이소부탄 −134.2 아님) */
  C4H10: -125.79,
} as const;

/** CH4 + 2O2 → CO2 + 2H2O(g) 반응열의 부호를 뒤집은 값 [kJ/mol] ≈ 802.3. 물이 증기로 나가는 실제 연소기 기준. */
export const LHV_CH4_KJ_MOL = -(DHF.CO2 + 2 * DHF.H2O_g - DHF.CH4);

/** 물이 응축했을 때 [kJ/mol] ≈ 890.3. 응축 열까지 회수해야 얻는 상한. */
export const HHV_CH4_KJ_MOL = -(DHF.CO2 + 2 * DHF.H2O_l - DHF.CH4);

/** LHV [MJ/Nm3] — 이상기체 몰부피로 나눈다(실제 CH4 는 압축인자 0.998 이라 0.2 % 더 크다). */
export function lhvMJperM3(ref: RefCondition = REF_NORMAL): number {
  return LHV_CH4_KJ_MOL / ref.vm; // kJ/mol ÷ L/mol = kJ/L = MJ/m3
}

/** HHV [MJ/Nm3]. */
export function hhvMJperM3(ref: RefCondition = REF_NORMAL): number {
  return HHV_CH4_KJ_MOL / ref.vm;
}

/** 연소 열량 [kW] — LHV 기준(버너 «화력»은 관례상 LHV). fuelLpm 은 ref 기준 LPM. */
export function firingKW(fuelLpm: number, ref: RefCondition = REF_NORMAL): number {
  const molPerS = fuelLpm / 60 / ref.vm;
  return LHV_CH4_KJ_MOL * molPerS; // kJ/s = kW
}
