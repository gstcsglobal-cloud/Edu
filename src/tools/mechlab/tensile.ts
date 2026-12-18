// 인장 시험·응력–변형률 곡선 (MD05) — 곡선 모델, 0.2 % 오프셋 작도, 시험 결과 정리, 힘을 뺀 뒤 남는 변형, 진응력.
// 화면(TabTensile)은 이 함수들만 부른다. 풀이 줄은 레슨 풀이와 같은 글자 모양(n()).
import { n } from './fmt';

type Bad = { ok: false; errors: string[] };
const bad = (...errors: string[]): Bad => ({ ok: false, errors });
const pos = (v: number) => Number.isFinite(v) && v > 0;

// ─────────────────────────── 재료와 곡선 모델 ───────────────────────────
/**
 * 이정표 값(E·항복·인장 강도·연신율)만 «자료»이고, 이정표 사이의 모양은 그림용 모델이다.
 * - 연강: MD05 풀이 ① 값(275.0 · 440.5 MPa · 23 % · 64 %), E 200 GPa(MD04).
 * - 스테인리스 304 계열: 풀림(어닐링) 판재 규격 최소값 205 · 515 MPa · 40 %(ASTM A240), E 193 GPa(MD04).
 * - 알루미늄 합금 6061-T6 계열: 대표값 276 · 310 MPa · 12 %, E 약 70 GPa(MD04).
 * epsU(인장 강도 자리의 영구 변형률)·sfRatio(파단 응력 ÷ 인장 강도)·plateau(항복 평지 끝)는 모양을 정하는 가정값.
 */
export interface TMat {
  id: 'steel' | 'sus' | 'al';
  label: string;
  E: number; // MPa
  sy: number; // 항복(뚜렷한 평지) 또는 0.2 % 내력, MPa
  su: number; // 인장 강도, MPa
  elong: number; // 파단 연신율(소수) — 끊어진 뒤 맞대어 잰 영구 늘음
  plateau?: number; // 항복 평지가 끝나는 영구 변형률(연강만)
  epsPU: number; // 인장 강도 자리의 영구 변형률(균일 연신, 가정)
  sfRatio: number; // 파단 직전 공칭 응력 ÷ 인장 강도(가정)
  src: string;
}
export const TMATS: readonly TMat[] = [
  { id: 'steel', label: '연강', E: 200_000, sy: 275, su: 440.5, elong: 0.23, plateau: 0.018, epsPU: 0.16, sfRatio: 0.8, src: 'MD05 풀이 ① 값' },
  { id: 'sus', label: '스테인리스 304 계열', E: 193_000, sy: 205, su: 515, elong: 0.4, epsPU: 0.33, sfRatio: 0.85, src: '풀림 판재 규격 최소값' },
  { id: 'al', label: '알루미늄 합금(6061-T6 계열)', E: 70_000, sy: 276, su: 310, elong: 0.12, epsPU: 0.08, sfRatio: 0.9, src: '대표값' },
];
export const tmat = (id: string) => TMATS.find((m) => m.id === id) ?? TMATS[0];

/** 램버그–오스굿 지수: 0.2 % 내력에서 영구 0.002, 인장 강도에서 영구 epsPU 가 되게 */
const roN = (m: TMat) => Math.log(m.epsPU / 0.002) / Math.log(m.su / m.sy);

export interface Curve {
  mat: TMat;
  epsY: number; // 탄성 직선 끝(연강) 또는 0.2 % 내력 자리의 전체 변형률
  epsL?: number; // 평지 끝(연강)
  epsU: number; // 인장 강도 자리
  epsF: number; // 파단 자리
  sf: number; // 파단 직전 응력
  sigma: (eps: number) => number;
}

export function curve(m: TMat): Curve {
  const sf = m.su * m.sfRatio;
  const epsF = m.elong + sf / m.E; // 파단점에서 기울기 E 로 내려오면 영구 늘음 = 연신율
  if (m.plateau !== undefined) {
    const epsY = m.sy / m.E;
    const epsL = epsY + m.plateau;
    const epsU = m.su / m.E + m.epsPU;
    const sigma = (e: number) => {
      if (e <= 0) return 0;
      if (e <= epsY) return m.E * e;
      if (e <= epsL) return m.sy;
      if (e <= epsU) { const t = (e - epsL) / (epsU - epsL); return m.sy + (m.su - m.sy) * (1 - (1 - t) ** 2); }
      if (e <= epsF) { const t = (e - epsU) / (epsF - epsU); return m.su - (m.su - sf) * t * t; }
      return 0;
    };
    return { mat: m, epsY, epsL, epsU, epsF, sf, sigma };
  }
  const N = roN(m);
  const epsOf = (s: number) => s / m.E + 0.002 * (s / m.sy) ** N;
  const epsU = epsOf(m.su);
  const sigma = (e: number) => {
    if (e <= 0) return 0;
    if (e <= epsU) { // ε(σ) 를 거꾸로 — 이분법
      let lo = 0, hi = m.su;
      for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (epsOf(mid) < e) lo = mid; else hi = mid; }
      return (lo + hi) / 2;
    }
    if (e <= epsF) { const t = (e - epsU) / (epsF - epsU); return m.su - (m.su - sf) * t * t; }
    return 0;
  };
  return { mat: m, epsY: epsOf(m.sy), epsU, epsF, sf, sigma };
}

