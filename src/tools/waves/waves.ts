// 파형 실험실 — 계산만(순수 함수). 화면(index.tsx·*Panel.tsx)은 여기 값을 그대로 보여 준다.
// 숫자는 레슨과 같은 글자: MA21(실효값·파고율·푸리에·맥놀이·FFT 눈금) · EL09(평균값·파형률) · EL10(X_L·X_C·Z·θ)
// EL11(역률) · EL12(√3·평형 합 0) · EL14(THD·실효값) · EL30(오실로스코프 칸·전류 불평형 NEMA 정의). 검사: waves.test.ts

export const SQRT2 = Math.SQRT2;
export const SQRT3 = Math.sqrt(3);
const TAU = 2 * Math.PI;
const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** 한국어 숫자 표시(−0 은 0, 자릿수 고정 아님) */
export function fmt(v: number, d = 2): string {
  if (!Number.isFinite(v)) return '—';
  const x = Number(v.toFixed(d));
  return (x === 0 ? 0 : x).toLocaleString('ko-KR', { maximumFractionDigits: d });
}

// ───────────────────────── 1. 파형과 실효값 ─────────────────────────
export type Shape = 'sine' | 'square' | 'triangle';
export const SHAPES: readonly { id: Shape; label: string }[] = [
  { id: 'sine', label: '사인파' }, { id: 'square', label: '네모파' }, { id: 'triangle', label: '세모파' },
];

/** 한 주기 2π 짜리 모양 함수(최댓값 1) */
export function shapeAt(shape: Shape, x: number): number {
  const s = Math.sin(x);
  if (shape === 'sine') return s;
  if (shape === 'square') return s > 1e-12 ? 1 : s < -1e-12 ? -1 : 0;
  return (2 / Math.PI) * Math.asin(Math.max(-1, Math.min(1, s)));
}

export interface WaveStats {
  f: number; T: number; omega: number;
  peak: number; pp: number; rms: number; avgRect: number; crest: number; form: number;
  steps: string[];
}

/** 모양·최댓값·주파수 → 주기·피크·pk-pk·실효값·평균값(반 주기)·파고율·파형률 (EL09·MA21) */
export function waveStats(shape: Shape, peak: number, f: number, unit = 'V'): WaveStats {
  const T = 1 / f;
  const rmsK = shape === 'sine' ? 1 / SQRT2 : shape === 'square' ? 1 : 1 / SQRT3;
  const avgK = shape === 'sine' ? 2 / Math.PI : shape === 'square' ? 1 : 0.5;
  const rms = peak * rmsK;
  const avgRect = peak * avgK;
  const crest = 1 / rmsK;
  const form = rmsK / avgK;
  const u = ` ${unit}`;
  const steps = [
    `주기 T = 1 ÷ f = 1 ÷ ${fmt(f, 2)} Hz = ${fmt(T * 1000, 2)} ms`,
    `각주파수 ω = 2πf = 2π × ${fmt(f, 2)} = ${fmt(TAU * f, 1)} rad/s`,
    `피크–피크 = 2 × 최댓값 = 2 × ${fmt(peak, 1)} = ${fmt(2 * peak, 1)}${u}`,
    shape === 'sine'
      ? `실효값 = 최댓값 ÷ √2 = ${fmt(peak, 1)} ÷ 1.414 = ${fmt(rms, 1)}${u} (사인파 전용 식)`
      : shape === 'square'
        ? `실효값 = 최댓값 (네모파는 늘 ±최댓값이라 제곱 평균 = 최댓값²) = ${fmt(rms, 1)}${u}`
        : `실효값 = 최댓값 ÷ √3 = ${fmt(peak, 1)} ÷ 1.732 = ${fmt(rms, 1)}${u} (곧은 오르막의 제곱 평균 ⅓)`,
    shape === 'sine'
      ? `평균값(반 주기) = 2 × 최댓값 ÷ π = 0.637 × ${fmt(peak, 1)} = ${fmt(avgRect, 1)}${u}`
      : shape === 'square'
        ? `평균값(반 주기) = 최댓값 = ${fmt(avgRect, 1)}${u}`
        : `평균값(반 주기) = 최댓값 ÷ 2 = ${fmt(avgRect, 1)}${u}`,
    `파고율 = 최댓값 ÷ 실효값 = ${fmt(crest, 3)} · 파형률 = 실효값 ÷ 평균값 = ${fmt(form, 3)}`,
  ];
  return { f, T, omega: TAU * f, peak, pp: 2 * peak, rms, avgRect, crest, form, steps };
}

