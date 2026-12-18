// 정역학·재료역학 계산(시소·단면·인장·열·축·좌굴·압력 용기·모어 원) — 화면은 이 함수들만 부른다.
// 풀이 줄은 레슨 풀이와 같은 차례·같은 글자 모양으로 만든다(레슨 검사가 쓰는 숫자 모양 n()).
import { G0, n, par, sci } from './fmt';

export type Res<T> = ({ ok: true; steps: string[] } & T) | { ok: false; errors: string[] };
const bad = (...errors: string[]) => ({ ok: false as const, errors });
const pos = (v: number) => Number.isFinite(v) && v > 0;

// ─────────────────────────── 재료(레슨에 적힌 대략값만) ───────────────────────────
export interface Mat { id: string; label: string; E: number; alpha: number; sy?: number; nu: number }
/** E MPa · α /K · 항복 MPa — MD04·MD06·MD10 의 값 그대로 */
export const MATS: readonly Mat[] = [
  { id: 'steel', label: '탄소강', E: 200_000, alpha: 12e-6, sy: 275, nu: 0.3 },
  { id: 'sus', label: 'SUS304', E: 193_000, alpha: 17e-6, sy: 205, nu: 0.3 },
  { id: 'al', label: '알루미늄', E: 70_000, alpha: 23e-6, nu: 0.33 },
  { id: 'pvc', label: 'PVC', E: 3_000, alpha: 70e-6, nu: 0.4 },
];
export const mat = (id: string) => MATS.find((m) => m.id === id) ?? MATS[0];

// ─────────────────────────── MD01 시소·두 받침 ───────────────────────────
export interface Rider { m: number; x: number }
/** 받침(0 m) 둘레 모멘트. x 는 오른쪽 +. 오른쪽이 내려가는 쪽(시계)을 + 로 센다. */
export function seesaw(riders: Rider[]) {
  const M = riders.map((r) => r.m * G0 * r.x);
  const cw = M.filter((v) => v > 0).reduce((s, v) => s + v, 0);
  const ccw = -M.filter((v) => v < 0).reduce((s, v) => s + v, 0);
  const net = cw - ccw;
  /** k 번째 사람이 어디 앉으면 균형인가: m_k x = −Σ(나머지 m x) */
  const balanceAt = (k: number) => {
    const rest = riders.reduce((s, r, i) => (i === k ? s : s + r.m * r.x), 0);
    return riders[k].m > 0 ? -rest / riders[k].m : NaN;
  };
  const steps = [
    ...riders.map((r, i) => `${i + 1}번: ${n(r.m, 0)} kg × 9.8 × ${n(Math.abs(r.x), 2)} m = ${n(Math.abs(M[i]), 1)} N·m (${r.x > 0 ? '시계' : r.x < 0 ? '반시계' : '받침 위 — 0'})`),
    `시계 ${n(cw, 1)} N·m, 반시계 ${n(ccw, 1)} N·m → 차이 ${n(Math.abs(net), 1)} N·m${Math.abs(net) < 0.005 * Math.max(cw, ccw, 1) ? ' → **균형**' : net > 0 ? ' → 오른쪽이 내려가요' : ' → 왼쪽이 내려가요'}`,
  ];
  return { M, cw, ccw, net, balanceAt, steps };
}

/** 두 받침(줄) 사이 L 에 무게 W(N) 가 A 에서 a 만큼 떨어져 걸릴 때 — MD01 풀이 ① */
export function twoSupports(W: number, L: number, a: number): Res<{ FA: number; FB: number }> {
  if (!pos(W) || !pos(L) || !Number.isFinite(a)) return bad('무게·간격을 0 보다 크게 넣어 주세요.');
  if (a < 0 || a > L) return bad('무게 위치는 두 받침 사이(0 ~ L)여야 해요.');
  const FB = (W * a) / L, FA = W - FB;
  return {
    ok: true, FA, FB,
    steps: [
      `A점 둘레 ΣM = 0: F_B × ${n(L, 2)} = W × ${n(a, 2)} → F_B = ${n(W, 2)} × ${n(a, 2)} ÷ ${n(L, 2)} = ${n(FB, 2)} N`,
      `ΣF = 0: F_A = W − F_B = ${n(W, 2)} − ${n(FB, 2)} = ${n(FA, 2)} N`,
      `kgf 로: F_A ≈ ${n(FA / G0, 1)} kgf, F_B ≈ ${n(FB / G0, 1)} kgf (÷ 9.80665)`,
      `확인(B점 둘레): F_A × ${n(L, 2)} = ${n(FA * L, 1)} = W × ${n(L - a, 2)} = ${n(W * (L - a), 1)} N·m`,
    ],
  };
}

