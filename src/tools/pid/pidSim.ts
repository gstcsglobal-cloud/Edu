// PID 제어 시뮬레이터 엔진 — 순수 함수만(화면은 이 모듈만 부른다).
// 공정은 IN16·IN17 의 FOPDT(1차 지연 + 데드타임) G(s) = K e^(−θs) ÷ (τs + 1).
// 제어기는 IN15 의 표준형(ISA): u = 기준 출력 + Kc × [e + (1 ÷ Ti)∫e dt + Td × de/dt] — 병렬형 Kp·Ki·Kd 가 아니다.
// 모든 PV·SP·MV 는 «스팬의 %»(IN16: 그래야 K 가 단위 없는 수가 돼 Kc 와 바로 이어진다).

/** 운전점: MV 50 % 일 때 PV 50 % 에서 가라앉아 있다고 본다(시험 시작 상태). */
export const OP = { mv: 50, pv: 50 } as const;
export const OUT_MIN = 0;
export const OUT_MAX = 100;

export type Mode = 'onoff' | 'p' | 'pi' | 'pid';

export interface Process {
  /** 공정 이득 K = ΔPV % ÷ ΔMV % (양수 — 역동작 제어기와 짝) */
  K: number;
  /** 시상수 τ (s) */
  tau: number;
  /** 데드타임 θ (s) */
  theta: number;
}

export interface Controller {
  mode: Mode;
  /** 비례 이득 Kc (PB % = 100 ÷ Kc) */
  Kc: number;
  /** 적분 시간 Ti (s) — pi·pid 에서만 */
  Ti: number;
  /** 미분 시간 Td (s) — pid 에서만 */
  Td: number;
  /** ON/OFF 동작 간격(% 스팬, 대칭형: SV ± 간격 ÷ 2) */
  gap: number;
  /** 출력이 한계(0·100 %)에 닿아 있는 동안 적분을 멈춘다(클램핑) */
  antiWindup: boolean;
  /** D 를 어디에 거나 — 'pv'(측정값, 미분 킥 없음) · 'error'(편차) */
  dOn: 'pv' | 'error';
}

export interface Scenario {
  /** 시작 SP(%) — 운전점과 같게 두면 처음엔 가만히 있다 */
  sp0: number;
  /** SP 계단 크기(%) · 들어가는 시각(s) */
  spStep: number;
  tSp: number;
  /** 부하 외란(MV 와 같은 자리에 더해지는 % — −10 이면 «출력이 10 % 더 필요해짐») · 시각(s) */
  dist: number;
  tDist: number;
  /** 전체 시간(s) · 계산 간격(s) */
  T: number;
  dt: number;
}

