// 배관 온도 프로파일·결로 — TH22.
// 단면: 보온 원통 저항 + 겉면 저항(TH15·TH22) → 1 m 당 열손실 R′.
// 길이 방향: 히터가 켜진 구간은 설정 온도로 붙잡히고, 꺼진 구간은 «배관 벽을 따라 들어오는 전도»와 «보온을 지나 새는 열»의 균형
//   k_w A_w T″ = (T − T_주위) ÷ R′ (핀 식) 을 푼다. 가스가 실어 오는 열은 무시(TH22: 공정 배기는 유량이 작아 실어 오는 열이 적다).
import { bisect, f, g, K, K0, pos, fin, type Fail } from './fmt';
import { psat } from './steam';

/** 보온 + 겉면 → R′ [K·m/W] (배관 벽·접촉 저항 무시, TH22 풀이 ①과 같음) */
export function pipeR(rPipe: number, tIns: number, kIns: number, h: number) {
  const r2 = rPipe + tIns;
  const Rins = tIns > 0 ? Math.log(r2 / rPipe) / (2 * Math.PI * kIns) : 0;
  const Rs = 1 / (h * 2 * Math.PI * r2);
  return { r2, Rins, Rs, R: Rins + Rs };
}

export interface LossOk { ok: true; Rins: number; Rs: number; R: number; q: number; Ts: number; P: number; steps: string[] }
/** 뜨거운 배관 1 m 당 열손실·보온 겉면·히터 출력(길이) */
export function pipeLoss(rPipe: number, tIns: number, kIns: number, h: number, Tp: number, Ta: number, len: number): LossOk | Fail {
  const e: string[] = [];
  if (!pos(rPipe)) e.push('배관 바깥 반지름을 넣어 주세요.');
  if (!fin(tIns) || tIns < 0) e.push('보온 두께는 0 이상으로 넣어 주세요(0 = 맨 관).');
  if (tIns > 0 && !pos(kIns)) e.push('보온재 k 를 넣어 주세요.');
  if (!pos(h)) e.push('겉면 h 를 넣어 주세요.');
  if (!fin(Tp) || !fin(Ta)) e.push('배관·주위 온도를 넣어 주세요.');
  if (!fin(len) || len < 0) e.push('길이는 0 이상으로 넣어 주세요.');
  if (e.length) return { ok: false, errors: e };
  const { r2, Rins, Rs, R } = pipeR(rPipe, tIns, kIns, h);
  const q = (Tp - Ta) / R, Ts = Ta + q * Rs;
  const steps = [
    tIns > 0
      ? `R′_보온 = ln(r₂/r₁) ÷ (2πk) = ln(${g(r2, 4)}/${g(rPipe, 4)}) ÷ (2π × ${g(kIns, 3)}) ≈ ${g(Rins, 4)} K·m/W`
      : '맨 관 — 보온 저항 없음',
    `R′_겉 = 1 ÷ (h × 2πr₂) = 1 ÷ (${g(h, 3)} × 2π × ${g(r2, 4)}) ≈ ${g(Rs, 4)} → 합 ≈ **${g(R, 4)} K·m/W**`,
    `q′ = (${f(Tp, 1)} − ${f(Ta, 1)}) ÷ ${g(R, 4)} ≈ **${g(q, 4)} W/m**`,
    `겉면 = ${f(Ta, 1)} + ${g(q, 4)} × ${g(Rs, 4)} ≈ **${f(Ts, 1)} °C**`,
  ];
  if (len > 0) steps.push(`${g(len, 3)} m 라인: ${g(q, 4)} × ${g(len, 3)} ≈ **${g(q * len, 4)} W** — 히터가 채울 몫(설계 여유는 설계 기준·제조사)`);
  return { ok: true, Rins, Rs, R, q, Ts, P: q * len, steps };
}

