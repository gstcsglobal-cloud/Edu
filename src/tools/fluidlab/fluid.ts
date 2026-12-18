// 유체 계산기 묶음 — 계산·판정·풀이 문장은 이 파일 한 곳(화면은 부르기만 한다).
// 숫자는 유체역학 레슨(FL01·02·04·05·07·08·09·12·17·19·20·22)의 풀이를 그대로 다시 내도록 맞췄다(fluid.test.ts 가 대조).

export const G = 9.80665; // 표준 중력 m/s²
export const PATM = 101.325; // kPa
export const RU = 8.314462618; // J/(mol·K)
export const VM0 = 22.414; // L/mol, 0 °C·1 atm
export const T0 = 273.15;

/** 화면용 숫자: 소수 maxFrac 자리까지, 천 단위 쉼표, 음수는 진짜 빼기 부호 */
export function f(v: number, maxFrac = 3): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(maxFrac));
  const s = Math.abs(r).toLocaleString('ko-KR', { maximumFractionDigits: maxFrac });
  return r < 0 ? `−${s}` : s;
}
/** 결과 칸용: 소수 d 자리를 끝 0 까지 그대로(1.70 m/s) */
export function fx(v: number, d = 2): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(d));
  const s = Math.abs(r).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
  return r < 0 ? `−${s}` : s;
}
/** 유효 숫자 n 자리(아주 크거나 작은 값은 ×10ⁿ) */
export function g(v: number, n = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e7) {
    const d = Math.max(0, n - 1 - Math.floor(Math.log10(a)));
    return f(v, Math.min(d, 9));
  }
  const [m, e] = v.toExponential(n - 1).split('e');
  return `${m.replace('-', '−')}×10${sup(Number(e))}`;
}
const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = (n: number) => String(n).split('').map((c) => SUP[c] ?? c).join('');

const fin = (x: number) => Number.isFinite(x);
const pos = (x: number) => Number.isFinite(x) && x > 0;
export const area = (dM: number) => (Math.PI * dM * dM) / 4;

export interface Fail { ok: false; errors: string[] }
const fail = (errors: string[]): Fail => ({ ok: false, errors });

/* ───────────────────────── 1. 물성 — 물·공기 ρ·μ (FL01) ───────────────────────── */

/** 물 밀도(1 atm) — Kell(1975) 식, 0~150 °C. 0 °C 999.84 · 4 °C 999.97 · 20 °C 998.2 · 60 °C 983.2 · 100 °C 958.4 */
export function waterRho(t: number): number {
  return (999.83952 + 16.945176 * t - 7.9870401e-3 * t ** 2 - 46.170461e-6 * t ** 3 + 105.56302e-9 * t ** 4 - 280.54253e-12 * t ** 5)
    / (1 + 16.87985e-3 * t);
}
/** 물 점성 표(1 atm, mPa·s) — IAPWS 값을 반올림한 교재 표 */
export const WATER_MU_TABLE: readonly [number, number][] = [
  [0, 1.792], [5, 1.519], [10, 1.306], [15, 1.138], [20, 1.002], [25, 0.890], [30, 0.797], [40, 0.653],
  [50, 0.547], [60, 0.467], [70, 0.404], [80, 0.355], [90, 0.315], [100, 0.282],
];
/** 물 점성 Pa·s — 표 사이를 ln μ 로 직선 보간(점성은 온도에 따라 지수처럼 변해서) */
export function waterMu(t: number): number {
  const T = WATER_MU_TABLE;
  if (t <= T[0][0]) return T[0][1] / 1000;
  for (let i = 1; i < T.length; i++) {
    if (t <= T[i][0]) {
      const [t0, m0] = T[i - 1], [t1, m1] = T[i];
      const s = (t - t0) / (t1 - t0);
      return Math.exp(Math.log(m0) + s * (Math.log(m1) - Math.log(m0))) / 1000;
    }
  }
  return T[T.length - 1][1] / 1000;
}
export const M_AIR = 0.02896; // kg/mol
/** 공기 밀도 — 이상 기체 ρ = PM/(RT) (P kPa 절대) */
export const airRho = (t: number, pKpa = PATM) => (pKpa * 1000 * M_AIR) / (RU * (t + T0));
/** 공기 점성 — 서덜랜드 식(μ₀ 1.716×10⁻⁵ Pa·s @ 273.15 K, S = 110.4 K) */
export const airMu = (t: number) => { const T = t + T0; return 1.716e-5 * (T / T0) ** 1.5 * (T0 + 110.4) / (T + 110.4); };

export interface PropsOk {
  ok: true; t: number;
  water: { rho: number; mu: number; nu: number };
  air: { rho: number; mu: number; nu: number; p: number };
  ratioRho: number; ratioMu: number; ratioNu: number; steps: string[];
}
export function fluidProps(t: number, pKpa = PATM): PropsOk | Fail {
  const e: string[] = [];
  if (!fin(t) || t < 0 || t > 100) e.push('온도는 0~100 °C 안에서 골라 주세요(1기압에서 물이 액체인 범위).');
  if (!pos(pKpa)) e.push('공기 압력(절대)을 0보다 큰 숫자로 넣어 주세요.');
  if (e.length) return fail(e);
  const w = { rho: waterRho(t), mu: waterMu(t), nu: 0 };
  w.nu = w.mu / w.rho;
  const a = { rho: airRho(t, pKpa), mu: airMu(t), nu: 0, p: pKpa };
  a.nu = a.mu / a.rho;
  const steps = [
    `물 ρ = Kell 식(1기압) → **${f(w.rho, 1)} kg/m³** · 비중 ${f(w.rho / 1000, 4)}`,
    `물 μ = 표(IAPWS 반올림) 사이 보간 → **${f(w.mu * 1000, 3)} mPa·s** (= ${f(w.mu * 1000, 3)} cP)`,
    `물 ν = μ ÷ ρ = ${g(w.mu, 4)} ÷ ${f(w.rho, 1)} = **${g(w.nu, 3)} m²/s**`,
    `공기 ρ = P × M ÷ (R × T) = ${f(pKpa * 1000, 0)} × 0.02896 ÷ (8.314 × ${f(t + T0, 2)}) = **${f(a.rho, 3)} kg/m³**`,
    `공기 μ = 서덜랜드 식 → **${g(a.mu, 3)} Pa·s**`,
    `공기 ν = ${g(a.mu, 3)} ÷ ${f(a.rho, 3)} = **${g(a.nu, 3)} m²/s**`,
  ];
  return { ok: true, t, water: w, air: a, ratioRho: w.rho / a.rho, ratioMu: w.mu / a.mu, ratioNu: a.nu / w.nu, steps };
}

/* ───────────────────────── 2. 마노미터·정수압 (FL02) ───────────────────────── */

