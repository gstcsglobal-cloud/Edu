// 수학 실험실 — 계산·판정·풀이 문장은 이 파일 한 곳(화면은 부르기만 한다).
// 숫자는 기초 수학·물리 레슨(MA04·MA05·MA08·MA09·MA10·MA11·MA12·MA14·MA15·MA16·MA18·MA22)의 풀이를
// 그대로 다시 내도록 맞췄다(mathlab.test.ts 가 대조). 어림 퀴즈는 quiz.ts, 단위 퍼즐은 dims.ts.

/* ───────────────────────── 화면용 숫자 ───────────────────────── */

/** 소수 maxFrac 자리까지, 천 단위 쉼표, 음수는 진짜 빼기 부호 */
export function f(v: number, maxFrac = 3): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(maxFrac));
  const s = Math.abs(r).toLocaleString('ko-KR', { maximumFractionDigits: maxFrac });
  return r < 0 ? `−${s}` : s;
}
/** 유효 숫자 n 자리(아주 크거나 작은 값은 ×10ⁿ) */
export function g(v: number, n = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e7) {
    const d = Math.max(0, n - 1 - Math.floor(Math.log10(a)));
    return f(Number(v.toPrecision(n)), Math.min(d, 9));
  }
  const [m, e] = v.toExponential(n - 1).split('e');
  return `${m.replace('-', '−')}×10${sup(Number(e))}`;
}
const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = (n: number) => String(n).split('').map((c) => SUP[c] ?? c).join('');

export interface Fail { ok: false; errors: string[] }
const ok = (x: number) => Number.isFinite(x);
const pos = (x: number) => Number.isFinite(x) && x > 0;
const fail = (...errors: string[]): Fail => ({ ok: false, errors });

/* ───────────────────────── MA04 거듭제곱 ───────────────────────── */

export type PowerRes = { ok: true; ratio: number; changePct: number; steps: string[] } | Fail;

/** 원인이 pct % 바뀌면 결과는 (1 + pct/100)ⁿ 배 */
export function powerChange(pct: number, n: number): PowerRes {
  if (!ok(pct) || !ok(n)) return fail('변화율과 지수를 숫자로 넣어 주세요.');
  const base = 1 + pct / 100;
  if (base <= 0) return fail('−100 % 이하로는 줄일 수 없어요(0 이나 음수가 돼요).');
  const ratio = base ** n;
  const changePct = (ratio - 1) * 100;
  const steps = [
    `원인 배수 = 1 + (${f(pct, 2)} ÷ 100) = ${g(base, 4)}`,
    `결과 배수 = ${g(base, 4)}^${f(n, 2)} = ${g(ratio, 4)}`,
    `변화 = (${g(ratio, 4)} − 1) × 100 % = ${changePct >= 0 ? '+' : ''}${f(changePct, 1)} %`,
  ];
  if (pct !== 0 && Math.abs(changePct) > Math.abs(pct) * 1.05) steps.push(`지수 ${f(n, 2)}가 «${f(Math.abs(pct), 1)} % 변화»를 약 ${f(Math.abs(changePct / pct), 1)}배로 키웠어요.`);
  return { ok: true, ratio, changePct, steps };
}

/* ───────────────────────── MA05 로그 눈금 ───────────────────────── */

/** 로그 눈금에서 v 의 자리(0 = lo, 1 = hi) */
export const logPos = (v: number, lo: number, hi: number) => (Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo));
/** 자리 → 값 */
export const logValueAt = (p: number, lo: number, hi: number) => 10 ** (Math.log10(lo) + p * (Math.log10(hi) - Math.log10(lo)));
/** 찍은 값이 몇 «자릿수(10배 구간)» 어긋났나 */
export const decadeError = (placed: number, target: number) => Math.abs(Math.log10(placed) - Math.log10(target));

export type LogGrade = { pts: number; label: string; factor: number };
/** 어긋남 → 점수: 0.05 자릿수 이내(약 12 %) 3점, 0.15(약 41 %) 2점, 0.3(2배) 1점 */
export function logGrade(err: number): LogGrade {
  const factor = 10 ** err;
  if (err <= 0.05) return { pts: 3, label: '정확해요', factor };
  if (err <= 0.15) return { pts: 2, label: '거의 맞아요', factor };
  if (err <= 0.301) return { pts: 1, label: '2배 안쪽', factor };
  return { pts: 0, label: '자리가 달라요', factor };
}

