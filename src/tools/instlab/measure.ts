// IN01 오차 띠(%F.S. vs %R.D.) · IN02 교정 기록 판정 — 계산과 풀이 문장은 여기 한 곳.
import { f, fin, pos, sf, type Fail } from './fmt';

// ───────── IN01 · 사양 오차 띠 ─────────

/** 사양: ±(rd % 읽음값 + fs % 풀스케일). 둘 중 하나는 0 이어도 된다. */
export interface Spec { rd: number; fs: number }

export interface BandOk { ok: true; abs: number; pctRd: number; rdPart: number; fsPart: number; steps: string[] }

/** 유량 q 에서의 오차 폭(같은 단위)과 읽음값 기준 % */
export function band(q: number, fsMax: number, s: Spec, unit = 'SLM'): BandOk | Fail {
  const errors: string[] = [];
  if (!pos(fsMax)) errors.push('최대 눈금은 0 보다 커야 해요.');
  if (!pos(q)) errors.push('유량은 0 보다 커야 해요(0 에서는 % 읽음값을 정할 수 없어요).');
  if (!(fin(s.rd) && s.rd >= 0 && fin(s.fs) && s.fs >= 0)) errors.push('사양 % 는 0 이상이어야 해요.');
  if (errors.length) return { ok: false, errors };
  const rdPart = (s.rd / 100) * q;
  const fsPart = (s.fs / 100) * fsMax;
  const abs = rdPart + fsPart;
  const pctRd = (abs / q) * 100;
  const steps: string[] = [];
  if (s.rd > 0) steps.push(`읽음값 몫 = ${f(q, 3)} × ${f(s.rd, 3)} % = ${f(rdPart, 4)} ${unit}`);
  if (s.fs > 0) steps.push(`풀스케일 몫 = ${f(fsMax, 3)} × ${f(s.fs, 3)} % = ${f(fsPart, 4)} ${unit} — 유량과 상관없이 늘 같아요`);
  steps.push(`오차 폭 = ±${f(abs, 4)} ${unit}`);
  steps.push(`읽음값 기준 = ${f(abs, 4)} ÷ ${f(q, 3)} × 100 = ±${f(pctRd, 3)} %`);
  return { ok: true, abs, pctRd, rdPart, fsPart, steps };
}

/** 두 몫이 같아지는 유량(그 아래에서는 FS 몫이 주인) — rd 또는 fs 가 0 이면 없음 */
export function crossover(fsMax: number, s: Spec): number | undefined {
  if (!(s.rd > 0 && s.fs > 0 && fsMax > 0)) return undefined;
  return (s.fs * fsMax) / s.rd;
}

// ───────── IN02 · 교정 기록 ─────────

export interface CalPoint { ref: number; found: number; left?: number }
export interface CalRow { ref: number; found: number; err: number; errPct: number; pass: boolean; left?: number; leftErr?: number; leftPct?: number; leftPass?: boolean }
export interface CalOk {
  ok: true;
  span: number;
  tolAbs: number;
  rows: CalRow[];
  foundPass: boolean;
  leftPass?: boolean;
  /** 하한 점의 오차(영점 몫) */
  zero: number;
  /** 끝점 두 개로 본 기울기(지시 변화 ÷ 기준 변화) */
  slope: number;
  /** 끝점 직선에서 가장 많이 벗어난 점의 크기(% 스팬) */
  nonlinPct: number;
  /** 오차 모양 짐작 */
  shape: 'ok' | 'zero' | 'span' | 'both' | 'nonlinear';
  steps: string[];
  advice: string;
}

