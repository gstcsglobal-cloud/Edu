// 증기·습공기 — 물 포화 압력은 IAPWS-IF⁠97 region 4 식(30)·역식(31), 얼음 위는 IAPWS 2011 승화식.
// 엔탈피·비체적은 «레슨이 준 표 값»만 쓴다(TH09) — 표에 없는 칸은 만들어 내지 않고 비워 둔다.
// 습공기 식은 TH10 그대로: x = 0.622 p_v/(P − p_v), h = 1.006 t + x(2,501 + 1.86 t).
import { bisect, f, g, K, K0, pos, fin, type Fail } from './fmt';

/* ───────────── IAPWS-IF⁠97 포화선 ───────────── */
const N = [0, 0.11670521452767e4, -0.72421316703206e6, -0.17073846940092e2, 0.12020824702470e5,
  -0.32325550322333e7, 0.14915108613530e2, -0.48232657361591e4, 0.40511340542057e6,
  -0.23855557567849, 0.65017534844798e3];
export const T_TRIPLE = 273.16, T_CRIT = 647.096, P_CRIT = 22064; // K, K, kPa

/** IF⁠97 식 (30): 포화 압력 [kPa], T [K] (273.15–647.096 K) */
export function psat(T: number): number {
  const th = T + N[9] / (T - N[10]);
  const A = th * th + N[1] * th + N[2];
  const B = N[3] * th * th + N[4] * th + N[5];
  const C = N[6] * th * th + N[7] * th + N[8];
  return (2 * C / (-B + Math.sqrt(B * B - 4 * A * C))) ** 4 * 1000;
}
/** IF⁠97 식 (31): 포화 온도 [K], p [kPa] (0.611213 kPa – 22.064 MPa) */
export function tsat(pkPa: number): number {
  const b = (pkPa / 1000) ** 0.25;
  const E = b * b + N[3] * b + N[6];
  const F = N[1] * b * b + N[4] * b + N[7];
  const G = N[2] * b * b + N[5] * b + N[8];
  const D = 2 * G / (-F - Math.sqrt(F * F - 4 * E * G));
  return (N[10] + D - Math.sqrt((N[10] + D) ** 2 - 4 * (N[9] + N[10] * D))) / 2;
}
/** IAPWS 2011 승화 곡선: 얼음 위 포화 압력 [kPa], T [K] (50–273.16 K) */
export function psubIce(T: number): number {
  const a = [-0.212144006e2, 0.273203819e2, -0.610598130e1];
  const b = [0.333333333e-2, 0.120666667e1, 0.170333333e1];
  const th = T / 273.16;
  let s = 0;
  for (let i = 0; i < 3; i++) s += a[i] * th ** b[i];
  return 0.611657 * Math.exp(s / th);
}

export interface SatOk { ok: true; T: number; p: number; steps: string[] }
export function satFromT(Tc: number): SatOk | Fail {
  if (!fin(Tc) || K(Tc) < K0 || K(Tc) > T_CRIT) return { ok: false, errors: ['온도는 0 °C ~ 373.946 °C(임계점) 사이로 넣어 주세요.'] };
  const p = psat(K(Tc));
  return { ok: true, T: Tc, p, steps: [`T = ${f(Tc, 2)} °C = ${f(K(Tc), 2)} K`, `IF⁠97 식 (30) → 포화 압력 **${g(p, 5)} kPa** (절대압)`] };
}
export function satFromP(pkPa: number): SatOk | Fail {
  const pmin = psat(K0);
  if (!fin(pkPa) || pkPa < pmin || pkPa > P_CRIT) return { ok: false, errors: [`압력은 절대압 ${f(pmin, 4)} kPa ~ 22,064 kPa(임계점) 사이로 넣어 주세요.`] };
  const T = tsat(pkPa) - K0;
  return { ok: true, T, p: pkPa, steps: [`p = ${g(pkPa, 5)} kPa (절대압)`, `IF⁠97 식 (31) → 포화 온도 ${f(T + K0, 2)} K = **${f(T, 2)} °C**`, `되짚기: 식 (30) 에 넣으면 ${g(psat(T + K0), 6)} kPa ✔`] };
}