/* ───────────────────────── MA08·MA10 최소제곱 직선 ───────────────────────── */

export interface Fit { a: number; b: number; r2: number; sse: number; residuals: number[]; xbar: number; ybar: number; sxy: number; sxx: number }

/** y = a·x + b 최소제곱(MA10 전문 카드 식 그대로) */
export function leastSquares(xs: readonly number[], ys: readonly number[]): Fit | undefined {
  const n = xs.length;
  if (n < 2 || ys.length !== n) return undefined;
  const xbar = xs.reduce((s, x) => s + x, 0) / n;
  const ybar = ys.reduce((s, y) => s + y, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (xs[i] - xbar) * (ys[i] - ybar); sxx += (xs[i] - xbar) ** 2; syy += (ys[i] - ybar) ** 2; }
  if (sxx === 0) return undefined;
  const a = sxy / sxx;
  const b = ybar - a * xbar;
  const residuals = xs.map((x, i) => ys[i] - (a * x + b));
  const sse = residuals.reduce((s, r) => s + r * r, 0);
  const r2 = syy === 0 ? 1 : 1 - sse / syy;
  return { a, b, r2, sse, residuals, xbar, ybar, sxy, sxx };
}
/** 아무 직선의 잔차 제곱합 */
export const sseOf = (xs: readonly number[], ys: readonly number[], a: number, b: number) => xs.reduce((s, x, i) => s + (ys[i] - (a * x + b)) ** 2, 0);
/** 직선이 yTarget 에 닿는 x */
export const reachX = (a: number, b: number, yTarget: number) => (a === 0 ? NaN : (yTarget - b) / a);

export interface LineSet {
  id: string; label: string; sub: string; lesson: string;
  xs: number[]; ys: number[]; xName: string; yName: string; xUnit: string; yUnit: string;
  /** 양로그로 맞춘다(기울기 = 거듭제곱 지수) */
  loglog?: boolean;
  /** 이 y 에 닿는 날을 묻는다 */
  alarm?: number;
  xMax: number; yMin: number; yMax: number;
}
// 인렛 압력: 0–10일, P = 1.6 + 0.2t 에 잔차를 얹었다. 잔차는 합 0·Σt·e = 0 이 되게 골라 최소제곱이 레슨 직선 그대로 나온다.
const NOISE = [0, 0.05, -0.05, -0.05, 0.05, 0, 0.05, -0.05, -0.05, 0.05, 0];
export const LINE_SETS: readonly LineSet[] = [
  {
    id: 'inlet', label: '인렛 압력 트렌드', sub: 'MA08 — 0일 1.6 · 10일 3.6 kPa', lesson: 'MA08',
    xs: NOISE.map((_, i) => i), ys: NOISE.map((e, i) => Number((1.6 + 0.2 * i + e).toFixed(2))),
    xName: '날', yName: '압력', xUnit: '일', yUnit: 'kPa', alarm: 4.0, xMax: 14, yMin: 0, yMax: 5,
  },
  {
    id: 'cal', label: '세 점 교정', sub: 'MA10 — 0·50·100 → 1·50·102', lesson: 'MA10',
    xs: [0, 50, 100], ys: [1, 50, 102], xName: '기준', yName: '표시', xUnit: 'ppm', yUnit: 'ppm', xMax: 110, yMin: 0, yMax: 110,
  },
  {
    id: 'fan', label: '팬 회전수–동력(양로그)', sub: 'MA08 풀이 ② — 기울기 = 지수 n', lesson: 'MA08',
    xs: [900, 1200, 1500, 1800], ys: [0.3375, 0.8, 1.5625, 2.7], xName: '회전수', yName: '동력', xUnit: 'rpm', yUnit: 'kW',
    loglog: true, xMax: 2000, yMin: 0.2, yMax: 4,
  },
];

/* ───────────────────────── MA09 √ 차압–유량 ───────────────────────── */

export type SqrtRes = { ok: true; Q2: number; dP2: number; linQ: number; steps: string[] } | Fail;

