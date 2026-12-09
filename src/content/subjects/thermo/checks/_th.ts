// thermo 검사 공용 — 물 포화 압력(IAPWS-IF97 region 4)과 얼음 위 승화 압력(IAPWS 2011)을 식 그대로 다시 계산한다.
// 레슨의 증기표 숫자가 «어디서 베껴 온 값»이 아니라 국제 공식과 맞는지 검사 파일이 직접 확인하게 하려는 것.

/** IAPWS-IF97 식 (30): 포화 압력 [kPa], T [K] (273.15–647.096 K) */
export function psatIF97(T: number): number {
  const n = [0, 0.11670521452767e4, -0.72421316703206e6, -0.17073846940092e2, 0.12020824702470e5,
    -0.32325550322333e7, 0.14915108613530e2, -0.48232657361591e4, 0.40511340542057e6,
    -0.23855557567849, 0.65017534844798e3];
  const th = T + n[9] / (T - n[10]);
  const A = th * th + n[1] * th + n[2];
  const B = n[3] * th * th + n[4] * th + n[5];
  const C = n[6] * th * th + n[7] * th + n[8];
  return (2 * C / (-B + Math.sqrt(B * B - 4 * A * C))) ** 4 * 1000; // MPa → kPa
}

/** IAPWS 2011 승화 곡선: 얼음 위 포화 압력 [Pa], T [K] (50–273.16 K) */
export function psubIce(T: number): number {
  const a = [-0.212144006e2, 0.273203819e2, -0.610598130e1];
  const b = [0.333333333e-2, 0.120666667e1, 0.170333333e1];
  const th = T / 273.16;
  let s = 0;
  for (let i = 0; i < 3; i++) s += a[i] * th ** b[i];
  return 611.657 * Math.exp(s / th);
}

/** f(x) = target 의 근을 [lo, hi] 이분법으로 */
export function solve(f: (x: number) => number, lo: number, hi: number): number {
  let flo = f(lo);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, fm = f(mid);
    if ((fm < 0) === (flo < 0)) { lo = mid; flo = fm; } else hi = mid;
  }
  return (lo + hi) / 2;
}

export const K = (c: number) => c + 273.15;
/** 이상 혼합 절대 습도 [kg/kg′] */
export const hum = (pv: number, P = 101.325) => 0.622 * pv / (P - pv);