/* ───────────── 레슨 증기표(TH09 가 준 값만) ───────────── */
export type Col = 'hf' | 'hfg' | 'hg' | 'vf' | 'vg';
export const COL_LABEL: Record<Col, string> = { hf: 'h_f', hfg: 'h_fg', hg: 'h_g', vf: 'v_f', vg: 'v_g' };
export const COL_UNIT: Record<Col, string> = { hf: 'kJ/kg', hfg: 'kJ/kg', hg: 'kJ/kg', vf: 'm³/kg', vg: 'm³/kg' };
export interface Row { T: number; hf?: number; hfg?: number; hg?: number; vf?: number; vg?: number }
/** TH09 본문·풀이에 나온 포화수 값(IAPWS-IF⁠97 기준으로 레슨이 적은 숫자) — 빈칸은 레슨에 없는 값 */
export const LESSON_ROWS: readonly Row[] = [
  { T: 0.01, hfg: 2500.9 },
  { T: 40, hfg: 2406.0 },
  { T: 50, hf: 209.34, hfg: 2382.0 },
  { T: 60, hf: 251.15, hfg: 2357.7 },
  { T: 100, hf: 419.10, hfg: 2256.5, hg: 2675.6, vf: 0.001043, vg: 1.6719 },
  { T: 120, hf: 503.8, hfg: 2202.2, vf: 0.001060, vg: 0.8913 },
  { T: 150, hf: 632.3 },
  { T: 180, hfg: 2014.0 },
];

export interface InterpOk { ok: true; y: number; lo: Row; hi: Row; exact: boolean; steps: string[] }
/** 레슨 표에서 그 열 값이 있는 가장 가까운 두 줄로 선형 보간(표 범위 밖은 하지 않는다) */
export function interp(col: Col, T: number): InterpOk | Fail {
  if (!fin(T)) return { ok: false, errors: ['온도를 넣어 주세요.'] };
  const rows = LESSON_ROWS.filter((r) => r[col] !== undefined);
  const hit = rows.find((r) => r.T === T);
  if (hit) return { ok: true, y: hit[col] as number, lo: hit, hi: hit, exact: true, steps: [`레슨 표에 ${f(T, 2)} °C 의 ${COL_LABEL[col]} 가 있어요: **${g(hit[col] as number, 5)} ${COL_UNIT[col]}**`] };
  let lo: Row | undefined, hi: Row | undefined;
  for (const r of rows) { if (r.T < T) lo = r; else if (r.T > T && !hi) hi = r; }
  if (!lo || !hi) {
    const span = rows.length ? `${f(rows[0].T, 2)} ~ ${f(rows[rows.length - 1].T, 2)} °C` : '—';
    return { ok: false, errors: [`레슨 표의 ${COL_LABEL[col]} 는 ${span} 범위만 있어요. 범위 밖은 보간하지 않아요(바깥으로 늘이기는 틀리기 쉬워요).`] };
  }
  const y1 = lo[col] as number, y2 = hi[col] as number;
  const r = (T - lo.T) / (hi.T - lo.T), y = y1 + r * (y2 - y1);
  return {
    ok: true, y, lo, hi, exact: false,
    steps: [
      `레슨 표에서 양옆 두 줄: ${f(lo.T, 2)} °C → ${g(y1, 5)}, ${f(hi.T, 2)} °C → ${g(y2, 5)}`,
      `y = y₁ + (T − T₁)/(T₂ − T₁) × (y₂ − y₁) = ${g(y1, 5)} + (${f(T - lo.T, 2)}/${f(hi.T - lo.T, 2)}) × (${g(y2, 5)} − ${g(y1, 5)}) ≈ **${g(y, 5)} ${COL_UNIT[col]}**`,
      ...(hi.T - lo.T > 20 ? [`⚠ 두 줄 간격이 ${f(hi.T - lo.T, 0)} K 로 넓어요 — 보간값은 어림이에요.`] : []),
    ],
  };
}
/** 포화 압력을 두 점 직선으로 보간하면(함정) — IF⁠97 정답과 비교 */
export function psatLinTrap(T1: number, T2: number, T: number) {
  const p1 = psat(K(T1)), p2 = psat(K(T2));
  const lin = p1 + ((T - T1) / (T2 - T1)) * (p2 - p1);
  const exact = psat(K(T));
  return { p1, p2, lin, exact, err: lin / exact - 1 };
}