/** 같은 노즐·오리피스: Q₂ = Q₁ √(ΔP₂/ΔP₁) */
export function sqrtFlow(Q1: number, dP1: number, dP2: number): SqrtRes {
  if (!pos(Q1) || !pos(dP1)) return fail('기준 점의 유량과 차압은 0보다 커야 해요.');
  if (!ok(dP2) || dP2 < 0) return fail('새 차압은 0 이상이어야 해요.');
  const r = dP2 / dP1;
  const Q2 = Q1 * Math.sqrt(r);
  return {
    ok: true, Q2, dP2, linQ: Q1 * r,
    steps: [
      `차압 비 = ${g(dP2, 4)} ÷ ${g(dP1, 4)} = ${g(r, 4)}`,
      `√${g(r, 4)} = ${g(Math.sqrt(r), 4)}`,
      `Q₂ = ${g(Q1, 4)} × ${g(Math.sqrt(r), 4)} = ${g(Q2, 4)}`,
      `비례로 착각하면 ${g(Q1, 4)} × ${g(r, 4)} = ${g(Q1 * r, 4)} — 틀린 답`,
    ],
  };
}
/** 거꾸로: Q₂ 를 내려면 ΔP₂ = ΔP₁ (Q₂/Q₁)² */
export function dpFor(Q1: number, dP1: number, Q2: number): SqrtRes {
  if (!pos(Q1) || !pos(dP1)) return fail('기준 점의 유량과 차압은 0보다 커야 해요.');
  if (!ok(Q2) || Q2 < 0) return fail('원하는 유량은 0 이상이어야 해요.');
  const r = Q2 / Q1;
  const dP2 = dP1 * r * r;
  return {
    ok: true, Q2, dP2, linQ: dP1 * r,
    steps: [
      `유량 비 = ${g(Q2, 4)} ÷ ${g(Q1, 4)} = ${g(r, 4)}`,
      `차압 비 = ${g(r, 4)}² = ${g(r * r, 4)}`,
      `ΔP₂ = ${g(dP1, 4)} × ${g(r * r, 4)} = ${g(dP2, 4)}`,
    ],
  };
}

/* ───────────────────────── MA10 보간 ───────────────────────── */

export type InterpRes = { ok: true; y: number; t: number; extrap: boolean; steps: string[] } | Fail;

/** 두 점 사이 직선(lin) 또는 ln y 직선(log) 보간 */
export function interp(x1: number, y1: number, x2: number, y2: number, x: number, mode: 'lin' | 'log' = 'lin'): InterpRes {
  if (![x1, y1, x2, y2, x].every(ok)) return fail('다섯 칸을 모두 숫자로 넣어 주세요.');
  if (x1 === x2) return fail('두 줄의 x 가 같으면 기울기를 정할 수 없어요.');
  if (mode === 'log' && (y1 <= 0 || y2 <= 0)) return fail('로그 보간은 y 가 0보다 클 때만 돼요.');
  const t = (x - x1) / (x2 - x1);
  const extrap = t < 0 || t > 1;
  if (mode === 'lin') {
    const k = (y2 - y1) / (x2 - x1);
    const y = y1 + (x - x1) * k;
    return {
      ok: true, y, t, extrap,
      steps: [
        `간 몫 = (${g(x, 5)} − ${g(x1, 5)}) ÷ (${g(x2, 5)} − ${g(x1, 5)}) = ${g(t, 4)}`,
        `기울기 = (${g(y2, 5)} − ${g(y1, 5)}) ÷ (${g(x2, 5)} − ${g(x1, 5)}) = ${g(k, 4)}`,
        `y = ${g(y1, 5)} + (${g(x - x1, 5)}) × ${g(k, 4)} = ${g(y, 5)}`,
      ],
    };
  }
  const l1 = Math.log(y1), l2 = Math.log(y2);
  const y = Math.exp(l1 + t * (l2 - l1));
  return {
    ok: true, y, t, extrap,
    steps: [
      `간 몫 = (${g(x, 5)} − ${g(x1, 5)}) ÷ (${g(x2, 5)} − ${g(x1, 5)}) = ${g(t, 4)}`,
      `ln y₁ = ${g(l1, 5)}, ln y₂ = ${g(l2, 5)}`,
      `ln y = ${g(l1, 5)} + ${g(t, 4)} × (${g(l2 - l1, 5)}) = ${g(l1 + t * (l2 - l1), 5)}`,
      `y = e^(${g(l1 + t * (l2 - l1), 5)}) = ${g(y, 5)}`,
    ],
  };
}

/* ───────────────────────── MA11 퍼지(지수 감쇠) ───────────────────────── */

export const LN2 = Math.log(2);

export type PurgeRes = { ok: true; tau: number; t: number; n: number; ratio: number; tLel?: number; steps: string[] } | Fail;