// ─────────────────────────── MD03 단면 ───────────────────────────
export type Shape =
  | { kind: 'rect'; b: number; h: number }
  | { kind: 'round'; d: number }
  | { kind: 'pipe'; D: number; d: number }
  | { kind: 'tube'; B: number; H: number; t: number }
  | { kind: 'tee'; bf: number; tf: number; tw: number; hw: number };

export interface Section {
  A: number; /** 아래에서 도심까지 */ yb: number; /** 전체 높이 */ H: number; /** 전체 폭 */ W: number;
  Ix: number; Iy: number; Ztop: number; Zbot: number; Zy: number; kmin: number; J?: number; Zp?: number;
  steps: string[];
}

export function section(s: Shape): Res<Section> {
  const st: string[] = [];
  switch (s.kind) {
    case 'rect': {
      const { b, h } = s;
      if (!pos(b) || !pos(h)) return bad('폭 b·높이 h 를 0 보다 크게 넣어 주세요.');
      const A = b * h, Ix = (b * h ** 3) / 12, Iy = (h * b ** 3) / 12;
      st.push(`A = b × h = ${n(b, 1)} × ${n(h, 1)} = ${n(A, 1)} mm²`);
      st.push(`I = b × h³ ÷ 12 = ${n(b, 1)} × ${n(h, 1)}³ ÷ 12 = **${n(Ix, 1)} mm⁴** (높이가 세제곱 — 세워 쓰면 커져요)`);
      st.push(`Z = b × h² ÷ 6 = ${n(b, 1)} × ${n(h, 1)}² ÷ 6 = **${n(Ix / (h / 2), 1)} mm³**`);
      st.push(`눕히면(가로축 바꿈): I = ${n(h, 1)} × ${n(b, 1)}³ ÷ 12 = ${n(Iy, 1)} mm⁴ → ${n(Ix / Iy, 2)}배 차이`);
      return fin(A, h / 2, h, b, Ix, Iy, b / 2, st);
    }
    case 'round': {
      const { d } = s;
      if (!pos(d)) return bad('지름 d 를 0 보다 크게 넣어 주세요.');
      const A = (Math.PI * d ** 2) / 4, I = (Math.PI * d ** 4) / 64;
      st.push(`A = π × ${n(d, 1)}² ÷ 4 = ${n(A, 2)} mm²`);
      st.push(`I = π × ${n(d, 1)}⁴ ÷ 64 = **${n(I, 0)} mm⁴** (지름 2배 → 16배)`);
      st.push(`Z = π × ${n(d, 1)}³ ÷ 32 = **${n(I / (d / 2), 1)} mm³**`);
      st.push(`비틀림용: J = π × ${n(d, 1)}⁴ ÷ 32 = ${n(2 * I, 0)} mm⁴, Z_p = π × ${n(d, 1)}³ ÷ 16 = ${n((2 * I) / (d / 2), 1)} mm³`);
      return fin(A, d / 2, d, d, I, I, d / 2, st, 2 * I, (2 * I) / (d / 2));
    }
    case 'pipe': {
      const { D, d } = s;
      if (!pos(D) || !(d >= 0) || d >= D) return bad('바깥지름 D 가 안지름 d 보다 커야 해요.');
      const A = (Math.PI * (D ** 2 - d ** 2)) / 4, I = (Math.PI * (D ** 4 - d ** 4)) / 64, k = d / D;
      st.push(`A = π × (${n(D, 1)}² − ${n(d, 1)}²) ÷ 4 = ${n(A, 2)} mm²`);
      st.push(`I = π × (${n(D, 1)}⁴ − ${n(d, 1)}⁴) ÷ 64 = **${n(I, 0)} mm⁴**`);
      st.push(`Z = I ÷ (D/2) = **${n(I / (D / 2), 1)} mm³**`);
      st.push(`k = d/D = ${n(k, 3)} → 꽉 찬 축 대비 무게 ${n((1 - k ** 2) * 100, 2)} %, 강성(I) ${n((1 - k ** 4) * 100, 2)} %`);
      return fin(A, D / 2, D, D, I, I, D / 2, st, 2 * I, (2 * I) / (D / 2));
    }
    case 'tube': {
      const { B, H, t } = s;
      if (!pos(B) || !pos(H) || !pos(t) || 2 * t >= Math.min(B, H)) return bad('폭·높이·두께를 확인해 주세요(두께 × 2 < 폭·높이).');
      const bi = B - 2 * t, hi = H - 2 * t;
      const A = B * H - bi * hi, Ix = (B * H ** 3 - bi * hi ** 3) / 12, Iy = (H * B ** 3 - hi * bi ** 3) / 12;
      st.push(`바깥 직사각형 − 안 구멍: 안쪽 ${n(bi, 1)} × ${n(hi, 1)} mm`);
      st.push(`I = (${n(B, 1)} × ${n(H, 1)}³ − ${n(bi, 1)} × ${n(hi, 1)}³) ÷ 12 = **${n(Ix, 0)} mm⁴** (${n(Ix / 1e4, 1)} cm⁴)`);
      st.push(`Z = I ÷ (H/2) = ${n(Ix, 0)} ÷ ${n(H / 2, 1)} = **${n(Ix / (H / 2), 0)} mm³**`);
      st.push(`눕히면: I = ${n(Iy, 0)} mm⁴ (${n(Iy / 1e4, 1)} cm⁴), Z = ${n(Iy / (B / 2), 0)} mm³ → I 약 ${n(Math.max(Ix, Iy) / Math.min(Ix, Iy), 1)}배 차이`);
      return fin(A, H / 2, H, B, Ix, Iy, B / 2, st);
    }
    case 'tee': {
      const { bf, tf, tw, hw } = s;
      if (!pos(bf) || !pos(tf) || !pos(tw) || !pos(hw) || tw > bf) return bad('플랜지·웨브 치수를 0 보다 크게(웨브 폭 ≤ 플랜지 폭) 넣어 주세요.');
      const A1 = bf * tf, y1 = hw + tf / 2, A2 = tw * hw, y2 = hw / 2, A = A1 + A2;
      const yb = (A1 * y1 + A2 * y2) / A, H = hw + tf;
      const fl = (bf * tf ** 3) / 12 + A1 * (y1 - yb) ** 2, wb = (tw * hw ** 3) / 12 + A2 * (yb - y2) ** 2;
      const Ix = fl + wb, Iy = (tf * bf ** 3) / 12 + (hw * tw ** 3) / 12;
      const t = (v: number) => n(v, 1).replace(/\.0$/, '');
      st.push(`도심 ȳ = (${n(A1, 0)} × ${t(y1)} + ${n(A2, 0)} × ${t(y2)}) ÷ ${n(A, 0)} = ${n(A1 * y1 + A2 * y2, 0)} ÷ ${n(A, 0)} = ${n(yb, 2)} mm (바닥에서)`);
      st.push(`플랜지: I₀ = ${t(bf)} × ${t(tf)}³ ÷ 12 = ${n((bf * tf ** 3) / 12, 0)}, A·d² = ${n(A1, 0)} × (${t(y1)} − ${n(yb, 2)})² = ${n(A1 * (y1 - yb) ** 2, 0)} → ${n(fl, 0)} mm⁴ (평행축 정리)`);
      st.push(`웨브: I₀ = ${t(tw)} × ${t(hw)}³ ÷ 12 = ${n((tw * hw ** 3) / 12, 0)}, A·d² = ${n(A2, 0)} × (${n(yb, 2)} − ${t(y2)})² = ${n(A2 * (yb - y2) ** 2, 0)} → ${n(wb, 0)} mm⁴`);
      st.push(`I = ${n(fl, 0)} + ${n(wb, 0)} = **${n(Ix, 0)} mm⁴**`);
      st.push(`Z_아래 = ${n(Ix, 0)} ÷ ${n(yb, 2)} = ${n(Ix / yb, 0)} mm³, 위 끝까지 ${n(H - yb, 2)} mm → Z_위 = ${n(Ix / (H - yb), 0)} mm³ (작은 쪽이 먼저 위험)`);
      return fin(A, yb, H, bf, Ix, Iy, bf / 2, st);
    }
  }
}
function fin(A: number, yb: number, H: number, W: number, Ix: number, Iy: number, cy: number, steps: string[], J?: number, Zp?: number): Res<Section> {
  return { ok: true, A, yb, H, W, Ix, Iy, Ztop: Ix / (H - yb), Zbot: Ix / yb, Zy: Iy / cy, kmin: Math.sqrt(Math.min(Ix, Iy) / A), J, Zp, steps };
}

