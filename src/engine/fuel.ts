/**
 * 혼합 연료(LNG·도시가스 학습용) — 조성, 양론, 발열량, 밀도, 웨버지수.
 *
 * 왜 따로 두나: stoich.ts·heat.ts 의 CH4 전용 함수는 이미 화면·강의 검사가 쓰고 있어 바꾸지 않는다.
 * 혼합 함수는 «순수 CH4 혼합 = 기존 CH4 함수»가 비트 단위로 같도록 만들고 테스트로 묶는다
 * (같은 질문에 두 답이 나오면 학습자가 어느 쪽을 믿을지 모른다).
 *
 * 기준: 이상기체, 0 °C·101.325 kPa(Nm3) 몰부피 22.414 L/mol, 생성엔탈피 298.15 K(heat.DHF).
 * ISO 6976 은 실제기체 압축인자를 쓰므로(CH4 Z≈0.9976 at 0 °C) 공급사 성적서의 MJ/Nm3 은 이 값보다 0.2–0.3 % 크다.
 */
import { DHF, HHV_CH4_KJ_MOL, LHV_CH4_KJ_MOL } from './heat';
import { AIR_SIMPLE, type AirModel, type Products } from './stoich';
import { REF_NORMAL, type RefCondition } from './units';

/** 혼합 연료 성분. C4H10 은 n-부탄. N2·CO2 는 타지 않는 희석 성분이다. */
export type FuelComponent = 'CH4' | 'C2H6' | 'C3H8' | 'C4H10' | 'N2' | 'CO2';

/** 몰분율(=이상기체 부피분율). 합이 1 이 아니어도 받아서 정규화한다(%, 분율 어느 쪽이든). */
export type FuelMix = Partial<Record<FuelComponent, number>>;

/** 가연 성분 — CxHy. */
export type Combustible = 'CH4' | 'C2H6' | 'C3H8' | 'C4H10';

export const COMPONENTS: readonly FuelComponent[] = ['CH4', 'C2H6', 'C3H8', 'C4H10', 'N2', 'CO2'];
export const COMBUSTIBLES: readonly Combustible[] = ['CH4', 'C2H6', 'C3H8', 'C4H10'];

/** 탄소·수소 원자 수. */
export const CXHY: Readonly<Record<Combustible, { c: number; h: number }>> = {
  CH4: { c: 1, h: 4 },
  C2H6: { c: 2, h: 6 },
  C3H8: { c: 3, h: 8 },
  C4H10: { c: 4, h: 10 },
};

/**
 * 몰질량 [g/mol] — C 12.011·N 14.007·O 15.999, H 는 1.00794(옛 IUPAC 값)로 합산한 값이다 — H 1.008 로 합하면 0.005 % 미만 크다(레슨 표기 44.097 등과의 차이는 이것).
 * units.MOLAR_MASS.CH4(16.043)와 같은 값이다.
 */
export const FUEL_MOLAR_MASS: Readonly<Record<FuelComponent, number>> = {
  CH4: 16.043,
  C2H6: 30.069,
  C3H8: 44.096,
  C4H10: 58.122,
  N2: 28.014,
  CO2: 44.009,
};

/** 건조 공기 몰질량 [g/mol] — ISO 6976 이 상대밀도 기준으로 쓰는 값. */
export const M_AIR = 28.9647;

/** 증발잠열로 갈리는 HHV−LHV 를 생성엔탈피 표에서 그대로 꺼낸다. */
const LATENT_H2O = DHF.H2O_g - DHF.H2O_l; // ≈ 44.00 kJ/mol

/**
 * 성분별 LHV [kJ/mol]: CxHy + (x+y/4)O2 → xCO2 + (y/2)H2O(g).
 * CH4 는 heat.LHV_CH4_KJ_MOL 을 그대로 쓴다 — 식을 다시 계산하면 마지막 자리가 달라질 수 있어
 * «순수 CH4 혼합 = 기존 값» 이 깨진다.
 */