/**
 * 완전 혼합 퍼지: C = C₀ e^(−t/τ), τ = V/Q(분).
 * V [L], Q [L/min], C₀·C·LEL 은 같은 단위(vol%).
 */
export function purge(V: number, Q: number, C0: number, C: number, lel?: number): PurgeRes {
  if (!pos(V) || !pos(Q)) return fail('부피와 유량은 0보다 커야 해요.');
  if (!pos(C0) || !pos(C)) return fail('처음 농도와 목표 농도는 0보다 커야 해요.');
  if (C >= C0) return fail('목표 농도가 처음 농도보다 낮아야 퍼지로 줄일 수 있어요.');
  const tau = V / Q;
  const ratio = C0 / C;
  const t = tau * Math.log(ratio);
  const n = (Q * t) / V;
  const steps = [
    `τ = V ÷ Q = ${g(V, 4)} L ÷ ${g(Q, 4)} L/min = ${g(tau, 4)} min (${g(tau * 60, 4)} s)`,
    `줄일 배수 = ${g(C0, 4)} ÷ ${g(C, 4)} = ${g(ratio, 4)}`,
    `t = τ × ln(${g(ratio, 4)}) = ${g(tau, 4)} × ${g(Math.log(ratio), 4)} = ${g(t, 4)} min (${g(t * 60, 4)} s)`,
    `흘린 부피 배수 n = Q × t ÷ V = ${g(n, 3)}배 (C/C₀ = e^(−${g(n, 3)}))`,
  ];
  let tLel: number | undefined;
  if (lel !== undefined && pos(lel)) {
    if (C0 > lel) {
      tLel = tau * Math.log(C0 / lel);
      steps.push(`LEL ${g(lel, 3)} vol% 아래로: τ × ln(${g(C0, 4)} ÷ ${g(lel, 3)}) = ${g(tLel, 3)} min`);
    } else steps.push(`처음부터 LEL(${g(lel, 3)} vol%) 아래예요.`);
  }
  return { ok: true, tau, t, n, ratio, tLel, steps };
}
/** 남은 몫 C/C₀ */
export const purgeFrac = (tMin: number, tau: number) => Math.exp(-tMin / tau);
/** 반감기 → 시상수 */
export const tauFromHalf = (half: number) => half / LN2;

/** 레슨이 쓰는 폭발 하한(vol%) — chem L25·L34 와 같은 글자 */
export const LEL_GASES: readonly { id: string; label: string; lel: number }[] = [
  { id: 'ch4', label: '메탄 5.0', lel: 5.0 },
  { id: 'h2', label: '수소 4.0', lel: 4.0 },
  { id: 'c3h8', label: '프로판 2.1', lel: 2.1 },
];

/* ───────────────────────── MA12 관·탱크 ───────────────────────── */

export const circleArea = (d: number) => (Math.PI * d * d) / 4;

export type PipeRes = { ok: true; A: number; v: number; steps: string[] } | Fail;
/** Q [L/min], 안지름 d [mm] → 단면적 [m²]·평균 유속 [m/s] */
export function pipe(QLpm: number, dMm: number): PipeRes {
  if (!pos(QLpm) || !pos(dMm)) return fail('유량과 안지름은 0보다 커야 해요.');
  const q = QLpm / 60000;
  const d = dMm / 1000;
  const A = circleArea(d);
  const v = q / A;
  return {
    ok: true, A, v,
    steps: [
      `Q = ${g(QLpm, 4)} ÷ 60,000 = ${g(q, 4)} m³/s`,
      `A = π × ${g(d, 4)}² ÷ 4 = ${g(A, 4)} m²`,
      `v = Q ÷ A = ${g(q, 4)} ÷ ${g(A, 4)} = ${g(v, 4)} m/s`,
    ],
  };
}