// ─────────────────────────── MD04 인장 ───────────────────────────
export function tension(F: number, A: number, L: number, E: number, nu: number, d?: number, sy?: number): Res<{ sigma: number; eps: number; delta: number; k: number; dLat?: number; ratio?: number }> {
  if (!pos(A) || !pos(L) || !pos(E) || !Number.isFinite(F)) return bad('하중·넓이·길이·E 를 확인해 주세요.');
  const sigma = F / A, eps = sigma / E, delta = eps * L, k = (A * E) / L;
  const st = [
    `σ = F ÷ A = ${n(F, 0)} N ÷ ${n(A, 2)} mm² = **${n(sigma, 2)} MPa**`,
    `ε = σ ÷ E = ${n(sigma, 2)} ÷ ${n(E, 0)} = ${sci(eps, 3)}`,
    `δ = ε × L = ${sci(eps, 3)} × ${n(L, 0)} mm = **${n(delta, 4)} mm** (= FL ÷ AE)`,
    `막대의 용수철 상수 k = AE ÷ L = ${n(A, 2)} × ${n(E, 0)} ÷ ${n(L, 0)} = ${n(k, 0)} N/mm`,
  ];
  let dLat: number | undefined;
  if (d && d > 0) { dLat = nu * eps * d; st.push(`옆으로 가늘어짐(푸아송 ν ${n(nu, 2)}): ν × ε × d = ${n(nu, 2)} × ${sci(eps, 3)} × ${n(d, 1)} = ${n(dLat, 5)} mm`); }
  let ratio: number | undefined;
  if (sy) { ratio = sigma / sy; st.push(`항복 ${n(sy, 0)} MPa 의 ${n(ratio * 100, 0)} % ${ratio < 1 ? '— 탄성 범위(풀면 돌아와요)' : '— 넘었어요: 영구 변형(이 식이 더는 안 맞아요)'}`); }
  return { ok: true, sigma, eps, delta, k, dLat, ratio, steps: st };
}

