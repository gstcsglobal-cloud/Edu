// 열전달 — 열저항 회로(TH15·TH22)·대류 h(TH16)·복사(TH17)·열교환기(TH18)·승온 곡선(TH19).
// 숫자는 레슨 풀이를 그대로 다시 내도록 맞췄다(heat.test.ts 가 대조).
import { f, g, K, pos, fin, type Fail } from './fmt';

/* ───────────── 1. 열저항 회로 (TH15·TH22) ───────────── */

/** 열전도율 [W/(m·K)] — TH15(Incropera 부록, 300 K)·TH19 가 쓴 값 */
export const MATS = [
  { id: 'ins', label: '보온재', k: 0.04 },
  { id: 'sus', label: 'SUS304', k: 14.9 },
  { id: 'cs', label: '탄소강', k: 60.5 },
  { id: 'cu', label: '순수 구리', k: 401 },
  { id: 'ref', label: '내화물', k: 1.0 },
  { id: 'scale', label: '스케일', k: 1.0 },
  { id: 'water', label: '물(액체)', k: 0.613 },
  { id: 'air', label: '공기(정지)', k: 0.0263 },
] as const;

export interface Layer { name: string; k: number; /** 두께 [m] */ t: number }
export interface ResistIn {
  geom: 'plane' | 'cyl';
  /** 평판 넓이 [m²] */
  A: number;
  /** 원통: 길이 [m]·가장 안쪽 반지름 [m] */
  L: number; r0: number;
  layers: Layer[];
  /** 안쪽·바깥 대류(+복사) h [W/(m²·K)] — 0 이면 그 면은 유체 온도 그대로 */
  hIn: number; hOut: number;
  Tin: number; Tout: number;
}
export interface RPart { name: string; R: number; kind: 'conv' | 'cond'; /** 이 저항 뒤(바깥 쪽) 경계 위치 [m] — 평판 x, 원통 r */ pos: number }
export interface ResistOk {
  ok: true; parts: RPart[]; R: number; q: number;
  /** 고체 면: 안쪽 면 → 층마다 바깥 면 (위치 = 평판 x / 원통 r [m], 온도 °C) */ surf: { pos: number; T: number }[];
  rcr?: number; steps: string[];
}