export type VTankRes = { ok: true; A: number; Vfull: number; V: number; perCm: number; steps: string[] } | Fail;
/** 세운 원통: 안지름 D [m], 높이 H [m], 수위 h [m] → L */
export function vertTank(D: number, H: number, h: number): VTankRes {
  if (!pos(D) || !pos(H)) return fail('지름과 높이는 0보다 커야 해요.');
  if (!ok(h) || h < 0 || h > H) return fail('수위는 0과 탱크 높이 사이여야 해요.');
  const A = circleArea(D);
  const Vfull = A * H * 1000, V = A * h * 1000;
  return {
    ok: true, A, Vfull, V, perCm: A * 0.01 * 1000,
    steps: [
      `바닥 넓이 A = π × ${g(D, 4)}² ÷ 4 = ${g(A, 4)} m²`,
      `전체 = ${g(A, 4)} × ${g(H, 4)} = ${g(A * H, 4)} m³ = ${g(Vfull, 4)} L`,
      `수위 ${g(h, 4)} m → ${g(A, 4)} × ${g(h, 4)} = ${g(A * h, 4)} m³ = ${g(V, 4)} L`,
      `수위 1 cm = ${g(A * 10, 3)} L (세운 원통은 부피 ∝ 수위)`,
    ],
  };
}
/** 누운 원통: 수위/지름 몫 → 부피 몫 (활꼴 넓이 ÷ 원 넓이) */
export function horizFrac(hFrac: number): number {
  const x = Math.min(1, Math.max(0, hFrac));
  const r = 1, h = 2 * x;
  const seg = r * r * Math.acos((r - h) / r) - (r - h) * Math.sqrt(Math.max(0, 2 * r * h - h * h));
  return seg / (Math.PI * r * r);
}
export type HTankRes = { ok: true; frac: number; Vfull: number; V: number; steps: string[] } | Fail;
/** 누운 원통: 안지름 D [m], 길이 L [m], 수위 h [m] (양 끝 접시 제외) */
export function horizTank(D: number, L: number, h: number): HTankRes {
  if (!pos(D) || !pos(L)) return fail('지름과 길이는 0보다 커야 해요.');
  if (!ok(h) || h < 0 || h > D) return fail('수위는 0과 지름 사이여야 해요.');
  const r = D / 2;
  const seg = r * r * Math.acos((r - h) / r) - (r - h) * Math.sqrt(Math.max(0, 2 * r * h - h * h));
  const Vfull = circleArea(D) * L * 1000;
  const frac = horizFrac(h / D);
  return {
    ok: true, frac, Vfull, V: seg * L * 1000,
    steps: [
      `r = ${g(r, 4)} m, 수위 h = ${g(h, 4)} m (지름의 ${f((h / D) * 100, 1)} %)`,
      `활꼴 넓이 = r² × arccos((r − h) ÷ r) − (r − h) × √(2rh − h²) = ${g(seg, 4)} m²`,
      `부피 = ${g(seg, 4)} × ${g(L, 4)} = ${g(seg * L, 4)} m³ = ${g(seg * L * 1000, 4)} L`,
      `가득 = ${g(Vfull, 4)} L → 부피 ${f(frac * 100, 1)} % (수위 ${f((h / D) * 100, 1)} %와 다름)`,
    ],
  };
}

/* ───────────────────────── MA14 벡터 ───────────────────────── */

const RAD = Math.PI / 180;
export interface Vec { F: number; deg: number }
export const comps = (v: Vec) => ({ x: v.F * Math.cos(v.deg * RAD), y: v.F * Math.sin(v.deg * RAD) });
export function polar(x: number, y: number): Vec {
  return { F: Math.hypot(x, y), deg: Math.atan2(y, x) / RAD };
}
export function resultant(vs: readonly Vec[]) {
  let x = 0, y = 0;
  const steps: string[] = [];
  vs.forEach((v, i) => {
    const c = comps(v);
    x += c.x; y += c.y;
    steps.push(`F${i + 1}: x = ${g(v.F, 4)} × cos ${f(v.deg, 1)}° = ${f(c.x, 1)} N, y = ${g(v.F, 4)} × sin ${f(v.deg, 1)}° = ${f(c.y, 1)} N`);
  });
  const p = polar(x, y);
  steps.push(`Rx = ${f(x, 1)} N, Ry = ${f(y, 1)} N`);
  steps.push(`R = √(${f(x, 1)}² + ${f(y, 1)}²) = ${f(p.F, 1)} N, 방향 = arctan(Ry ÷ Rx) = ${f(p.deg, 1)}°`);
  return { x, y, R: p.F, deg: p.deg, steps };
}
/** 두 줄 슬링: 각 줄이 수직에서 θ → T = W ÷ (2 cos θ) */
export function sling(W: number, thetaDeg: number) {
  const c = Math.cos(thetaDeg * RAD);
  return { T: W / (2 * c), cos: c, squeeze: (W / 2) * Math.tan(thetaDeg * RAD) };
}