// ─────────────────────────── MD06 열팽창·열응력 ───────────────────────────
export function thermal(alpha: number, L: number, dT: number, E: number, gap: number, A?: number, sy?: number): Res<{ free: number; blocked: number; sigma: number; force?: number; dTlimit?: number }> {
  if (!pos(alpha) || !pos(L) || !Number.isFinite(dT) || !pos(E) || !(gap >= 0)) return bad('α·길이·온도 차·E·틈을 확인해 주세요.');
  const free = alpha * L * dT;
  const blocked = Math.max(0, Math.abs(free) - gap) * Math.sign(free);
  const sigma = (E * blocked) / L;
  const a6 = n(alpha * 1e6, 0);
  const st = [
    `자유 늘음 δ = α × L × ΔT = ${a6} × 10⁻⁶ × ${n(L, 0)} mm × ${n(dT, 0)} K = **${n(free, 3)} mm**`,
  ];
  if (gap > 0) st.push(`틈 ${n(gap, 2)} mm 만큼은 자유 → 막힌 늘음 ${n(Math.abs(free), 3)} − ${n(gap, 2)} = ${n(Math.abs(blocked), 3)} mm${Math.abs(free) <= gap ? ' (틈 안 — 응력 없음)' : ''}`);
  st.push(gap > 0
    ? `σ = E × (막힌 늘음 ÷ L) = ${n(E, 0)} × ${n(Math.abs(blocked), 3)} ÷ ${n(L, 0)} = **${n(Math.abs(sigma), 1)} MPa** (${dT >= 0 ? '압축' : '인장'})`
    : `완전히 막히면 σ = E × α × ΔT = ${n(E, 0)} × ${a6} × 10⁻⁶ × ${n(Math.abs(dT), 0)} = **${n(Math.abs(sigma), 1)} MPa** (${dT >= 0 ? '압축' : '인장'}) — 길이와 무관`);
  let force: number | undefined;
  if (A && A > 0) { force = Math.abs(sigma) * A; st.push(`힘 F = σ × A = ${n(Math.abs(sigma), 1)} × ${n(A, 1)} = ${n(force, 0)} N`); }
  let dTlimit: number | undefined;
  if (sy) { dTlimit = sy / (E * alpha); st.push(`완전 구속에서 항복까지: ΔT = σ_y ÷ (Eα) = ${n(sy, 0)} ÷ ${n(E * alpha, 3)} = ${n(dTlimit, 1)} K`); }
  return { ok: true, free, blocked, sigma, force, dTlimit, steps: st };
}