export interface ManoOk { ok: true; h: number; dP: number; mmAq: number; steps: string[] }
/** U자·경사 마노미터: 읽은 길이 L(m), 기울기 θ(° — 90 = 세운 U자), 계기 액 ρm, 흐르는 유체 ρf */
export function manometer(rhoM: number, rhoF: number, readM: number, angleDeg = 90): ManoOk | Fail {
  const e: string[] = [];
  if (!pos(rhoM)) e.push('계기 액 밀도를 0보다 큰 숫자로 넣어 주세요.');
  if (!fin(rhoF) || rhoF < 0) e.push('위쪽 유체 밀도는 0 이상이어야 해요(공기는 0으로 무시해도 돼요).');
  if (fin(rhoM) && fin(rhoF) && rhoF >= rhoM) e.push('계기 액이 위쪽 유체보다 무거워야 해요(아니면 섞이거나 뒤집혀요).');
  if (!pos(readM)) e.push('눈금 읽음(액주 차)을 0보다 큰 숫자로 넣어 주세요.');
  if (!fin(angleDeg) || angleDeg <= 0 || angleDeg > 90) e.push('기울기는 0°보다 크고 90° 이하로 넣어 주세요.');
  if (e.length) return fail(e);
  const steps: string[] = [];
  const h = angleDeg === 90 ? readM : readM * Math.sin((angleDeg * Math.PI) / 180);
  if (angleDeg !== 90) steps.push(`세로 높이 h = L × sin θ = ${f(readM * 1000, 1)} mm × sin ${f(angleDeg, 1)}° = **${f(h * 1000, 2)} mm**`);
  const dP = (rhoM - rhoF) * G * h;
  steps.push(rhoF > 0
    ? `ΔP = (ρₘ − ρ) × g × h = (${f(rhoM, 1)} − ${f(rhoF, 1)}) × 9.80665 × ${f(h, 4)} = **${f(dP, 1)} Pa**`
    : `ΔP = ρₘ × g × h = ${f(rhoM, 1)} × 9.80665 × ${f(h, 4)} = **${f(dP, 1)} Pa** (위쪽 공기 무게는 무시)`);
  steps.push(`${f(dP, 1)} Pa ÷ 9.80665 = **${f(dP / G, 1)} mmH2O** · ${f(dP / 1000, 3)} kPa`);
  return { ok: true, h, dP, mmAq: dP / G, steps };
}

export interface LevelOk { ok: true; h: number; P: number; steps: string[] }
/** 탱크 바닥 압력 ↔ 수위: P = ρ g h (게이지). dir 'p2h' = 압력(kPa)으로 수위, 'h2p' = 수위(m)로 압력 */
export function level(dir: 'p2h' | 'h2p', value: number, sg: number): LevelOk | Fail {
  const e: string[] = [];
  if (!pos(value)) e.push(dir === 'p2h' ? '압력을 0보다 큰 숫자로 넣어 주세요.' : '수위를 0보다 큰 숫자로 넣어 주세요.');
  if (!pos(sg)) e.push('비중을 0보다 큰 숫자로 넣어 주세요.');
  if (e.length) return fail(e);
  const rho = sg * 1000;
  if (dir === 'p2h') {
    const h = (value * 1000) / (rho * G);
    return { ok: true, h, P: value, steps: [`h = P ÷ (ρ × g) = ${f(value * 1000, 0)} ÷ (${f(rho, 0)} × 9.80665) = **${f(h, 3)} m**`] };
  }
  const P = (rho * G * value) / 1000;
  return { ok: true, h: value, P, steps: [`P = ρ × g × h = ${f(rho, 0)} × 9.80665 × ${f(value, 3)} = ${f(P * 1000, 0)} Pa = **${f(P, 3)} kPa**`] };
}

/* ───────────────────────── 3. 관 지름–유속, 실/표준 (FL04) ───────────────────────── */

export type FlowUnit = 'Lmin' | 'Ls' | 'm3h' | 'm3min' | 'm3s' | 'Nm3h' | 'SLM';
export const FLOW_UNITS: readonly { id: FlowUnit; label: string; toM3s: number; std: boolean }[] = [
  { id: 'Lmin', label: 'L/min', toM3s: 1 / 60000, std: false },
  { id: 'Ls', label: 'L/s', toM3s: 1 / 1000, std: false },
  { id: 'm3h', label: 'm³/h', toM3s: 1 / 3600, std: false },
  { id: 'm3min', label: 'm³/min', toM3s: 1 / 60, std: false },
  { id: 'm3s', label: 'm³/s', toM3s: 1, std: false },
  { id: 'Nm3h', label: 'Nm³/h', toM3s: 1 / 3600, std: true },
  { id: 'SLM', label: 'SLM', toM3s: 1 / 60000, std: true },
];
export const flowUnit = (id: FlowUnit) => FLOW_UNITS.find((u) => u.id === id)!;

export interface PipeVIn {
  q: number; unit: FlowUnit;
  /** 기체 보정: 표준 단위면 반드시, 실제 단위면 표준 환산을 보여 줄 때 */
  gas: boolean; tC: number; pG: number; patm?: number;
  mode: 'v' | 'd'; dMm: number; vTarget: number;
}
export interface PipeVOk {
  ok: true; qAct: number; qStd?: number; ratio?: number; A: number; v: number; d: number; steps: string[];
}
export function pipeVelocity(i: PipeVIn): PipeVOk | Fail {
  const e: string[] = [];
  const u = flowUnit(i.unit);
  const patm = i.patm ?? PATM;
  if (!pos(i.q)) e.push('유량을 0보다 큰 숫자로 넣어 주세요.');
  if (u.std && !i.gas) e.push('표준 단위(Nm³/h·SLM)는 기체 보정을 켜야 실제 유량으로 바꿀 수 있어요.');
  if (i.gas) {
    if (!fin(i.tC) || i.tC <= -T0) e.push('기체 온도를 넣어 주세요.');
    if (!fin(i.pG) || i.pG + patm <= 0) e.push('게이지 압력을 넣어 주세요(부압은 − 로, 절대 0보다 높게).');
  }
  if (i.mode === 'v' && !pos(i.dMm)) e.push('관 안지름을 0보다 큰 숫자로 넣어 주세요.');
  if (i.mode === 'd' && !pos(i.vTarget)) e.push('목표 유속을 0보다 큰 숫자로 넣어 주세요.');
  if (e.length) return fail(e);
  const steps: string[] = [];
  const q = i.q * u.toM3s; // 단위 그대로의 m³/s (표준이면 표준 m³/s)
  let qAct = q, qStd: number | undefined, ratio: number | undefined;
  if (i.gas) {
    const Tabs = i.tC + T0, Pabs = i.pG + patm;
    ratio = (Tabs / T0) * (patm / Pabs);
    steps.push(`실제/표준 비 = (T ÷ 273.15) × (P_표준 ÷ P_절대) = (${f(Tabs, 2)} ÷ 273.15) × (${f(patm, 3)} ÷ ${f(Pabs, 3)}) = **${f(ratio, 4)}**`);
    if (u.std) {
      qStd = q; qAct = q * ratio;
      steps.push(`실제 유량 = ${g(i.q, 5)} ${u.label} × ${f(ratio, 4)} = ${g(qAct * 3600, 5)} m³/h = **${g(qAct, 4)} m³/s**`);
    } else {
      qStd = q / ratio;
      steps.push(`실제 ${g(qAct * 3600, 5)} m³/h ÷ ${f(ratio, 4)} = 표준 **${g(qStd * 3600, 5)} Nm³/h**`);
    }
  } else {
    steps.push(`Q = ${g(i.q, 5)} ${u.label} = **${g(q, 4)} m³/s**`);
  }
  let d: number, A: number, v: number;
  if (i.mode === 'v') {
    d = i.dMm / 1000; A = area(d); v = qAct / A;
    steps.push(`A = π × ${f(d, 4)}² ÷ 4 = ${g(A, 4)} m²`, `v = Q ÷ A = ${g(qAct, 4)} ÷ ${g(A, 4)} = **${f(v, 2)} m/s**`);
  } else {
    v = i.vTarget; A = qAct / v; d = Math.sqrt((4 * A) / Math.PI);
    steps.push(`필요한 넓이 A = Q ÷ v = ${g(qAct, 4)} ÷ ${f(v, 2)} = ${g(A, 4)} m²`, `D = √(4A ÷ π) = **${f(d * 1000, 1)} mm** — 이보다 큰 규격을 골라요`);
  }
  return { ok: true, qAct, qStd, ratio, A, v, d, steps };
}