/** 0.2 % 오프셋 작도: 0.002 에서 기울기 E 로 그은 선과 곡선이 만나는 점(이분법). */
export function offsetYield(c: Curve, offset = 0.002): { eps: number; sigma: number } {
  const f = (e: number) => c.sigma(e) - c.mat.E * (e - offset);
  let lo = offset, hi = c.epsU; // lo: 선이 아래(f>0), hi: 선이 위(f<0)
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; }
  const eps = (lo + hi) / 2;
  return { eps, sigma: c.sigma(eps) };
}

export type Region = 'elastic' | 'yield' | 'harden' | 'neck' | 'break';
export const REGION_LABEL: Record<Region, string> = {
  elastic: '탄성 — 놓으면 돌아와요',
  yield: '항복 — 영구 변형이 시작돼요',
  harden: '가공 경화 — 늘수록 더 버텨요(오르막)',
  neck: '넥킹 — 한 곳이 잘록해져요(내리막)',
  break: '파단 — 끊어졌어요',
};

/** 곡선 위 한 점: 응력, 지금 놓으면 남는 영구 변형률(기울기 E 로 내려옴), 구간 */
export function pointAt(c: Curve, eps: number) {
  const e = Math.min(Math.max(eps, 0), c.epsF);
  const s = c.sigma(e);
  const perm = Math.max(0, e - s / c.mat.E);
  const atBreak = e >= c.epsF - 1e-9;
  let region: Region;
  if (atBreak) region = 'break';
  else if (e > c.epsU) region = 'neck';
  else if (c.epsL !== undefined) region = e <= c.epsY + 1e-12 ? 'elastic' : e <= c.epsL ? 'yield' : 'harden';
  else region = perm < 0.0002 ? 'elastic' : perm <= 0.002 ? 'yield' : 'harden';
  return { eps: e, sigma: s, perm, elasticPart: s / c.mat.E, region };
}

/** 탄성 직선의 기울기를 두 점에서 읽어 E 로(보기: 항복의 절반 높이까지) */
export function slopeE(c: Curve) {
  const s = c.mat.sy / 2;
  const e = s / c.mat.E;
  const E = s / e;
  return { ds: s, de: e, E, steps: [`기울기 E = Δσ ÷ Δε = ${n(s, 2)} MPa ÷ ${e.toFixed(7).replace(/0+$/, '')} = ${n(E, 0)} MPa = **${n(E / 1000, 0)} GPa**`] };
}

// ─────────────────────────── 시험 결과 정리 (풀이 ①) ───────────────────────────
export interface TestIn { d0: number; L0: number; Fy: number; Fmax: number; Lf: number; df: number; S: number }
export function tensileTest(o: TestIn): Bad | { ok: true; A0: number; sy: number; su: number; elong: number; ra: number; sa: number; epsTrueBreak: number; steps: string[] } {
  if (!pos(o.d0) || !pos(o.L0)) return bad('지름 d₀ 와 표점 거리 L₀ 를 0 보다 크게 넣어 주세요.');
  if (!pos(o.Fy) || !pos(o.Fmax)) return bad('하중을 0 보다 크게 넣어 주세요(kN).');
  if (o.Fmax < o.Fy) return bad('최대 하중은 0.2 % 내력 하중보다 작을 수 없어요.');
  if (!(o.Lf >= o.L0)) return bad('끊어진 뒤 표점 거리는 처음 L₀ 보다 짧을 수 없어요.');
  if (!pos(o.df) || o.df > o.d0) return bad('끊어진 자리 지름은 0 보다 크고 d₀ 이하여야 해요.');
  if (!pos(o.S) || o.S < 1) return bad('안전율은 1 이상으로 넣어 주세요.');
  const A0 = (Math.PI * o.d0 ** 2) / 4;
  const sy = (o.Fy * 1000) / A0, su = (o.Fmax * 1000) / A0;
  const elong = ((o.Lf - o.L0) / o.L0) * 100;
  const r2 = (o.df / o.d0) ** 2;
  const ra = (1 - r2) * 100;
  const sa = sy / o.S;
  const epsTrueBreak = Math.log(1 / r2);
  const steps = [
    `A₀ = π × ${n(o.d0, 0)}² ÷ 4 = ${n(A0, 2)} mm²`,
    `0.2 % 내력 = ${n(o.Fy * 1000, 0)} N ÷ ${n(A0, 2)} mm² = ${n(sy, 1)} MPa`,
    `인장 강도 = ${n(o.Fmax * 1000, 0)} N ÷ ${n(A0, 2)} mm² = ${n(su, 1)} MPa`,
    `연신율 = (${trim(o.Lf)} − ${trim(o.L0)}) ÷ ${trim(o.L0)} × 100 = ${n(elong, 1)} %`,
    `단면 수축률 = (1 − (${n(o.df, 1)} ÷ ${n(o.d0, 0)})²) × 100 = (1 − ${n(r2, 2)}) × 100 = ${n(ra, 1)} %`,
    `허용 응력 = ${n(sy, 1)} ÷ ${trim(o.S)} = ${n(sa, 1)} MPa (연성 재료라 항복 쪽을 기준으로)`,
    `(전문) 끊어진 자리 진변형률 = ln(A₀ ÷ A_f) = ln(1 ÷ ${n(r2, 2)}) = ${n(epsTrueBreak, 2)}`,
  ];
  return { ok: true, A0, sy, su, elong, ra, sa, epsTrueBreak, steps };
}
const trim = (v: number) => String(Number(v.toPrecision(10))).replace('-', '−');