/* ───────────────────────── MA15 접선·리크 레이트 ───────────────────────── */

export interface Curve {
  id: string; label: string; sub: string;
  fn: (x: number) => number; d: (x: number) => number;
  x0: number; x1: number; y0: number; y1: number;
  xName: string; yName: string; xUnit: string; yUnit: string; slopeUnit: string; start: number;
}
const sensor = (t: number) => 25 + 60 * (1 - Math.exp(-t / 12));
export const CURVES: readonly Curve[] = [
  {
    id: 'sensor', label: '온도 센서 응답', sub: 'MA11 — 25 → 85 °C, τ 12 s', fn: sensor, d: (t) => 5 * Math.exp(-t / 12),
    x0: 0, x1: 60, y0: 20, y1: 90, xName: '시간', yName: '온도', xUnit: 's', yUnit: '°C', slopeUnit: '°C/s', start: 12,
  },
  {
    id: 'eff', label: '펌프 효율 곡선', sub: 'MA15 풀이 ② — 꼭대기 찾기', fn: (q) => 100 * (0.016 * q - 0.0001 * q * q), d: (q) => 100 * (0.016 - 0.0002 * q),
    x0: 0, x1: 160, y0: 0, y1: 70, xName: '유량', yName: '효율', xUnit: 'L/min', yUnit: '%', slopeUnit: '%/(L/min)', start: 40,
  },
  {
    id: 'rise', label: '압력 상승 시험', sub: 'MA15 풀이 ① — 10 → 70 Pa / 5분', fn: (t) => 10 + 0.2 * t, d: () => 0.2,
    x0: 0, x1: 300, y0: 0, y1: 80, xName: '시간', yName: '압력', xUnit: 's', yUnit: 'Pa', slopeUnit: 'Pa/s', start: 150,
  },
];
/** 할선 기울기 (f(x + h) − f(x)) ÷ h — h 를 줄이면 접선 기울기에 다가간다 */
export const secant = (fn: (x: number) => number, x: number, h: number) => (fn(x + h) - fn(x)) / h;

export type LeakRes = { ok: true; rate: number; paM3s: number; mbarLs: number; steps: string[] } | Fail;
/** 압력 상승 시험: Q = V × ΔP/Δt. V [L], ΔP [Pa], Δt [s] */
export function leakRate(VL: number, dPa: number, dts: number): LeakRes {
  if (!pos(VL) || !pos(dts)) return fail('부피와 시간은 0보다 커야 해요.');
  if (!ok(dPa)) return fail('압력 변화를 숫자로 넣어 주세요.');
  const V = VL / 1000;
  const rate = dPa / dts;
  const paM3s = V * rate;
  return {
    ok: true, rate, paM3s, mbarLs: paM3s * 10,
    steps: [
      `V = ${g(VL, 4)} L = ${g(V, 4)} m³`,
      `ΔP/Δt = ${g(dPa, 4)} Pa ÷ ${g(dts, 4)} s = ${g(rate, 4)} Pa/s`,
      `Q = ${g(V, 4)} × ${g(rate, 4)} = ${g(paM3s, 3)} Pa·m³/s`,
      `1 Pa·m³/s = 10 mbar·L/s → ${g(paM3s * 10, 3)} mbar·L/s`,
    ],
  };
}

/* ───────────────────────── MA16 넓이 적산 ───────────────────────── */

export interface Series {
  id: string; label: string; sub: string;
  t: number[]; y: number[];
  /** step: 다음 점까지 값 유지(계단) · linear: 점 사이 직선 */
  kind: 'step' | 'linear';
  tUnit: 'h' | 'min'; yUnit: string; yMax: number;
}
export const SERIES: readonly Series[] = [
  { id: 'lng', label: '하루 LNG 유량', sub: 'MA16 — 30·50·30 L/min', t: [0, 8, 20, 24], y: [30, 50, 30, 30], kind: 'step', tUnit: 'h', yUnit: 'L/min', yMax: 60 },
  { id: 'water', label: '10분 간격 순환수', sub: 'MA16 풀이 ① — 사다리꼴', t: [0, 10, 20, 30], y: [40, 46, 52, 44], kind: 'linear', tUnit: 'min', yUnit: 'L/min', yMax: 60 },
];
export type IntMethod = 'trap' | 'left';
export interface IntPiece { t0: number; t1: number; y0: number; y1: number; area: number }
export interface IntRes { total: number; avg: number; minutes: number; pieces: IntPiece[] }

