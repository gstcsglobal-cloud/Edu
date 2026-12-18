// 보 시뮬레이터 계산 — 단순보·외팔보에 집중 하중·등분포 하중을 몇 개든 얹고 반력·SFD·BMD·굽힘 응력·처짐 곡선을 낸다.
// 근사(격자 적분)가 아니라 맥컬레이(특이) 함수로 «정확히» 두 번 적분한다 — 그래서 레슨의 PL³/48EI·5wL⁴/384EI 값과 끝자리까지 같다.
// 단위: 화면은 m·N·N/m, 안에서는 N·mm(E MPa = N/mm², I mm⁴, Z mm³). 부호: 위로 향한 힘 +, 아래로 처지는 굽힘(새깅) +, 처짐 y 는 위가 +.
import { n } from './fmt';

export type Support = 'ss' | 'cant';
export type PointLoad = { id: number; kind: 'P'; P: number; a: number };
export type UdlLoad = { id: number; kind: 'w'; w: number; a: number; b: number };
export type Load = PointLoad | UdlLoad;

export interface BeamIn {
  support: Support;
  /** 길이 m */
  L: number;
  loads: Load[];
  /** 탄성 계수 MPa */
  E: number;
  /** 단면 2차 모멘트 mm⁴ */
  I: number;
  /** 단면 계수 mm³ (끝 섬유까지) */
  Z: number;
}

interface Inner { P: { P: number; a: number }[]; W: { w: number; a: number; b: number }[]; L: number }

const mac = (x: number, a: number, k: number) => (x > a ? (x - a) ** k : 0);

/** 화면 단위 → N·mm, 하중을 보 안으로 자르고(0 ≤ a ≤ b ≤ L) 크기 0 인 것은 뺀다 */
function inner(b: BeamIn): Inner {
  const L = b.L * 1000;
  const cl = (v: number) => Math.min(L, Math.max(0, v * 1000));
  const P: Inner['P'] = [];
  const W: Inner['W'] = [];
  for (const l of b.loads) {
    if (l.kind === 'P') { if (l.P !== 0) P.push({ P: l.P, a: cl(l.a) }); }
    else {
      const a = cl(Math.min(l.a, l.b)), e = cl(Math.max(l.a, l.b));
      if (l.w !== 0 && e > a) W.push({ w: l.w / 1000, a, b: e });
    }
  }
  return { P, W, L };
}

export interface BeamOut {
  ok: boolean;
  errors: string[];
  /** 반력 N (위 +). 외팔보면 RB 없음 */
  RA: number; RB?: number;
  /** 외팔보 고정단 반력 모멘트 N·m (벽이 보를 잡아 주는 모멘트 크기, 반시계 +) */
  MA?: number;
  totalW: number;
  /** 굽힘 모멘트 N·m · 위치 m */
  Mmax: number; xM: number;
  /** 전단력 크기 최대 N */
  Vmax: number;
  /** 굽힘 응력 MPa = |M|max ÷ Z */
  sigma: number;
  /** 최대 처짐(아래로 +) mm · 위치 m */
  dmax: number; xd: number;
  /** 끝 처짐각 rad (단순보: A·B, 외팔보: 자유단) */
  thA?: number; thB?: number; thTip?: number;
  /** 위치 x(m) → V(N, 그 점 바로 오른쪽), M(N·m), y(mm, 위 +) */
  V: (x: number, side?: -1 | 1) => number;
  M: (x: number) => number;
  y: (x: number) => number;
  /** 꺾이는 점(m) — 그림에서 전단력 계단을 그릴 자리 */
  breaks: number[];
  steps: string[];
}