export const LHV_KJ_MOL: Readonly<Record<Combustible, number>> = {
  CH4: LHV_CH4_KJ_MOL,
  C2H6: -(2 * DHF.CO2 + 3 * DHF.H2O_g - DHF.C2H6), // ≈ 1428.7
  C3H8: -(3 * DHF.CO2 + 4 * DHF.H2O_g - DHF.C3H8), // ≈ 2043.2
  C4H10: -(4 * DHF.CO2 + 5 * DHF.H2O_g - DHF.C4H10), // ≈ 2657.4
};

/** 성분별 HHV [kJ/mol] = LHV + (y/2)·증발잠열. */
export const HHV_KJ_MOL: Readonly<Record<Combustible, number>> = {
  CH4: HHV_CH4_KJ_MOL,
  C2H6: LHV_KJ_MOL.C2H6 + 3 * LATENT_H2O, // ≈ 1560.7
  C3H8: LHV_KJ_MOL.C3H8 + 4 * LATENT_H2O, // ≈ 2219.2
  C4H10: LHV_KJ_MOL.C4H10 + 5 * LATENT_H2O, // ≈ 2877.4
};

/** 정규화한 조성 — 모든 성분 키가 있고 합이 1. */
export type NormalMix = Record<FuelComponent, number>;

/**
 * 조성 정규화. 음수·NaN·모르는 성분·합 0 은 던진다 — 조용히 0 으로 두면 «메탄 0 %» 같은 틀린 답이 나온다.
 * 이미 합이 1 인 조성은 1 로 나누므로 값이 그대로다.
 */
export function normalizeMix(mix: FuelMix): NormalMix {
  const out: NormalMix = { CH4: 0, C2H6: 0, C3H8: 0, C4H10: 0, N2: 0, CO2: 0 };
  let sum = 0;
  for (const [k, v] of Object.entries(mix)) {
    if (!(COMPONENTS as readonly string[]).includes(k)) throw new Error(`알 수 없는 연료 성분: ${k}`);
    if (v === undefined) continue;
    if (!(v >= 0) || !Number.isFinite(v)) throw new Error(`성분 분율은 0 이상의 유한수여야 한다: ${k}=${v}`);
    out[k as FuelComponent] = v;
    sum += v;
  }
  if (!(sum > 0)) throw new Error('연료 조성의 합이 0 이다');
  if (sum !== 1) for (const k of COMPONENTS) out[k] /= sum;
  return out;
}

/** 가연 성분의 합 분율(0~1). N2·CO2 를 뺀 몫. */
export function combustibleFraction(mix: FuelMix): number {
  const m = normalizeMix(mix);
  let s = 0;
  for (const k of COMBUSTIBLES) s += m[k];
  return s;
}

function sumOver(m: NormalMix, f: (k: Combustible) => number): number {
  let s = 0;
  for (const k of COMBUSTIBLES) if (m[k] > 0) s += m[k] * f(k);
  return s;
}

/** 혼합 연료 1 mol(=1 Nm3) 당 양론 O2 [mol] = Σ x_i (c_i + h_i/4). 순수 CH4 → 2. */
export function o2PerMix(mix: FuelMix): number {
  return sumOver(normalizeMix(mix), (k) => CXHY[k].c + CXHY[k].h / 4);
}

/** 양론 공기량 [Nm3 공기 / Nm3 연료] = O2 요구량 / O2 분율. C3H8 (0.21) → 23.81. */
export function theoreticalAirMix(mix: FuelMix, o2Frac: number = AIR_SIMPLE.o2): number {
  if (!(o2Frac > 0 && o2Frac <= 1)) throw new Error('O2 분율은 0 초과 1 이하');
  return o2PerMix(mix) / o2Frac;
}

/** 혼합 LHV [kJ/mol 연료] — 몰분율 가중합(이상기체 혼합은 혼합열 0). */
export function lhvMix(mix: FuelMix): number {
  return sumOver(normalizeMix(mix), (k) => LHV_KJ_MOL[k]);
}