/** 수치 실효값(제곱 → 평균 → 제곱근) — True RMS 계측기가 하는 일. 검사에서 위 식과 대조. */
export function numericRms(fn: (x: number) => number, n = 20000): number {
  let s = 0;
  for (let i = 0; i < n; i++) { const v = fn(((i + 0.5) / n) * TAU); s += v * v; }
  return Math.sqrt(s / n);
}

/** 오실로스코프: 한 주기가 차지한 칸 수 × 시간/칸 → 주파수 (EL30: 4칸 × 5 ms = 20 ms → 50 Hz) */
export function scopeFreq(divs: number, msPerDiv: number): number {
  return 1000 / (divs * msPerDiv);
}
/** 주파수 → 한 주기가 차지할 칸 수 (60 Hz, 5 ms/칸 → 약 3.3칸) */
export function divsPerPeriod(f: number, msPerDiv: number): number {
  return 1000 / f / msPerDiv;
}

// ───────────────────────── 2. 페이저 (R–L–C 직렬) ─────────────────────────
export interface RlcInput { R: number; Lm: number; Cu: number; f: number; V: number }
export interface RlcResult {
  ok: boolean; msg?: string;
  XL: number; XC: number; X: number; Z: number; thetaDeg: number; I: number;
  VR: number; VL: number; VC: number; PF: number; P: number; Q: number; S: number;
  kind: '지상' | '진상' | '동상'; f0?: number; steps: string[];
}

/** 직렬 R–L–C. L 은 mH, C 는 µF(0 = 커패시터 없음 → 전선과 같아 X_C = 0). EL10·EL11 */
export function rlcSeries({ R, Lm, Cu, f, V }: RlcInput): RlcResult {
  const L = Lm / 1000;
  const C = Cu / 1e6;
  const w = TAU * f;
  const XL = w * L;
  const XC = C > 0 ? 1 / (w * C) : 0;
  const X = XL - XC;
  const Z = Math.hypot(R, X);
  const base = { XL, XC, X, Z, thetaDeg: 0, I: 0, VR: 0, VL: 0, VC: 0, PF: 1, P: 0, Q: 0, S: 0, kind: '동상' as const, steps: [] as string[] };
  if (!(Z > 1e-9) || !(R >= 0) || !(f > 0)) return { ...base, ok: false, msg: '임피던스가 0이면 전류가 끝없이 커져요(단락). R 이나 L 을 조금 넣어 주세요.' };
  const theta = Math.atan2(X, R);
  const thetaDeg = deg(theta);
  const I = V / Z;
  const PF = Math.cos(theta);
  const S = V * I;
  const P = S * PF;
  const Q = S * Math.sin(theta);
  const kind = Math.abs(thetaDeg) < 0.05 ? '동상' : X > 0 ? '지상' : '진상';
  const f0 = L > 0 && C > 0 ? 1 / (TAU * Math.sqrt(L * C)) : undefined;
  const steps = [
    `X_L = 2πfL = 2π × ${fmt(f, 0)} × ${fmt(L, 4)} H = ${fmt(XL, 2)} Ω`,
    C > 0 ? `X_C = 1 ÷ (2πfC) = 1 ÷ (2π × ${fmt(f, 0)} × ${fmt(Cu, 1)}×10⁻⁶ F) = ${fmt(XC, 2)} Ω` : 'X_C = 0 (커패시터 없음 — 직렬에선 전선과 같아요)',
    `X = X_L − X_C = ${fmt(XL, 2)} − ${fmt(XC, 2)} = ${fmt(X, 2)} Ω`,
    `Z = √(R² + X²) = √(${fmt(R, 1)}² + ${fmt(X, 2)}²) = ${fmt(Z, 2)} Ω`,
    `θ = tan⁻¹(X ÷ R) = ${fmt(thetaDeg, 2)}° → 전류가 전압보다 ${kind === '지상' ? '늦어요(지상)' : kind === '진상' ? '앞서요(진상)' : '같은 박자(동상)'}`,
    `I = V ÷ Z = ${fmt(V, 0)} ÷ ${fmt(Z, 2)} = ${fmt(I, 3)} A`,
    `역률 = cos θ = ${fmt(PF, 3)} · P = V·I·cos θ = ${fmt(P, 0)} W · Q = ${fmt(Q, 0)} var · S = ${fmt(S, 0)} VA`,
    `V_R = I·R = ${fmt(I * R, 1)} V · V_L = I·X_L = ${fmt(I * XL, 1)} V${C > 0 ? ` · V_C = I·X_C = ${fmt(I * XC, 1)} V` : ''} (화살표 합 = ${fmt(V, 0)} V)`,
  ];
  if (f0) steps.push(`공진 주파수 f₀ = 1 ÷ (2π√(LC)) = ${fmt(f0, 1)} Hz`);
  return { ok: true, XL, XC, X, Z, thetaDeg, I, VR: I * R, VL: I * XL, VC: I * XC, PF, P, Q, S, kind, f0, steps };
}