export function resist(p: ResistIn): ResistOk | Fail {
  const errors: string[] = [];
  if (p.geom === 'plane' && !pos(p.A)) errors.push('넓이 A 를 0보다 크게 넣어 주세요.');
  if (p.geom === 'cyl') {
    if (!pos(p.L)) errors.push('배관 길이를 0보다 크게 넣어 주세요.');
    if (!pos(p.r0)) errors.push('안쪽 반지름을 0보다 크게 넣어 주세요.');
  }
  p.layers.forEach((l, i) => {
    const n = l.name || `층 ${i + 1}`;
    if (!pos(l.k)) errors.push(`${n}: 열전도율 k 를 0보다 크게 넣어 주세요.`);
    if (!pos(l.t)) errors.push(`${n}: 두께를 0보다 크게 넣어 주세요.`);
  });
  if (!fin(p.hIn) || p.hIn < 0 || !fin(p.hOut) || p.hOut < 0) errors.push('h 는 0 이상으로 넣어 주세요(0 = 그 면은 유체 온도 그대로).');
  if (!p.layers.length && !(p.hIn > 0) && !(p.hOut > 0)) errors.push('층이나 h 를 하나 이상 넣어 주세요.');
  if (!fin(p.Tin) || !fin(p.Tout)) errors.push('안쪽·바깥 온도를 넣어 주세요.');
  if (errors.length) return { ok: false, errors };

  const cyl = p.geom === 'cyl';
  const parts: RPart[] = [];
  const steps: string[] = [];
  const twoPiL = 2 * Math.PI * p.L;
  let r = cyl ? p.r0 : 0;
  if (p.hIn > 0) {
    const R = cyl ? 1 / (p.hIn * twoPiL * r) : 1 / (p.hIn * p.A);
    parts.push({ name: '안쪽 대류', R, kind: 'conv', pos: r });
    steps.push(cyl ? `R_안 = 1 ÷ (h × 2πr₀L) = 1 ÷ (${g(p.hIn, 4)} × 2π × ${g(r, 4)} × ${g(p.L, 4)}) ≈ ${g(R, 4)} K/W`
      : `R_안 = 1 ÷ (hA) = 1 ÷ (${g(p.hIn, 4)} × ${g(p.A, 4)}) ≈ ${g(R, 4)} K/W`);
  }
  for (const [i, l] of p.layers.entries()) {
    const n = l.name || `층 ${i + 1}`;
    if (cyl) {
      const r2 = r + l.t, R = Math.log(r2 / r) / (twoPiL * l.k);
      steps.push(`R_${n} = ln(r₂/r₁) ÷ (2πkL) = ln(${g(r2, 4)}/${g(r, 4)}) ÷ (2π × ${g(l.k, 4)} × ${g(p.L, 4)}) ≈ ${g(R, 4)} K/W`);
      r = r2;
      parts.push({ name: n, R, kind: 'cond', pos: r });
    } else {
      const R = l.t / (l.k * p.A);
      steps.push(`R_${n} = t ÷ (kA) = ${g(l.t, 4)} ÷ (${g(l.k, 4)} × ${g(p.A, 4)}) ≈ ${g(R, 4)} K/W`);
      r += l.t;
      parts.push({ name: n, R, kind: 'cond', pos: r });
    }
  }
  if (p.hOut > 0) {
    const R = cyl ? 1 / (p.hOut * twoPiL * r) : 1 / (p.hOut * p.A);
    parts.push({ name: '바깥 대류', R, kind: 'conv', pos: r });
    steps.push(cyl ? `R_겉 = 1 ÷ (h × 2πr L) = 1 ÷ (${g(p.hOut, 4)} × 2π × ${g(r, 4)} × ${g(p.L, 4)}) ≈ ${g(R, 4)} K/W`
      : `R_겉 = 1 ÷ (hA) = 1 ÷ (${g(p.hOut, 4)} × ${g(p.A, 4)}) ≈ ${g(R, 4)} K/W`);
  }
  const R = parts.reduce((a, x) => a + x.R, 0);
  const q = (p.Tin - p.Tout) / R;
  steps.push(`합 R ≈ ${parts.map((x) => g(x.R, 4)).join(' + ')} ≈ **${g(R, 5)} K/W**`);
  steps.push(`q = ΔT ÷ R = (${f(p.Tin, 1)} − ${f(p.Tout, 1)}) ÷ ${g(R, 5)} ≈ **${g(q, 4)} W**${cyl && p.L !== 1 ? ` (1 m 당 ${g(q / p.L, 4)} W/m)` : ''}`);
  // 고체 면의 위치·온도(안쪽 면 → 층마다 바깥 면). 유체 온도는 Tin·Tout 그대로.
  const surf: { pos: number; T: number }[] = [];
  let cur = p.Tin;
  let i0 = 0;
  if (p.hIn > 0) { cur -= q * parts[0].R; i0 = 1; }
  surf.push({ pos: cyl ? p.r0 : 0, T: cur });
  for (let i = i0; i < parts.length; i++) {
    if (parts[i].kind !== 'cond') continue;
    cur -= q * parts[i].R;
    surf.push({ pos: parts[i].pos, T: cur });
  }
  const outer = surf[surf.length - 1].T;
  steps.push(`겉면 온도 = ${p.hOut > 0 ? `${f(p.Tout, 1)} + q × R_겉 = ${f(p.Tout, 1)} + ${g(q, 4)} × ${g(parts[parts.length - 1].R, 4)}` : '바깥 온도 그대로'} ≈ **${f(outer, 1)} °C**`);
  const out: ResistOk = { ok: true, parts, R, q, surf, steps };
  // 원통 + 바깥 h: 임계 단열 반경(마지막 층 k 기준) — TH15
  if (cyl && p.hOut > 0 && p.layers.length) {
    const k = p.layers[p.layers.length - 1].k;
    out.rcr = k / p.hOut;
  }
  return out;
}

/* ───────────── 2. 대류 h (TH16) ───────────── */

/** 대표 h 범위 [W/(m²·K)] — TH16 이 옮긴 Incropera 표 1.1 */
export const H_RANGES = [
  { id: 'fg', label: '자연 대류 · 기체', lo: 2, hi: 25 },
  { id: 'fl', label: '자연 대류 · 액체', lo: 50, hi: 1000 },
  { id: 'Fg', label: '강제 대류 · 기체', lo: 25, hi: 250 },
  { id: 'Fl', label: '강제 대류 · 액체', lo: 100, hi: 20000 },
  { id: 'pc', label: '끓음·응축', lo: 2500, hi: 100000 },
] as const;
export const inRanges = (h: number) => H_RANGES.filter((r) => h >= r.lo && h <= r.hi).map((r) => r.label);

