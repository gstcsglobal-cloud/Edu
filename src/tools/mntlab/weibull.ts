// 와이블 플로터(MN03) — 고장 시간 → 메디안 랭크(베나드 근사) → 와이블 확률지 좌표 → 최소제곱(y on x) → β·η.
// 검열(아직 안 고장 난 것)은 존슨의 수정 순위로 다룬다. F(t) = 1 − exp(−(t/η)^β).
import { f, fx, type Fail } from './fmt';

export interface Obs { t: number; failed: boolean }
export interface WPoint { t: number; order: number; F: number; x: number; y: number }
export interface WeibullOk {
  ok: true; n: number; r: number; points: WPoint[]; beta: number; eta: number; r2: number;
  mx: number; my: number; steps: string[];
}

/** 베나드 메디안 랭크 (i − 0.3)/(n + 0.4) */
export const bernard = (order: number, n: number) => (order - 0.3) / (n + 0.4);
/** 와이블 확률지 세로 좌표 */
export const wy = (F: number) => Math.log(-Math.log(1 - F));
export const R = (t: number, beta: number, eta: number) => Math.exp(-((t / eta) ** beta));
export const F = (t: number, beta: number, eta: number) => 1 - R(t, beta, eta);
/** 고장률 h(t) = (β/η)(t/η)^(β−1) */
export const hazard = (t: number, beta: number, eta: number) => (beta / eta) * (t / eta) ** (beta - 1);
/** B_p 수명: p 몫이 고장 나는 시간 — η(−ln(1 − p))^(1/β) */
export const bLife = (p: number, beta: number, eta: number) => eta * (-Math.log(1 - p)) ** (1 / beta);

/** 존슨 수정 순위: 시간 순으로 늘어놓고, 고장마다 O = O_prev + (n + 1 − O_prev)/(1 + 역순위). 검열은 순위만 넘긴다. */
export function adjustedRanks(obs: Obs[]): { t: number; order: number }[] {
  const s = obs.slice().sort((a, b) => a.t - b.t || (a.failed === b.failed ? 0 : a.failed ? -1 : 1));
  const n = s.length;
  let prev = 0;
  const out: { t: number; order: number }[] = [];
  s.forEach((o, i) => {
    if (!o.failed) return;
    const reverse = n - i; // 이 자리를 포함해 아직 남은 개수
    prev = prev + (n + 1 - prev) / (1 + reverse);
    out.push({ t: o.t, order: prev });
  });
  return out;
}

export function fitWeibull(obs: Obs[]): WeibullOk | Fail {
  const e: string[] = [];
  if (obs.some((o) => !(o.t > 0))) e.push('시간은 0보다 커야 해요.');
  const fails = obs.filter((o) => o.failed);
  if (fails.length < 2) e.push('고장 시간이 2개 이상 있어야 직선을 그을 수 있어요.');
  if (e.length === 0 && new Set(fails.map((o) => o.t)).size < 2) e.push('고장 시간이 모두 같으면 기울기를 못 구해요.');
  if (e.length) return { ok: false, errors: e };
  const n = obs.length;
  const ranks = adjustedRanks(obs);
  const points = ranks.map(({ t, order }) => {
    const Fi = bernard(order, n);
    return { t, order, F: Fi, x: Math.log(t), y: wy(Fi) };
  });
  const k = points.length;
  const mx = points.reduce((a, p) => a + p.x, 0) / k;
  const my = points.reduce((a, p) => a + p.y, 0) / k;
  const sxx = points.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  const sxy = points.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0);
  const syy = points.reduce((a, p) => a + (p.y - my) ** 2, 0);
  const beta = sxy / sxx;
  const lnEta = mx - my / beta;
  const eta = Math.exp(lnEta);
  const r2 = syy > 0 ? (sxy * sxy) / (sxx * syy) : 1;
  const cens = n - k;
  const steps = [
    `고장 ${k}개${cens ? ` + 아직 안 고장 남(검열) ${cens}개` : ''}, 전체 n = ${n}. 시간 순으로 늘어놓아요.`,
    cens
      ? `검열이 있으면 순위를 고쳐요(존슨): O = O_앞 + (n + 1 − O_앞) ÷ (1 + 남은 개수) → ${points.map((p) => fx(p.order, 3)).join(' · ')}`
      : `순위 i = ${points.map((p) => f(p.order)).join(' · ')}`,
    `메디안 랭크 F = (i − 0.3) ÷ (n + 0.4) = ${points.map((p) => fx(p.F, 4)).join(' · ')}`,
    `x = ln t = ${points.map((p) => fx(p.x, 4)).join(' · ')}`,
    `y = ln(−ln(1 − F)) = ${points.map((p) => fx(p.y, 4)).join(' · ')}`,
    `최소제곱 직선(y 를 x 로): β = 기울기 = **${fx(beta, 3)}**, x 평균 ${fx(mx, 4)}, y 평균 ${fx(my, 4)}`,
    `ln η = ${fx(mx, 4)} − (${fx(my, 4)}) ÷ ${fx(beta, 3)} = ${fx(lnEta, 3)} → η = e^${fx(lnEta, 3)} ≈ **${f(eta, 0)} h**`,
    `직선에 얼마나 붙나 R² = ${fx(r2, 3)}`,
  ];
  return { ok: true, n, r: k, points, beta, eta, r2, mx, my, steps };
}

/** β 로 읽는 고장 유형 — 경계는 «대략»이다(작은 표본은 β 가 크게 흔들린다) */
export function betaReading(beta: number): { kind: 'infant' | 'random' | 'wear'; text: string } {
  if (beta < 0.9) return { kind: 'infant', text: 'β < 1 — 초기 고장형: 시간이 갈수록 고장률이 내려가요. 시간 기준 교체는 새 초기 고장만 불러요 → 설치·조립 품질, 번인.' };
  if (beta <= 1.1) return { kind: 'random', text: 'β ≈ 1 — 우발 고장형: 나이와 상관없이 일정해요. 시간 기준 교체로 줄지 않아요 → 상태 감시(CBM)·예비품.' };
  return { kind: 'wear', text: 'β > 1 — 마모 고장형: 나이 들수록 고장률이 올라요. 정기 교체(PM)가 효과를 낼 수 있어요 → 주기는 MN10 비용 곡선으로.' };
}

/** 줄 단위 입력 «시간» 또는 «시간 s/검열/+» → 관측 목록 */
export function parseTimes(text: string): { obs: Obs[]; bad: string[] } {
  const obs: Obs[] = [];
  const bad: string[] = [];
  // 천 단위 쉼표(2,000)는 먼저 지우고, 남은 쉼표·줄바꿈·세미콜론으로 나눈다
  const clean = text.replace(/(\d),(\d{3})(?!\d)/g, '$1$2');
  for (const raw of clean.split(/[\n,;]+/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^(\d+(?:\.\d+)?)\s*(\+|s|S|검열|중단|미고장)?$/.exec(line);
    const t = m ? Number(m[1]) : NaN;
    if (!m || !Number.isFinite(t)) { bad.push(line); continue; }
    obs.push({ t, failed: !m[2] });
  }
  return { obs, bad };
}