/** 오차(% 스팬) = (지시 − 기준) ÷ 스팬 × 100 — 각 점을 허용과 견준다 */
export function calibrate(lrv: number, urv: number, tolPct: number, pts: CalPoint[], unit = 'kPa'): CalOk | Fail {
  const errors: string[] = [];
  if (!(fin(lrv) && fin(urv) && urv > lrv)) errors.push('상한은 하한보다 커야 해요.');
  if (!pos(tolPct)) errors.push('허용 오차는 0 보다 커야 해요.');
  const use = pts.filter((p) => fin(p.ref) && fin(p.found));
  if (use.length < 2) errors.push('기준값과 지시값을 두 점 이상 넣어 주세요.');
  if (errors.length) return { ok: false, errors };
  const span = urv - lrv;
  const tolAbs = (span * tolPct) / 100;
  const eps = 1e-9;
  const rows: CalRow[] = use.map((p) => {
    const err = p.found - p.ref;
    const errPct = (err / span) * 100;
    const row: CalRow = { ref: p.ref, found: p.found, err, errPct, pass: Math.abs(errPct) <= tolPct + eps };
    if (p.left !== undefined && fin(p.left)) {
      const le = p.left - p.ref;
      row.left = p.left; row.leftErr = le; row.leftPct = (le / span) * 100; row.leftPass = Math.abs(row.leftPct) <= tolPct + eps;
    }
    return row;
  });
  const sorted = [...rows].sort((a, b) => a.ref - b.ref);
  const lo = sorted[0], hi = sorted[sorted.length - 1];
  const slope = hi.ref !== lo.ref ? (hi.found - lo.found) / (hi.ref - lo.ref) : 1;
  const zero = lo.err;
  let nonlin = 0;
  for (const r of sorted) {
    const line = lo.found + slope * (r.ref - lo.ref);
    nonlin = Math.max(nonlin, Math.abs(r.found - line));
  }
  const nonlinPct = (nonlin / span) * 100;
  const spanPart = hi.err - lo.err; // 끝점 사이에서 늘어난 오차(기울기 몫)
  const big = (x: number) => Math.abs(x) >= 0.2 * tolAbs;
  const shape: CalOk['shape'] = nonlin >= 0.5 * tolAbs ? 'nonlinear'
    : big(zero) && big(spanPart) ? 'both' : big(zero) ? 'zero' : big(spanPart) ? 'span' : 'ok';
  const foundPass = rows.every((r) => r.pass);
  const hasLeft = rows.some((r) => r.leftPass !== undefined);
  const leftPass = hasLeft ? rows.every((r) => r.leftPass !== false) : undefined;

  const steps = [
    `스팬 = ${f(urv, 4)} − ${f(lrv, 4)} = ${f(span, 4)} ${unit} → 허용 = ${f(span, 4)} × ${f(tolPct, 3)} % = ±${f(tolAbs, 4)} ${unit}`,
    `오차 = 지시 − 기준: ${rows.map((r) => sf(r.err, 3)).join(' · ')} ${unit}`,
    `% 스팬 = 오차 ÷ ${f(span, 4)} × 100: ${rows.map((r) => sf(r.errPct, 3)).join(' · ')} %`,
    `판정: ${rows.map((r) => `${f(r.ref, 3)} ${r.pass ? '합격' : '불합격'}`).join(' · ')}`,
    `기울기 = (${f(hi.found, 4)} − ${f(lo.found, 4)}) ÷ (${f(hi.ref, 4)} − ${f(lo.ref, 4)}) = ${f(slope, 4)} → 스팬 ${sf((slope - 1) * 100, 2)} %`,
    `영점(하한 점 오차) = ${sf(zero, 3)} ${unit} · 끝점 직선에서 가장 먼 점 ${f(nonlinPct, 3)} % 스팬`,
  ];
  const SHAPE: Record<CalOk['shape'], string> = {
    ok: '오차가 작고 고르게 퍼져 있어요 — 뚜렷한 영점·스팬 문제는 안 보여요.',
    zero: '오차가 모든 점에서 거의 같아요 → 영점 문제로 보여요. 영점부터 맞춰요.',
    span: '오차가 값에 비례해 커져요 → 스팬(기울기) 문제로 보여요.',
    both: '영점 오차와 기울기 오차가 겹쳐 있어요. 영점 → 스팬 → 영점 재확인 순서로 맞춰요.',
    nonlinear: '가운데 점이 끝점 직선에서 많이 벗어나요 → 직선성 문제. 영점·스팬 조정으로 안 고쳐질 수 있어요.',
  };
  const advice = (foundPass
    ? 'as-found 가 모두 허용 안 → 조정 없이 써도 돼요(필요하면 가운데로 맞춤). '
    : 'as-found 에 허용 밖 점이 있어요 → 조정하고, 지난 기간의 측정·기록이 믿을 만했는지 따로 검토해요. ')
    + SHAPE[shape];
  return { ok: true, span, tolAbs, rows, foundPass, leftPass, zero, slope, nonlinPct, shape, steps, advice };
}

export interface DriftOk { ok: true; rate: number; years: number; months: number; steps: string[] }
/** as-found 기록(해마다, % 스팬)의 평균으로 드리프트 속도와 «허용에 닿는 시간» */
export function driftInterval(foundPcts: number[], tolPct: number, intervalYears = 1): DriftOk | Fail {
  const v = foundPcts.filter(fin);
  if (!v.length || !pos(tolPct) || !pos(intervalYears)) return { ok: false, errors: ['as-found 오차를 하나 이상, 허용 오차와 교정 간격은 0 보다 크게 넣어 주세요.'] };
  const mean = v.reduce((a, b) => a + Math.abs(b), 0) / v.length;
  const rate = mean / intervalYears;
  if (!(rate > 0)) return { ok: false, errors: ['드리프트가 0 이라 시간을 정할 수 없어요.'] };
  const years = tolPct / rate;
  const steps = [
    `드리프트 속도 = (${v.map((x) => f(Math.abs(x), 3)).join(' + ')}) ÷ ${v.length}${intervalYears !== 1 ? ` ÷ ${f(intervalYears, 3)} 년` : ''} = ${f(rate, 3)} % 스팬/년`,
    `허용에 닿는 시간 = ${f(tolPct, 3)} ÷ ${f(rate, 3)} ≈ ${f(years, 2)} 년 = 약 ${f(years * 12, 0)} 개월`,
  ];
  return { ok: true, rate, years, months: years * 12, steps };
}