// ─────────────────────────── 힘을 빼면 — 남는 영구 변형 (풀이 ②) ───────────────────────────
export interface UnloadIn { sigma: number; eps: number; E: number; L: number; sy?: number }
export function unload(o: UnloadIn): Bad | { ok: true; back: number; perm: number; dL: number; yielded: boolean; steps: string[] } {
  if (!pos(o.E)) return bad('E 를 0 보다 크게 넣어 주세요.');
  if (!(o.sigma >= 0) || !(o.eps >= 0)) return bad('응력·변형률은 0 이상으로 넣어 주세요.');
  const back = o.sigma / o.E;
  if (back > o.eps + 1e-12) return bad(`응력 ${n(o.sigma, 0)} MPa 이면 탄성으로만도 ${n(back * 100, 2)} % 늘어나요 — 변형률이 그보다 작을 수 없어요.`);
  const perm = o.eps - back;
  const dL = pos(o.L) ? perm * o.L : NaN;
  const yielded = o.sy !== undefined && o.sy > 0 ? o.sigma > o.sy : perm > 1e-9;
  const pct = (v: number) => n(v * 100, 2);
  const steps = [
    o.sy ? (o.sigma > o.sy ? `항복 강도(${n(o.sy, 0)} MPa)를 넘었으니 영구 변형이 남는다` : `항복 강도(${n(o.sy, 0)} MPa) 아래 — 다 돌아와야 해요(남는 값이 있으면 측정·조건을 다시 봐요)`) : '',
    `힘을 빼면 처음 직선과 같은 기울기 E로 되돌아온다 → 되돌아오는 변형률 = ${n(o.sigma, 0)} ÷ ${n(o.E, 0)} = ${back.toFixed(4)} (${pct(back)} %)`,
    `남는 변형률 = ${o.eps.toFixed(4)} − ${back.toFixed(4)} = ${perm.toFixed(4)} (${pct(perm)} %)`,
    pos(o.L) ? `영구 늘음 = ${perm.toFixed(4)} × ${trim(o.L)} mm = ${dL.toFixed(3)} mm` : '',
  ].filter(Boolean);
  return { ok: true, back, perm, dL, yielded, steps };
}

// ─────────────────────────── 진응력 (넥킹 전) ───────────────────────────
export function trueStress(sigma: number, eps: number): Bad | { ok: true; st: number; et: number; steps: string[] } {
  if (!(sigma >= 0) || !(eps > -1)) return bad('응력은 0 이상, 변형률은 −1 보다 크게 넣어 주세요.');
  const st = sigma * (1 + eps), et = Math.log(1 + eps);
  return {
    ok: true, st, et,
    steps: [
      `σ_t = σ × (1 + ε) = ${n(sigma, 0)} × ${n(1 + eps, 2)} = **${n(st, 0)} MPa**`,
      `ε_t = ln(1 + ε) = ln ${n(1 + eps, 2)} = **${et.toFixed(3)}**`,
      '넥킹이 시작되면(인장 강도를 지나면) 이 식은 안 맞아요 — 넓이로 직접 ε_t = ln(A₀ ÷ A).',
    ],
  };
}