/* ───────────────────────── 4. 베르누이 관 (FL05) ───────────────────────── */

export interface BernSection { d: number; A: number; v: number; pd: number; ps: number; pAbs: number }
export interface BernOk { ok: true; q: number; sections: BernSection[]; pt: number; minAbs: number; steps: string[] }
/** 수평관 여러 구간: 손실 없음. dMm[] 구간 안지름, q m³/s, ρ, p1 = 첫 구간 게이지 정압(Pa) */
export function bernoulli(dMm: number[], q: number, rho: number, p1: number, patmPa = PATM * 1000): BernOk | Fail {
  const e: string[] = [];
  if (dMm.length < 2 || dMm.some((d) => !pos(d))) e.push('구간 안지름을 모두 0보다 크게 넣어 주세요.');
  if (!pos(q)) e.push('유량을 0보다 큰 숫자로 넣어 주세요.');
  if (!pos(rho)) e.push('밀도를 0보다 큰 숫자로 넣어 주세요.');
  if (!fin(p1)) e.push('처음 구간의 압력을 넣어 주세요.');
  if (e.length) return fail(e);
  const sec = dMm.map((dm) => {
    const d = dm / 1000, A = area(d), v = q / A;
    return { d, A, v, pd: 0.5 * rho * v * v, ps: 0, pAbs: 0 };
  });
  const pt = p1 + sec[0].pd;
  for (const s of sec) { s.ps = pt - s.pd; s.pAbs = s.ps + patmPa; }
  const n = '①②③④⑤';
  const steps = [
    `전압(정압 + 동압)은 어디서나 같다: P + ½ρv² = ${f(p1, 0)} + ½ × ${f(rho, 1)} × ${f(sec[0].v, 2)}² = **${f(pt, 0)} Pa**(게이지)`,
    ...sec.map((s, k) => `${n[k]} v = Q ÷ A = ${g(q, 4)} ÷ ${g(s.A, 4)} = ${f(s.v, 2)} m/s → 동압 ${f(s.pd, 0)} Pa → 정압 = ${f(pt, 0)} − ${f(s.pd, 0)} = **${f(s.ps, 0)} Pa**`),
  ];
  return { ok: true, q, sections: sec, pt, minAbs: Math.min(...sec.map((s) => s.pAbs)), steps };
}

export interface VenturiOk { ok: true; v2: number; v1: number; q: number; beta: number; steps: string[] }
/** 벤추리: 차압(Pa)·입구/목 지름(mm)·ρ → 목 속도·유량(손실 계수 없이) */
export function venturi(dP: number, d1Mm: number, d2Mm: number, rho: number): VenturiOk | Fail {
  const e: string[] = [];
  if (!pos(dP)) e.push('차압을 0보다 큰 숫자로 넣어 주세요.');
  if (!pos(d1Mm) || !pos(d2Mm)) e.push('입구·목 지름을 0보다 크게 넣어 주세요.');
  else if (d2Mm >= d1Mm) e.push('목(좁은 곳) 지름이 입구보다 작아야 해요.');
  if (!pos(rho)) e.push('밀도를 0보다 큰 숫자로 넣어 주세요.');
  if (e.length) return fail(e);
  const beta = d2Mm / d1Mm, b4 = beta ** 4;
  const v2 = Math.sqrt((2 * dP) / (rho * (1 - b4)));
  const A2 = area(d2Mm / 1000), q = v2 * A2, v1 = v2 * beta * beta;
  return {
    ok: true, v2, v1, q, beta,
    steps: [
      `β = d₂ ÷ d₁ = ${f(beta, 4)}, β⁴ = ${f(b4, 4)}`,
      `v₂ = √(2ΔP ÷ (ρ(1 − β⁴))) = √(2 × ${f(dP, 1)} ÷ (${f(rho, 1)} × ${f(1 - b4, 4)})) = **${f(v2, 2)} m/s**`,
      `A₂ = π × ${f(d2Mm / 1000, 4)}² ÷ 4 = ${g(A2, 4)} m²`,
      `Q = v₂ × A₂ = **${g(q, 4)} m³/s** = ${f(q * 1000, 2)} L/s (${f(q * 60000, 0)} L/min)`,
    ],
  };
}
export interface PitotOk { ok: true; v: number; steps: string[] }
export function pitot(dP: number, rho: number): PitotOk | Fail {
  const e: string[] = [];
  if (!pos(dP)) e.push('동압(차압)을 0보다 큰 숫자로 넣어 주세요.');
  if (!pos(rho)) e.push('밀도를 0보다 큰 숫자로 넣어 주세요.');
  if (e.length) return fail(e);
  const v = Math.sqrt((2 * dP) / rho);
  return { ok: true, v, steps: [`v = √(2ΔP ÷ ρ) = √(2 × ${f(dP, 2)} ÷ ${f(rho, 4)}) = √${f((2 * dP) / rho, 2)} = **${f(v, 2)} m/s**`] };
}

/* ───────────────────────── 5. 레이놀즈 수 (FL07) ───────────────────────── */

export type Regime = 'laminar' | 'transition' | 'turbulent';
export const REGIME_LABEL: Record<Regime, string> = { laminar: '층류', transition: '천이 영역', turbulent: '난류' };
export const regimeOf = (Re: number): Regime => (Re < 2300 ? 'laminar' : Re <= 4000 ? 'transition' : 'turbulent');

