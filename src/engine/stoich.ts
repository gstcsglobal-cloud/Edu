/**
 * 양론(화학량론) 계산 — 연료는 CH4 단일.
 *
 * 왜 CH4 만: C2H6·C3H8 을 넣으려면 그 NASA 계수와 발열량도 같이 들어와야 하는데,
 * 반쪽만 넣으면 «공기비는 맞고 화염온도는 틀리는» 조용한 오류가 생긴다. 이 파일은 CH4 로 정직하게 한정한다.
 * 혼합 연료(C2H6·C3H8·n-C4H10, 계수·발열량을 함께 갖춘 것)는 fuel.ts·mixFlame.ts 에 있고,
 * 순수 CH4 조성이면 이 파일의 함수와 같은 값을 낸다(mixFlame.test.ts).
 *
 * 수량 단위: 모든 함수는 «몰에 비례하는 양»이면 무엇이든 받는다(mol, mol/s, 같은 기준상태의 LPM).
 * 같은 기준상태의 이상기체는 부피비 = 몰비이기 때문이다.
 */

/** CxHy 의 완전연소에 필요한 O2 몰수 = x + y/4. */
export function o2PerFuelCxHy(x: number, y: number): number {
  return x + y / 4;
}

/** CH4 1 mol 당 O2 2 mol. */
export function o2PerFuel(): number {
  return o2PerFuelCxHy(1, 4);
}

/** 공기 조성(몰분율). 합은 1. */
export interface AirModel {
  o2: number;
  n2: number;
  ar: number;
  co2: number;
}

/** 교과서 관례 «O2 21 % + N2 79 %» — 양론 공기량 9.524 와 Turns 의 3.76 N2 가 이 모델이다. */
export const AIR_SIMPLE: AirModel = { o2: 0.21, n2: 0.79, ar: 0, co2: 0 };

/** 건조 공기 실측 조성(O2 20.95 %, N2 78.08 %, Ar 0.93 %, CO2 0.04 %). Ar 은 타지 않고 비열만 낮춘다. */
export const AIR_DRY: AirModel = { o2: 0.2095, n2: 0.7808, ar: 0.0093, co2: 0.0004 };

/** 양론 공기량 [Nm3 공기 / Nm3 CH4] = 2 / O2분율. 0.21 → 9.524, 0.2095 → 9.547. */
export function theoreticalAir(o2Frac: number = AIR_SIMPLE.o2): number {
  if (!(o2Frac > 0 && o2Frac <= 1)) throw new Error('O2 분율은 0 초과 1 이하');
  return o2PerFuel() / o2Frac;
}

/** 공기비 λ = 공급 O2 / 양론 O2. */
export function lambda(fuel: number, o2Total: number): number {
  if (!(fuel > 0)) return Infinity; // 연료가 없으면 «무한 희박» — 0 으로 나누는 NaN 대신 의미 있는 값.
  return o2Total / (o2PerFuel() * fuel);
}

/** 당량비 φ = 1/λ. φ>1 이 «농후». */
export function phi(lam: number): number {
  return 1 / lam;
}

/** 버너 입력. 단위는 같은 기준상태의 LPM(또는 몰 유량). */
export interface FeedInput {
  /** CH4 */
  fuel: number;
  /** 순산소 */
  o2?: number;
  /** CDA(청정 건조 공기) — 공기로 본다 */
  cda?: number;
  /** 질소(퍼지·희석) */
  n2?: number;
  /** CDA 조성. 기본 AIR_SIMPLE. */
  air?: AirModel;
}

/** 원소 수지에 쓰는 반응물 몰수. */
export interface Reactants {
  CH4: number;
  O2: number;
  N2: number;
  Ar: number;
  CO2: number;
}

export function reactants(inp: FeedInput): Reactants {
  const air = inp.air ?? AIR_SIMPLE;
  const cda = inp.cda ?? 0;
  const vals = [inp.fuel, inp.o2 ?? 0, cda, inp.n2 ?? 0];
  if (vals.some((v) => !(v >= 0) || !Number.isFinite(v))) throw new Error('유량은 0 이상의 유한수여야 한다');
  return {
    CH4: inp.fuel,
    O2: (inp.o2 ?? 0) + cda * air.o2,
    N2: (inp.n2 ?? 0) + cda * air.n2,
    Ar: cda * air.ar,
    CO2: cda * air.co2,
  };
}

export interface Products {
  CO2: number;
  H2O: number;
  O2: number;
  N2: number;
  Ar: number;
  CO: number;
  H2: number;
}

/**
 * 완전연소 생성물(λ ≥ 1). 해리 없음: C → CO2, H → H2O, 남는 O2 는 그대로.
 * λ < 1 이면 O2 가 음수가 되므로 던진다 — 조용히 0 으로 깎으면 원소 수지가 깨진다.
 */
export function productsComplete(inp: FeedInput): Products {
  const r = reactants(inp);
  const need = o2PerFuel() * r.CH4;
  if (r.O2 < need - 1e-12) throw new Error('O2 부족(λ<1) — productsRich 를 쓴다');
  return { CO2: r.CO2 + r.CH4, H2O: 2 * r.CH4, O2: r.O2 - need, N2: r.N2, Ar: r.Ar, CO: 0, H2: 0 };
}

/**
 * 농후(λ<1) 근사 생성물. 단순 가정(평형 계산이 아님):
 *   1) H 가 먼저 O 를 가져가 H2O 가 된다(H2 는 남기지 않는다),
 *   2) C 는 남은 O 로 우선 CO 가 된다,
 *   3) 그래도 남은 O 로 CO → CO2.
 * 실제 농후 화염은 수성가스 평형으로 H2 도 상당량 생기므로 조성·온도 모두 근사다.
 * O 가 H2O + CO 조차 못 만들 만큼 부족하면(CH4 에서 λ < 0.75) 고체 탄소(그을음)가 필요해
 * 이 모델 범위를 벗어난다 — null 을 돌려 «모른다»고 말한다.
 */
export function productsRich(inp: FeedInput): Products | null {
  const r = reactants(inp);
  const C = r.CH4; // 연료 탄소만 반응한다(공기 CO2 는 그대로 통과)
  const H = 4 * r.CH4;
  const O = 2 * r.O2;
  const h2o = H / 2;
  const oAfterH = O - h2o;
  if (oAfterH < C - 1e-12) return null;
  const extra = Math.min(oAfterH - C, C); // CO → CO2 에 쓰는 O
  const o2Left = Math.max(0, (oAfterH - C - extra) / 2); // λ≥1 이 아니면 0 이지만 경계에서 연속이 되게
  return { CO2: r.CO2 + extra, CO: C - extra, H2O: h2o, H2: 0, O2: o2Left, N2: r.N2, Ar: r.Ar };
}
