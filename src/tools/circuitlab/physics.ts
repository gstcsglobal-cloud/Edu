// 회로 실험실 — 물–전기 비유 · RC/RL · 코일–자석 · 권수비 · 정류 · 듀티비–온도 · 접지 고장 전류.
// 계산은 전부 이 파일(순수 함수). 숫자는 EL01·EL07·EL08·EL13·EL18·EL19·EL27·SF05 레슨 그대로(physics.test.ts 가 대조).

/** 전자 1개의 전하(SI 2019 정의값). 레슨 표기 1.602×10⁻¹⁹ C */
export const E_CHARGE = 1.602176634e-19;

/* ───────── EL01 물–전기 비유 ───────── */
export interface Flow { I: number; Q: number; W: number; P: number; perSec: number; count: number }
/** 전압 V, 저항 R, 시간 t → 전류·전하량·에너지·전력·전자 수 */
export function flow(V: number, R: number, t: number): Flow {
  const I = V / R;
  const Q = I * t;
  return { I, Q, W: Q * V, P: V * I, perSec: I / E_CHARGE, count: Q / E_CHARGE };
}

/* ───────── EL07 RC·RL 과도 현상 ───────── */
export type RcMode = 'rc-charge' | 'rc-discharge' | 'rl-on' | 'rl-off';
export interface Transient {
  tau: number;
  /** 시간 t 의 값: RC 는 커패시터 전압(V), RL 은 코일 전류(A) */
  at: (t: number) => number;
  /** 같은 시각의 회로 전류(A) */
  iAt: (t: number) => number;
  final: number;
  energy: number;
  /** 처음 전류(A) */
  i0: number;
}
/** RC: x = C(F) · RL: x = L(H). 충전/켬은 0 에서 출발, 방전/끔은 가득 찬 데서 출발 */
export function transient(mode: RcMode, V: number, R: number, x: number): Transient {
  if (mode === 'rc-charge' || mode === 'rc-discharge') {
    const tau = R * x;
    const charge = mode === 'rc-charge';
    return {
      tau,
      at: (t) => (charge ? V * (1 - Math.exp(-t / tau)) : V * Math.exp(-t / tau)),
      iAt: (t) => (V / R) * Math.exp(-t / tau),
      final: charge ? V : 0,
      energy: 0.5 * x * V * V,
      i0: V / R,
    };
  }
  const tau = x / R;
  const I = V / R;
  const on = mode === 'rl-on';
  const at = (t: number) => (on ? I * (1 - Math.exp(-t / tau)) : I * Math.exp(-t / tau));
  return { tau, at, iAt: at, final: on ? I : 0, energy: 0.5 * x * I * I, i0: on ? 0 : I };
}
/** 1τ … 5τ 에 몇 % 차나(충전 꼴) */
export const tauPct = (n: number) => (1 - Math.exp(-n)) * 100;
/** 코일 전류 I 를 dt 만에 끊을 때 역기전력 v = L × I ÷ dt (EL07 풀이 ②) */
export const flyback = (L: number, I: number, dt: number) => (L * I) / dt;

/* ───────── EL08 코일–자석 유도 ───────── */
/** 패러데이: e = N × ΔΦ ÷ Δt. 자석이 길이 len(m)을 속도 v(m/s)로 지나면 Δt = len ÷ v */
export function faraday(N: number, dPhi: number, dt: number) { return (N * dPhi) / dt; }
export function magnetPass(N: number, dPhi: number, len: number, v: number) {
  const dt = len / v;
  return { dt, e: faraday(N, dPhi, dt) };
}
/** 움직이는 도체: e = B × l × v */
export const blv = (B: number, l: number, v: number) => B * l * v;

/* ───────── EL13 변압기 권수비 ───────── */
export interface Xfmr { a: number; V2: number; I2: number; I1: number; S: number; Z1: number; phi: number }
/** 이상 변압기: V₁/V₂ = N₁/N₂ = I₂/I₁. 부하 저항 RL(Ω), 주파수 f → 최대 자속 Φm = V₁ ÷ (4.44 f N₁) */
export function xfmr(V1: number, N1: number, N2: number, RL: number, fHz: number): Xfmr {
  const a = N1 / N2;
  const V2 = V1 / a;
  const I2 = V2 / RL;
  const I1 = I2 / a;
  return { a, V2, I2, I1, S: V2 * I2, Z1: a * a * RL, phi: V1 / (4.44 * fHz * N1) };
}

/* ───────── EL18 정류 ───────── */
export type RectKind = 'half' | 'bridge';
export const AVG_HALF = Math.SQRT2 / Math.PI;      // ≈ 0.45
export const AVG_FULL = (2 * Math.SQRT2) / Math.PI; // ≈ 0.9
export interface Rect { peak: number; avg: number; ripple: number; vdc: number; nDiode: number }
/**
 * 평활 없음 평균 = 0.45·0.9 × Vrms(다이오드 강하 무시 — 레슨 식).
 * 평활 시: 꼭대기 = √2 Vrms − 다이오드 강하(반파 1개·브리지 2개), 리플 어림 ΔV = I ÷ (k f C) (반파 k = 1, 브리지 k = 2).
 */