export interface NewtonOk { ok: true; q: number; A: number; dT: number; steps: string[] }
/** 뉴턴 냉각 q = hAΔT — 셋 중 둘(그리고 h)로 나머지 */
export function newton(h: number, solveFor: 'q' | 'A' | 'dT', q: number, A: number, dT: number): NewtonOk | Fail {
  const e: string[] = [];
  if (!pos(h)) e.push('h 를 0보다 크게 넣어 주세요.');
  if (solveFor !== 'q' && !pos(q)) e.push('열 q 를 0보다 크게 넣어 주세요.');
  if (solveFor !== 'A' && !pos(A)) e.push('넓이 A 를 0보다 크게 넣어 주세요.');
  if (solveFor !== 'dT' && !pos(dT)) e.push('온도 차 ΔT 를 0보다 크게 넣어 주세요.');
  if (e.length) return { ok: false, errors: e };
  if (solveFor === 'q') { q = h * A * dT; return { ok: true, q, A, dT, steps: [`q = hAΔT = ${g(h, 4)} × ${g(A, 4)} × ${g(dT, 4)} = **${g(q, 4)} W**`] }; }
  if (solveFor === 'A') { A = q / (h * dT); return { ok: true, q, A, dT, steps: [`A = q ÷ (hΔT) = ${g(q, 4)} ÷ (${g(h, 4)} × ${g(dT, 4)}) = **${g(A, 4)} m²**${A < 0.01 ? ` (${g(A * 1e4, 3)} cm²)` : ''}`] }; }
  dT = q / (h * A);
  return { ok: true, q, A, dT, steps: [`ΔT = q ÷ (hA) = ${g(q, 4)} ÷ (${g(h, 4)} × ${g(A, 4)}) = **${g(dT, 4)} K**`] };
}

export interface DBOk { ok: true; Nu: number; h: number; steps: string[] }
/** 디투스–뵐터: Nu = 0.023 Re^0.8 Pr^n (가열 n 0.4, 냉각 0.3), h = Nu k / D */
export function dittusBoelter(Re: number, Pr: number, n: 0.4 | 0.3, k: number, D: number): DBOk | Fail {
  const e: string[] = [];
  if (!pos(Re)) e.push('레이놀즈 수를 넣어 주세요.');
  if (!pos(Pr)) e.push('프란틀 수를 넣어 주세요.');
  if (!pos(k)) e.push('유체 열전도율 k 를 넣어 주세요.');
  if (!pos(D)) e.push('관 지름 D 를 넣어 주세요.');
  if (e.length) return { ok: false, errors: e };
  const a = Re ** 0.8, b = Pr ** n, Nu = 0.023 * a * b, h = (Nu * k) / D;
  const steps = [
    `${g(Re, 5)}^0.8 ≈ ${g(a, 5)}, ${g(Pr, 4)}^${n} ≈ ${g(b, 5)}`,
    `Nu = 0.023 × ${g(a, 5)} × ${g(b, 5)} ≈ **${g(Nu, 4)}**`,
    `h = Nu × k ÷ D = ${g(Nu, 4)} × ${g(k, 4)} ÷ ${g(D, 4)} ≈ **${g(h, 4)} W/(m²·K)**`,
  ];
  if (Re < 10000) steps.push('⚠ 이 식은 완전 난류(Re ≳ 10,000)용이에요 — 이 Re 에서는 어림도 거칠어요.');
  return { ok: true, Nu, h, steps };
}

/* ───────────── 3. 복사 (TH17) ───────────── */
export const SIGMA = 5.670e-8;

