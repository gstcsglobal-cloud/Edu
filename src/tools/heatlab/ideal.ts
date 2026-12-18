// 이상기체 과정 — P–V 경로 일(TH02)·과정 비교(TH06)·엔트로피·엑서지(TH08)·다단 압축(TH14). 계산과 풀이 문장만.
// 상수는 레슨이 쓰는 글자 그대로(공기 R 0.287 · c_p 1.005 · k 1.4). 셋이 서로 0.02 % 어긋나지만(1.005/0.718 = 1.3997)
// 레슨 숫자(511.1 K·219.1·163.7 kJ/kg)를 그대로 다시 내려고 «따로 받는다». ideal.test.ts 가 레슨 숫자와 대조.
import { f, g, K, fin, pos, type Fail } from './fmt';

export interface Gas { id: string; label: string; R: number; cp: number; k: number }
/** TH05·TH06 의 값 — 공기 0.287·1.005·1.4, N2 0.297·1.04·1.4 */
export const GASES: readonly Gas[] = [
  { id: 'air', label: '공기', R: 0.287, cp: 1.005, k: 1.4 },
  { id: 'n2', label: 'N2', R: 0.297, cp: 1.04, k: 1.4 },
];
export const AIR = GASES[0];
const cvOf = (gs: Pick<Gas, 'R' | 'cp'>) => gs.cp - gs.R;

function gasErr(gs: Pick<Gas, 'R' | 'cp' | 'k'>, errors: string[], needK = true) {
  if (!pos(gs.R)) errors.push('기체 상수 R 을 0보다 크게 넣어 주세요.');
  if (!pos(gs.cp)) errors.push('c_p 를 0보다 크게 넣어 주세요.');
  if (pos(gs.R) && pos(gs.cp) && gs.cp <= gs.R) errors.push('c_p 는 R 보다 커야 해요(c_v = c_p − R > 0).');
  if (needK && (!fin(gs.k) || gs.k <= 1)) errors.push('비열비 k 는 1보다 커야 해요.');
}

/* ───────────── 1. P–V 경로와 경계일 (TH02) ───────────── */

export interface PV { P: number; V: number } // kPa, m³ → P·V 는 kJ
export type PathId = 'A' | 'B' | 'C' | 'poly';
export const PATHS: readonly { id: PathId; label: string; short: string }[] = [
  { id: 'A', label: '경로 A — 압력 먼저 그대로(등압 → 등적)', short: 'A 등압→등적' },
  { id: 'B', label: '경로 B — 부피 먼저 그대로(등적 → 등압)', short: 'B 등적→등압' },
  { id: 'C', label: '경로 C — 곧은 선', short: 'C 직선' },
  { id: 'poly', label: '폴리트로픽 — PVⁿ = 일정 곡선', short: 'PVⁿ 곡선' },
];

/** 두 점을 잇는 폴리트로픽 지수 n = ln(P₂/P₁)/ln(V₁/V₂). 부피가 같으면 ∞(등적). */
export function polyN(a: PV, b: PV): number {
  if (a.V === b.V) return Infinity;
  return Math.log(b.P / a.P) / Math.log(a.V / b.V);
}

/** 경로 하나의 경계일 W = ∫P dV [kJ] (팽창 +, 압축 −) */
export function pathWork(id: PathId, a: PV, b: PV): number {
  const dV = b.V - a.V;
  switch (id) {
    case 'A': return a.P * dV;
    case 'B': return b.P * dV;
    case 'C': return ((a.P + b.P) / 2) * dV;
    case 'poly': {
      if (dV === 0) return 0;
      const n = polyN(a, b);
      if (Math.abs(n - 1) < 1e-9) return a.P * a.V * Math.log(b.V / a.V);
      return (b.P * b.V - a.P * a.V) / (1 - n);
    }
  }
}

/** 그림용 점 [V, P] — 경로를 따라(곡선은 잘게) */
export function pathPoints(id: PathId, a: PV, b: PV, seg = 48): [number, number][] {
  switch (id) {
    case 'A': return [[a.V, a.P], [b.V, a.P], [b.V, b.P]];
    case 'B': return [[a.V, a.P], [a.V, b.P], [b.V, b.P]];
    case 'C': return [[a.V, a.P], [b.V, b.P]];
    case 'poly': {
      if (a.V === b.V) return [[a.V, a.P], [b.V, b.P]];
      const n = polyN(a, b), c = a.P * a.V ** n;
      const pts: [number, number][] = [];
      for (let i = 0; i <= seg; i++) {
        const V = a.V + ((b.V - a.V) * i) / seg;
        pts.push([V, i === seg ? b.P : c / V ** n]);
      }
      return pts;
    }
  }
}