export interface SimResult {
  t: number[];
  pv: number[];
  sp: number[];
  mv: number[];
  /** ON/OFF 의 켜짐(1)/꺼짐(0) — 다른 방식은 비어 있다 */
  on: number[];
  /** 실제로 쓴 데드타임 칸 수와 그 시간(θ 를 dt 단위로 반올림) */
  thetaSteps: number;
  thetaUsed: number;
  /** 1차 지연 한 칸 계수 a = e^(−dt/τ) */
  a: number;
  /** 출력이 한계에 붙어 있던 시간(s) */
  saturatedTime: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * 고정 간격 dt 로 고리를 돌린다.
 * 공정은 «MV 를 한 칸 동안 그대로 둔다(영차 유지)»에서 정확한 1차 지연 해:
 *   PV(k+1) = a·PV(k) + (1 − a)·[PV₀ + K·(MV(k − n) + d(k) − MV₀)],  a = e^(−dt/τ), n = round(θ/dt)
 * 그래서 θ 가 dt 의 정수 배면 계단 응답이 해석해 K·A·(1 − e^(−(t−θ)/τ)) 와 샘플 점에서 일치한다.
 */
export function simulate(proc: Process, ctrl: Controller, sc: Scenario): SimResult {
  const dt = sc.dt;
  const N = Math.max(1, Math.round(sc.T / dt));
  const a = proc.tau > 0 ? Math.exp(-dt / proc.tau) : 0;
  const n = Math.max(0, Math.round(proc.theta / dt));
  const t: number[] = [], pv: number[] = [], sp: number[] = [], mv: number[] = [], on: number[] = [];
  const uHist: number[] = [];

  let y = OP.pv; // 처음엔 운전점에서 가라앉아 있다
  let I = 0; // 적분 몫(% 출력)
  let prevPv = y, prevE = sc.sp0 - y;
  let state = false; // ON/OFF: 처음엔 꺼짐
  let sat = 0;

  for (let k = 0; k <= N; k++) {
    const tk = k * dt;
    const s = sc.sp0 + (tk >= sc.tSp - 1e-9 ? sc.spStep : 0);
    const d = tk >= sc.tDist - 1e-9 ? sc.dist : 0;
    const e = s - y;
    let u: number;
    if (ctrl.mode === 'onoff') {
      // 히터형(낮으면 켬): 켜는 점 = SV − 간격/2, 끄는 점 = SV + 간격/2, 사이에선 지금 상태 유지(IN14).
      const half = Math.max(0, ctrl.gap) / 2;
      if (y < s - half) state = true;
      else if (y > s + half) state = false;
      u = state ? OUT_MAX : OUT_MIN;
      on.push(state ? 1 : 0);
    } else {
      const P = ctrl.Kc * e;
      let D = 0;
      if (ctrl.mode === 'pid' && k > 0 && ctrl.Td > 0) {
        D = ctrl.dOn === 'pv'
          ? -ctrl.Kc * ctrl.Td * (y - prevPv) / dt
          : ctrl.Kc * ctrl.Td * (e - prevE) / dt;
      }
      let In = I;
      if ((ctrl.mode === 'pi' || ctrl.mode === 'pid') && ctrl.Ti > 0) {
        In = I + (ctrl.Kc * dt / ctrl.Ti) * e;
        const v = OP.mv + P + In + D;
        // 클램핑: 이미 한계 밖인데 편차가 «더 밀라»고 하면 쌓지 않는다.
        if (ctrl.antiWindup && ((v > OUT_MAX && e > 0) || (v < OUT_MIN && e < 0))) In = I;
      }
      I = In;
      const raw = OP.mv + P + I + D;
      u = clamp(raw, OUT_MIN, OUT_MAX);
    }
    if (u <= OUT_MIN + 1e-9 || u >= OUT_MAX - 1e-9) sat += dt;
    t.push(tk); pv.push(y); sp.push(s); mv.push(u);
    uHist.push(u);
    prevPv = y; prevE = e;
    // 공정 한 칸: n 칸 전의 MV 가 이제 닿는다(그 전은 운전점 MV).
    const uDel = k - n >= 0 ? uHist[k - n] : OP.mv;
    y = a * y + (1 - a) * (OP.pv + proc.K * (uDel + d - OP.mv));
  }
  return { t, pv, sp, mv, on, thetaSteps: n, thetaUsed: n * dt, a, saturatedTime: sat };
}

/** 수동(개루프): MV 를 시각 0 에 du 만큼 계단으로 바꾼 PV — 계단 시험(IN16) 그대로. */
export function openLoopStep(proc: Process, du: number, T: number, dt: number): { t: number[]; pv: number[] } {
  const N = Math.round(T / dt);
  const a = Math.exp(-dt / proc.tau);
  const n = Math.round(proc.theta / dt);
  const t: number[] = [], pv: number[] = [];
  let y = OP.pv;
  for (let k = 0; k <= N; k++) {
    t.push(k * dt); pv.push(y);
    const uDel = k - n >= 0 ? OP.mv + du : OP.mv;
    y = a * y + (1 - a) * (OP.pv + proc.K * (uDel - OP.mv));
  }
  return { t, pv };
}

/** 해석해: FOPDT 계단 응답 ΔPV(t) = K·A·(1 − e^(−(t−θ)/τ)), t < θ 면 0 (IN17). */
export function fopdtStep(proc: Process, A: number, t: number): number {
  if (t <= proc.theta) return 0;
  return proc.K * A * (1 - Math.exp(-(t - proc.theta) / proc.tau));
}

/** P 만 쓸 때 SP 계단 ΔSP 뒤 남는 편차 = ΔSP ÷ (1 + K·Kc) (IN13·IN15·IN17 최종값 정리). */
export function pOnlyOffset(K: number, Kc: number, dSp: number): number {
  return dSp / (1 + K * Kc);
}

/** P 만 쓸 때 부하 외란 d(MV 자리) 뒤 남는 PV 변화 = K·d ÷ (1 + K·Kc). */
export function pOnlyLoadOffset(K: number, Kc: number, d: number): number {
  return (K * d) / (1 + K * Kc);
}

// ── 튜닝 규칙(IN16) ─────────────────────────────────────────────

export interface Tuning { mode: Mode; Kc: number; Ti: number; Td: number }

/** 람다 튜닝(PI): Kc = τ ÷ (K(λ + θ)), Ti = τ */
export function lambdaPI(p: Process, lambda: number): Tuning {
  return { mode: 'pi', Kc: p.tau / (p.K * (lambda + p.theta)), Ti: p.tau, Td: 0 };
}

/** 지글러–니콜스 반응 곡선법(계단 시험 K·θ·τ). θ > 0 이어야 한다. */
export function znReaction(p: Process, kind: 'p' | 'pi' | 'pid'): Tuning {
  const base = p.tau / (p.K * p.theta);
  if (kind === 'p') return { mode: 'p', Kc: base, Ti: 0, Td: 0 };
  if (kind === 'pi') return { mode: 'pi', Kc: 0.9 * base, Ti: p.theta / 0.3, Td: 0 };
  return { mode: 'pid', Kc: 1.2 * base, Ti: 2 * p.theta, Td: 0.5 * p.theta };
}

/** 지글러–니콜스 한계 감도법(Ku·Pu). */
export function znUltimate(Ku: number, Pu: number, kind: 'p' | 'pi' | 'pid'): Tuning {
  if (kind === 'p') return { mode: 'p', Kc: 0.5 * Ku, Ti: 0, Td: 0 };
  if (kind === 'pi') return { mode: 'pi', Kc: 0.45 * Ku, Ti: Pu / 1.2, Td: 0 };
  return { mode: 'pid', Kc: 0.6 * Ku, Ti: Pu / 2, Td: Pu / 8 };
}

/**
 * FOPDT + P 제어의 한계 이득·한계 주기(IN17 보드 선도 방식):
 * 위상 −atan(ωτ) − ωθ = −π 인 ω 에서 |Kc·G| = 1 → Ku = √(1 + (ωτ)²) ÷ K, Pu = 2π ÷ ω.
 * θ = 0 이면 1차 고리는 이득을 아무리 키워도 불안정해지지 않는다(IN17) → Infinity.
 */
export function ultimateFOPDT(p: Process): { Ku: number; Pu: number; omega: number } {
  if (p.theta <= 0) return { Ku: Infinity, Pu: Infinity, omega: Infinity };
  const f = (w: number) => w * p.theta + Math.atan(w * p.tau) - Math.PI;
  let lo = 0, hi = Math.PI / p.theta; // f(0) = −π < 0, f(π/θ) = atan(·) > 0
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) hi = mid; else lo = mid;
  }
  const w = (lo + hi) / 2;
  return { Ku: Math.sqrt(1 + (w * p.tau) ** 2) / p.K, Pu: (2 * Math.PI) / w, omega: w };
}