/** 건도가 있는 습증기: 표 줄(h_f·h_fg·v_f·v_g 가 다 있는 줄)과 x → h, v / 또는 v → x */
export const FULL_ROWS = LESSON_ROWS.filter((r) => r.hf !== undefined && r.hfg !== undefined && r.vf !== undefined && r.vg !== undefined);
export interface WetOk { ok: true; x: number; h: number; v: number; steps: string[] }
export function wetSteam(row: Row, by: 'x' | 'v', val: number): WetOk | Fail {
  const { hf, hfg, vf, vg } = row as Required<Row>;
  const steps: string[] = [`${f(row.T, 0)} °C 포화(레슨 표): h_f = ${g(hf, 5)}, h_fg = ${g(hfg, 5)} kJ/kg, v_f = ${vf}, v_g = ${vg} m³/kg`];
  let x: number;
  if (by === 'x') {
    if (!fin(val) || val < 0 || val > 1) return { ok: false, errors: ['건도 x 는 0(포화액) ~ 1(포화 증기) 사이예요.'] };
    x = val;
  } else {
    if (!pos(val)) return { ok: false, errors: ['비체적 v 를 0보다 크게 넣어 주세요.'] };
    if (val < vf || val > vg) return { ok: false, errors: [`v 가 ${vf} ~ ${vg} m³/kg 밖이면 습증기가 아니에요(${val < vf ? '압축액' : '과열 증기'}). 건도는 돔 안에서만 뜻이 있어요.`] };
    x = (val - vf) / (vg - vf);
    steps.push(`x = (v − v_f) ÷ (v_g − v_f) = ${g(val - vf, 5)} ÷ ${g(vg - vf, 5)} ≈ **${f(x, 4)}**`);
  }
  const h = hf + x * hfg, v = vf + x * (vg - vf);
  steps.push(`h = h_f + x·h_fg = ${g(hf, 5)} + ${f(x, 4)} × ${g(hfg, 5)} ≈ **${f(h, 1)} kJ/kg**`);
  if (by === 'x') steps.push(`v = v_f + x(v_g − v_f) = ${vf} + ${f(x, 4)} × ${g(vg - vf, 5)} ≈ **${g(v, 4)} m³/kg**`);
  return { ok: true, x, h, v, steps };
}

export interface FlashOk { ok: true; x: number; steps: string[] }
/** 교축 플래시: 뜨거운 포화수 h_f(높은 쪽) → 낮은 압력 탱크(그 줄의 h_f·h_fg) */
export function flash(hfHigh: number, low: Row): FlashOk | Fail {
  if (!pos(hfHigh)) return { ok: false, errors: ['들어오는 물의 엔탈피를 넣어 주세요.'] };
  const { hf, hfg } = low as Required<Row>;
  if (hfHigh <= hf) return { ok: false, errors: [`들어오는 물(${g(hfHigh, 5)})이 탱크 포화액 h_f(${g(hf, 5)})보다 작으면 증기가 생기지 않아요.`] };
  const x = (hfHigh - hf) / hfg;
  if (x >= 1) return { ok: false, errors: ['전부 증기가 되는 값이에요 — 입력을 다시 봐요.'] };
  return {
    ok: true, x,
    steps: [
      `밸브 = 교축(일·열 없음) → h 그대로 ${g(hfHigh, 5)} kJ/kg`,
      `x = (h − h_f) ÷ h_fg = (${g(hfHigh, 5)} − ${g(hf, 5)}) ÷ ${g(hfg, 5)} = ${g(hfHigh - hf, 4)} ÷ ${g(hfg, 5)} ≈ **${f(x, 4)}**`,
      `→ 약 ${f(x * 100, 1)} % 가 증기, 나머지 ${f((1 - x) * 100, 1)} % 는 ${f(low.T, 0)} °C 물`,
    ],
  };
}