export interface PathOk {
  ok: true; W: number; n: number; Wall: Record<PathId, number>;
  back?: PathId; Wback?: number; net?: number;
  dU: number; Q: number; Tratio: number; steps: string[];
}

const pathName = (id: PathId) => PATHS.find((p) => p.id === id)!.short;

/**
 * 1 → 2 를 경로 `go` 로 가고(돌아올 길 `back` 이 있으면 2 → 1 로 돌아와 한 바퀴),
 * 같은 기체(닫힌 계, 이상기체)라고 보고 ΔU = c_v/R · (P₂V₂ − P₁V₁), Q = ΔU + W 까지.
 */
export function pvPath(a: PV, b: PV, go: PathId, gas: Pick<Gas, 'R' | 'cp'>, back?: PathId): PathOk | Fail {
  const errors: string[] = [];
  if (!pos(a.P) || !pos(b.P)) errors.push('압력은 0보다 큰 절대 압력(kPa)으로 넣어 주세요.');
  if (!pos(a.V) || !pos(b.V)) errors.push('부피는 0보다 크게(m³) 넣어 주세요.');
  gasErr({ ...gas, k: 1.4 }, errors, false);
  if (back === go) errors.push('돌아올 길은 가는 길과 달라야 넓이(순일)가 생겨요.');
  if (errors.length) return { ok: false, errors };

  const Wall = Object.fromEntries(PATHS.map((p) => [p.id, pathWork(p.id, a, b)])) as Record<PathId, number>;
  const W = Wall[go];
  const n = polyN(a, b);
  const cvR = cvOf(gas) / gas.R;
  const dPV = b.P * b.V - a.P * a.V;
  const dU = cvR * dPV;
  const Q = dU + W;
  const Tratio = (b.P * b.V) / (a.P * a.V);
  const steps: string[] = [];
  const dV = b.V - a.V;
  steps.push(`ΔV = ${f(b.V, 4)} − ${f(a.V, 4)} = ${f(dV, 4)} m³ (kPa × m³ = kJ)`);
  if (go === 'A') steps.push(`경로 A: 등압 구간 W = ${f(a.P, 2)} × ${f(dV, 4)} = **${g(W, 4)} kJ**, 등적 구간 ΔV = 0 → 일 0`);
  if (go === 'B') steps.push(`경로 B: 등적 구간 일 0, 등압 구간 W = ${f(b.P, 2)} × ${f(dV, 4)} = **${g(W, 4)} kJ**`);
  if (go === 'C') steps.push(`경로 C: 직선 아래 넓이 = 평균 압력 × ΔV = (${f(a.P, 2)} + ${f(b.P, 2)}) ÷ 2 × ${f(dV, 4)} = **${g(W, 4)} kJ**`);
  if (go === 'poly') {
    if (!Number.isFinite(n)) steps.push('부피가 같아 등적(n = ∞) — 경계일 **0 kJ**');
    else if (Math.abs(n - 1) < 1e-9) steps.push(`n = 1(등온): W = P₁V₁ ln(V₂/V₁) = ${g(a.P * a.V, 4)} × ln(${g(b.V / a.V, 4)}) = **${g(W, 4)} kJ**`);
    else steps.push(`두 점을 잇는 n = ln(P₂/P₁) ÷ ln(V₁/V₂) = ln(${g(b.P / a.P, 4)}) ÷ ln(${g(a.V / b.V, 4)}) ≈ ${f(n, 3)} → W = (P₂V₂ − P₁V₁) ÷ (1 − n) = ${g(dPV, 4)} ÷ ${f(1 - n, 3)} = **${g(W, 4)} kJ**`);
  }
  steps.push(W > 0 ? '부호 + : 기체가 바깥에 일을 했어요(팽창).' : W < 0 ? '부호 − : 기체가 일을 받았어요(압축).' : '일 0 : 부피가 안 변했어요.');
  let Wback: number | undefined, net: number | undefined;
  if (back) {
    Wback = -Wall[back]; // 2 → 1 은 같은 길을 거꾸로 — 부호만 반대
    net = W + Wback;
    steps.push(`돌아오는 길 ${pathName(back)}(2 → 1): ${g(Wback, 4)} kJ → 한 바퀴 순일 = ${g(W, 4)} + (${g(Wback, 4)}) = **${g(net, 4)} kJ** = 둘러싼 넓이${net > 0 ? '(시계 방향 — 일을 내놓음)' : net < 0 ? '(반시계 — 일을 받음)' : ''}`);
  }
  steps.push(`같은 기체(닫힌 계)면 T₂/T₁ = P₂V₂ ÷ P₁V₁ = ${g(b.P * b.V, 4)} ÷ ${g(a.P * a.V, 4)} = ${g(Tratio, 4)}`);
  steps.push(`ΔU = m c_v ΔT = (c_v/R)(P₂V₂ − P₁V₁) = (${f(cvOf(gas), 3)} ÷ ${f(gas.R, 3)}) × ${g(dPV, 4)} = **${g(dU, 4)} kJ** — 어느 길이든 같아요(상태량)`);
  steps.push(`제1법칙 Q = ΔU + W = ${g(dU, 4)} + (${g(W, 4)}) = **${g(Q, 4)} kJ** — 길에 따라 달라요(경로 함수)`);
  return { ok: true, W, n, Wall, back, Wback, net, dU, Q, Tratio, steps };
}