export type Rule = 'lambda-slow' | 'lambda-fast' | 'zn-pi' | 'zn-pid';

export const RULES: { id: Rule; label: string; sub: string }[] = [
  { id: 'lambda-slow', label: '람다 λ = τ', sub: 'PI · 보수적' },
  { id: 'lambda-fast', label: '람다 λ = θ', sub: 'PI · 빠르게' },
  { id: 'zn-pi', label: 'Z–N PI', sub: '반응 곡선법 · 공격적' },
  { id: 'zn-pid', label: 'Z–N PID', sub: '반응 곡선법 · 공격적' },
];

export interface Recommendation { ok: boolean; tuning?: Tuning; steps: string[]; note?: string }

/** 추천값 — 규칙과 풀이 줄(화면에 그대로 보인다). */
export function recommend(p: Process, rule: Rule): Recommendation {
  const K = p.K, tau = p.tau, th = p.theta;
  if (!(K > 0) || !(tau > 0)) return { ok: false, steps: [], note: 'K 와 τ 는 0 보다 커야 해요.' };
  if (rule === 'lambda-slow' || rule === 'lambda-fast') {
    let lambda = rule === 'lambda-slow' ? tau : th;
    let note: string | undefined;
    if (rule === 'lambda-fast' && lambda < tau / 10) {
      lambda = tau / 10;
      note = 'θ 가 아주 짧아 λ 를 τ ÷ 10 으로 잡았어요(λ 가 0 에 가까우면 Kc 가 끝없이 커져요).';
    }
    const tn = lambdaPI(p, lambda);
    return {
      ok: true, tuning: tn, note,
      steps: [
        `λ = ${r(lambda, 2)} s`,
        `Kc = τ ÷ (K × (λ + θ)) = ${r(tau, 2)} ÷ (${r(K, 3)} × (${r(lambda, 2)} + ${r(th, 2)})) = ${r(tn.Kc, 3)}`,
        `Ti = τ = ${r(tau, 2)} s`,
      ],
    };
  }
  if (!(th > 0)) return { ok: false, steps: [], note: '지글러–니콜스 반응 곡선법은 θ > 0 이어야 써요(θ 로 나눈다).' };
  const kind = rule === 'zn-pi' ? 'pi' : 'pid';
  const tn = znReaction(p, kind);
  const steps = kind === 'pi'
    ? [
      `Kc = 0.9 τ ÷ (K·θ) = 0.9 × ${r(tau, 2)} ÷ (${r(K, 3)} × ${r(th, 2)}) = ${r(tn.Kc, 3)}`,
      `Ti = θ ÷ 0.3 = ${r(th, 2)} ÷ 0.3 = ${r(tn.Ti, 2)} s`,
    ]
    : [
      `Kc = 1.2 τ ÷ (K·θ) = 1.2 × ${r(tau, 2)} ÷ (${r(K, 3)} × ${r(th, 2)}) = ${r(tn.Kc, 3)}`,
      `Ti = 2θ = ${r(tn.Ti, 2)} s · Td = 0.5θ = ${r(tn.Td, 2)} s`,
    ];
  return { ok: true, tuning: tn, steps };
}