/** 구간 [a, b] 의 넓이(L/min × min = L). 시간 단위가 h 면 60을 곱해 분으로 */
export function integrate(s: Pick<Series, 't' | 'y' | 'kind' | 'tUnit'>, a: number, b: number, method: IntMethod = 'trap'): IntRes {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  const k = s.tUnit === 'h' ? 60 : 1;
  const at = (i: number, x: number) => {
    if (s.kind === 'step' || method === 'left') return s.y[i];
    const u = (x - s.t[i]) / (s.t[i + 1] - s.t[i]);
    return s.y[i] + u * (s.y[i + 1] - s.y[i]);
  };
  const pieces: IntPiece[] = [];
  let total = 0;
  for (let i = 0; i < s.t.length - 1; i++) {
    const t0 = Math.max(lo, s.t[i]), t1 = Math.min(hi, s.t[i + 1]);
    if (t1 <= t0) continue;
    const y0 = at(i, t0), y1 = s.kind === 'step' || method === 'left' ? y0 : at(i, t1);
    const area = ((y0 + y1) / 2) * (t1 - t0) * k;
    total += area;
    pieces.push({ t0, t1, y0, y1, area });
  }
  const minutes = (hi - lo) * k;
  return { total, avg: minutes > 0 ? total / minutes : NaN, minutes, pieces };
}

/* ───────────────────────── MA18 에너지 흐름 ───────────────────────── */

export const G0 = 9.80665;
export interface EnergyRes {
  ok: true;
  /** 물이 받는 동력(수동력) W — 축 출력에서 시작하면 undefined */
  Pw?: number;
  Pshaft: number; Pin: number; lossPump: number; lossMotor: number; overall: number;
  kWh: number; cost: number; steps: string[];
}
/** 펌프 계통: 수동력 ρgQH → ÷ 펌프 효율 = 축동력 → ÷ 모터 효율 = 전기 입력 */
export function energyHyd(QLpm: number, H: number, etaP: number, etaM: number, hours: number, price: number): EnergyRes | Fail {
  if (!pos(QLpm) || !pos(H)) return fail('유량과 양정은 0보다 커야 해요.');
  if (!(etaP > 0 && etaP <= 1) || !(etaM > 0 && etaM <= 1)) return fail('효율은 0보다 크고 1 이하예요(예: 0.6).');
  const q = QLpm / 60000;
  const Pw = 1000 * G0 * q * H;
  const Pshaft = Pw / etaP, Pin = Pshaft / etaM;
  const kWh = (Pin / 1000) * (pos(hours) ? hours : 0);
  return {
    ok: true, Pw, Pshaft, Pin, lossPump: Pshaft - Pw, lossMotor: Pin - Pshaft, overall: etaP * etaM, kWh, cost: kWh * (ok(price) ? price : 0),
    steps: [
      `Q = ${g(QLpm, 4)} L/min = ${g(q, 4)} m³/s`,
      `수동력 = ρ g Q H = 1,000 × 9.80665 × ${g(q, 4)} × ${g(H, 4)} = ${f(Pw, 1)} W`,
      `축동력 = ${f(Pw, 1)} ÷ ${g(etaP, 3)} = ${f(Pshaft, 0)} W`,
      `전기 입력 = ${f(Pshaft, 0)} ÷ ${g(etaM, 3)} = ${f(Pin, 0)} W`,
      `종합 효율 = ${g(etaP, 3)} × ${g(etaM, 3)} = ${g(etaP * etaM, 3)} (${f(etaP * etaM * 100, 1)} %)`,
      `전력량 = ${g(Pin / 1000, 4)} kW × ${f(hours, 0)} h = ${f(kWh, 0)} kWh`,
    ],
  };
}
/** 축 출력(명판 kW)에서 시작: 전기 입력 = 축 ÷ 모터 효율 */
export function energyShaft(PshaftKW: number, etaM: number, hours: number, price: number): EnergyRes | Fail {
  if (!pos(PshaftKW)) return fail('축 출력은 0보다 커야 해요.');
  if (!(etaM > 0 && etaM <= 1)) return fail('효율은 0보다 크고 1 이하예요(예: 0.85).');
  const Pshaft = PshaftKW * 1000, Pin = Pshaft / etaM;
  const kWh = (Pin / 1000) * (pos(hours) ? hours : 0);
  return {
    ok: true, Pshaft, Pin, lossPump: 0, lossMotor: Pin - Pshaft, overall: etaM, kWh, cost: kWh * (ok(price) ? price : 0),
    steps: [
      `전기 입력 = ${g(PshaftKW, 4)} kW ÷ ${g(etaM, 3)} = ${g(Pin / 1000, 4)} kW`,
      `모터 손실(열) = ${g(Pin / 1000, 4)} − ${g(PshaftKW, 4)} = ${g((Pin - Pshaft) / 1000, 3)} kW`,
      `전력량 = ${g(PshaftKW, 4)} ÷ ${g(etaM, 3)} × ${f(hours, 0)} h = ${f(kWh, 0)} kWh (중간 반올림 없이)`,
    ],
  };
}