// ─────────────────────────── MD07 동력–토크–축 ───────────────────────────
export function shaft(o: { mode: 'PN' | 'T'; PkW: number; rpm: number; TNm: number; d: number; di: number; tauA: number; L: number; G: number }): Res<{ T: number; w?: number; tau?: number; dMin?: number; phi?: number; Zp?: number; J?: number }> {
  const st: string[] = [];
  let T: number, w: number | undefined;
  if (o.mode === 'PN') {
    if (!pos(o.PkW) || !pos(o.rpm)) return bad('동력·회전수를 0 보다 크게 넣어 주세요.');
    w = (2 * Math.PI * o.rpm) / 60;
    T = (o.PkW * 1000) / w;
    st.push(`ω = 2π × ${n(o.rpm, 0)} ÷ 60 = ${n(w, 1)} rad/s`);
    st.push(`T = P ÷ ω = ${n(o.PkW * 1000, 0)} ÷ ${n(w, 1)} = **${n(T, 2)} N·m** (= 9,549 × ${n(o.PkW, 2)} ÷ ${n(o.rpm, 0)})`);
  } else {
    if (!pos(o.TNm)) return bad('토크를 0 보다 크게 넣어 주세요.');
    T = o.TNm;
    st.push(`T = ${n(T, 2)} N·m = ${n(T * 1000, 0)} N·mm`);
  }
  const Tn = T * 1000;
  let tau: number | undefined, phi: number | undefined, Zp: number | undefined, J: number | undefined, dMin: number | undefined;
  if (pos(o.d)) {
    const di = o.di > 0 && o.di < o.d ? o.di : 0;
    J = (Math.PI * (o.d ** 4 - di ** 4)) / 32;
    Zp = J / (o.d / 2);
    tau = Tn / Zp;
    st.push(di > 0
      ? `중공축 Z_p = π(D⁴ − d⁴) ÷ (16D) = ${n(Zp, 1)} mm³ → τ = ${n(Tn, 0)} ÷ ${n(Zp, 1)} = **${n(tau, 2)} MPa**`
      : `Z_p = π × ${n(o.d, 1)}³ ÷ 16 = ${n(Zp, 1)} mm³ → τ = ${n(Tn, 0)} ÷ ${n(Zp, 1)} = **${n(tau, 2)} MPa**`);
    if (pos(o.L) && pos(o.G)) {
      phi = (Tn * o.L) / (o.G * J);
      st.push(`J = ${n(J, 0)} mm⁴ → φ = TL ÷ (GJ) = ${n(Tn, 0)} × ${n(o.L, 0)} ÷ (${n(o.G, 0)} × ${n(J, 0)}) = ${phi.toFixed(5)} rad ≈ **${n((phi * 180) / Math.PI, 3)}°**`);
    }
  }
  if (pos(o.tauA)) {
    const x = (16 * Tn) / (Math.PI * o.tauA);
    dMin = Math.cbrt(x);
    st.push(`필요 지름(꽉 찬 축): d³ ≥ 16T ÷ (π τ_a) = 16 × ${n(Tn, 0)} ÷ (π × ${n(o.tauA, 0)}) = ${n(x, 1)} mm³ → d ≥ **${n(dMin, 2)} mm** (키 홈·피로 여유를 더해 표준 지름으로 올려요)`);
  }
  return { ok: true, T, w, tau, dMin, phi, Zp, J, steps: st };
}