export interface RadOk { ok: true; q: number; bb: number; hr: number; wrongC: number; steps: string[] }
/** 작은 물체가 큰 둘레에 둘러싸였을 때 순 복사 q = εσA(Ts⁴ − Tsur⁴) */
export function radiate(eps: number, A: number, TsC: number, TsurC: number): RadOk | Fail {
  const e: string[] = [];
  if (!(fin(eps) && eps > 0 && eps <= 1)) e.push('방사율 ε 는 0보다 크고 1 이하예요.');
  if (!pos(A)) e.push('넓이 A 를 0보다 크게 넣어 주세요.');
  if (!fin(TsC) || !fin(TsurC) || K(TsC) <= 0 || K(TsurC) <= 0) e.push('두 온도를 넣어 주세요(−273.15 °C 보다 높게).');
  if (e.length) return { ok: false, errors: e };
  const Ts = K(TsC), Tu = K(TsurC);
  const bb = SIGMA * A * (Ts ** 4 - Tu ** 4), q = eps * bb;
  const hr = eps * SIGMA * (Ts + Tu) * (Ts ** 2 + Tu ** 2);
  const wrongC = eps * SIGMA * A * (TsC ** 4 - TsurC ** 4);
  return {
    ok: true, q, bb, hr, wrongC,
    steps: [
      `켈빈으로: T_s = ${f(Ts, 2)} K, T_둘레 = ${f(Tu, 2)} K`,
      `흑체라면 σA(T_s⁴ − T_둘레⁴) = 5.670×10⁻⁸ × ${g(A, 4)} × (${g(Ts ** 4, 4)} − ${g(Tu ** 4, 4)}) ≈ ${g(bb, 4)} W`,
      `방사율 ${f(eps, 2)} 을 곱하면 q ≈ **${g(q, 4)} W**`,
      `복사 h_r = εσ(T_s + T_둘레)(T_s² + T_둘레²) ≈ **${g(hr, 3)} W/(m²·K)** — 대류 h 와 나란히 더해 쓸 수 있어요`,
    ],
  };
}
export interface TcOk { ok: true; err: number; Tg: number; flux: number; steps: string[] }
/** 맨 열전대 복사 오차: h(T_g − T_tc) = εσ(T_tc⁴ − T_w⁴) (TH17 풀이 ①) */
export function tcError(TtcC: number, TwC: number, eps: number, h: number): TcOk | Fail {
  const e: string[] = [];
  if (!fin(TtcC) || !fin(TwC)) e.push('열전대 읽음과 벽 온도를 넣어 주세요.');
  if (!(fin(eps) && eps > 0 && eps <= 1)) e.push('방사율 ε 는 0보다 크고 1 이하예요.');
  if (!pos(h)) e.push('가스 쪽 h 를 0보다 크게 넣어 주세요.');
  if (e.length) return { ok: false, errors: e };
  const a = K(TtcC) ** 4, b = K(TwC) ** 4, flux = eps * SIGMA * (a - b), err = flux / h;
  return {
    ok: true, err, Tg: TtcC + err, flux,
    steps: [
      `T_tc⁴ − T_w⁴ = ${g(a, 5)} − ${g(b, 4)} ≈ ${g(a - b, 4)} K⁴`,
      `복사로 잃는 열 = εσ(…) = ${f(eps, 2)} × 5.670×10⁻⁸ × ${g(a - b, 4)} ≈ ${g(flux, 4)} W/m²`,
      `가스 대류로 받는 만큼: T_g − T_tc = ${g(flux, 4)} ÷ ${g(h, 4)} ≈ **${f(err, 1)} K**`,
      `실제 가스 ≈ ${f(TtcC, 1)} + ${f(err, 1)} ≈ **${f(TtcC + err, 0)} °C**`,
    ],
  };
}
export interface PlatesOk { ok: true; bb: number; q0: number; qs: number; d0: number; ds: number; steps: string[] }
/** 큰 평행판 둘, 사이에 차폐판 하나(양면 ε_s)를 넣으면 */
export function plates(T1C: number, T2C: number, e1: number, e2: number, es: number): PlatesOk | Fail {
  const e: string[] = [];
  if (!fin(T1C) || !fin(T2C)) e.push('두 판 온도를 넣어 주세요.');
  for (const [n, v] of [['ε₁', e1], ['ε₂', e2], ['차폐 ε', es]] as const) if (!(fin(v) && v > 0 && v <= 1)) e.push(`${n} 는 0보다 크고 1 이하예요.`);
  if (e.length) return { ok: false, errors: e };
  const bb = SIGMA * (K(T1C) ** 4 - K(T2C) ** 4);
  const d0 = 1 / e1 + 1 / e2 - 1, ds = 1 / e1 + 1 / es - 1 + (1 / es + 1 / e2 - 1);
  return {
    ok: true, bb, q0: bb / d0, qs: bb / ds, d0, ds,
    steps: [
      `σ(T₁⁴ − T₂⁴) = 5.670×10⁻⁸ × (${g(K(T1C) ** 4, 4)} − ${g(K(T2C) ** 4, 4)}) ≈ ${g(bb, 5)} W/m²`,
      `판 둘: 분모 1/ε₁ + 1/ε₂ − 1 = ${g(d0, 4)} → q″ ≈ **${g(bb / d0, 5)} W/m²**`,
      `차폐 하나: 분모 (1/ε₁ + 1/ε_s − 1) + (1/ε_s + 1/ε₂ − 1) = ${g(ds, 4)} → q″ ≈ **${g(bb / ds, 5)} W/m²** (${f(ds / d0, 1)}분의 1)`,
    ],
  };
}