export interface ReIn { shape: 'round' | 'rect'; dMm: number; aMm: number; bMm: number; by: 'v' | 'q'; v: number; qM3s: number; nu: number }
export interface ReOk { ok: true; Dh: number; v: number; Re: number; regime: Regime; steps: string[] }
export function reynolds(i: ReIn): ReOk | Fail {
  const e: string[] = [];
  if (i.shape === 'round' && !pos(i.dMm)) e.push('관 안지름을 0보다 크게 넣어 주세요.');
  if (i.shape === 'rect' && (!pos(i.aMm) || !pos(i.bMm))) e.push('덕트 가로·세로를 0보다 크게 넣어 주세요.');
  if (i.by === 'v' && !pos(i.v)) e.push('유속을 0보다 큰 숫자로 넣어 주세요.');
  if (i.by === 'q' && !pos(i.qM3s)) e.push('유량을 0보다 큰 숫자로 넣어 주세요.');
  if (!pos(i.nu)) e.push('동점성 계수 ν 를 0보다 큰 숫자로 넣어 주세요.');
  if (e.length) return fail(e);
  const steps: string[] = [];
  let Dh: number, A: number;
  if (i.shape === 'round') { Dh = i.dMm / 1000; A = area(Dh); }
  else {
    const a = i.aMm / 1000, b = i.bMm / 1000; A = a * b;
    const P = 2 * (a + b); Dh = (4 * A) / P;
    steps.push(`수력 직경 D_h = 4A ÷ P = 4 × ${f(A, 4)} ÷ ${f(P, 3)} = **${f(Dh, 3)} m**`);
  }
  let v = i.v;
  if (i.by === 'q') { v = i.qM3s / A; steps.push(`v = Q ÷ A = ${g(i.qM3s, 4)} ÷ ${g(A, 4)} = **${f(v, 3)} m/s**`); }
  const Re = (v * Dh) / i.nu;
  const regime = regimeOf(Re);
  steps.push(`Re = v × D ÷ ν = ${f(v, 3)} × ${f(Dh, 4)} ÷ ${g(i.nu, 3)} = **${g(Re, 3)}** → ${REGIME_LABEL[regime]}`);
  return { ok: true, Dh, v, Re, regime, steps };
}

/* ───────────────────────── 6. 관 마찰 손실 (FL08) ───────────────────────── */

/** 콜브룩 식 — 고정점 반복(난류) */
export function colebrook(eD: number, Re: number): number {
  let x = 0.02;
  for (let k = 0; k < 100; k++) {
    const nx = (-2 * Math.log10(eD / 3.7 + 2.51 / (Re * Math.sqrt(x)))) ** -2;
    if (Math.abs(nx - x) < 1e-12) return nx;
    x = nx;
  }
  return x;
}
/** 스와미–제인 식 — 콜브룩을 한 줄로 푼 근사(10⁻⁶ ≤ ε/D ≤ 10⁻², 5,000 ≤ Re ≤ 10⁸ 에서 약 1 % 안) */
export const swameeJain = (eD: number, Re: number) => 0.25 / Math.log10(eD / 3.7 + 5.74 / Re ** 0.9) ** 2;

export const ROUGHNESS: readonly { id: string; label: string; mm: number }[] = [
  { id: 'steel', label: '상업용 강관', mm: 0.045 },
  { id: 'drawn', label: '인발관(스테인리스 튜브·구리)', mm: 0.0015 },
  { id: 'galv', label: '아연도강관', mm: 0.15 },
  { id: 'iron', label: '주철관', mm: 0.26 },
];

export interface LossIn { qM3s: number; dMm: number; L: number; epsMm: number; rho: number; nu: number; fGiven?: number }
export interface LossOk {
  ok: true; v: number; Re: number; regime: Regime; eD: number; f: number; fSJ?: number; fCB?: number;
  vh: number; hf: number; dP: number; how: 'given' | 'laminar' | 'colebrook'; steps: string[];
}
export function pipeLoss(i: LossIn): LossOk | Fail {
  const e: string[] = [];
  if (!pos(i.qM3s)) e.push('유량을 0보다 큰 숫자로 넣어 주세요.');
  if (!pos(i.dMm)) e.push('관 안지름을 0보다 크게 넣어 주세요.');
  if (!pos(i.L)) e.push('관 길이를 0보다 크게 넣어 주세요.');
  if (!pos(i.rho)) e.push('밀도를 0보다 크게 넣어 주세요.');
  if (!pos(i.nu)) e.push('동점성 계수 ν 를 0보다 크게 넣어 주세요.');
  if (i.fGiven === undefined && (!fin(i.epsMm) || i.epsMm < 0)) e.push('조도 ε 를 0 이상으로 넣어 주세요.');
  if (i.fGiven !== undefined && !pos(i.fGiven)) e.push('마찰 계수 f 를 0보다 큰 숫자로 넣어 주세요.');
  if (e.length) return fail(e);
  const D = i.dMm / 1000, A = area(D), v = i.qM3s / A;
  const Re = (v * D) / i.nu, regime = regimeOf(Re), eD = i.epsMm / i.dMm;
  const steps = [
    `v = Q ÷ A = ${g(i.qM3s, 4)} ÷ ${g(A, 4)} = **${f(v, 4)} m/s**`,
    `Re = v × D ÷ ν = ${f(v, 4)} × ${f(D, 4)} ÷ ${g(i.nu, 3)} = **${g(Re, 3)}** (${REGIME_LABEL[regime]})`,
  ];
  let ff: number, how: LossOk['how'], fSJ: number | undefined, fCB: number | undefined;
  if (regime !== 'laminar') { fCB = colebrook(eD, Re); fSJ = swameeJain(eD, Re); }
  if (i.fGiven !== undefined) {
    ff = i.fGiven; how = 'given';
    steps.push(`f = **${f(ff, 4)}** (주어진 값)`);
  } else if (regime === 'laminar') {
    ff = 64 / Re; how = 'laminar';
    steps.push(`층류: f = 64 ÷ Re = 64 ÷ ${g(Re, 4)} = **${f(ff, 4)}** (조도와 무관)`);
  } else {
    ff = fCB!; how = 'colebrook';
    steps.push(
      `ε/D = ${f(i.epsMm, 4)} ÷ ${f(i.dMm, 2)} = ${g(eD, 3)}`,
      `콜브룩 1/√f = −2 log₁₀(ε/D ÷ 3.7 + 2.51 ÷ (Re √f)) 반복 → **f = ${f(ff, 4)}**`,
      `(스와미–제인 한 줄 근사 0.25 ÷ [log₁₀(ε/3.7D + 5.74/Re⁰·⁹)]² = ${f(fSJ!, 4)})`,
    );
  }
  const vh = (v * v) / (2 * G);
  const hf = ff * (i.L / D) * vh;
  const dP = ff * (i.L / D) * 0.5 * i.rho * v * v;
  steps.push(
    `속도 수두 v²/2g = ${f(v, 4)}² ÷ 19.613 = ${f(vh, 4)} m`,
    `h_f = f × (L/D) × v²/2g = ${f(ff, 4)} × ${f(i.L / D, 1)} × ${f(vh, 4)} = **${f(hf, 3)} m**`,
    `ΔP = ρ × g × h_f = f (L/D) ½ρv² = **${f(dP, 0)} Pa** (${f(dP / 1000, 2)} kPa)`,
  );
  return { ok: true, v, Re, regime, eD, f: ff, fSJ, fCB, vh, hf, dP, how, steps };
}

/* ───────────────────────── 7. 부차 손실·시스템 곡선 (FL09) ───────────────────────── */