// ───────────────────────── 3. 3상 ─────────────────────────
interface Cx { re: number; im: number }
const polar = (m: number, aDeg: number): Cx => ({ re: m * Math.cos(rad(aDeg)), im: m * Math.sin(rad(aDeg)) });
const sub = (a: Cx, b: Cx): Cx => ({ re: a.re - b.re, im: a.im - b.im });
const abs = (a: Cx) => Math.hypot(a.re, a.im);

export const PHASE_ANGLES: readonly [number, number, number] = [0, -120, 120];

export interface Unbalance { avg: number; maxDev: number; pct: number; naivePct: number; steps: string[] }

/** 불평형(%) = 평균에서 가장 먼 차이 ÷ 평균 × 100 — NEMA MG 1 정의(EL30). naivePct 는 «최대 − 최소» 함정 값. */
export function unbalance(vals: readonly number[], unit = 'A'): Unbalance {
  const n = vals.length;
  const avg = vals.reduce((a, b) => a + b, 0) / n;
  const maxDev = Math.max(...vals.map((v) => Math.abs(v - avg)));
  const pct = avg > 0 ? (maxDev / avg) * 100 : NaN;
  const naivePct = avg > 0 ? ((Math.max(...vals) - Math.min(...vals)) / avg) * 100 : NaN;
  const u = ` ${unit}`;
  const steps = [
    `평균 = (${vals.map((v) => fmt(v, 1)).join(' + ')}) ÷ ${n} = ${fmt(avg, 2)}${u}`,
    `평균에서 떨어진 정도: ${vals.map((v) => fmt(Math.abs(v - avg), 2)).join(' · ')}${u} → 가장 먼 차이 ${fmt(maxDev, 2)}${u}`,
    `불평형 = ${fmt(maxDev, 2)} ÷ ${fmt(avg, 2)} × 100 = ${fmt(pct, 1)} %`,
    `(함정) 최대 − 최소로 하면 ${fmt(naivePct, 1)} % — 규격 기준과 비교할 땐 쓰지 않아요`,
  ];
  return { avg, maxDev, pct, naivePct, steps };
}

export interface ThreePhase {
  line: [number, number, number];
  /** 세 상을 페이저로 더한 크기(실효값) — 평형이면 0, Y 4선식 전류라면 중성선 전류 */
  residual: number;
  ub: Unbalance;
}