// ─────────────────────────── MD10 좌굴 ───────────────────────────
export const ENDS: readonly { K: number; label: string; sub: string }[] = [
  { K: 1, label: '핀–핀', sub: 'K = 1' },
  { K: 2, label: '고정–자유', sub: 'K = 2' },
  { K: 0.7, label: '고정–핀', sub: 'K ≈ 0.7' },
  { K: 0.5, label: '고정–고정', sub: 'K = 0.5' },
];
export function buckling(o: { I: number; A: number; L: number; K: number; E: number; sy: number }): Res<{ k: number; lam: number; lamY: number; lamC: number; Pe: number; se: number; sj?: number; Py: number; Pcr: number; mode: 'euler' | 'johnson' }> {
  const { I, A, L, K, E, sy } = o;
  if (!pos(I) || !pos(A) || !pos(L) || !pos(K) || !pos(E) || !pos(sy)) return bad('단면·길이·E·항복 강도를 0 보다 크게 넣어 주세요.');
  const k = Math.sqrt(I / A), KL = K * L, lam = KL / k;
  const Pe = (Math.PI ** 2 * E * I) / KL ** 2, se = Pe / A;
  const lamY = Math.PI * Math.sqrt(E / sy), lamC = Math.PI * Math.sqrt((2 * E) / sy);
  const Py = sy * A;
  const st = [
    `유효 길이 KL = ${n(K, 1)} × ${n(L, 0)} = ${n(KL, 0)} mm`,
    `오일러 P_cr = π²EI ÷ (KL)² = π² × ${n(E, 0)} × ${n(I, 0)} ÷ ${n(KL, 0)}² = **${n(Pe, 0)} N** (약 ${n(Pe / 1000, 2)} kN)`,
    `k = √(I ÷ A) = √(${n(I, 0)} ÷ ${n(A, 2)}) = ${n(k, 2)} mm, 세장비 λ = ${n(KL, 0)} ÷ ${n(k, 2)} = **${n(lam, 1)}**`,
    `σ_cr = π²E ÷ λ² = ${n(se, 1)} MPa — 경계 λ = π√(E ÷ σ_y) = ${n(lamY, 1)}`,
  ];
  let sj: number | undefined, mode: 'euler' | 'johnson', Pcr: number;
  if (lam >= lamC) { mode = 'euler'; Pcr = Pe; st.push(`λ ${n(lam, 1)} ≥ λ_c ${n(lamC, 1)} → 가늘고 길다: **오일러 좌굴**이 먼저 (항복 σ_y 의 ${n((se / sy) * 100, 0)} %에서 꺾여요)`); }
  else {
    sj = sy - (sy ** 2 / (4 * Math.PI ** 2 * E)) * lam ** 2;
    mode = 'johnson'; Pcr = sj * A;
    if (se > sy) st.push(`오일러 σ_cr ${n(se, 1)} MPa > σ_y ${n(sy, 0)} MPa → 좌굴 전에 **항복(눌려 찌그러짐)**이 먼저: P = σ_y × A = ${n(sy, 0)} × ${n(A, 2)} = ${n(Py, 0)} N`);
    st.push(`λ ${n(lam, 1)} < λ_c = π√(2E ÷ σ_y) = ${n(lamC, 1)} → 비탄성 구역: 존슨 식 σ = σ_y − (σ_y² ÷ 4π²E) × λ² = **${n(sj, 1)} MPa** → P ≈ ${n(Pcr, 0)} N (오일러보다 낮은 실제 어림)`);
  }
  return { ok: true, k, lam, lamY, lamC, Pe, se, sj, Py, Pcr, mode, steps: st };
}