export const FITTINGS: readonly { id: string; label: string; K: number }[] = [
  { id: 'entry', label: '날카로운 입구', K: 0.5 },
  { id: 'entryR', label: '둥근 입구', K: 0.03 },
  { id: 'exit', label: '출구(탱크로)', K: 1.0 },
  { id: 'elbow', label: '90° 엘보(플랜지)', K: 0.3 },
  { id: 'elbowT', label: '90° 엘보(나사)', K: 0.9 },
  { id: 'ball', label: '볼 밸브 열림', K: 0.05 },
  { id: 'gate', label: '게이트 밸브 열림', K: 0.2 },
  { id: 'check', label: '스윙 체크 밸브', K: 2.0 },
  { id: 'globe', label: '글로브 밸브 열림', K: 10 },
];
export interface Part { label: string; K: number; n: number }
export interface SysIn { hs: number; dMm: number; L: number; f: number; parts: Part[]; qLs: number }
export interface SysOk { ok: true; v: number; vh: number; fLD: number; sumK: number; loss: number; H: number; k: number; partShare: number; steps: string[] }
/** 시스템 곡선 H = H_s + kQ² (Q: L/s) — 부품 K 와 직관 f L/D 로 k 를 낸다 */
export function systemCurve(i: SysIn): SysOk | Fail {
  const e: string[] = [];
  if (!fin(i.hs)) e.push('정적 높이 차(실양정)를 넣어 주세요(내려가면 −).');
  if (!pos(i.dMm)) e.push('관 안지름을 0보다 크게 넣어 주세요.');
  if (!fin(i.L) || i.L < 0) e.push('관 길이를 0 이상으로 넣어 주세요.');
  if (!fin(i.f) || i.f < 0) e.push('마찰 계수 f 를 0 이상으로 넣어 주세요.');
  if (!pos(i.qLs)) e.push('설계 유량을 0보다 크게 넣어 주세요.');
  if (i.parts.some((p) => !fin(p.K) || p.K < 0 || !fin(p.n) || p.n < 0)) e.push('부품의 K·개수는 0 이상이어야 해요.');
  if (e.length) return fail(e);
  const D = i.dMm / 1000, A = area(D), v = i.qLs / 1000 / A;
  const vh = (v * v) / (2 * G);
  const fLD = i.f * (i.L / D);
  const used = i.parts.filter((p) => p.n > 0);
  const sumK = used.reduce((s, p) => s + p.K * p.n, 0);
  const loss = (fLD + sumK) * vh;
  const H = i.hs + loss;
  const k = loss / (i.qLs * i.qLs);
  const kList = used.map((p) => (p.n === 1 ? f(p.K, 2) : `${f(p.n, 0)} × ${f(p.K, 2)}`)).join(' + ') || '0';
  const steps = [
    `A = π × ${f(D, 4)}² ÷ 4 = ${g(A, 5)} m² → v = ${f(i.qLs / 1000, 4)} ÷ ${g(A, 5)} = **${f(v, 4)} m/s**`,
    `속도 수두 v²/2g = ${f(v, 4)}² ÷ 19.613 = **${f(vh, 4)} m**`,
    `직관 f L/D = ${f(i.f, 4)} × (${f(i.L, 1)} ÷ ${f(D, 4)}) = **${f(fLD, 2)}**`,
    `ΣK = ${kList} = **${f(sumK, 2)}**`,
    `손실 = (${f(fLD, 2)} + ${f(sumK, 2)}) × ${f(vh, 4)} = **${f(loss, 2)} m**`,
    `필요 양정 H = ${f(i.hs, 2)} + ${f(loss, 2)} = **${f(H, 2)} m**`,
    `k = 손실 ÷ Q² = ${f(loss, 3)} ÷ ${f(i.qLs, 3)}² = **${f(k, 4)} m/(L/s)²** → H = ${f(i.hs, 2)} + ${f(k, 4)}Q²`,
  ];
  return { ok: true, v, vh, fLD, sumK, loss, H, k, partShare: sumK / (fLD + sumK || 1), steps };
}
export interface OpOk { ok: true; q: number; h: number; steps: string[] }
/** 펌프 H = H0 − bQ² 와 시스템 H = Hs + kQ² 의 교점 */
export function operatingPoint(hs: number, k: number, h0: number, b: number): OpOk | Fail {
  const e: string[] = [];
  if (![hs, k, h0, b].every(fin) || k < 0 || b < 0) e.push('펌프·시스템 곡선 숫자를 확인해 주세요(k·b 는 0 이상).');
  else if (h0 <= hs) e.push('펌프 체절 양정(유량 0 의 양정)이 정적 높이보다 높아야 물이 올라가요.');
  else if (k + b <= 0) e.push('k + b 가 0이면 교점이 없어요.');
  if (e.length) return fail(e);
  const q = Math.sqrt((h0 - hs) / (b + k));
  const h = hs + k * q * q;
  return {
    ok: true, q, h,
    steps: [`${f(h0, 2)} − ${f(b, 4)}Q² = ${f(hs, 2)} + ${f(k, 4)}Q² → Q² = ${f(h0 - hs, 3)} ÷ ${f(b + k, 4)} → **Q = ${f(q, 2)} L/s**, H = **${f(h, 2)} m**`],
  };
}

/* ───────────────────────── 8. 초크 오리피스 (FL12) ───────────────────────── */

export const GASES: readonly { id: string; label: string; k: number; M: number }[] = [
  { id: 'n2', label: 'N2 질소', k: 1.4, M: 0.028014 },
  { id: 'air', label: '공기', k: 1.4, M: 0.02896 },
  { id: 'ar', label: 'Ar 아르곤', k: 5 / 3, M: 0.039948 },
  { id: 'he', label: 'He 헬륨', k: 5 / 3, M: 0.0040026 },
];
export const critRatio = (k: number) => (2 / (k + 1)) ** (k / (k - 1));
export const chokeFactor = (k: number) => Math.sqrt(k) * (2 / (k + 1)) ** ((k + 1) / (2 * (k - 1)));