/** 세 상 실효값과 위상(기본 0·−120·+120°) → 선간(두 상의 화살표 차이)·합·불평형 (EL12·EL30) */
export function threePhase(mags: readonly [number, number, number], angles: readonly [number, number, number] = PHASE_ANGLES, unit = 'V'): ThreePhase {
  const p = mags.map((m, i) => polar(m, angles[i]));
  const line: [number, number, number] = [abs(sub(p[0], p[1])), abs(sub(p[1], p[2])), abs(sub(p[2], p[0]))];
  const sum = p.reduce((a, b) => ({ re: a.re + b.re, im: a.im + b.im }), { re: 0, im: 0 });
  return { line, residual: abs(sum), ub: unbalance(mags, unit) };
}

/** 순간값: 실효값 m 짜리 사인파의 위상 x(rad)에서 값 */
export function phaseInst(mRms: number, angleDeg: number, x: number): number {
  return mRms * SQRT2 * Math.sin(x + rad(angleDeg));
}

// ───────────────────────── 4. 고조파·푸리에·샘플링·맥놀이 ─────────────────────────
export interface Harm { h: number; amp: number; phaseDeg: number }

/** THD = √(Σ Vh²) ÷ V1 (EL14). 고조파 크기는 기본파와 같은 기준(둘 다 실효값이거나 둘 다 %) */
export function thd(v1: number, amps: readonly number[]): number {
  return Math.sqrt(amps.reduce((a, v) => a + v * v, 0)) / v1;
}
/** 일그러진 파형의 실효값 = V1 × √(1 + THD²) = √(V1² + Σ Vh²) */
export function rmsWithHarmonics(v1: number, amps: readonly number[]): number {
  return Math.sqrt(v1 * v1 + amps.reduce((a, v) => a + v * v, 0));
}

/** 합성 파형의 순간값. x = 기본파 위상(rad), 성분 크기는 «최댓값 비율»(기본파 = 1) */
export function synth(x: number, harms: readonly Harm[], fundAmp = 1): number {
  let v = fundAmp * Math.sin(x);
  for (const k of harms) v += k.amp * Math.sin(k.h * x + rad(k.phaseDeg));
  return v;
}

export interface HarmResult {
  thdPct: number; rms: number; naivePct: number; steps: string[];
  rows: { h: number; f: number; pct: number; value: number }[];
}

/** 기본파 V1(실효값)과 고조파 % → 차수별 값·THD·실효값·함정(그냥 더하기) */
export function harmonicReport(v1: number, harms: readonly Harm[], baseHz: number, unit = 'V'): HarmResult {
  const act = harms.filter((k) => k.amp > 0).sort((a, b) => a.h - b.h);
  const rows = act.map((k) => ({ h: k.h, f: k.h * baseHz, pct: k.amp * 100, value: k.amp * v1 }));
  const vals = rows.map((r) => r.value);
  const t = thd(v1, vals);
  const rms = rmsWithHarmonics(v1, vals);
  const naivePct = (vals.reduce((a, b) => a + b, 0) / v1) * 100;
  const u = ` ${unit}`;
  const steps = rows.length === 0
    ? ['고조파가 없어요 → THD = 0 %, 실효값 = 기본파 그대로']
    : [
      `차수별 크기: ${rows.map((r) => `${r.h}차(${fmt(r.f, 0)} Hz) ${fmt(r.value, 2)}${u}`).join(' · ')}`,
      `제곱합 = ${rows.map((r) => `${fmt(r.value, 2)}²`).join(' + ')} = ${fmt(vals.reduce((a, v) => a + v * v, 0), 2)}`,
      `THD = √(제곱합) ÷ V₁ = ${fmt(Math.sqrt(vals.reduce((a, v) => a + v * v, 0)), 2)} ÷ ${fmt(v1, 1)} = ${fmt(t * 100, 2)} %`,
      `실효값 = V₁ × √(1 + THD²) = ${fmt(v1, 1)} × √(1 + ${fmt(t, 4)}²) = ${fmt(rms, 2)}${u}`,
      `(함정) 그냥 더하면 ${fmt(naivePct, 1)} % — 제곱합의 제곱근이 아니에요`,
    ];
  return { thdPct: t * 100, rms, naivePct, steps, rows };
}

