// 화염 온도 시뮬레이터용 순수 도우미 — 유량 하나를 쓸어 넘기며 combustion() 을 부르고, 그래프 기하(눈금·축척·끊긴 선)를 만든다.
// 계산 자체는 engine/combustion() 한 곳. 범위 밖(NaN)은 0 으로 바꾸지 않고 «끊긴 구간»으로 남긴다.
import { combustion, flameCurve, FLAME_CURVE_MAX_POINTS, type CurveVar } from '../engine';

export type SimFlow = 'n2' | 'fuel' | 'cda';

export interface SimBase {
  fuel: number;
  o2: number;
  cda: number;
  n2: number;
}

/** 메탄-공기 이론비: CH4 10 LPM 에 O2 20 LPM 이 필요하고, CDA(O2 21 %) 로는 20 / 0.21 = 95.24 LPM. */
export const SIM_BASE: SimBase = { fuel: 10, o2: 0, cda: 95.24, n2: 0 };

export interface FlowSpec {
  key: SimFlow;
  label: string;
  min: number;
  max: number;
  step: number;
}

export const SIM_FLOWS: Record<SimFlow, FlowSpec> = {
  n2: { key: 'n2', label: 'N2 (희석)', min: 0, max: 300, step: 1 },
  fuel: { key: 'fuel', label: '연료 CH4', min: 0, max: 30, step: 0.1 },
  cda: { key: 'cda', label: 'CDA (공기)', min: 0, max: 300, step: 1 },
};

export interface SimPoint {
  /** 바꾼 유량 [LPM] */
  x: number;
  lambda: number;
  K: number;
  C: number;
  kW: number;
  exhaust: number;
}

/** 한 점 계산 — base 에서 flow 만 x 로 바꾼다. */
export function simAt(base: SimBase, flow: SimFlow, x: number): SimPoint {
  const b = { ...base, [flow]: x };
  const r = combustion({ fuelLpm: b.fuel, o2Lpm: b.o2, cdaLpm: b.cda, n2Lpm: b.n2 });
  return { x, lambda: r.lambda, K: r.flameK, C: r.flameC, kW: r.kW, exhaust: r.exhaustLpm };
}

const CURVE_VAR: Record<SimFlow, CurveVar> = { n2: 'n2Lpm', fuel: 'fuelLpm', cda: 'cdaLpm' };

/** min..max 를 n 칸으로 나눠 쓸어 본다(끝점 포함, n+1 점). 엔진의 flameCurve() 를 그대로 쓴다(점 수 상한도 엔진 것). */
export function sweep(base: SimBase, flow: SimFlow, min: number, max: number, n = 120): SimPoint[] {
  const steps = Math.min(FLAME_CURVE_MAX_POINTS, Math.max(2, Math.round(n) + 1));
  return flameCurve({
    base: { fuelLpm: base.fuel, o2Lpm: base.o2, cdaLpm: base.cda, n2Lpm: base.n2 },
    vary: CURVE_VAR[flow], from: min, to: max, steps,
  }).map((p) => ({ x: p.x, lambda: p.lambda, K: p.flameK, C: p.flameK - 273.15, kW: p.kW, exhaust: p.exhaustLpm }));
}

/** 1·2·2.5·5 × 10^k 로 «사람이 읽는» 눈금. 대략 count 개. */
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (max < min) [min, max] = [max, min];
  if (max === min) return [min];
  const raw = (max - min) / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const start = Math.ceil(min / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-9; v += step) ticks.push(Number(v.toFixed(10)));
  return ticks;
}

/** 축 범위를 눈금 간격에 맞춰 바깥으로 넓힌다. */
export function niceDomain(min: number, max: number, count = 5): [number, number] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (max === min) return [min - 1, max + 1];
  const t = niceTicks(min, max, count);
  const step = t.length > 1 ? t[1] - t[0] : Math.abs(max - min);
  return [Math.floor(min / step + 1e-9) * step, Math.ceil(max / step - 1e-9) * step];
}