export interface ChokeIn { k: number; M: number; p0G: number; pbG: number; patm?: number; tC: number; dMm: number; cd: number }
export interface ChokeOk {
  ok: true; p0: number; pb: number; ratio: number; rc: number; choked: boolean; mdot: number; slm: number; gph: number;
  c: number; tThroat: number; steps: string[];
}
export function chokeOrifice(i: ChokeIn): ChokeOk | Fail {
  const e: string[] = [];
  const patm = i.patm ?? PATM;
  if (!pos(i.k) || i.k <= 1) e.push('비열비 k 는 1보다 커야 해요.');
  if (!pos(i.M)) e.push('몰질량을 넣어 주세요.');
  if (!fin(i.p0G) || !fin(i.pbG)) e.push('윗쪽·아랫쪽 압력을 넣어 주세요.');
  else if (i.pbG >= i.p0G) e.push('아랫쪽 압력이 윗쪽보다 낮아야 흘러요.');
  else if (i.pbG + patm <= 0) e.push('아랫쪽 절대 압력이 0보다 커야 해요.');
  if (!fin(i.tC) || i.tC <= -T0) e.push('가스 온도를 넣어 주세요.');
  if (!pos(i.dMm)) e.push('구멍 지름을 0보다 크게 넣어 주세요.');
  if (!pos(i.cd) || i.cd > 1) e.push('유량 계수 C_d 는 0보다 크고 1 이하예요.');
  if (e.length) return fail(e);
  const P0 = (i.p0G + patm) * 1000, Pb = (i.pbG + patm) * 1000;
  const R = RU / i.M, T = i.tC + T0, A = area(i.dMm / 1000);
  const ratio = Pb / P0, rc = critRatio(i.k), choked = ratio <= rc;
  const sRT = Math.sqrt(R * T);
  const steps = [
    `P₀ = ${f(i.p0G, 3)} + ${f(patm, 3)} = **${f(P0 / 1000, 3)} kPa**(절대) · 아랫쪽 ${f(Pb / 1000, 3)} kPa`,
    `압력비 ${f(Pb / 1000, 3)} ÷ ${f(P0 / 1000, 3)} = **${f(ratio, 3)}** ${choked ? '≤' : '>'} 임계비 (2/(k+1))^(k/(k−1)) = ${f(rc, 4)} → ${choked ? '**초크**' : '**초크 아님**(아음속)'}`,
    `A = π × ${f(i.dMm / 1000, 4)}² ÷ 4 = ${g(A, 4)} m² · R = 8.314 ÷ ${f(i.M, 6)} = ${f(R, 1)} J/(kg·K)`,
  ];
  let mdot: number;
  if (choked) {
    const cf = chokeFactor(i.k);
    mdot = (i.cd * cf * A * P0) / sRT;
    steps.push(`ṁ = C_d × ${f(cf, 4)} × A × P₀ ÷ √(RT) = ${f(i.cd, 2)} × ${f(cf, 4)} × ${g(A, 4)} × ${f(P0, 0)} ÷ ${f(sRT, 2)} = **${g(mdot, 3)} kg/s**`);
  } else {
    const k = i.k;
    const term = ((2 * k) / (k - 1)) * (ratio ** (2 / k) - ratio ** ((k + 1) / k));
    mdot = (i.cd * A * P0 * Math.sqrt(term)) / sRT;
    steps.push(`아음속: ṁ = C_d × A × P₀ ÷ √(RT) × √(2k/(k−1) × (r^(2/k) − r^((k+1)/k))) = **${g(mdot, 3)} kg/s**`);
  }
  const molS = mdot / i.M;
  const slm = molS * 60 * VM0;
  const gph = mdot * 1000 * 3600;
  steps.push(
    `${f(mdot * 1000, 3)} g/s ÷ ${f(i.M * 1000, 3)} g/mol = ${f(molS, 5)} mol/s → × 60 × 22.414 = **${f(slm, 1)} SLM**(0 °C·1 atm 기준)`,
    `${f(mdot * 1000, 3)} × 3,600 = **${f(gph, 0)} g/h** (${f(gph / 1000, 2)} kg/h)`,
  );
  const c = Math.sqrt(i.k * R * T);
  return { ok: true, p0: P0 / 1000, pb: Pb / 1000, ratio, rc, choked, mdot, slm, gph, c, tThroat: T * (2 / (i.k + 1)) - T0, steps };
}
export interface ScaleOk { ok: true; q2: number; pr: number; tr: number; steps: string[] }
/** 초크 상태에서 조건만 바뀔 때: Q₂ = Q₁ × P₂/P₁(절대) × √(T₁/T₂) (표준 유량 기준) */
export function chokeScale(q1: number, p1G: number, t1: number, p2G: number, t2: number, patm = PATM): ScaleOk | Fail {
  const e: string[] = [];
  if (!pos(q1)) e.push('처음 유량을 0보다 크게 넣어 주세요.');
  if (![p1G, p2G, t1, t2].every(fin) || p1G + patm <= 0 || p2G + patm <= 0) e.push('압력·온도를 확인해 주세요.');
  if (e.length) return fail(e);
  const pr = (p2G + patm) / (p1G + patm), tr = Math.sqrt((t1 + T0) / (t2 + T0));
  const q2 = q1 * pr * tr;
  return {
    ok: true, q2, pr, tr,
    steps: [
      `압력비(절대) ${f(p2G + patm, 3)} ÷ ${f(p1G + patm, 3)} = ${f(pr, 3)}`,
      `온도 보정 √(T₁ ÷ T₂) = √(${f(t1 + T0, 2)} ÷ ${f(t2 + T0, 2)}) = ${f(tr, 4)}`,
      `Q₂ = ${f(q1, 2)} × ${f(pr, 3)} × ${f(tr, 4)} = **${f(q2, 2)}** (같은 단위)`,
    ],
  };
}

/* ───────────────────────── 9. 수격 압력 (FL17) ───────────────────────── */

export const PIPE_E: readonly { id: string; label: string; E: number }[] = [
  { id: 'steel', label: '강관 (E 약 200 GPa)', E: 200 },
  { id: 'pvc', label: 'PVC (E 약 3 GPa)', E: 3 },
];
/** 압력파 속도 a = √[(K/ρ) ÷ (1 + K·D/(E·e))] — K·E 는 같은 단위(GPa) */
export const waveSpeed = (Kgpa: number, rho: number, Egpa: number, DoverE: number) =>
  Math.sqrt((Kgpa * 1e9) / rho / (1 + (Kgpa * DoverE) / Egpa));

export interface HammerIn { rho: number; a: number; dv: number; L: number; tc: number; p0MPa: number; patmKpa?: number }
export interface HammerOk {
  ok: true; tcrit: number; fast: boolean; dP: number; dH: number; pMax: number; pMin: number; vacuum: boolean; steps: string[];
}
export function waterHammer(i: HammerIn): HammerOk | Fail {
  const e: string[] = [];
  if (!pos(i.rho)) e.push('밀도를 0보다 크게 넣어 주세요.');
  if (!pos(i.a)) e.push('압력파 속도 a 를 0보다 크게 넣어 주세요.');
  if (!pos(i.dv)) e.push('멈춘 유속 Δv 를 0보다 크게 넣어 주세요.');
  if (!pos(i.L)) e.push('밸브까지 관 길이를 0보다 크게 넣어 주세요.');
  if (!fin(i.tc) || i.tc < 0) e.push('닫힘 시간을 0 이상으로 넣어 주세요(순간 = 0).');
  if (!fin(i.p0MPa)) e.push('평소 압력을 넣어 주세요.');
  if (e.length) return fail(e);
  const tcrit = (2 * i.L) / i.a;
  const fast = i.tc <= tcrit;
  const dP = fast ? i.rho * i.a * i.dv : (2 * i.rho * i.L * i.dv) / i.tc;
  const steps = [`임계 닫힘 시간 2L ÷ a = 2 × ${f(i.L, 1)} ÷ ${f(i.a, 0)} = **${f(tcrit, 3)} s**`];
  steps.push(fast
    ? `닫힘 ${f(i.tc, 2)} s ≤ ${f(tcrit, 3)} s → 급폐쇄: ΔP = ρ × a × Δv = ${f(i.rho, 0)} × ${f(i.a, 0)} × ${f(i.dv, 2)} = **${f(dP, 0)} Pa = ${f(dP / 1e6, 2)} MPa**`
    : `닫힘 ${f(i.tc, 2)} s > ${f(tcrit, 3)} s → 완폐쇄 어림: ΔP ≈ 2ρLΔv ÷ t = 2 × ${f(i.rho, 0)} × ${f(i.L, 1)} × ${f(i.dv, 2)} ÷ ${f(i.tc, 2)} = **${f(dP, 0)} Pa = ${f(dP / 1e6, 3)} MPa**`);
  const dH = dP / (i.rho * G);
  const pMax = i.p0MPa + dP / 1e6, pMin = i.p0MPa - dP / 1e6;
  const patm = (i.patmKpa ?? PATM) / 1000;
  const vacuum = pMin + patm <= 0;
  steps.push(
    `수두로 ΔP ÷ (ρg) = **${f(dH, 1)} m**`,
    `최고 ${f(i.p0MPa, 2)} + ${f(dP / 1e6, 2)} = **${f(pMax, 2)} MPa** · 최저 ${f(i.p0MPa, 2)} − ${f(dP / 1e6, 2)} = **${f(pMin, 2)} MPa**(게이지)${vacuum ? ' → 절대압이 음수: 실제로는 물이 증기로 끊어진다' : ''}`,
  );
  return { ok: true, tcrit, fast, dP, dH, pMax, pMin, vacuum, steps };
}

