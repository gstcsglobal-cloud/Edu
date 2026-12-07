/**
 * NASA 7계수 다항식 열역학 데이터.
 *
 * 출처: GRI-Mech 3.0 thermo30.dat (Smith, Golden, Frenklach 외, http://combustion.berkeley.edu/gri-mech/version30/files30/thermo30.dat)
 * 아래 계수는 그 파일의 해당 종 항목을 자릿수 그대로 옮긴 것이다(손으로 맞추지 않는다 —
 * 맞춘 순간 교과서 값과 대조할 근거가 사라진다).
 *
 *   CH4  L 8/88  C 1H 4   G 200.000 3500.000 1000.000
 *   O2   TPIS89  O 2      G 200.000 3500.000 1000.000
 *   (N2 는 아래 Burcat 항목으로 대체 — 사유는 N2 계수 주석)
 *   CO2  L 7/88  C 1O 2   G 200.000 3500.000 1000.000
 *   H2O  L 8/89  H 2O 1   G 200.000 3500.000 1000.000
 *   CO   TPIS79  C 1O 1   G 200.000 3500.000 1000.000
 *   H2   TPIS78  H 2      G 200.000 3500.000 1000.000
 *   AR   120186  AR 1     G 300.000 5000.000 1000.000
 *
 * N2 만은 Burcat 데이터베이스(Goos, Burcat, Ruscic, «Extended Third Millennium Ideal Gas
 * Thermochemical Database», N2 항목 «N2 REF ELEMENT G 8/02  N 2 G 200.000 6000.000 1000.»,
 * = NASA Glenn McBride 2002 계수)를 쓴다.
 *
 * 주의: GRI 파일에서 AR 의 하한은 300 K(200 K 아님), N2(Burcat)는 200–6000 K, 나머지 종의 상한은 3500 K 다.
 * 그 밖의 온도(예: 순산소 화염 4000 K 이상)는 고온 구간 다항식을 «외삽»한 값이다 —
 * 외삽이 틀렸다고 숨기지 않도록 `inFitRange` 로 확인할 수 있게 둔다.
 */

/** 기체 상수 [J/(mol·K)] — CODATA 2018 정확값. */
export const R = 8.314462618;

/** 기준 온도 [K]. 생성엔탈피·현열의 기준점. */
export const T_REF = 298.15;

export type Species = 'CH4' | 'O2' | 'N2' | 'CO2' | 'H2O' | 'CO' | 'H2' | 'Ar';

interface Nasa7 {
  tLow: number;
  tMid: number;
  tHigh: number;
  /** 1000 K 이상 구간 a1..a7 */
  high: readonly number[];
  /** 1000 K 미만 구간 a1..a7 */
  low: readonly number[];
}