// ─────────────────────────── MD11 압력 용기 ───────────────────────────
export function vessel(P: number, D: number, t: number, allow?: number): Res<{ hoop: number; axial: number; sphere: number; rt: number; lameIn: number; lameOut: number; thin: boolean }> {
  if (!pos(P) || !pos(D) || !pos(t)) return bad('압력·안지름·두께를 0 보다 크게 넣어 주세요.');
  const hoop = (P * D) / (2 * t), axial = (P * D) / (4 * t), rt = D / 2 / t;
  const a = D / 2, b = a + t;
  const lameIn = (P * (b ** 2 + a ** 2)) / (b ** 2 - a ** 2), lameOut = (2 * P * a ** 2) / (b ** 2 - a ** 2);
  const thin = rt >= 10;
  const st = [
    `얇은 벽 확인: r ÷ t = ${n(D / 2, 1)} ÷ ${n(t, 2)} = ${n(rt, 1)} ${thin ? '≥ 10 → 얇은 벽 식 OK' : '< 10 → 두꺼운 벽(라메 식을 보세요)'}`,
    `원주(후프) σ_h = PD ÷ 2t = ${n(P, 2)} × ${n(D, 0)} ÷ (2 × ${n(t, 2)}) = **${n(hoop, 2)} MPa**`,
    `축 방향 σ_a = PD ÷ 4t = ${n(P, 2)} × ${n(D, 0)} ÷ (4 × ${n(t, 2)}) = **${n(axial, 2)} MPa** (후프의 절반 → 세로로 터져요)`,
    `구형이면 σ = PD ÷ 4t = ${n(axial, 2)} MPa (모든 방향)`,
    `라메(두꺼운 벽) 안쪽 σ_h = P(b² + a²) ÷ (b² − a²) = ${n(lameIn, 1)} MPa, 바깥 ${n(lameOut, 1)} MPa (a ${n(a, 1)}, b ${n(b, 1)} mm)`,
  ];
  if (allow && allow > 0) st.push(`허용 ${n(allow, 0)} MPa ÷ 후프 ${n(hoop, 2)} = 여유 ${n(allow / hoop, 1)}배`);
  return { ok: true, hoop, axial, sphere: axial, rt, lameIn, lameOut, thin, steps: st };
}

export function wallThickness(P: number, D: number, sa: number, eta: number, C: number): Res<{ ts: number; tr: number; tn: number }> {
  if (!pos(P) || !pos(D) || !pos(sa) || !pos(eta) || eta > 1 || !(C >= 0)) return bad('압력·지름·허용 응력·용접 효율(0~1)·부식 여유를 확인해 주세요.');
  const ts = (P * D) / (2 * sa * eta), tr = ts + C, tn = Math.ceil(tr - 1e-9);
  return {
    ok: true, ts, tr, tn,
    steps: [
      `강도에 필요한 두께 t = PD ÷ (2σ_a η) = ${n(P, 2)} × ${n(D, 0)} ÷ (2 × ${n(sa, 0)} × ${n(eta, 2)}) = ${n(ts, 2)} mm`,
      `부식 여유 더하기: ${n(ts, 2)} + ${n(C, 1).replace(/\.0$/, '')} = ${n(tr, 2)} mm → 판 두께 올림 **${tn} mm**`,
      `확인: r ÷ t = ${n(D / 2, 0)} ÷ ${tn} ≈ ${n(D / 2 / tn, 0)} ${D / 2 / tn >= 10 ? '≥ 10 (얇은 벽 식 OK)' : '< 10 — 두꺼운 벽 식으로 다시'}`,
    ],
  };
}

export function pipePN(ss: number, SDR: number): Res<{ PN: number }> {
  if (!pos(ss) || !(SDR > 1)) return bad('설계 응력과 SDR(> 1)을 넣어 주세요.');
  const PN = (20 * ss) / (SDR - 1);
  return { ok: true, PN, steps: [`PN = 20σ_s ÷ (SDR − 1) = 20 × ${n(ss, 1)} ÷ (${n(SDR, 1).replace(/\.0$/, '')} − 1) = **${n(PN, 1)} bar** (20 °C 기준)`] };
}