/** 점 2 를 점 1 의 등온선(n = 1)·단열선(n = k) 위로 옮길 때의 P₂ */
export const snapP2 = (a: PV, V2: number, n: number) => a.P * (a.V / V2) ** n;

/* ───────────── 2. 압축 과정 비교 — 등온·폴리트로픽·단열·실제 (TH06) ───────────── */

export interface ProcIn { T1: number; P1: number; P2: number; n: number; eta: number; gas: Pick<Gas, 'R' | 'cp' | 'k'> }
export interface ProcOk {
  ok: true; T1K: number; r: number;
  iso: { T2: number; w: number; q: number };
  poly: { T2: number; w: number; q: number; n: number };
  ad: { T2: number; w: number };
  act: { T2: number; w: number; ds: number };
  ratio: number; steps: string[];
}

/** 정상유동 압축기 1 kg 당 넣는 일(흐름 일) — TH06 풀이 ①② 와 등엔트로피 효율 카드의 식 그대로 */
export function compare(p: ProcIn): ProcOk | Fail {
  const errors: string[] = [];
  if (!fin(p.T1) || p.T1 <= -273.15) errors.push('흡입 온도를 넣어 주세요.');
  if (!pos(p.P1) || !pos(p.P2)) errors.push('압력은 0보다 큰 절대 압력으로 넣어 주세요.');
  else if (p.P2 <= p.P1) errors.push('압축이라 나가는 압력 P₂ 가 들어오는 P₁ 보다 커야 해요.');
  gasErr(p.gas, errors);
  if (!fin(p.n) || p.n <= 1) errors.push('폴리트로픽 지수 n 은 1보다 크게 넣어 주세요(1 = 등온).');
  if (!fin(p.eta) || p.eta <= 0 || p.eta > 1) errors.push('등엔트로피 효율은 0 초과 1 이하(예: 0.8)로 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const { R, cp, k } = p.gas;
  const T1 = K(p.T1), r = p.P2 / p.P1;
  const xs = (k - 1) / k, xn = (p.n - 1) / p.n;
  const wIso = R * T1 * Math.log(r);
  const T2s = T1 * r ** xs, wS = cp * (T2s - T1);
  const T2n = T1 * r ** xn, wN = (p.n / (p.n - 1)) * R * (T2n - T1), qN = cp * (T2n - T1) - wN;
  const dTa = (T2s - T1) / p.eta, T2a = T1 + dTa, wA = cp * dTa;
  const dsA = cp * Math.log(T2a / T1) - R * Math.log(r);
  const steps = [
    `T₁ = ${f(p.T1, 2)} + 273.15 = ${f(T1, 2)} K, 압력비 r = ${g(p.P2, 4)} ÷ ${g(p.P1, 4)} = ${g(r, 4)}`,
    `등온: w = RT₁ ln r = ${f(R, 3)} × ${f(T1, 2)} × ln ${g(r, 4)} = ${f(R * T1, 2)} × ${f(Math.log(r), 3)} ≈ **${f(wIso, 1)} kJ/kg** (온도 그대로, 같은 양의 열 ${f(wIso, 1)} kJ/kg 를 내보냄)`,
    `단열: T₂ = ${f(T1, 2)} × ${g(r, 4)}^(${f(k - 1, 2)}/${f(k, 2)}) = ${f(T1, 2)} × ${f(r ** xs, 3)} ≈ **${f(T2s, 1)} K ≈ ${f(T2s - 273.15, 0)} °C**, w = c_p ΔT = ${f(cp, 3)} × ${(T2s - T1).toFixed(1)} ≈ **${f(wS, 1)} kJ/kg**`,
    `폴리트로픽 n = ${f(p.n, 3)}: T₂ = ${f(T1, 2)} × ${g(r, 4)}^(${f(p.n - 1, 3)}/${f(p.n, 3)}) ≈ ${f(T2n, 1)} K ≈ ${f(T2n - 273.15, 0)} °C, w = n/(n − 1) × R × ΔT = (${f(p.n, 3)} ÷ ${f(p.n - 1, 3)}) × ${f(R, 3)} × ${f(T2n - T1, 2)} ≈ **${f(wN, 1)} kJ/kg**`,
    `폴리트로픽 열: q = c_p ΔT − w = ${f(cp, 3)} × ${f(T2n - T1, 2)} − ${f(wN, 1)} ≈ **${f(qN, 1)} kJ/kg**${qN < 0 ? ' (음수 = 내보냄)' : ''}`,
    `실제(η_s = ${f(p.eta, 2)}): 온도 상승 = ${(T2s - T1).toFixed(1)} ÷ ${f(p.eta, 2)} ≈ ${f(dTa, 1)} K → T₂ ≈ ${f(T2a, 1)} K ≈ **${f(T2a - 273.15, 0)} °C**, w = ${f(cp, 3)} × ${f(dTa, 1)} ≈ **${f(wA, 1)} kJ/kg**`,
    `단열 ÷ 등온 = ${f(wS, 1)} ÷ ${f(wIso, 1)} ≈ ${f(wS / wIso, 2)}배`,
  ];
  return {
    ok: true, T1K: T1, r,
    iso: { T2: T1, w: wIso, q: -wIso },
    poly: { T2: T2n, w: wN, q: qN, n: p.n },
    ad: { T2: T2s, w: wS },
    act: { T2: T2a, w: wA, ds: dsA },
    ratio: wS / wIso, steps,
  };
}

/** 그림용: 상태 1(T₁, P₁)에서 압력 P 까지 지수 x = (n−1)/n 로 간 점들 → {P, v, T, s} (s 는 상태 1 기준).
 *  P 는 bar(kPa = P × 100 으로 v = RT/P [m³/kg]). */
export function procCurve(T1K: number, P1: number, P2: number, n: number, gas: Pick<Gas, 'R' | 'cp'>, seg = 40) {
  const pts: { P: number; v: number; T: number; s: number }[] = [];
  for (let i = 0; i <= seg; i++) {
    const P = P1 * (P2 / P1) ** (i / seg);
    const T = n === 1 ? T1K : T1K * (P / P1) ** ((n - 1) / n);
    pts.push({ P, v: (gas.R * T) / (P * 100), T, s: gas.cp * Math.log(T / T1K) - gas.R * Math.log(P / P1) });
  }
  return pts;
}

/* ───────────── 3. 엔트로피·엑서지 (TH08) ───────────── */

export interface DsOk { ok: true; ds: number; sT: number; sP: number; steps: string[] }
/** 이상기체 Δs = c_p ln(T₂/T₁) − R ln(P₂/P₁) [kJ/(kg·K)] — 압력은 같은 단위면 무엇이든(비만 쓴다) */
export function entropyChange(T1: number, T2: number, P1: number, P2: number, gas: Pick<Gas, 'R' | 'cp'>): DsOk | Fail {
  const errors: string[] = [];
  if (!fin(T1) || !fin(T2) || T1 <= -273.15 || T2 <= -273.15) errors.push('두 온도를 −273.15 °C 보다 높게 넣어 주세요.');
  if (!pos(P1) || !pos(P2)) errors.push('두 압력을 0보다 큰 절대 압력으로 넣어 주세요.');
  gasErr({ ...gas, k: 1.4 }, errors, false);
  if (errors.length) return { ok: false, errors };
  const a = K(T1), b = K(T2);
  const sT = gas.cp * Math.log(b / a), sP = gas.R * Math.log(P2 / P1), ds = sT - sP;
  const steps = [
    `온도는 켈빈: T₁ = ${f(a, 2)} K, T₂ = ${f(b, 2)} K`,
    `온도 항: c_p ln(T₂/T₁) = ${f(gas.cp, 3)} × ln(${f(b, 2)} ÷ ${f(a, 2)}) = ${f(gas.cp, 3)} × ${f(Math.log(b / a), 4)} ≈ ${f(sT, 4)}`,
    `압력 항: R ln(P₂/P₁) = ${f(gas.R, 3)} × ln(${g(P2, 4)} ÷ ${g(P1, 4)}) = ${f(gas.R, 3)} × ${f(Math.log(P2 / P1), 4)} ≈ ${f(sP, 4)}`,
    `Δs = ${f(sT, 4)} − (${f(sP, 4)}) ≈ **${f(ds, 4)} kJ/(kg·K)**`,
  ];
  if (T1 === T2 && P2 < P1) steps.push(`온도 그대로 압력만 떨어짐 = 단열 교축이면 이 Δs 가 전부 생성된 엔트로피 → 20 °C 기준 잃은 일 T₀ × Δs = 293.15 × ${f(ds, 4)} ≈ **${f(293.15 * ds, 1)} kJ/kg**`);
  return { ok: true, ds, sT, sP, steps };
}

export interface SgenOk { ok: true; sgen: number; sH: number; sL: number; steps: string[] }
/** 열 Q 가 T_H 에서 T_L 로 흘러갈 때 생긴 엔트로피 = Q/T_L − Q/T_H (온도는 K) */
export function heatFlowSgen(Q: number, TH: number, TL: number): SgenOk | Fail {
  const errors: string[] = [];
  if (!pos(Q)) errors.push('흐른 열 Q 를 0보다 크게 넣어 주세요.');
  if (!pos(TH) || !pos(TL)) errors.push('두 온도를 0 K 보다 크게(켈빈) 넣어 주세요.');
  else if (TH <= TL) errors.push('열은 뜨거운 쪽에서 찬 쪽으로 흘러요 — T_H 가 T_L 보다 커야 해요.');
  if (errors.length) return { ok: false, errors };
  const sH = Q / TH, sL = Q / TL, sgen = sL - sH;
  return {
    ok: true, sgen, sH, sL,
    steps: [
      `뜨거운 쪽이 잃은 엔트로피 Q/T_H = ${g(Q, 4)} ÷ ${g(TH, 5)} ≈ ${g(sH, 4)} kJ/K`,
      `찬 쪽이 얻은 엔트로피 Q/T_L = ${g(Q, 4)} ÷ ${g(TL, 5)} ≈ ${g(sL, 4)} kJ/K`,
      `생성 S_gen = ${g(sL, 4)} − ${g(sH, 4)} ≈ **+${g(sgen, 3)} kJ/K** (${g(sgen * 1000, 3)} J/K) — 늘 0 이상`,
    ],
  };
}

export interface ExOk { ok: true; T: number; T0: number; q: number; anergy: number; psi: number; frac: number; after?: { q: number; psi: number; frac: number; destroyed: number }; steps: string[] }
/**
 * 흐르는 기체(압력 = 주위, c_p 일정) 1 kg 의 열 q = c_p(T − T₀) 를 «일로 꺼낼 수 있는 몫»(엑서지 ψ)과
 * «주위에 버려야 하는 몫»(T₀ Δs)으로 가른다: ψ = c_p[(T − T₀) − T₀ ln(T/T₀)]. 온도는 °C.
 */
export function exergy(Tc: number, T0c: number, cp: number, afterC?: number): ExOk | Fail {
  const errors: string[] = [];
  if (!fin(Tc) || !fin(T0c) || T0c <= -273.15) errors.push('온도와 주위 온도를 넣어 주세요.');
  else if (Tc <= T0c) errors.push('뜨거운 흐름 온도가 주위보다 높아야 해요(이 그림은 «식으며 내놓는 열»을 봐요).');
  if (!pos(cp)) errors.push('c_p 를 0보다 크게 넣어 주세요.');
  if (afterC !== undefined && fin(afterC) && (afterC <= T0c || afterC >= Tc)) errors.push('퀜치 뒤 온도는 주위와 처음 온도 사이로 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const T = K(Tc), T0 = K(T0c);
  const one = (TT: number) => {
    const q = cp * (TT - T0), an = cp * T0 * Math.log(TT / T0);
    return { q, an, psi: q - an };
  };
  const a = one(T);
  const steps = [
    `T = ${f(T, 2)} K, 주위 T₀ = ${f(T0, 2)} K`,
    `주위까지 식으며 내놓는 열 q = c_p(T − T₀) = ${f(cp, 3)} × ${f(T - T0, 2)} ≈ **${f(a.q, 1)} kJ/kg** (그림의 색칠 전체)`,
    `버려야 하는 몫 = c_p T₀ ln(T/T₀): T₀ ln(T/T₀) = ${f(T0, 2)} × ln(${f(T, 2)} ÷ ${f(T0, 2)}) ≈ ${f(T0 * Math.log(T / T0), 1)} → × ${f(cp, 3)} ≈ ${f(a.an, 1)} kJ/kg (T₀ 선 아래)`,
    `엑서지 ψ = ${f(cp, 3)} × [${f(T - T0, 2)} − ${f(T0 * Math.log(T / T0), 1)}] ≈ **${f(a.psi, 1)} kJ/kg** — 열의 약 ${f((a.psi / a.q) * 100, 0)} % (T₀ 선 위)`,
  ];
  let after: ExOk['after'];
  if (afterC !== undefined && fin(afterC)) {
    const b = one(K(afterC));
    const destroyed = (a.psi - b.psi) / a.psi;
    after = { q: b.q, psi: b.psi, frac: b.psi / b.q, destroyed };
    steps.push(`퀜치 뒤 ${f(afterC, 1)} °C: 열 ${f(b.q, 1)} kJ/kg, 엑서지 ≈ **${f(b.psi, 2)} kJ/kg**(열의 약 ${f((b.psi / b.q) * 100, 0)} %)`);
    steps.push(`기체 쪽 엑서지 ${f(a.psi, 1)} → ${f(b.psi, 2)} kJ/kg: ${f(destroyed * 100, 1)} % 파괴(열은 물로 갔지만 일할 능력은 사라짐)`);
  }
  return { ok: true, T, T0, q: a.q, anergy: a.an, psi: a.psi, frac: a.psi / a.q, after, steps };
}

/* ───────────── 4. 다단 압축과 중간 냉각 (TH14·TH06) ───────────── */

/** 0 °C·1 atm 공기 밀도 [kg/Nm³] = 28.96 ÷ 22.414 — TH14 의 1.292 */
export const RHO_N_AIR = 28.96 / 22.414;

export interface StageIn { P1: number; P2: number; T1: number; N: number; eta: number; flow: number; gas: Pick<Gas, 'R' | 'cp' | 'k'>; rho: number }
export interface StageRow { i: number; Pin: number; Pout: number; r: number; Tout: number; w: number; qCool: number }
export interface StageOk {
  ok: true; m: number; rs: number; rows: StageRow[]; w: number; P: number;
  w1: number; P1st: number; T1st: number; wIso: number; save: number; saveKW: number; steps: string[];
}

/** N 단, 단마다 같은 압력비 (P₂/P₁)^(1/N), 단 사이를 흡입 온도까지 식힌다. flow 는 Nm³/min. */
export function multistage(p: StageIn): StageOk | Fail {
  const errors: string[] = [];
  if (!pos(p.P1) || !pos(p.P2)) errors.push('압력은 0보다 큰 절대 압력(bar)으로 넣어 주세요.');
  else if (p.P2 <= p.P1) errors.push('토출 압력이 흡입 압력보다 커야 해요.');
  if (!fin(p.T1) || p.T1 <= -273.15) errors.push('흡입 온도를 넣어 주세요.');
  if (!Number.isInteger(p.N) || p.N < 1 || p.N > 6) errors.push('단 수는 1 ~ 6 사이 정수로 골라 주세요.');
  if (!fin(p.eta) || p.eta <= 0 || p.eta > 1) errors.push('등엔트로피 효율은 0 초과 1 이하로 넣어 주세요.');
  if (!pos(p.flow)) errors.push('유량을 0보다 크게 넣어 주세요.');
  if (!pos(p.rho)) errors.push('표준 밀도를 0보다 크게 넣어 주세요.');
  gasErr(p.gas, errors);
  if (errors.length) return { ok: false, errors };
  const { R, cp, k } = p.gas;
  const T1 = K(p.T1), x = (k - 1) / k, R2 = p.P2 / p.P1;
  const m = (p.flow * p.rho) / 60;
  const one = (r: number) => cp * T1 * (r ** x - 1) / p.eta;
  const rs = R2 ** (1 / p.N);
  const rows: StageRow[] = [];
  for (let i = 0; i < p.N; i++) {
    const Pin = p.P1 * rs ** i, Pout = p.P1 * rs ** (i + 1);
    const w = one(rs), Tout = T1 + w / cp;
    rows.push({ i: i + 1, Pin, Pout, r: rs, Tout, w, qCool: cp * (Tout - T1) });
  }
  const w = rows.reduce((s, r) => s + r.w, 0);
  const w1 = one(R2), T1st = T1 + w1 / cp;
  const wIso = R * T1 * Math.log(R2);
  const save = (w1 - w) / w1;
  const effTxt = p.eta === 1 ? '' : ` ÷ ${f(p.eta, 2)}`;
  const steps = [
    `질량 유량 ṁ = ${f(p.flow, 3)} × ${f(p.rho, 3)} ÷ 60 ≈ ${f(m, 4)} kg/s`,
    `1단: w = c_pT₁[(P₂/P₁)^((k−1)/k) − 1]${effTxt} = ${f(cp, 3)} × ${f(T1, 2)} × (${g(R2, 4)}^${f(x, 4)} − 1)${effTxt} ≈ **${f(w1, 1)} kJ/kg**, 토출 약 ${f(T1st - 273.15, 1)} °C → 동력 ${f(m, 4)} × ${f(w1, 1)} ≈ ${f(m * w1, 2)} kW`,
  ];
  if (p.N > 1) {
    steps.push(`${p.N}단: 단마다 압력비 (${g(R2, 4)})^(1/${p.N}) ≈ ${f(rs, 3)}${p.N === 2 ? ` — 중간 압력 √(${g(p.P1, 4)} × ${g(p.P2, 4)}) ≈ **${f(rows[0].Pout, 3)} bar**` : ` — 중간 압력 ${rows.slice(0, -1).map((r) => f(r.Pout, 3)).join(' · ')} bar`}`);
    steps.push(`단마다 w = ${f(cp, 3)} × ${f(T1, 2)} × (${f(rs, 3)}^${f(x, 4)} − 1)${effTxt} ≈ ${f(rows[0].w, 1)} kJ/kg, 토출 약 ${f(rows[0].Tout - 273.15, 1)} °C → 합 ${p.N} × ${f(rows[0].w, 1)} ≈ **${f(w, 1)} kJ/kg**`);
    steps.push(`${p.N}단 동력 ${f(m, 4)} × ${f(w, 1)} ≈ **${f(m * w, 2)} kW** (반올림 전 값끼리 곱해 끝자리가 조금 다를 수 있어요) · 절약 (${f(w1, 1)} − ${f(w, 1)}) ÷ ${f(w1, 1)} ≈ **${f(save * 100, 1)} %**(약 ${f(m * (w1 - w), 1)} kW)`);
    steps.push(`단 사이 냉각기가 빼는 열: 단마다 c_p(T_토출 − T₁) ≈ ${f(rows[0].qCool, 1)} kJ/kg → ${f(m * rows[0].qCool, 1)} kW`);
  }
  steps.push(`한계(무한히 많은 단 = 가역 등온): RT₁ ln(P₂/P₁) = ${f(R, 3)} × ${f(T1, 2)} × ${f(Math.log(R2), 3)} ≈ ${f(wIso, 1)} kJ/kg${p.eta === 1 ? '' : ' (효율 1 기준)'}`);
  return { ok: true, m, rs, rows, w, P: m * w, w1, P1st: m * w1, T1st, wIso, save, saveKW: m * (w1 - w), steps };
}

/** 2단에서 중간 압력 Pm 을 바꿔 볼 때 합 일 [kJ/kg] (단 사이 T₁ 까지 냉각) */
export function twoStageWork(P1: number, Pm: number, P2: number, T1c: number, gas: Pick<Gas, 'cp' | 'k'>, eta = 1): number {
  const T1 = K(T1c), x = (gas.k - 1) / gas.k;
  return (gas.cp * T1 * ((Pm / P1) ** x - 1 + (P2 / Pm) ** x - 1)) / eta;
}