export function rectify(kind: RectKind, Vrms: number, fHz: number, C: number, Iload: number, Vf: number): Rect {
  const nDiode = kind === 'bridge' ? 2 : 1;
  const peak = Math.SQRT2 * Vrms - nDiode * Vf;
  const k = kind === 'bridge' ? 2 : 1;
  const ripple = C > 0 ? Iload / (k * fHz * C) : NaN;
  return { peak, avg: (kind === 'bridge' ? AVG_FULL : AVG_HALF) * Vrms, ripple, vdc: peak - ripple / 2, nDiode };
}
/** 정류된 (평활 전) 전압 — 다이오드가 켜질 때만 */
export function rectWave(kind: RectKind, Vrms: number, fHz: number, Vf: number, t: number): number {
  const s = Math.SQRT2 * Vrms * Math.sin(2 * Math.PI * fHz * t);
  const n = kind === 'bridge' ? 2 : 1;
  const v = kind === 'bridge' ? Math.abs(s) : Math.max(0, s);
  return Math.max(0, v - n * Vf);
}
/** 평활 커패시터 + 일정 전류 부하를 시간 단계로 흉내(그림·검산용). 처음은 꼭대기에서 출발 */
export function smoothWave(kind: RectKind, Vrms: number, fHz: number, Vf: number, C: number, Iload: number, tEnd: number, n = 1200) {
  const dt = tEnd / n;
  let v = Math.SQRT2 * Vrms - (kind === 'bridge' ? 2 : 1) * Vf;
  const pts: { t: number; v: number; src: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    const src = rectWave(kind, Vrms, fHz, Vf, t);
    if (i > 0) v = Math.max(src, v - (Iload / C) * dt);
    pts.push({ t, v, src });
  }
  return pts;
}

/* ───────── EL19 듀티비–온도 (시간 비례 + 1차 지연 히터) ───────── */
export interface HeaterIn {
  P: number;        // 정격 출력 W
  duty: number;     // 0..1
  period: number;   // 주기 s
  tau: number;      // 열 시상수 s
  rise: number;     // 100 % 로 계속 켤 때 주변보다 오르는 폭 K
  Ta: number;       // 주변 °C
  cutoff: number;   // 과온 차단 °C (수동 리셋)
  ssrShort: boolean;// SSR 단락(켜진 채 붙음)
  tEnd: number;
  dt?: number;
}
export interface HeaterOut {
  pts: { t: number; T: number; on: boolean }[];
  tripAt: number | null;
  Pavg: number;
  Tmean: number;
  ripple: number;
  Tmax: number;
}
export function heaterSim(h: HeaterIn): HeaterOut {
  const dt = h.dt ?? Math.min(h.period / 40, h.tau / 50, h.tEnd / 2000);
  const pts: HeaterOut['pts'] = [];
  let T = h.Ta;
  let trip: number | null = null;
  let Tmax = T;
  const n = Math.ceil(h.tEnd / dt);
  const k = Math.exp(-dt / h.tau);
  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    const phase = (t % h.period) / h.period;
    const cmd = phase < h.duty;
    const on = trip === null && (h.ssrShort || cmd);
    pts.push({ t, T, on });
    const Tinf = h.Ta + (on ? h.rise : 0);
    T = Tinf + (T - Tinf) * k;
    Tmax = Math.max(Tmax, T);
    if (trip === null && T >= h.cutoff) trip = t + dt;
  }
  return { pts, tripAt: trip, Pavg: h.P * h.duty, Tmean: h.Ta + h.duty * h.rise, ripple: heaterRipple(h.rise, h.duty, h.period, h.tau), Tmax };
}
/** 정상 상태의 출렁임(꼭대기 − 바닥) — 1차 지연에 네모 입력: rise·(1−e^(−DT/τ))(1−e^(−(1−D)T/τ)) ÷ (1−e^(−T/τ)) */
export function heaterRipple(rise: number, D: number, T: number, tau: number): number {
  if (D <= 0 || D >= 1) return 0;
  const a = Math.exp((-D * T) / tau), b = Math.exp((-(1 - D) * T) / tau), c = Math.exp(-T / tau);
  return (rise * (1 - a) * (1 - b)) / (1 - c);
}
/** 접점 개폐: 하루 횟수, 수명(회)으로 며칠 */
export function switching(period: number, life: number) {
  const perDay = 86400 / period;
  return { perDay, days: life / perDay };
}