/* ───────────────────────── 10. 덕트 압력 사다리 (FL19) ───────────────────────── */

export interface Seg { name: string; loss: number }
export interface LadderPt { name: string; p: number }
export interface LadderOk { ok: true; points: LadderPt[]; inlet: number; positive: boolean; steps: string[] }
/** segs: 흐름 순서(인렛 쪽 → 메인 쪽)의 구간 손실(Pa). 메인 덕트 연결점 압력에서 거슬러 올라가며 더한다 */
export function ductLadder(mainPa: number, segs: Seg[], names: { inlet: string; main: string } = { inlet: '인렛', main: '메인 덕트 연결점' }): LadderOk | Fail {
  const e: string[] = [];
  if (!fin(mainPa)) e.push('메인 덕트 연결점 압력을 넣어 주세요(부압은 −).');
  if (segs.some((s) => !fin(s.loss) || s.loss < 0)) e.push('구간 손실은 0 이상인 숫자여야 해요.');
  if (e.length) return fail(e);
  const pts: LadderPt[] = [{ name: names.main, p: mainPa }];
  const steps: string[] = [`${names.main}: **${f(mainPa, 0)} Pa**`];
  let p = mainPa;
  for (let k = segs.length - 1; k >= 0; k--) {
    const before = p;
    p += segs[k].loss;
    const nm = k === 0 ? names.inlet : `${segs[k].name} 앞`;
    pts.unshift({ name: nm, p });
    steps.push(`${segs[k].name} 손실 ${f(segs[k].loss, 0)} Pa 거슬러 → ${nm}: ${f(before, 0)} + ${f(segs[k].loss, 0)} = **${f(p, 0)} Pa** (${f(p / G, 1)} mmH2O)`);
  }
  return { ok: true, points: pts, inlet: p, positive: p > 0, steps };
}
export interface DuctLossOk { ok: true; v: number; pd: number; fLD: number; loss: number; mmAq: number; steps: string[] }
/** 원형 덕트 한 구간의 손실: (f L/D + ΣK) × ½ρv² */
export function ductLoss(qM3min: number, dMm: number, L: number, ff: number, sumK: number, rho: number): DuctLossOk | Fail {
  const e: string[] = [];
  if (!pos(qM3min)) e.push('풍량을 0보다 크게 넣어 주세요.');
  if (!pos(dMm)) e.push('덕트 안지름을 0보다 크게 넣어 주세요.');
  if (![L, ff, sumK].every((x) => fin(x) && x >= 0)) e.push('길이·f·ΣK 는 0 이상이어야 해요.');
  if (!pos(rho)) e.push('공기 밀도를 0보다 크게 넣어 주세요.');
  if (e.length) return fail(e);
  const D = dMm / 1000, A = area(D), v = qM3min / 60 / A, pd = 0.5 * rho * v * v, fLD = (ff * L) / D;
  const loss = (fLD + sumK) * pd;
  return {
    ok: true, v, pd, fLD, loss, mmAq: loss / G,
    steps: [
      `A = π × ${f(D, 3)}² ÷ 4 = ${g(A, 5)} m² · v = ${f(qM3min / 60, 4)} ÷ ${g(A, 5)} = **${f(v, 3)} m/s**`,
      `동압 ½ρv² = ½ × ${f(rho, 2)} × ${f(v, 3)}² = **${f(pd, 2)} Pa**`,
      `f L/D = ${f(ff, 3)} × ${f(L, 1)} ÷ ${f(D, 3)} = ${f(fLD, 2)} · ΣK = ${f(sumK, 2)}`,
      `손실 = (${f(fLD, 2)} + ${f(sumK, 2)}) × ${f(pd, 2)} = **${f(loss, 1)} Pa** = ${f(loss / G, 1)} mmH2O`,
    ],
  };
}

/* ───────────────────────── 11. 노즐 차압–유량 (FL20) ───────────────────────── */