/** 혼합 HHV [kJ/mol 연료]. */
export function hhvMix(mix: FuelMix): number {
  return sumOver(normalizeMix(mix), (k) => HHV_KJ_MOL[k]);
}

/** 혼합 LHV [MJ/Nm3] (이상기체, 기본 0 °C). kJ/mol ÷ L/mol = MJ/m3. */
export function lhvMixMJperM3(mix: FuelMix, ref: RefCondition = REF_NORMAL): number {
  return lhvMix(mix) / ref.vm;
}

/** 혼합 HHV [MJ/Nm3] (이상기체, 기본 0 °C). */
export function hhvMixMJperM3(mix: FuelMix, ref: RefCondition = REF_NORMAL): number {
  return hhvMix(mix) / ref.vm;
}

/** 혼합 몰질량 [g/mol]. */
export function mixMolarMass(mix: FuelMix): number {
  const m = normalizeMix(mix);
  let s = 0;
  for (const k of COMPONENTS) s += m[k] * FUEL_MOLAR_MASS[k];
  return s;
}

/**
 * 공기 대비 상대밀도 d = M_mix / 28.9647 (이상기체). CH4 ≈ 0.554, C3H8 ≈ 1.52.
 * d > 1 인 가스(프로판·부탄)는 새면 바닥에 고인다 — 가스 감지기를 낮게 다는 이유다.
 */
export function relativeDensity(mix: FuelMix): number {
  return mixMolarMass(mix) / M_AIR;
}

/**
 * 웨버지수 W = HV / √d [MJ/Nm3]. 기본은 HHV(상위 웨버지수, 가스 호환성 규격 관례).
 * 왜 중요한가: 노즐로 나가는 열량은 «발열량 × 유량»이고 같은 압력차에서 유량 ∝ 1/√d 라,
 * W 가 같으면 버너를 바꾸지 않고 가스를 바꿔 써도 화력이 같다.
 * 순수 CH4(이상기체, 0 °C): 39.72 / √0.5539 ≈ 53.4 MJ/Nm3.
 */
export function wobbeIndex(mix: FuelMix, opts: { basis?: 'HHV' | 'LHV'; ref?: RefCondition } = {}): number {
  const ref = opts.ref ?? REF_NORMAL;
  const hv = opts.basis === 'LHV' ? lhvMixMJperM3(mix, ref) : hhvMixMJperM3(mix, ref);
  return hv / Math.sqrt(relativeDensity(mix));
}

/** 혼합 연료 버너 입력 — FeedInput 과 같되 연료가 조성을 가진다. 단위는 같은 기준상태의 LPM(또는 몰 유량). */
export interface MixFeedInput {
  mix: FuelMix;
  /** 혼합 연료 총 유량(희석 N2·CO2 포함) */
  fuel: number;
  o2?: number;
  cda?: number;
  n2?: number;
  air?: AirModel;
}

/** 혼합 연료의 반응물 몰수 — 연료 속 N2·CO2 는 각각 N2·CO2 에 합친다(타지 않고 통과). */
export interface MixReactants {
  fuel: Record<Combustible, number>;
  O2: number;
  N2: number;
  Ar: number;
  CO2: number;
  /** 연료 탄소 원자 몰 */
  C: number;
  /** 연료 수소 원자 몰 */
  H: number;
  /** 양론 O2 */
  o2Need: number;
}

export function reactantsMix(inp: MixFeedInput): MixReactants {
  const air = inp.air ?? AIR_SIMPLE;
  const cda = inp.cda ?? 0;
  const vals = [inp.fuel, inp.o2 ?? 0, cda, inp.n2 ?? 0];
  if (vals.some((v) => !(v >= 0) || !Number.isFinite(v))) throw new Error('유량은 0 이상의 유한수여야 한다');
  const m = normalizeMix(inp.mix);
  const fuel = { CH4: 0, C2H6: 0, C3H8: 0, C4H10: 0 } as Record<Combustible, number>;
  let C = 0;
  let H = 0;
  let o2Need = 0;
  for (const k of COMBUSTIBLES) {
    if (!(m[k] > 0)) continue;
    const n = inp.fuel * m[k];
    fuel[k] = n;
    C += CXHY[k].c * n;
    H += CXHY[k].h * n;
    o2Need += (CXHY[k].c + CXHY[k].h / 4) * n;
  }
  return {
    fuel,
    O2: (inp.o2 ?? 0) + cda * air.o2,
    N2: (inp.n2 ?? 0) + cda * air.n2 + inp.fuel * m.N2,
    Ar: cda * air.ar,
    CO2: cda * air.co2 + inp.fuel * m.CO2,
    C, H, o2Need,
  };
}