// ─────────────────────────── MD12 모어 원 ───────────────────────────
export interface MohrOut { C: number; R: number; s1: number; s2: number; tauIn: number; tauAbs: number; thp: number; vm: number; tresca: number }
export function mohr(sx: number, sy: number, txy: number): Res<MohrOut> {
  if (![sx, sy, txy].every(Number.isFinite)) return bad('σx·σy·τxy 에 숫자를 넣어 주세요.');
  const C = (sx + sy) / 2, a = (sx - sy) / 2, R = Math.hypot(a, txy);
  const s1 = C + R, s2 = C - R;
  const thp = (Math.atan2(2 * txy, sx - sy) * 90) / Math.PI; // σ1 방향(°), x 축에서 반시계 +
  const hi = Math.max(s1, s2, 0), lo = Math.min(s1, s2, 0);
  const tauAbs = (hi - lo) / 2, tresca = hi - lo, vm = Math.sqrt(s1 ** 2 - s1 * s2 + s2 ** 2);
  const st = [
    `중심 C = (σx + σy) ÷ 2 = (${n(sx, 1)} + ${par(sy, 1)}) ÷ 2 = ${n(C, 2)} MPa`,
    `반지름 R = √(((σx − σy) ÷ 2)² + τ²) = √(${n(a, 2)}² + ${n(txy, 2)}²) = ${n(R, 2)} MPa`,
    `주응력 σ₁ = C + R = **${n(s1, 2)} MPa**, σ₂ = C − R = **${n(s2, 2)} MPa**`,
    `방향 tan 2θ_p = 2τ ÷ (σx − σy) → 2θ_p = ${n(2 * thp, 2)}°, θ_p = ${n(thp, 2)}° (x 축에서 반시계, σ₁ 쪽)`,
    `면 안 최대 전단 τ = R = ${n(R, 2)} MPa${Math.abs(tauAbs - R) > 1e-9 ? ` · 세 번째 주응력 0 까지 보면 진짜 τ_max = **${n(tauAbs, 2)} MPa**` : ''}`,
    `폰 미제스 σ_vM = √(σ₁² − σ₁σ₂ + σ₂²) = **${n(vm, 1)} MPa**, 트레스카 σ_T = ${n(tresca, 1)} MPa`,
  ];
  return { ok: true, C, R, s1, s2, tauIn: R, tauAbs, thp, vm, tresca, steps: st };
}
/** θ 만큼 돌린 면의 응력 (MD12 응력 변환) */
export const rotate = (sx: number, sy: number, t: number, thDeg: number) => {
  const th = (thDeg * Math.PI) / 180;
  return {
    s: (sx + sy) / 2 + ((sx - sy) / 2) * Math.cos(2 * th) + t * Math.sin(2 * th),
    tau: -((sx - sy) / 2) * Math.sin(2 * th) + t * Math.cos(2 * th),
  };
};
/** 원형 축의 굽힘 M·비틀림 T(N·m) → 표면 σ·τ, 상당 모멘트 */
export function shaftCombined(d: number, M: number, T: number): Res<{ sigma: number; tau: number; Te: number; Me: number; Z: number; Zp: number }> {
  if (!pos(d) || !Number.isFinite(M) || !Number.isFinite(T)) return bad('지름·M·T 를 넣어 주세요.');
  const Z = (Math.PI * d ** 3) / 32, Zp = 2 * Z;
  const sigma = (M * 1000) / Z, tau = (T * 1000) / Zp, Te = Math.hypot(M, T), Me = (M + Te) / 2;
  return {
    ok: true, sigma, tau, Te, Me, Z, Zp,
    steps: [
      `Z = π × ${n(d, 0)}³ ÷ 32 = ${n(Z, 1)} mm³, Z_p = π × ${n(d, 0)}³ ÷ 16 = ${n(Zp, 1)} mm³`,
      `굽힘 σ = ${n(M * 1000, 0)} ÷ ${n(Z, 1)} = ${n(sigma, 2)} MPa · 비틀림 τ = ${n(T * 1000, 0)} ÷ ${n(Zp, 1)} = ${n(tau, 2)} MPa`,
      `상당 비틀림 T_e = √(M² + T²) = ${n(Te, 2)} N·m, 상당 굽힘 M_e = (M + T_e) ÷ 2 = ${n(Me, 2)} N·m`,
    ],
  };
}