export interface CondOk { ok: true; pv: number; td: number; bareWet: boolean; Ts: number; wet: boolean; q: number; steps: string[] }
/** 차가운 배관의 결로 — 방 공기 이슬점과 보온 겉면 온도 비교(TH22 풀이 ②) */
export function condense(Troom: number, RH: number, Tw: number, rPipe: number, tIns: number, kIns: number, h: number): CondOk | Fail {
  const e: string[] = [];
  if (!fin(Troom) || Troom < 0 || Troom > 60) e.push('방 온도는 0 ~ 60 °C 로 넣어 주세요.');
  if (!fin(RH) || RH <= 0 || RH > 100) e.push('상대 습도는 0 ~ 100 % 로 넣어 주세요.');
  if (!fin(Tw) || Tw >= Troom) e.push('냉각수 온도는 방 온도보다 낮게 넣어 주세요.');
  if (!pos(rPipe) || !fin(tIns) || tIns < 0 || (tIns > 0 && !pos(kIns)) || !pos(h)) e.push('배관 반지름·보온 두께·k·h 를 넣어 주세요.');
  if (e.length) return { ok: false, errors: e };
  const ps = psat(K(Troom)), pv = (RH / 100) * ps;
  const td = pv >= psat(K0) ? bisect((T) => psat(T) - pv, K0, K(Troom)) - K0 : NaN;
  const bareWet = Tw < td;
  const { Rins, Rs, R } = pipeR(rPipe, tIns, kIns, h);
  const Ts = Troom - (Troom - Tw) * Rs / R, q = (Troom - Tw) / R;
  const wet = Ts < td;
  const steps = [
    `수증기 분압 p_v = ${f(RH / 100, 2)} × ${f(ps, 3)} = **${f(pv, 3)} kPa**`,
    fin(td) ? `IF⁠97 에서 포화 압력 ${f(pv, 3)} kPa ↔ **약 ${f(td, 1)} °C = 이슬점**` : '이슬점이 0 °C 아래예요(이 도구 범위 밖)',
    `맨 관 겉면 ≈ 물 ${f(Tw, 1)} °C ${bareWet ? `< ${f(td, 1)} °C → **결로가 생겨요**` : `≥ ${f(td, 1)} °C → 결로 없음`}`,
    tIns > 0
      ? `보온 ${f(tIns * 1000, 0)} mm: R′_보온 ≈ ${g(Rins, 4)}, R′_겉 ≈ ${g(Rs, 4)} → 합 ≈ ${g(R, 4)} K·m/W`
      : `맨 관: R′_겉 ≈ ${g(Rs, 4)} K·m/W`,
    `겉면 = ${f(Troom, 1)} − (${f(Troom, 1)} − ${f(Tw, 1)}) × ${g(Rs, 4)} ÷ ${g(R, 4)} ≈ **${f(Ts, 1)} °C** ${wet ? `< ${f(td, 1)} °C → 겉면에도 결로` : `> ${f(td, 1)} °C → 겉면 결로 없음(속은 방습층이 막아야 해요)`}`,
    `냉각수가 받는 열 = ${f(Troom - Tw, 1)} ÷ ${g(R, 4)} ≈ ${g(q, 3)} W/m`,
  ];
  return { ok: true, pv, td, bareWet, Ts, wet, q, steps };
}