/** 선형 축척 d0..d1 → r0..r1. */
export function linear(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  return (v) => r0 + (v - d0) * k;
}

/** 값이 유한한 점끼리 이어진 덩어리 — NaN 은 «0» 이 아니라 «틈»이다. */
export function finiteRuns<T>(pts: T[], val: (p: T) => number): T[][] {
  const runs: T[][] = [];
  let cur: T[] = [];
  for (const p of pts) {
    if (Number.isFinite(val(p))) cur.push(p);
    else if (cur.length) { runs.push(cur); cur = []; }
  }
  if (cur.length) runs.push(cur);
  return runs;
}

/** SVG path d — 덩어리마다 M 으로 새로 시작해 틈을 남긴다. 점 하나뿐인 덩어리는 짧은 가로선으로. */
export function pathD<T>(pts: T[], val: (p: T) => number, x: (p: T) => number, y: (v: number) => number): string {
  return finiteRuns(pts, val)
    .map((run) => {
      if (run.length === 1) {
        const px = x(run[0]), py = y(val(run[0]));
        return `M${(px - 1.5).toFixed(1)} ${py.toFixed(1)}H${(px + 1.5).toFixed(1)}`;
      }
      return run.map((p, i) => `${i ? 'L' : 'M'}${x(p).toFixed(1)} ${y(val(p)).toFixed(1)}`).join('');
    })
    .join('');
}

/**
 * λ<1(연료 과잉) 구간 [x0, x1] 목록 — 이웃 표본 사이 경계는 λ=1 을 직선 보간으로 찾는다.
 * λ 가 NaN(연료 0 등)이거나 ∞ 이면 연료 과잉이 아니다.
 */
export function richIntervals(pts: SimPoint[]): [number, number][] {
  const rich = (p: SimPoint) => Number.isFinite(p.lambda) && p.lambda < 1;
  const cross = (a: SimPoint, b: SimPoint) => {
    if (Number.isFinite(a.lambda) && Number.isFinite(b.lambda) && a.lambda !== b.lambda) {
      const t = (1 - a.lambda) / (b.lambda - a.lambda);
      if (t >= 0 && t <= 1) return a.x + t * (b.x - a.x);
    }
    return (a.x + b.x) / 2;
  };
  const out: [number, number][] = [];
  let start: number | null = null;
  pts.forEach((p, i) => {
    const prev = pts[i - 1];
    if (rich(p) && start === null) start = i === 0 ? p.x : cross(prev, p);
    if (!rich(p) && start !== null) { out.push([start, cross(prev, p)]); start = null; }
  });
  if (start !== null) out.push([start, pts[pts.length - 1].x]);
  return out;
}

/** 축 글자가 겹치지 않게 — 한 글자 약 7 px 로 보고, 폭에 들어가는 만큼만 눈금을 고른다. */
export function tickCountFor(widthPx: number, labelChars = 4, minGap = 14): number {
  const per = labelChars * 7 + minGap;
  return Math.max(2, Math.min(8, Math.floor(widthPx / per)));
}

/** 유한한 값의 최소·최대(없으면 null). */
export function finiteExtent(vals: number[]): [number, number] | null {
  const f = vals.filter((v) => Number.isFinite(v));
  if (!f.length) return null;
  return [Math.min(...f), Math.max(...f)];
}

/** 값이 NaN 인(계산 범위 밖) 구간 [x0, x1] — 이웃 표본과의 가운데를 경계로 본다. */
export function gapIntervals<T extends { x: number }>(pts: T[], val: (p: T) => number): [number, number][] {
  const out: [number, number][] = [];
  let start: number | null = null;
  pts.forEach((p, i) => {
    const bad = !Number.isFinite(val(p));
    if (bad && start === null) start = i === 0 ? p.x : (pts[i - 1].x + p.x) / 2;
    if (!bad && start !== null) { out.push([start, (pts[i - 1].x + p.x) / 2]); start = null; }
  });
  if (start !== null) out.push([start, pts[pts.length - 1].x]);
  return out;
}