/** 높이 ±1 네모파의 푸리에 계수 4 ÷ (πn), 홀수 n 만 (MA21: 1.27 · 0.42 · 0.25 …) */
export function squareCoeffs(terms: number): { n: number; c: number }[] {
  return Array.from({ length: terms }, (_, i) => { const n = 2 * i + 1; return { n, c: 4 / (Math.PI * n) }; });
}
/** 네모파 부분합(홀수 항 terms 개) */
export function squarePartial(x: number, terms: number): number {
  let v = 0;
  for (let i = 0; i < terms; i++) { const n = 2 * i + 1; v += (4 / (Math.PI * n)) * Math.sin(n * x); }
  return v;
}
/** 부분합의 가장 큰 값(모서리 튀어나옴, 깁스 — 항을 늘려도 점프 2 의 약 9 %가 남는다) */
export function squareOvershoot(terms: number, n = 4000): number {
  let m = 0;
  for (let i = 1; i < n; i++) m = Math.max(m, squarePartial((i / n) * Math.PI, terms));
  return m;
}

/** 샘플링: 보이는 박자(에일리어스) = |f − fs × 반올림(f ÷ fs)| (MA21·IN20) */
export function aliasFreq(f: number, fs: number): number {
  return Math.abs(f - fs * Math.round(f / fs));
}
export function nyquistOk(f: number, fs: number): boolean { return fs > 2 * f; }
/** FFT 눈금 Δf = 1 ÷ 기록 시간 */
export function fftResolution(recordS: number): number { return 1 / recordS; }
/** 두 박자를 가르려면 필요한 최소 기록 시간 = 1 ÷ 차이 */
export function recordFor(df: number): number { return 1 / df; }
export function rpmToHz(rpm: number): number { return rpm / 60; }

export interface Beat { f1: number; f2: number; fb: number; Tb: number; max: number; min: number; steps: string[] }
/** 맥놀이 — 두 블로워 rpm·진동 최댓값 (MA21 풀이 ②: 2,400·2,370 rpm → 0.5 Hz, 1.0 ~ 5.0 mm/s) */
export function beat(rpm1: number, rpm2: number, a1: number, a2: number, unit = 'mm/s'): Beat {
  const f1 = rpmToHz(rpm1);
  const f2 = rpmToHz(rpm2);
  const fb = Math.abs(f1 - f2);
  const Tb = fb > 0 ? 1 / fb : Infinity;
  const max = a1 + a2;
  const min = Math.abs(a1 - a2);
  const steps = [
    `f₁ = ${fmt(rpm1, 0)} ÷ 60 = ${fmt(f1, 2)} Hz · f₂ = ${fmt(rpm2, 0)} ÷ 60 = ${fmt(f2, 2)} Hz`,
    `맥놀이 주파수 = |f₁ − f₂| = ${fmt(fb, 2)} Hz${fb > 0 ? ` → 주기 1 ÷ ${fmt(fb, 2)} = ${fmt(Tb, 2)} s` : ' → 맥놀이 없음(같은 박자)'}`,
    `같은 위상일 때 ${fmt(a1, 1)} + ${fmt(a2, 1)} = ${fmt(max, 1)} ${unit} · 반대 위상일 때 |${fmt(a1, 1)} − ${fmt(a2, 1)}| = ${fmt(min, 1)} ${unit}`,
    fb > 0 ? `FFT 로 두 봉우리를 가르려면 Δf ≤ ${fmt(fb, 2)} Hz → 기록 시간 ≥ 1 ÷ ${fmt(fb, 2)} = ${fmt(recordFor(fb), 2)} s (실무는 그 몇 배)` : 'FFT 로 가를 두 박자가 없어요',
  ];
  return { f1, f2, fb, Tb, max, min, steps };
}