/* ───────────────────────── MA22 통계 ───────────────────────── */

/** 붙여 넣은 글에서 숫자만(쉼표·공백·줄바꿈·세미콜론으로 나눔). 숫자가 아닌 조각은 bad 로 */
export function parseValues(text: string): { xs: number[]; bad: string[] } {
  const xs: number[] = [], bad: string[] = [];
  for (const tok of text.replace(/[−–]/g, '-').split(/[\s,;]+/)) {
    if (!tok) continue;
    const v = Number(tok);
    if (Number.isFinite(v)) xs.push(v); else bad.push(tok);
  }
  return { xs, bad };
}

export interface Stats { n: number; mean: number; median: number; min: number; max: number; range: number; sum: number; ss: number; s: number; se: number; lo2: number; hi2: number }
export function stats(xs: readonly number[]): Stats | undefined {
  const n = xs.length;
  if (n < 2) return undefined;
  const sum = xs.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const so = [...xs].sort((a, b) => a - b);
  const median = n % 2 ? so[(n - 1) / 2] : (so[n / 2 - 1] + so[n / 2]) / 2;
  const ss = xs.reduce((a, x) => a + (x - mean) ** 2, 0);
  const s = Math.sqrt(ss / (n - 1));
  return { n, mean, median, min: so[0], max: so[n - 1], range: so[n - 1] - so[0], sum, ss, s, se: s / Math.sqrt(n), lo2: mean - 2 * s, hi2: mean + 2 * s };
}
/** 1·2·5 × 10ⁿ 로 둥근 칸 너비(스터지스 칸 수 1 + log₂ n 을 기준) */
export function autoWidth(xs: readonly number[]): number {
  const st = stats(xs);
  if (!st || st.range === 0) return 1;
  const k = Math.ceil(1 + Math.log2(st.n));
  const raw = st.range / k;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}
export interface Bin { lo: number; hi: number; count: number }
/** [lo, hi) 칸, 마지막 칸은 최댓값을 포함 */
export function bins(xs: readonly number[], width: number): Bin[] {
  if (!xs.length || !(width > 0)) return [];
  const min = Math.min(...xs), max = Math.max(...xs);
  const start = Math.floor(min / width + 1e-9) * width;
  const k = Math.max(1, Math.floor((max - start) / width + 1e-9) + 1);
  if (k > 200) return [];
  const out: Bin[] = Array.from({ length: k }, (_, i) => ({ lo: start + i * width, hi: start + (i + 1) * width, count: 0 }));
  for (const x of xs) out[Math.min(k - 1, Math.floor((x - start) / width + 1e-9))].count++;
  return out;
}
export const normalPdf = (x: number, mu: number, s: number) => Math.exp(-0.5 * ((x - mu) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
export function statSteps(st: Stats): string[] {
  return [
    `합 = ${f(st.sum, 4)}, n = ${st.n} → 평균 x̄ = ${f(st.sum, 4)} ÷ ${st.n} = ${g(st.mean, 4)}`,
    `제곱합 Σ(x − x̄)² = ${g(st.ss, 4)}`,
    `s = √(${g(st.ss, 4)} ÷ ${st.n - 1}) = √${g(st.ss / (st.n - 1), 4)} = ${g(st.s, 3)}`,
    `평소 폭 x̄ ± 2s = ${g(st.mean, 4)} ± ${g(2 * st.s, 3)} = ${g(st.lo2, 3)} ~ ${g(st.hi2, 3)}`,
    `평균의 표준 오차 = s ÷ √n = ${g(st.s, 3)} ÷ ${g(Math.sqrt(st.n), 4)} = ${g(st.se, 3)}`,
  ];
}