/* ───────────── 길이 방향 프로파일 ───────────── */
export interface ProfileIn {
  /** 구간마다 히터 켜짐 */ on: boolean[];
  /** 한 구간 길이 [m] */ seg: number;
  Tset: number; Ta: number;
  /** 1 m 당 손실 저항 R′ [K·m/W] */ R: number;
  /** 배관 벽 k [W/(m·K)]·바깥 반지름·벽 두께 [m] */ kw: number; ro: number; tw: number;
  /** 구간마다 계산 점 수 */ n?: number;
}
export interface ProfileOk {
  ok: true; x: number[]; T: number[]; m: number; /** 1/m [m] — 꺼진 구간에서 식는 길이 */ L1: number;
  cold: { seg: number; x: number; T: number }[]; Tmin: number; xMin: number; steps: string[];
}
export function profile(p: ProfileIn): ProfileOk | Fail {
  const e: string[] = [];
  if (!p.on.length) e.push('구간이 없어요.');
  if (!pos(p.seg)) e.push('구간 길이를 0보다 크게 넣어 주세요.');
  if (!fin(p.Tset) || !fin(p.Ta)) e.push('설정·주위 온도를 넣어 주세요.');
  if (!pos(p.R)) e.push('R′ 가 0보다 커야 해요.');
  if (!pos(p.kw)) e.push('배관 벽 k 를 넣어 주세요.');
  if (!pos(p.ro) || !pos(p.tw) || p.tw >= p.ro) e.push('벽 두께는 0보다 크고 바깥 반지름보다 작아야 해요.');
  if (e.length) return { ok: false, errors: e };
  const n = p.n ?? 40;
  const Aw = Math.PI * (p.ro ** 2 - (p.ro - p.tw) ** 2);
  const kA = p.kw * Aw, m2 = 1 / (p.R * kA), m = Math.sqrt(m2);
  const N = p.on.length * n + 1, dx = p.seg / n;
  const x = Array.from({ length: N }, (_, i) => i * dx);
  // 마디 i 의 구간: 경계 마디는 켜진 쪽이 있으면 켜진 것으로(히터 끝)
  const fixed = x.map((_, i) => {
    const a = Math.floor((i - 1e-9) / n), b = Math.floor(i / n);
    return (a >= 0 && p.on[a]) || (b < p.on.length && p.on[b]);
  });
  // 삼중 대각 — 꺼진 마디: θ_{i−1} − (2 + m²dx²) θ_i + θ_{i+1} = 0 (θ = T − T_주위), 양 끝은 단열(거울 마디)
  const th = new Array<number>(N).fill(0);
  const a = new Array<number>(N).fill(0), b = new Array<number>(N).fill(1), c = new Array<number>(N).fill(0), d = new Array<number>(N).fill(0);
  const s0 = p.Tset - p.Ta;
  for (let i = 0; i < N; i++) {
    if (fixed[i]) { b[i] = 1; d[i] = s0; continue; }
    b[i] = -(2 + m2 * dx * dx);
    if (i === 0) c[i] = 2; else if (i === N - 1) a[i] = 2; else { a[i] = 1; c[i] = 1; }
  }
  // Thomas
  const cp = new Array<number>(N), dp = new Array<number>(N);
  cp[0] = c[0] / b[0]; dp[0] = d[0] / b[0];
  for (let i = 1; i < N; i++) {
    const den = b[i] - a[i] * cp[i - 1];
    cp[i] = c[i] / den; dp[i] = (d[i] - a[i] * dp[i - 1]) / den;
  }
  th[N - 1] = dp[N - 1];
  for (let i = N - 2; i >= 0; i--) th[i] = dp[i] - cp[i] * th[i + 1];
  const T = th.map((v) => p.Ta + v);
  // 꺼진 구간마다 가장 차가운 점
  const cold: ProfileOk['cold'] = [];
  p.on.forEach((on, s) => {
    if (on) return;
    let im = s * n;
    for (let i = s * n; i <= (s + 1) * n; i++) if (T[i] < T[im]) im = i;
    cold.push({ seg: s, x: x[im], T: T[im] });
  });
  let iMin = 0;
  T.forEach((v, i) => { if (v < T[iMin]) iMin = i; });
  const steps = [
    `벽 단면 A_w = π(r_o² − r_i²) = π(${g(p.ro, 3)}² − ${g(p.ro - p.tw, 3)}²) ≈ ${g(Aw, 3)} m² → k_wA_w ≈ ${g(kA, 3)} W·m/K`,
    `핀 식 m = √(1 ÷ (R′ × k_wA_w)) = √(1 ÷ (${g(p.R, 4)} × ${g(kA, 3)})) ≈ **${g(m, 3)} /m** → 1/m ≈ ${g(1 / m, 3)} m`,
    `꺼진 구간은 켜진 이웃에서 벽을 타고 오는 열만 받아요 — 이웃에서 1/m(약 ${f(100 / m, 0)} cm)만 멀어져도 주위 쪽으로 63 % 식어요`,
  ];
  for (const cs of cold) steps.push(`${cs.seg + 1}번 구간(꺼짐): 가장 차가운 점 ${f(cs.x, 2)} m 에서 **${f(cs.T, 1)} °C**`);
  if (!cold.length) steps.push('모든 구간이 켜져 있어 배관 전체가 설정 온도예요.');
  return { ok: true, x, T, m, L1: 1 / m, cold, Tmin: T[iMin], xMin: x[iMin], steps };
}
/** 양 끝이 설정 온도인 꺼진 구간 길이 L 의 가운데 온도(해석해) — 검사용 */
export const finMid = (Tset: number, Ta: number, m: number, L: number) => Ta + (Tset - Ta) / Math.cosh((m * L) / 2);