/* ───────────── 4. 열교환기 (TH18) ───────────── */
export type Arr = 'counter' | 'parallel';
export const lmtdOf = (a: number, b: number) => (Math.abs(a - b) < 1e-9 ? a : (a - b) / Math.log(a / b));
/** 물 C [kW/K] = L/min ÷ 60 × c_p */
export const Cw = (lpm: number, cp = 4.18) => (lpm / 60) * cp;

export interface LmtdIn { arr: Arr; Ch: number; Cc: number; Thi: number; Tho: number; Tci: number; U: number; A?: number; Uclean?: number }
export interface LmtdOk {
  ok: true; Q: number; Tco: number; d1: number; d2: number; lmtd: number; UA: number;
  Aneed?: number; Ueff?: number; Rf?: number; steps: string[];
}
/** 뜨거운 쪽 입·출구와 찬 쪽 입구, 두 C → Q, 찬 쪽 출구, LMTD, UA (그리고 U → 필요 넓이 / A → 실제 U·오염 저항) */
export function lmtdCalc(p: LmtdIn): LmtdOk | Fail {
  const e: string[] = [];
  if (!pos(p.Ch) || !pos(p.Cc)) e.push('두 유량을 0보다 크게 넣어 주세요.');
  if (![p.Thi, p.Tho, p.Tci].every(fin)) e.push('온도 셋을 넣어 주세요.');
  else {
    if (p.Tho >= p.Thi) e.push('뜨거운 쪽 출구는 입구보다 낮아야 해요.');
    if (p.Tci >= p.Tho && p.arr === 'parallel') e.push('병류에서는 찬 쪽이 뜨거운 쪽 출구 온도를 넘을 수 없어요.');
  }
  if (e.length) return { ok: false, errors: e };
  const Q = p.Ch * (p.Thi - p.Tho);
  const Tco = p.Tci + Q / p.Cc;
  const [d1, d2] = p.arr === 'counter' ? [p.Thi - Tco, p.Tho - p.Tci] : [p.Thi - p.Tci, p.Tho - Tco];
  if (!(d1 > 0 && d2 > 0)) return { ok: false, errors: ['양 끝 온도 차가 0 이하예요 — 이 조건으로는 열이 이만큼 못 건너가요(온도가 교차). 유량이나 온도를 다시 봐요.'] };
  const lmtd = lmtdOf(d1, d2), UA = (Q * 1000) / lmtd;
  const steps = [
    `뜨거운 쪽 장부: Q = C_h × (${f(p.Thi, 1)} − ${f(p.Tho, 1)}) = ${g(p.Ch, 4)} × ${f(p.Thi - p.Tho, 2)} ≈ **${g(Q, 5)} kW**`,
    `찬 쪽 장부: ΔT = ${g(Q, 5)} ÷ ${g(p.Cc, 4)} ≈ ${f(Q / p.Cc, 2)} K → 출구 **${f(Tco, 1)} °C**`,
    `${p.arr === 'counter' ? '대향류' : '병류'} 양 끝: ΔT₁ = ${f(d1, 2)} K, ΔT₂ = ${f(d2, 2)} K`,
    `LMTD = (ΔT₁ − ΔT₂) ÷ ln(ΔT₁/ΔT₂) ≈ **${f(lmtd, 3)} K** (산술 평균 ${f((d1 + d2) / 2, 2)})`,
    `UA = Q ÷ LMTD = ${g(Q * 1000, 5)} ÷ ${f(lmtd, 3)} ≈ **${f(UA, 0)} W/K**`,
  ];
  const out: LmtdOk = { ok: true, Q, Tco, d1, d2, lmtd, UA, steps };
  if (pos(p.U)) {
    out.Aneed = UA / p.U;
    steps.push(`U = ${g(p.U, 4)} W/(m²·K) 이면 필요 넓이 A = Q ÷ (U × LMTD) ≈ **${g(out.Aneed, 3)} m²**`);
  }
  if (p.A !== undefined && pos(p.A)) {
    out.Ueff = UA / p.A;
    steps.push(`넓이 ${g(p.A, 4)} m² 로 나누면 지금 U ≈ ${f(out.Ueff, 0)} W/(m²·K)`);
    if (p.Uclean !== undefined && pos(p.Uclean) && out.Ueff < p.Uclean) {
      out.Rf = 1 / out.Ueff - 1 / p.Uclean;
      steps.push(`오염 저항 R_f = 1/U_지금 − 1/U_새것 = 1/${f(out.Ueff, 0)} − 1/${f(p.Uclean, 0)} ≈ **${g(out.Rf, 2)} m²·K/W**`);
    }
  }
  return out;
}