// ── 읽을 숫자(IN16 응답 곡선 읽기) ──────────────────────────────

export interface StepMetrics {
  /** 오버슈트 % = (최고값 − 최종값) ÷ 변화량 × 100 (넘지 않으면 0) */
  overshoot: number;
  /** ±band × 변화량 띠에 들어와 다시 나가지 않는 시각(계단 뒤 s). 창 안에서 못 들면 null */
  settling: number | null;
  /** 창 끝 PV(최종값으로 본다) */
  final: number;
  /** 남는 오차 = SP − 최종 PV */
  offset: number;
  /** 창 끝까지 가라앉았나(끝 10 % 동안 흔들림이 띠 안) */
  settled: boolean;
}

/** [t0, t1) 창에서 SP 계단 응답을 읽는다. change = 계단 크기(0 이면 null). */
export function stepMetrics(res: SimResult, t0: number, t1: number, change: number, band = 0.05): StepMetrics | null {
  if (change === 0) return null;
  const idx = windowIdx(res, t0, t1);
  if (idx.length < 3) return null;
  const last = idx[idx.length - 1];
  const final = res.pv[last];
  const sgn = Math.sign(change), mag = Math.abs(change);
  let peak = -Infinity;
  for (const i of idx) peak = Math.max(peak, (res.pv[i] - final) * sgn);
  const overshoot = Math.max(0, peak / mag * 100);
  const tail = idx.slice(Math.floor(idx.length * 0.9));
  let tmin = Infinity, tmax = -Infinity;
  for (const i of tail) { tmin = Math.min(tmin, res.pv[i]); tmax = Math.max(tmax, res.pv[i]); }
  const settled = tmax - tmin <= band * mag;
  let lastOut = -1;
  for (const i of idx) if (Math.abs(res.pv[i] - final) > band * mag) lastOut = i;
  const settling = !settled ? null : lastOut < 0 ? 0 : res.t[Math.min(lastOut + 1, last)] - t0;
  return { overshoot, settling, final, offset: res.sp[last] - final, settled };
}

export interface DistMetrics {
  /** 외란 뒤 SP 에서 가장 많이 벗어난 크기(%) */
  maxDev: number;
  /** 끝값 ± 1 % 스팬 안에 다시 들어와 머무는 시각(외란 뒤 s). 못 들면 null */
  recovery: number | null;
  offset: number;
  /** 창 끝까지 가라앉았나(끝 10 % 동안 흔들림이 ±band 안) */
  settled: boolean;
}