function solve(b: BeamIn) {
  const q = inner(b);
  const { L } = q;
  const totalW = q.P.reduce((s, p) => s + p.P, 0) + q.W.reduce((s, w) => s + w.w * (w.b - w.a), 0);
  const Mo = q.P.reduce((s, p) => s + p.P * p.a, 0) + q.W.reduce((s, w) => s + w.w * (w.b - w.a) * (w.a + w.b) / 2, 0); // N·mm, 왼끝 둘레
  let RA: number, RB = 0, MA = 0;
  if (b.support === 'ss') { RB = Mo / L; RA = totalW - RB; }
  else { RA = totalW; MA = -Mo; } // 뿌리의 내부 모멘트(호깅 −)
  const M = (x: number) => MA * (x >= 0 ? 1 : 0) + RA * x
    - q.P.reduce((s, p) => s + p.P * mac(x, p.a, 1), 0)
    - q.W.reduce((s, w) => s + (w.w / 2) * (mac(x, w.a, 2) - mac(x, w.b, 2)), 0);
  const V = (x: number, side: -1 | 1 = 1) => {
    const past = (a: number) => (side > 0 ? x >= a : x > a);
    return RA - q.P.reduce((s, p) => s + (past(p.a) ? p.P : 0), 0)
      - q.W.reduce((s, w) => s + w.w * (mac(x, w.a, 1) - mac(x, w.b, 1)), 0);
  };
  const th0 = (x: number) => MA * x + RA * x * x / 2
    - q.P.reduce((s, p) => s + p.P * mac(x, p.a, 2) / 2, 0)
    - q.W.reduce((s, w) => s + (w.w / 6) * (mac(x, w.a, 3) - mac(x, w.b, 3)), 0);
  const y0 = (x: number) => MA * x * x / 2 + RA * x ** 3 / 6
    - q.P.reduce((s, p) => s + p.P * mac(x, p.a, 3) / 6, 0)
    - q.W.reduce((s, w) => s + (w.w / 24) * (mac(x, w.a, 4) - mac(x, w.b, 4)), 0);
  const C1 = b.support === 'ss' ? -y0(L) / L : 0; // 단순보: y(0) = y(L) = 0, 외팔보: y(0) = θ(0) = 0
  const EI = b.E * b.I;
  const theta = (x: number) => (th0(x) + C1) / EI;
  const y = (x: number) => (y0(x) + C1 * x) / EI;
  return { q, L, totalW, RA, RB, MA, M, V, theta, y };
}

/** 하중 하나만 얹었을 때 x(m) 자리의 처짐(mm, 아래 +) — 중첩 풀이 줄에 쓴다 */
function deflOne(b: BeamIn, l: Load, xm: number) {
  return -solve({ ...b, loads: [l] }).y(xm * 1000);
}

export function beam(b: BeamIn): BeamOut {
  const errors: string[] = [];
  if (!(b.L > 0)) errors.push('길이 L 을 0 보다 크게 넣어 주세요.');
  if (!(b.E > 0)) errors.push('탄성 계수 E 를 0 보다 크게 넣어 주세요.');
  if (!(b.I > 0)) errors.push('단면 2차 모멘트 I 를 0 보다 크게 넣어 주세요.');
  if (!(b.Z > 0)) errors.push('단면 계수 Z 를 0 보다 크게 넣어 주세요.');
  for (const l of b.loads) if (!Number.isFinite(l.kind === 'P' ? l.P : l.w) || !Number.isFinite(l.a) || (l.kind === 'w' && !Number.isFinite(l.b))) { errors.push('하중 칸에 숫자를 넣어 주세요.'); break; }
  const nil = (x: number) => (void x, 0);
  if (errors.length) return { ok: false, errors, RA: 0, totalW: 0, Mmax: 0, xM: 0, Vmax: 0, sigma: 0, dmax: 0, xd: 0, V: nil, M: nil, y: nil, breaks: [], steps: [] };

  const s = solve(b);
  const { q, L } = s;
  // 꺾이는 점: 양 끝 + 하중 자리
  const br = new Set<number>([0, L]);
  q.P.forEach((p) => br.add(p.a));
  q.W.forEach((w) => { br.add(w.a); br.add(w.b); });
  const bks = [...br].sort((x, z) => x - z);

  // |M| 최대: 꺾이는 점과, 구간 안 V = 0 자리(등분포가 걸린 구간은 V 가 직선이라 그 근이 정확한 꼭짓점)
  const cand = [...bks];
  for (let i = 0; i < bks.length - 1; i++) {
    const x0 = bks[i], x1 = bks[i + 1];
    const v0 = s.V(x0, 1), v1 = s.V(x1, -1);
    if (v0 * v1 < 0) cand.push(x0 + (x1 - x0) * (v0 / (v0 - v1)));
  }
  let xM = 0, Mx = 0;
  for (const x of cand) { const m = s.M(x); if (Math.abs(m) > Math.abs(Mx) + 1e-9) { Mx = m; xM = x; } }
  let Vmax = 0;
  for (const x of bks) Vmax = Math.max(Vmax, Math.abs(s.V(x, -1)), Math.abs(s.V(x, 1)));

  // 최대 처짐: 촘촘히 훑고, 처짐각이 0 이 되는 자리를 이분법으로 다듬는다
  const N = 2000;
  let iBest = 0, yBest = 0;
  for (let i = 0; i <= N; i++) { const v = s.y((L * i) / N); if (Math.abs(v) > Math.abs(yBest)) { yBest = v; iBest = i; } }
  let xd = (L * iBest) / N;
  if (iBest > 0 && iBest < N) {
    let lo = (L * (iBest - 1)) / N, hi = (L * (iBest + 1)) / N;
    if (s.theta(lo) * s.theta(hi) < 0) {
      for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (s.theta(lo) * s.theta(m) <= 0) hi = m; else lo = m; }
      xd = (lo + hi) / 2; yBest = s.y(xd);
    }
  }

  const sigma = Math.abs(Mx) / b.Z;
  const out: BeamOut = {
    ok: true, errors: [], RA: s.RA, totalW: s.totalW,
    Mmax: Mx / 1000, xM: xM / 1000, Vmax, sigma, dmax: -yBest, xd: xd / 1000,
    V: (x, side = 1) => s.V(x * 1000, side), M: (x) => s.M(x * 1000) / 1000, y: (x) => s.y(x * 1000),
    breaks: bks.map((x) => x / 1000), steps: [],
  };
  if (b.support === 'ss') { out.RB = s.RB; out.thA = s.theta(0); out.thB = s.theta(L); }
  else { out.MA = -s.MA / 1000; out.thTip = s.theta(L); }
  out.steps = beamSteps(b, out);
  return out;
}