export interface NtuOk { ok: true; Cmin: number; Cmax: number; Cr: number; NTU: number; eps: number; Q: number; Tho: number; Tco: number; steps: string[] }
/** ε–NTU: 입구 온도 둘·C 둘·UA → 출구 온도 */
export function ntu(arr: Arr, Ch: number, Cc: number, Thi: number, Tci: number, UA_W: number): NtuOk | Fail {
  const e: string[] = [];
  if (!pos(Ch) || !pos(Cc)) e.push('두 유량을 0보다 크게 넣어 주세요.');
  if (!fin(Thi) || !fin(Tci) || Thi <= Tci) e.push('뜨거운 쪽 입구가 찬 쪽 입구보다 높아야 해요.');
  if (!pos(UA_W)) e.push('UA 를 0보다 크게 넣어 주세요.');
  if (e.length) return { ok: false, errors: e };
  const Cmin = Math.min(Ch, Cc), Cmax = Math.max(Ch, Cc), Cr = Cmin / Cmax, NTU = UA_W / 1000 / Cmin;
  let eps: number, form: string;
  if (arr === 'counter') {
    if (Math.abs(1 - Cr) < 1e-9) { eps = NTU / (1 + NTU); form = 'ε = NTU ÷ (1 + NTU) (C_r = 1)'; }
    else { const ex = Math.exp(-NTU * (1 - Cr)); eps = (1 - ex) / (1 - Cr * ex); form = 'ε = [1 − e^(−NTU(1−C_r))] ÷ [1 − C_r e^(−NTU(1−C_r))]'; }
  } else { eps = (1 - Math.exp(-NTU * (1 + Cr))) / (1 + Cr); form = 'ε = [1 − e^(−NTU(1+C_r))] ÷ (1 + C_r)'; }
  const Q = eps * Cmin * (Thi - Tci);
  const Tho = Thi - Q / Ch, Tco = Tci + Q / Cc;
  return {
    ok: true, Cmin, Cmax, Cr, NTU, eps, Q, Tho, Tco,
    steps: [
      `C_min = ${g(Cmin, 4)}, C_max = ${g(Cmax, 4)} kW/K → C_r = ${f(Cr, 3)}`,
      `NTU = UA ÷ C_min = ${g(UA_W / 1000, 4)} ÷ ${g(Cmin, 4)} ≈ ${f(NTU, 3)}`,
      `${form} ≈ **${f(eps, 3)}**`,
      `Q = ε × C_min × (T_h,in − T_c,in) = ${f(eps, 3)} × ${g(Cmin, 4)} × ${f(Thi - Tci, 2)} ≈ **${g(Q, 4)} kW**`,
      `출구: 뜨거운 쪽 ${f(Tho, 1)} °C, 찬 쪽 ${f(Tco, 1)} °C`,
    ],
  };
}