/* ───────────── 습공기 (TH10) ───────────── */
export const P_ATM = 101.325;
/** 물 몰질량 ÷ 건공기 몰질량 = 18.015 / 28.96 */
export const EPS = 0.622;
export const xFromPv = (pv: number, P = P_ATM) => EPS * pv / (P - pv);
export const pvFromX = (x: number, P = P_ATM) => (x * P) / (EPS + x);
/** 습공기 엔탈피 [kJ/kg′] (0 °C 건공기·0 °C 물 기준) */
export const hAir = (t: number, x: number) => 1.006 * t + x * (2501 + 1.86 * t);
/** 온도 t 의 포화 증기압 [kPa] — 0 °C 위는 물(IF⁠97), 아래는 얼음(IAPWS 2011) */
export const psW = (t: number) => (t >= 0 ? psat(K(t)) : psubIce(K(t)));

export interface Moist {
  t: number; P: number; pv: number; ps: number; phi: number; x: number; h: number;
  td: number; /** 이슬점이 0 °C 아래면 얼음 위 «서리점» */ frost: boolean; tw: number; v: number;
}
/** 이슬점: p_s(t) = p_v 인 t. 0 °C 아래는 얼음 위 */
export function dewPoint(pv: number): { td: number; frost: boolean } {
  if (pv >= psat(K0)) return { td: tsat(pv) - K0, frost: false };
  return { td: bisect((T) => psubIce(T) - pv, 150, K0) - K0, frost: true };
}
/** 습구(≈ 단열 포화) 온도 — h(t, x) + (x* − x)·4.18·t* = h(t*, x*) 를 푼다(TH10 의 장부) */
export function wetBulb(t: number, x: number, P = P_ATM): number {
  const fn = (tw: number) => {
    const xs = xFromPv(psW(tw), P);
    return hAir(t, x) + (xs - x) * 4.18 * tw - hAir(tw, xs);
  };
  const lo = dewPoint(pvFromX(x, P)).td - 0.5;
  return bisect(fn, Math.max(lo, -40), t + 0.001);
}

/** 상태 하나 — 건구 t [°C] 와 절대 습도 x [kg/kg′], 전체 압력 P [kPa] */
export function moistTX(t: number, x: number, P = P_ATM): Moist {
  const pv = pvFromX(x, P), ps = psW(t);
  const { td, frost } = dewPoint(pv);
  const v = 0.287042 * K(t) * (1 + 1.607858 * x) / P; // 비체적 m³/kg′ (이상 혼합)
  return { t, P, pv, ps, phi: pv / ps, x, h: hAir(t, x), td, frost, tw: wetBulb(t, x, P), v };
}
export function moistTPhi(t: number, phi: number, P = P_ATM): Moist {
  return moistTX(t, xFromPv(phi * psW(t), P), P);
}
export function moistCheck(t: number, phi: number, P: number): string[] {
  const e: string[] = [];
  if (!fin(t) || t < -20 || t > 60) e.push('건구 온도는 −20 ~ 60 °C 사이로 넣어 주세요.');
  if (!fin(phi) || phi < 0 || phi > 100) e.push('상대 습도는 0 ~ 100 % 로 넣어 주세요.');
  if (!pos(P) || P < 50 || P > 1100) e.push('전체 압력은 50 ~ 1,100 kPa(절대) 로 넣어 주세요.');
  else if (fin(t) && psW(Math.min(t, 60)) >= P) e.push('이 온도의 포화 증기압이 전체 압력보다 커요 — 압력을 높여 주세요.');
  return e;
}
export function moistSteps(m: Moist): string[] {
  return [
    `포화 증기압 p_s(${f(m.t, 1)} °C) = **${f(m.ps, 3)} kPa** (${m.t >= 0 ? 'IF⁠97' : '얼음 위, IAPWS 2011'})`,
    `수증기 분압 p_v = φ × p_s = ${f(m.phi, 3)} × ${f(m.ps, 3)} ≈ **${f(m.pv, 3)} kPa**`,
    `절대 습도 x = 0.622 × p_v ÷ (P − p_v) = 0.622 × ${f(m.pv, 3)} ÷ (${f(m.P, 3)} − ${f(m.pv, 3)}) ≈ **${f(m.x * 1000, 2)} g/kg′**`,
    `이슬점: p_s(t) = ${f(m.pv, 3)} kPa 인 온도 → **${f(m.td, 1)} °C**${m.frost ? ' (0 °C 아래라 얼음 위 «서리점»)' : ''}`,
    `엔탈피 h = 1.006 t + x(2,501 + 1.86 t) = 1.006 × ${f(m.t, 1)} + ${f(m.x, 5)} × (2,501 + 1.86 × ${f(m.t, 1)}) ≈ **${f(m.h, 1)} kJ/kg′**`,
    `습구(단열 포화) 온도: 장부 h(t, x) + (x* − x)·4.18·t* = h(t*, x*) 를 풀면 **${f(m.tw, 1)} °C**`,
  ];
}