export function distMetrics(res: SimResult, t0: number, t1: number, band = 1): DistMetrics | null {
  const idx = windowIdx(res, t0, t1);
  if (idx.length < 3) return null;
  const last = idx[idx.length - 1];
  const final = res.pv[last];
  let maxDev = 0, lastOut = -1;
  for (const i of idx) {
    maxDev = Math.max(maxDev, Math.abs(res.pv[i] - res.sp[i]));
    if (Math.abs(res.pv[i] - final) > band) lastOut = i;
  }
  const tail = idx.slice(Math.floor(idx.length * 0.9));
  let tmin = Infinity, tmax = -Infinity;
  for (const i of tail) { tmin = Math.min(tmin, res.pv[i]); tmax = Math.max(tmax, res.pv[i]); }
  const settled = tmax - tmin <= band;
  const recovery = !settled ? null : lastOut < 0 ? 0 : res.t[Math.min(lastOut + 1, last)] - t0;
  return { maxDev, recovery, offset: res.sp[last] - final, settled };
}

export interface OnOffMetrics {
  /** 창 뒤쪽 절반에서 PV 최고·최저와 폭 */
  hi: number; lo: number; swing: number;
  /** 켜짐이 시작된 간격의 평균(s) — 한 주기 */
  period: number | null;
  /** 시간당 켜짐 횟수 */
  perHour: number | null;
}

export function onOffMetrics(res: SimResult, t0: number, t1: number): OnOffMetrics | null {
  if (!res.on.length) return null;
  const idx = windowIdx(res, t0 + (t1 - t0) / 2, t1);
  if (idx.length < 3) return null;
  let hi = -Infinity, lo = Infinity;
  const starts: number[] = [];
  for (const i of idx) {
    hi = Math.max(hi, res.pv[i]); lo = Math.min(lo, res.pv[i]);
    if (i > 0 && res.on[i] === 1 && res.on[i - 1] === 0) starts.push(res.t[i]);
  }
  const period = starts.length >= 2 ? (starts[starts.length - 1] - starts[0]) / (starts.length - 1) : null;
  return { hi, lo, swing: hi - lo, period, perHour: period ? 3600 / period : null };
}

function windowIdx(res: SimResult, t0: number, t1: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < res.t.length; i++) if (res.t[i] >= t0 - 1e-9 && res.t[i] < t1 - 1e-9) out.push(i);
  return out;
}

// ── 시간 창 정하기 ─────────────────────────────────────────────

export type Kind = 'sp' | 'dist' | 'both';

/** 1·2·5 × 10ⁿ 중 v 이하에서 가장 큰 값 */
export function niceFloor(v: number): number {
  if (!(v > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const m = v / p;
  return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * p;
}

/** 1·1.5·2·3·4·5·6·8·10 × 10ⁿ 중 v 이상에서 가장 작은 값 */
export function niceCeil(v: number): number {
  if (!(v > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const m = v / p;
  for (const s of [1, 1.5, 2, 3, 4, 5, 6, 8, 10]) if (m <= s + 1e-9) return s * p;
  return 10 * p;
}

/** 공정 늦음(τ + θ)에 맞춰 사건 하나에 창 W = 8(τ + θ)(보기 좋게 올림), 앞에 W/10 쉬고 시작. */
export function autoScenario(p: Process, kind: Kind, sp0: number, spStep: number, dist: number): Scenario {
  const W = niceCeil(8 * (Math.max(0, p.tau) + Math.max(0, p.theta)));
  const lead = W / 10;
  const dt = niceFloor(W / 500);
  const hasSp = kind !== 'dist', hasD = kind !== 'sp';
  const tSp = hasSp ? lead : Infinity;
  const tDist = hasD ? (hasSp ? lead + W : lead) : Infinity;
  const T = lead + (hasSp && hasD ? 2 * W : W);
  return { sp0, spStep: hasSp ? spStep : 0, tSp, dist: hasD ? dist : 0, tDist, T, dt };
}

/** 사건별 읽기 창 */
export function windows(sc: Scenario): { sp?: [number, number]; dist?: [number, number] } {
  const out: { sp?: [number, number]; dist?: [number, number] } = {};
  if (Number.isFinite(sc.tSp)) out.sp = [sc.tSp, Number.isFinite(sc.tDist) ? sc.tDist : sc.T + sc.dt];
  if (Number.isFinite(sc.tDist)) out.dist = [sc.tDist, sc.T + sc.dt];
  return out;
}

function r(v: number, d: number): string {
  return Number(v.toFixed(d)).toLocaleString('ko-KR', { maximumFractionDigits: d });
}