/* ───────── EL27 · SF05 접지와 고장 전류 ───────── */
export type EarthSys = 'TN' | 'TT' | 'TT-noPE';
export interface EarthIn {
  sys: EarthSys;
  U0: number;    // 대지 전압 V
  RB: number;    // 전원 쪽 계통 접지 Ω (TT)
  RA: number;    // 장비 쪽 접지 Ω (TT)
  Zs: number;    // 고장 루프 임피던스 Ω (TN)
  Rpe: number;   // 그중 보호 도체 Ω (TN)
  Rbody: number; // 사람 Ω (SF05 1,000 Ω)
  touch: boolean;// 사람이 외함을 만지고 있나
  In: number;    // 차단기 정격 A
  mult: number;  // 순간 동작 배수(C형 10배)
  rcd: number | null; // 누전차단기 정격 감도 A (없으면 null)
}
export interface EarthOut {
  If: number;        // 땅·보호 도체로 새는 전체 전류 A
  Vencl: number;     // 외함 전압(땅 기준) V
  Ibody: number;     // 사람 전류 A
  mcbTrips: boolean; // 과전류 차단기 순간 동작
  rcdTrips: boolean;
  cleared: boolean;
  steps: string[];
}
export function earthFault(e: EarthIn): EarthOut {
  const par = (a: number, b: number) => (a * b) / (a + b);
  let If = 0, V = 0, Ib = 0;
  const s: string[] = [];
  if (e.sys === 'TN') {
    // 사람은 보호 도체(0.3 Ω)와 나란해 무시할 만함 — 외함 전압 ≈ I_f × R_PE
    If = e.U0 / e.Zs;
    V = If * e.Rpe;
    Ib = e.touch ? V / e.Rbody : 0;
    s.push(`I_f = U₀ ÷ Z_s = ${n(e.U0)} ÷ ${n(e.Zs)} = ${n(If, 1)} A`, `외함 전압 ≈ I_f × R_PE = ${n(If, 1)} × ${n(e.Rpe)} = ${n(V, 0)} V`);
  } else if (e.sys === 'TT') {
    const Rg = e.touch ? par(e.RA, e.Rbody) : e.RA;
    If = e.U0 / (e.RB + Rg);
    V = If * Rg;
    Ib = e.touch ? V / e.Rbody : 0;
    if (e.touch) s.push(`R_A ∥ 사람 = ${n(e.RA)} ∥ ${n(e.Rbody)} = ${n(Rg, 2)} Ω`, `I_f = ${n(e.U0)} ÷ (${n(e.RB)} + ${n(Rg, 2)}) = ${n(If, 2)} A`, `외함 전압 = ${n(If, 2)} × ${n(Rg, 2)} = ${n(V, 1)} V → 사람 ${n(V, 1)} ÷ ${n(e.Rbody)} = ${n(Ib * 1000, 0)} mA`);
    else s.push(`I_f = U₀ ÷ (R_B + R_A) = ${n(e.U0)} ÷ (${n(e.RB)} + ${n(e.RA)}) = ${n(If, 2)} A`, `외함 전압 = I_f × R_A = ${n(If, 2)} × ${n(e.RA)} = ${n(V, 1)} V`);
  } else {
    // 외함 접지 끊김: 사람이 만지기 전엔 전류 0, 외함은 상전압 그대로. 만지면 사람이 길이 된다.
    If = e.touch ? e.U0 / (e.RB + e.Rbody) : 0;
    Ib = If;
    V = e.touch ? Ib * e.Rbody : e.U0;
    s.push(e.touch ? `길: 전원 → 사람 → 땅 → 계통 접지: I = ${n(e.U0)} ÷ (${n(e.RB)} + ${n(e.Rbody)}) = ${n(If * 1000, 0)} mA` : `외함이 상전압 ${n(e.U0)} V 로 떠 있어요 — 새는 길이 없어 아무 차단기도 모르고, 처음 만지는 사람이 길이 돼요.`);
  }
  const mcbTrips = If >= e.mult * e.In;
  const rcdTrips = e.rcd !== null && If >= e.rcd;
  s.push(`과전류 차단기: ${n(If, 1)} A ${mcbTrips ? '≥' : '<'} ${n(e.mult)} × ${n(e.In)} = ${n(e.mult * e.In)} A → ${mcbTrips ? '순간 동작' : '못 끊음'}`);
  if (e.rcd !== null) s.push(`누전차단기 ${n(e.rcd * 1000)} mA: 새는 전류 ${n(If * 1000, 0)} mA → ${rcdTrips ? '동작' : '모름(전류가 안 샘)'}`);
  return { If, Vencl: V, Ibody: Ib, mcbTrips, rcdTrips, cleared: mcbTrips || rcdTrips, steps: s };
}
/** TT 조건 R_A × I_Δn ≤ 50 V → R_A 최대 */
export const ttRaMax = (IdN: number) => 50 / IdN;

function n(v: number, d = 3): string {
  const r = Number(v.toFixed(d));
  return Math.abs(r).toLocaleString('ko-KR', { maximumFractionDigits: d }).replace(/^/, r < 0 ? '−' : '');
}