/** GRI-Mech 3.0 원문 계수(위 머리말 참고). */
export const NASA: Readonly<Record<Species, Nasa7>> = {
  CH4: {
    tLow: 200, tMid: 1000, tHigh: 3500,
    low: [5.14987613e+00, -1.36709788e-02, 4.91800599e-05, -4.84743026e-08, 1.66693956e-11, -1.02466476e+04, -4.64130376e+00],
    high: [7.48514950e-02, 1.33909467e-02, -5.73285809e-06, 1.22292535e-09, -1.01815230e-13, -9.46834459e+03, 1.84373180e+01],
  },
  O2: {
    tLow: 200, tMid: 1000, tHigh: 3500,
    low: [3.78245636e+00, -2.99673416e-03, 9.84730201e-06, -9.68129509e-09, 3.24372837e-12, -1.06394356e+03, 3.65767573e+00],
    high: [3.28253784e+00, 1.48308754e-03, -7.57966669e-07, 2.09470555e-10, -2.16717794e-14, -1.08845772e+03, 5.45323129e+00],
  },
  // N2 는 GRI 의 1986 년 맞춤(121286, 300–5000 K)이 298 K 에서 cp 29.07 J/mol·K 로
  // JANAF 29.124 보다 0.18 % 낮다. 공기 연소에서 N2 는 생성물의 70 % 이상이라 이 오차가 화염온도로 그대로 번진다.
  // 그래서 JANAF 와 맞는 Burcat(=NASA Glenn 2002) 계수를 쓴다. 참고로 GRI 원문은:
  //   low  0.03298677E+02 0.14082404E-02 -0.03963222E-04 0.05641515E-07 -0.02444854E-10 -0.10208999E+04 0.03950372E+02
  //   high 0.02926640E+02 0.14879768E-02 -0.05684760E-05 0.10097038E-09 -0.06753351E-13 -0.09227977E+04 0.05980528E+02
  N2: {
    tLow: 200, tMid: 1000, tHigh: 6000,
    low: [3.53100528e+00, -1.23660988e-04, -5.02999433e-07, 2.43530612e-09, -1.40881235e-12, -1.04697628e+03, 2.96747038e+00],
    high: [2.95257637e+00, 1.39690040e-03, -4.92631603e-07, 7.86010195e-11, -4.60755204e-15, -9.23948688e+02, 5.87188762e+00],
  },
  CO2: {
    tLow: 200, tMid: 1000, tHigh: 3500,
    low: [2.35677352e+00, 8.98459677e-03, -7.12356269e-06, 2.45919022e-09, -1.43699548e-13, -4.83719697e+04, 9.90105222e+00],
    high: [3.85746029e+00, 4.41437026e-03, -2.21481404e-06, 5.23490188e-10, -4.72084164e-14, -4.87591660e+04, 2.27163806e+00],
  },
  H2O: {
    tLow: 200, tMid: 1000, tHigh: 3500,
    low: [4.19864056e+00, -2.03643410e-03, 6.52040211e-06, -5.48797062e-09, 1.77197817e-12, -3.02937267e+04, -8.49032208e-01],
    high: [3.03399249e+00, 2.17691804e-03, -1.64072518e-07, -9.70419870e-11, 1.68200992e-14, -3.00042971e+04, 4.96677010e+00],
  },
  CO: {
    tLow: 200, tMid: 1000, tHigh: 3500,
    low: [3.57953347e+00, -6.10353680e-04, 1.01681433e-06, 9.07005884e-10, -9.04424499e-13, -1.43440860e+04, 3.50840928e+00],
    high: [2.71518561e+00, 2.06252743e-03, -9.98825771e-07, 2.30053008e-10, -2.03647716e-14, -1.41518724e+04, 7.81868772e+00],
  },
  H2: {
    tLow: 200, tMid: 1000, tHigh: 3500,
    low: [2.34433112e+00, 7.98052075e-03, -1.94781510e-05, 2.01572094e-08, -7.37611761e-12, -9.17935173e+02, 6.83010238e-01],
    high: [3.33727920e+00, -4.94024731e-05, 4.99456778e-07, -1.79566394e-10, 2.00255376e-14, -9.50158922e+02, -3.20502331e+00],
  },
  Ar: {
    tLow: 300, tMid: 1000, tHigh: 5000,
    low: [2.5, 0, 0, 0, 0, -7.45375e+02, 4.366],
    high: [2.5, 0, 0, 0, 0, -7.45375e+02, 4.366],
  },
};

function coeffs(sp: Species, T: number): readonly number[] {
  const d = NASA[sp];
  if (!d) throw new Error(`알 수 없는 화학종: ${sp}`);
  if (!(T > 0) || !Number.isFinite(T)) throw new Error(`온도가 올바르지 않다: ${T}`);
  // 구간 경계는 T_mid 하나뿐이다 — 범위 밖은 가까운 구간을 외삽한다(inFitRange 로 밝힌다).
  return T < d.tMid ? d.low : d.high;
}

/** 다항식이 «맞춘» 온도 범위 안인가. 밖이면 외삽값이다. */
export function inFitRange(sp: Species, T: number): boolean {
  const d = NASA[sp];
  return T >= d.tLow && T <= d.tHigh;
}

/** 무차원 정압비열 cp/R. */
export function cpR(sp: Species, T: number): number {
  const a = coeffs(sp, T);
  return a[0] + T * (a[1] + T * (a[2] + T * (a[3] + T * a[4])));
}

/** 무차원 엔탈피 h/(RT). a6 가 생성엔탈피를 품고 있어 «절대» 엔탈피가 나온다. */
export function hRT(sp: Species, T: number): number {
  const a = coeffs(sp, T);
  return a[0] + T * (a[1] / 2 + T * (a[2] / 3 + T * (a[3] / 4 + T * a[4] / 5))) + a[5] / T;
}

/** 정압 몰비열 [J/(mol·K)]. */
export function cp(sp: Species, T: number): number {
  return cpR(sp, T) * R;
}

/** 몰 엔탈피 [J/mol] — 298.15 K 생성엔탈피 포함(다항식이 주는 그대로). */
export function h(sp: Species, T: number): number {
  return hRT(sp, T) * R * T;
}

/** 현열 [J/mol] = h(T) − h(298.15 K). 생성엔탈피를 빼서 «데우는 데 든 열»만 남긴다. */
export function sensibleH(sp: Species, T: number): number {
  return h(sp, T) - h(sp, T_REF);
}