/* ───────────── 5. 승온·냉각 곡선 — 집중 용량법 (TH19) ───────────── */
export interface LumpIn { m: number; c: number; hA: number; P: number; T0: number; Ta: number; Tt: number }
export interface LumpOk {
  ok: true; mc: number; tau: number; Tf: number; tReach?: number; tNoLoss?: number; rate0: number;
  T: (t: number) => number; steps: string[];
}
/** mc dT/dt = P − hA(T − Ta) → T = T_끝 + (T0 − T_끝)e^(−t/τ), T_끝 = Ta + P/hA, τ = mc/hA */
export function lumped(p: LumpIn): LumpOk | Fail {
  const e: string[] = [];
  if (!pos(p.m)) e.push('질량을 0보다 크게 넣어 주세요.');
  if (!pos(p.c)) e.push('비열을 0보다 크게 넣어 주세요.');
  if (!pos(p.hA)) e.push('hA(열 손실 계수)를 0보다 크게 넣어 주세요.');
  if (!fin(p.P) || p.P < 0) e.push('히터 출력은 0 이상으로 넣어 주세요(식히기만 하면 0).');
  if (![p.T0, p.Ta].every(fin)) e.push('처음 온도와 주위 온도를 넣어 주세요.');
  if (e.length) return { ok: false, errors: e };
  const mc = p.m * p.c, tau = mc / p.hA, Tf = p.Ta + p.P / p.hA;
  const T = (t: number) => Tf + (p.T0 - Tf) * Math.exp(-t / tau);
  const rate0 = (p.P - p.hA * (p.T0 - p.Ta)) / mc;
  const steps = [
    `열용량 mc = ${g(p.m, 4)} × ${g(p.c, 4)} = **${g(mc, 5)} J/K**`,
    p.P > 0 ? `끝 온도 T_끝 = T_주위 + P ÷ hA = ${f(p.Ta, 1)} + ${g(p.P, 4)} ÷ ${g(p.hA, 4)} = **${f(Tf, 1)} °C**` : `히터 없음 → 끝 온도 = 주위 ${f(p.Ta, 1)} °C`,
    `시정수 τ = mc ÷ hA = ${g(mc, 5)} ÷ ${g(p.hA, 4)} = **${g(tau, 5)} s ≈ ${f(tau / 60, 2)}분** (3τ 면 95 %)`,
    `처음 기울기 = (P − hA(T₀ − T_주위)) ÷ mc ≈ ${g(rate0, 3)} K/s ≈ ${g(rate0 * 60, 3)} K/분`,
  ];
  const out: LumpOk = { ok: true, mc, tau, Tf, rate0, T, steps };
  if (fin(p.Tt)) {
    const ratio = (p.Tt - Tf) / (p.T0 - Tf);
    if (ratio > 0 && ratio < 1) {
      out.tReach = tau * Math.log(1 / ratio);
      steps.push(`목표 ${f(p.Tt, 1)} °C: (T_목표 − T_끝)/(T₀ − T_끝) = ${g(ratio, 4)} → t = τ × ln(${g(1 / ratio, 4)}) ≈ ${g(out.tReach, 5)} s ≈ **${f(out.tReach / 60, 1)}분**`);
    } else if (p.Tt === p.T0) out.tReach = 0;
    else steps.push(`⚠ 목표 ${f(p.Tt, 1)} °C 는 끝 온도 ${f(Tf, 1)} °C 쪽으로 가는 길에 없어요 — 이 히터·손실로는 닿지 않아요.`);
    if (p.P > 0 && p.Tt > p.T0) {
      out.tNoLoss = (mc * (p.Tt - p.T0)) / p.P;
      steps.push(`손실이 없다면 t = mcΔT ÷ P = ${g(mc, 5)} × ${f(p.Tt - p.T0, 1)} ÷ ${g(p.P, 4)} ≈ ${g(out.tNoLoss, 5)} s ≈ ${f(out.tNoLoss / 60, 1)}분 — 손실이 시간을 늘려요`);
    }
  }
  return out;
}
/** 비오 수 Bi = hL_c/k (L_c = V/A) — 0.1 아래면 집중 용량법이 맞다 */
export function biot(h: number, Lc: number, k: number) {
  return h * Lc / k;
}

/** 열교환기 길이(넓이 비율 a = 0…1, 뜨거운 쪽 입구에서) 따라 두 흐름 온도 — 그림용. C [kW/K], UA [W/K] */
export function hxProfile(arr: Arr, Ch: number, Cc: number, Thi: number, Tci: number, Tco: number, UA_W: number, n = 40) {
  const UA = UA_W / 1000;
  const k = arr === 'counter' ? 1 / Ch - 1 / Cc : 1 / Ch + 1 / Cc;
  const d1 = arr === 'counter' ? Thi - Tco : Thi - Tci;
  const a: number[] = [], Th: number[] = [], Tc: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const Q = Math.abs(k) < 1e-12 ? d1 * UA * s : (d1 * (1 - Math.exp(-UA * k * s))) / k;
    a.push(s); Th.push(Thi - Q / Ch);
    Tc.push(arr === 'counter' ? Tco - Q / Cc : Tci + Q / Cc);
  }
  return { a, Th, Tc };
}