export interface NozScaleOk { ok: true; q2: number; dp2: number; K: number; steps: string[] }
/** Q ∝ √ΔP. know 'dp' = 새 차압으로 새 유량, 'q' = 원하는 유량에 필요한 차압 */
export function nozzleScale(q1: number, dp1: number, know: 'dp' | 'q', val: number): NozScaleOk | Fail {
  const e: string[] = [];
  if (!pos(q1) || !pos(dp1)) e.push('기준 유량·차압을 0보다 크게 넣어 주세요.');
  if (!pos(val)) e.push(know === 'dp' ? '새 차압을 0보다 크게 넣어 주세요.' : '원하는 유량을 0보다 크게 넣어 주세요.');
  if (e.length) return fail(e);
  const K = q1 / Math.sqrt(dp1);
  if (know === 'dp') {
    const q2 = q1 * Math.sqrt(val / dp1);
    return { ok: true, q2, dp2: val, K, steps: [`Q₂ = Q₁ × √(ΔP₂ ÷ ΔP₁) = ${g(q1, 4)} × √(${g(val, 4)} ÷ ${g(dp1, 4)}) = ${g(q1, 4)} × ${f(Math.sqrt(val / dp1), 4)} = **${f(q2, 2)}**`] };
  }
  const dp2 = dp1 * (val / q1) ** 2;
  return { ok: true, q2: val, dp2, K, steps: [`ΔP₂ = ΔP₁ × (Q₂ ÷ Q₁)² = ${g(dp1, 4)} × (${g(val, 4)} ÷ ${g(q1, 4)})² = ${g(dp1, 4)} × ${f((val / q1) ** 2, 4)} = **${f(dp2, 4)}**`, `수동력 ∝ Q × ΔP → ${f((dp2 / dp1) * (val / q1), 3)}배`] };
}
export interface NozDiagOk { ok: true; kRef: number; kNow: number; ratio: number; steps: string[] }
/** 현장 K = Q ÷ √ΔP 비교 — K 가 줄면 구멍이 막혔다 */
export function nozzleDiag(qRef: number, dpRef: number, qNow: number, dpNow: number): NozDiagOk | Fail {
  if (![qRef, dpRef, qNow, dpNow].every(pos)) return fail(['네 칸 모두 0보다 큰 숫자로 넣어 주세요.']);
  const kRef = qRef / Math.sqrt(dpRef), kNow = qNow / Math.sqrt(dpNow), ratio = kNow / kRef;
  return {
    ok: true, kRef, kNow, ratio,
    steps: [
      `기준 K = ${g(qRef, 4)} ÷ √${g(dpRef, 4)} = **${f(kRef, 2)}**`,
      `지금 K = ${g(qNow, 4)} ÷ √${g(dpNow, 4)} = **${f(kNow, 2)}**`,
      `지금 ÷ 기준 = **${f(ratio, 2)}배**`,
    ],
  };
}
export interface NozFlowOk { ok: true; vj: number; A: number; q: number; steps: string[] }
/** Q = C_d × A × √(2ΔP/ρ). ΔP MPa, 비중 sg */
export function nozzleFlow(dMm: number, cd: number, dpMPa: number, sg: number): NozFlowOk | Fail {
  const e: string[] = [];
  if (!pos(dMm)) e.push('구멍 지름을 0보다 크게 넣어 주세요.');
  if (!pos(cd) || cd > 1) e.push('C_d 는 0보다 크고 1 이하예요.');
  if (!pos(dpMPa)) e.push('차압을 0보다 크게 넣어 주세요.');
  if (!pos(sg)) e.push('비중을 0보다 크게 넣어 주세요.');
  if (e.length) return fail(e);
  const rho = sg * 1000, dP = dpMPa * 1e6;
  const vj = Math.sqrt((2 * dP) / rho), A = area(dMm / 1000), q = cd * A * vj;
  return {
    ok: true, vj, A, q,
    steps: [
      `√(2ΔP ÷ ρ) = √(2 × ${f(dP, 0)} ÷ ${f(rho, 0)}) = **${f(vj, 2)} m/s**`,
      `A = π × ${f(dMm / 1000, 4)}² ÷ 4 = ${g(A, 4)} m²`,
      `Q = ${f(cd, 2)} × ${g(A, 4)} × ${f(vj, 2)} = ${g(q, 4)} m³/s = **${f(q * 60000, 2)} L/min**`,
    ],
  };
}

/* ───────────────────────── 12. 리크 레이트 — 압력 강하법 (FL22) ───────────────────────── */

/** 1 Pa·m³/s → sccm (같은 온도의 1 atm 부피, 0 °C 표준으로 읽는다) */
export const PAM3S_TO_SCCM = (1e6 * 60) / (PATM * 1000);

export interface LeakIn {
  volL: number; p1: number; t1: number; p2: number; t2: number; basis: 'abs' | 'gauge'; patm?: number; minutes: number; res?: number;
}
export interface LeakOk {
  ok: true; dpRaw: number; dpTemp: number; p2c: number; dpCorr: number; q: number; qRaw: number;
  qMin?: number; noise01: number; steps: string[];
}
/** 압력·kPa. 온도 보정: P₂ 를 시작 온도로 되돌린 값 P₂c = P₂ × T₁/T₂ (절대) */
export function leakRate(i: LeakIn): LeakOk | Fail {
  const e: string[] = [];
  const patm = i.patm ?? PATM;
  if (!pos(i.volL)) e.push('시험 구간 부피를 0보다 크게 넣어 주세요.');
  if (!fin(i.p1) || !fin(i.p2)) e.push('시작·끝 압력을 넣어 주세요.');
  if (![i.t1, i.t2].every((t) => fin(t) && t > -T0)) e.push('시작·끝 온도를 넣어 주세요.');
  if (!pos(i.minutes)) e.push('시험 시간을 0보다 크게 넣어 주세요.');
  if (i.res !== undefined && !(fin(i.res) && i.res >= 0)) e.push('압력계 분해능은 0 이상이어야 해요.');
  const P1 = i.basis === 'abs' ? i.p1 : i.p1 + patm, P2 = i.basis === 'abs' ? i.p2 : i.p2 + patm;
  if (fin(P1) && fin(P2) && (P1 <= 0 || P2 <= 0)) e.push('절대 압력이 0보다 커야 해요.');
  if (e.length) return fail(e);
  const T1 = i.t1 + T0, T2 = i.t2 + T0, V = i.volL / 1000, dt = i.minutes * 60;
  const dpRaw = P1 - P2;
  const dpTemp = P1 * (1 - T2 / T1);
  const p2c = (P2 * T1) / T2;
  const dpCorr = P1 - p2c;
  const q = (V * dpCorr * 1000) / dt, qRaw = (V * dpRaw * 1000) / dt;
  const steps: string[] = [];
  if (i.basis === 'gauge') steps.push(`절대 압력으로: ${f(i.p1, 2)} + ${f(patm, 3)} = ${f(P1, 2)} kPa, ${f(i.p2, 2)} + ${f(patm, 3)} = ${f(P2, 2)} kPa`);
  steps.push(
    `겉보기 강하 ${f(P1, 2)} − ${f(P2, 2)} = **${f(dpRaw, 2)} kPa**`,
    `그중 온도 몫 ${f(P1, 2)} × (1 − ${f(T2, 2)} ÷ ${f(T1, 2)}) = **${f(dpTemp, 2)} kPa**`,
    `끝 압력을 시작 온도로 되돌림 ${f(P2, 2)} × ${f(T1, 2)} ÷ ${f(T2, 2)} = **${f(p2c, 2)} kPa**`,
    `남는 강하 ${f(P1, 2)} − ${f(p2c, 2)} = ${f(dpCorr, 2)} kPa = **${f(dpCorr * 1000, 0)} Pa**`,
    `Q = V × ΔP ÷ Δt = ${f(V, 4)} m³ × ${f(dpCorr * 1000, 0)} Pa ÷ ${f(dt, 0)} s = **${g(q, 3)} Pa·m³/s** = ${g(q * 10, 3)} mbar·L/s ≈ **${f(q * PAM3S_TO_SCCM, 1)} sccm**`,
    `(온도 보정 없이 계산하면 ${g(qRaw, 3)} Pa·m³/s ≈ ${f(qRaw * PAM3S_TO_SCCM, 1)} sccm)`,
  );
  let qMin: number | undefined;
  if (i.res !== undefined && i.res > 0) {
    qMin = (V * i.res * 1000) / dt;
    steps.push(`이 시험이 볼 수 있는 최소 리크(분해능 ${f(i.res, 3)} kPa): ${f(V, 4)} × ${f(i.res * 1000, 0)} ÷ ${f(dt, 0)} = **${g(qMin, 2)} Pa·m³/s ≈ ${f(qMin * PAM3S_TO_SCCM, 1)} sccm**`);
  }
  const noise01 = (P1 * 0.1) / T1;
  steps.push(`온도 잡음: 0.1 K 변하면 ${f(P1, 1)} × 0.1 ÷ ${f(T1, 2)} = **${f(noise01, 2)} kPa** 움직여요`);
  return { ok: true, dpRaw, dpTemp, p2c, dpCorr, q, qRaw, qMin, noise01, steps };
}