const kN = (N: number) => (Math.abs(N) >= 1000 ? `${n(N / 1000, 3).replace(/\.?0+$/, '')} kN` : `${n(N, 1).replace(/\.0$/, '')} N`);
const m3 = (v: number) => n(v, 3).replace(/\.?0+$/, '');

/** 풀이 줄 — 반력(모멘트 평형) → 최대 모멘트 → σ = M ÷ Z → 처짐(교과서 식이 맞는 경우엔 그 식, 여러 하중이면 중첩) */
function beamSteps(b: BeamIn, o: BeamOut): string[] {
  const L = b.L;
  const st: string[] = [];
  const loads = b.loads.filter((l) => (l.kind === 'P' ? l.P !== 0 : l.w !== 0 && l.b !== l.a));
  const desc = (l: Load) => (l.kind === 'P' ? `집중 ${kN(l.P)} @ ${m3(l.a)} m` : `등분포 ${n(l.w, 0)} N/m × ${m3(Math.abs(l.b - l.a))} m (${m3(Math.min(l.a, l.b))}~${m3(Math.max(l.a, l.b))} m)`);
  st.push(`하중: ${loads.length ? loads.map(desc).join(' · ') : '없음'} → 합 ${kN(o.totalW)}`);
  if (b.support === 'ss') {
    st.push(`A점 둘레 모멘트 평형(ΣM_A = 0): R_B × ${m3(L)} = Σ(하중 × A에서 거리) → R_B = **${kN(o.RB!)}**`);
    st.push(`힘 평형(ΣF = 0): R_A = ${kN(o.totalW)} − ${kN(o.RB!)} = **${kN(o.RA)}**`);
  } else {
    st.push(`고정단 힘 평형: R_A = 하중 합 = **${kN(o.RA)}**`);
    st.push(`고정단 모멘트: M_A = Σ(하중 × 뿌리에서 거리) = **${n(o.MA!, 1)} N·m** (뿌리에서 가장 크다)`);
  }
  st.push(`최대 굽힘 모멘트 |M|max = **${n(Math.abs(o.Mmax), 1)} N·m** (x = ${m3(o.xM)} m, 전단력이 0 이 되거나 하중이 걸린 자리)`);
  st.push(`σ = M ÷ Z = ${n(Math.abs(o.Mmax) * 1000, 0)} N·mm ÷ ${n(b.Z, 1)} mm³ = **${n(o.sigma, 1)} MPa**`);

  // 하중이 하나이고 교과서 표 그대로인 경우는 그 식을 그대로 보여 준다
  const EI = `${n(b.E, 0)} × ${n(b.I, 1)}`;
  const Lmm = n(L * 1000, 0);
  if (loads.length === 1) {
    const l = loads[0];
    if (b.support === 'ss' && l.kind === 'P' && Math.abs(l.a - L / 2) < 1e-9)
      st.push(`가운데 집중: M = PL ÷ 4, δ = PL³ ÷ (48EI) = ${n(l.P, 0)} × ${Lmm}³ ÷ (48 × ${EI}) = **${n(o.dmax, 3)} mm**`);
    else if (b.support === 'ss' && l.kind === 'P')
      st.push(`치우친 집중: M_max = Pab ÷ L = ${n(l.P, 0)} × ${m3(l.a)} × ${m3(L - l.a)} ÷ ${m3(L)} = ${n((l.P * l.a * (L - l.a)) / L, 1)} N·m`);
    else if (b.support === 'ss' && l.kind === 'w' && Math.min(l.a, l.b) <= 1e-9 && Math.abs(Math.max(l.a, l.b) - L) < 1e-9)
      st.push(`전체 등분포: M = wL² ÷ 8, δ = 5wL⁴ ÷ (384EI) = 5 × ${n(l.w / 1000, 3)} × ${Lmm}⁴ ÷ (384 × ${EI}) = **${n(o.dmax, 3)} mm**`);
    else if (b.support === 'cant' && l.kind === 'P' && Math.abs(l.a - L) < 1e-9)
      st.push(`끝 집중: M = PL, δ = PL³ ÷ (3EI) = ${n(l.P, 0)} × ${Lmm}³ ÷ (3 × ${EI}) = **${n(o.dmax, 3)} mm**, 처짐각 θ = PL² ÷ (2EI) = ${n(Math.abs(o.thTip!), 5)} rad`);
    else if (b.support === 'cant' && l.kind === 'w' && Math.min(l.a, l.b) <= 1e-9 && Math.abs(Math.max(l.a, l.b) - L) < 1e-9)
      st.push(`전체 등분포: M = wL² ÷ 2, δ = wL⁴ ÷ (8EI) = ${n(l.w / 1000, 3)} × ${Lmm}⁴ ÷ (8 × ${EI}) = **${n(o.dmax, 3)} mm**`);
    else st.push(`처짐: EI·y″ = M(x) 를 두 번 적분(맥컬레이 함수) → 최대 **${n(o.dmax, 3)} mm** (x = ${m3(o.xd)} m)`);
  } else if (loads.length > 1) {
    const parts = loads.map((l) => deflOne(b, l, o.xd));
    st.push(`중첩: 하중 하나씩의 처짐을 같은 자리(x = ${m3(o.xd)} m)에서 더한다 → ${parts.map((v) => n(v, 3)).join(' + ').replace(/\+ −/g, '− ')} = **${n(o.dmax, 3)} mm**`);
  }
  if (b.support === 'ss') st.push(`허용 처짐 어림 L/1,000 = ${n(L, 3).replace(/\.?0+$/, '')} mm → ${o.dmax <= L ? '안' : '밖'}이에요 (MD09 — 기준은 용도마다 달라요)`);
  return st;
}

/** 그림용 표본: 전단력은 하중 자리에서 계단(왼쪽·오른쪽 두 값) */
export function samples(b: BeamIn, o: BeamOut, nPts = 160) {
  const xs = new Set<number>(o.breaks);
  for (let i = 0; i <= nPts; i++) xs.add((b.L * i) / nPts);
  const sorted = [...xs].sort((x, z) => x - z);
  const V: [number, number][] = [];
  for (const x of sorted) {
    const l = o.V(x, -1), r = o.V(x, 1);
    if (x > 0) V.push([x, l]);
    if (x < b.L || Math.abs(r - l) < 1e-9) V.push([x, r]);
  }
  if (b.support === 'ss') { V.unshift([0, 0]); V.push([b.L, 0]); } else V.push([b.L, 0]);
  if (b.support === 'cant') V.unshift([0, 0]);
  const M = sorted.map((x) => [x, o.M(x)] as [number, number]);
  const Y = sorted.map((x) => [x, o.y(x)] as [number, number]);
  return { V, M, Y };
}