export interface CoolOk { ok: true; a: Moist; b: Moist; c: Moist; condensed: number; Qcool: number; Qreheat: number; steps: string[] }
/** 냉각(감습) → 재열 — TH10 풀이 ①·②. 코일 출구는 이슬점보다 낮으면 포화로 본다 */
export function coolReheat(t1: number, phi1: number, t2: number, P = P_ATM): CoolOk | Fail {
  const e = moistCheck(t1, phi1 * 100, P);
  if (!fin(t2) || t2 >= t1 || t2 < 0) e.push('코일 출구 온도는 0 °C 이상, 들어오는 온도보다 낮게 넣어 주세요.');
  if (e.length) return { ok: false, errors: e };
  const a = moistTPhi(t1, phi1, P);
  const xs2 = xFromPv(psat(K(t2)), P);
  const wet = xs2 < a.x;
  const b = moistTX(t2, wet ? xs2 : a.x, P);
  const condensed = a.x - b.x;
  const Qcool = a.h - b.h - condensed * 4.18 * t2;
  const c = moistTX(t1, b.x, P);
  const Qreheat = c.h - b.h;
  const steps = [
    `들어오는 공기: x₁ ≈ ${f(a.x, 5)} kg/kg′, h₁ ≈ ${f(a.h, 1)} kJ/kg′, 이슬점 ${f(a.td, 1)} °C`,
    wet
      ? `코일 출구 ${f(t2, 1)} °C 는 이슬점보다 낮아 포화: x₂ = 0.622 × ${f(psat(K(t2)), 3)} ÷ (${f(P, 3)} − ${f(psat(K(t2)), 3)}) ≈ ${f(b.x, 5)} kg/kg′`
      : `코일 출구 ${f(t2, 1)} °C 는 이슬점보다 높아 물이 안 맺혀요 — x 그대로`,
    `맺히는 물 = x₁ − x₂ ≈ **${f(condensed * 1000, 2)} g/kg′**`,
    `h₂ ≈ ${f(b.h, 1)} kJ/kg′ → 빼는 열 = h₁ − h₂ − (x₁ − x₂)·4.18·t₂ ≈ ${f(a.h - b.h, 1)} − ${f(condensed * 4.18 * t2, 2)} ≈ **${f(Qcool, 1)} kJ/kg′**`,
    `${f(t1, 1)} °C 로 다시 데우면(x 그대로): φ = ${f(b.pv, 3)} ÷ ${f(c.ps, 3)} ≈ **${f(c.phi * 100, 1)} %**, 재열 = ${f(c.h, 2)} − ${f(b.h, 2)} ≈ **${f(Qreheat, 1)} kJ/kg′**`,
  ];
  return { ok: true, a, b, c, condensed, Qcool, Qreheat, steps };
}