/** 혼합 연료 λ = 공급 O2 / 양론 O2. 가연분이 없으면 ∞. */
export function lambdaMix(inp: MixFeedInput): number {
  const r = reactantsMix(inp);
  if (!(r.o2Need > 0)) return Infinity;
  return r.O2 / r.o2Need;
}

/** 완전연소 생성물(λ ≥ 1, 해리 없음). O2 부족이면 던진다 — productsRichMix 를 쓴다. */
export function productsCompleteMix(inp: MixFeedInput): Products {
  const r = reactantsMix(inp);
  if (r.O2 < r.o2Need - 1e-12) throw new Error('O2 부족(λ<1) — productsRichMix 를 쓴다');
  return { CO2: r.CO2 + r.C, H2O: r.H / 2, O2: r.O2 - r.o2Need, N2: r.N2, Ar: r.Ar, CO: 0, H2: 0 };
}

/**
 * 농후(λ<1) 근사 — stoich.productsRich 와 같은 단순 가정(H→H2O 우선, C→CO, 남은 O 로 CO→CO2).
 * 남은 O 가 탄소를 CO 로도 못 만들면 그을음 영역이라 null(모른다).
 * 경계 λ 는 조성마다 다르다: CH4 0.75, C3H8 0.70 (= (C + H/2)/2 ÷ (C + H/4)).
 */
export function productsRichMix(inp: MixFeedInput): Products | null {
  const r = reactantsMix(inp);
  const O = 2 * r.O2;
  const h2o = r.H / 2;
  const oAfterH = O - h2o;
  if (oAfterH < r.C - 1e-12) return null;
  const extra = Math.min(oAfterH - r.C, r.C);
  const o2Left = Math.max(0, (oAfterH - r.C - extra) / 2);
  return { CO2: r.CO2 + extra, CO: r.C - extra, H2O: h2o, H2: 0, O2: o2Left, N2: r.N2, Ar: r.Ar };
}

/**
 * 학습용 LNG 조성 «예시» [몰 %]. 특정 공급사·터미널의 규격이 아니다 — 산지·계절·선적마다 달라
 * 실제 값은 공급사 성적서(ISO 6976 계산 포함)를 본다. 희박(lean)은 메탄이 거의 전부인 가스,
 * 농후(rich)는 에탄·프로판·부탄이 많아 발열량·웨버지수가 높은 가스의 경향을 보이려고 고른 숫자다.
 */
export const LNG_EXAMPLES: readonly { id: string; label: string; mix: FuelMix; note: string }[] = [
  {
    id: 'lean',
    label: '희박 LNG (예시)',
    mix: { CH4: 97, C2H6: 2.5, C3H8: 0.3, N2: 0.2 },
    note: '예시 — 메탄 위주. 특정 공급사 규격 아님.',
  },
  {
    id: 'medium',
    label: '중간 LNG (예시)',
    mix: { CH4: 92.5, C2H6: 5, C3H8: 1.5, C4H10: 0.6, N2: 0.4 },
    note: '예시 — 희박과 농후의 중간. 특정 공급사 규격 아님.',
  },
  {
    id: 'rich',
    label: '농후 LNG (예시)',
    mix: { CH4: 89, C2H6: 7, C3H8: 2.5, C4H10: 1, N2: 0.5 },
    note: '예시 — 무거운 탄화수소가 많아 발열량·웨버지수가 높다. 특정 공급사 규격 아님.',
  },
];
