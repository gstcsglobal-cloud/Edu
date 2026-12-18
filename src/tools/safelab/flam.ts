// 연소 범위 삼각 선도 — 연료·O2·N2 세 성분(합 100 vol%) 위의 «불이 번지는 섬».
// 섬은 L25 «가연 범위 삼각 그림 읽기» 카드의 세 선(공기선·양론선·LOC선)과 엔진 표(LFL·UFL·LOC)로 직선 어림한다:
//   꼭짓점 = 공기선 위 LFL 점 · 공기선 위 UFL 점 · 양론선과 LOC선이 만나는 «코».
// 이 어림은 공기를 N2 로 묽힌 쪽(O2 : N2 ≤ 21 : 79)만 다룬다 — 산소 부화 쪽(SF06)은 섬이 훨씬 넓어 그리지 않는다.
// OSFC·ISOC(퍼지 목표)는 같은 직선 섬에서 나온 기하 값(Crowl & Louvar 의 작도와 같은 식)이다.
import { CXHY, FLAMMABILITY, FLAMMABILITY_IEC, LOC, type Combustible } from '../../engine';

/** 공기 O2 분율 — L25 삼각 그림이 쓰는 21 % */
export const AIR_O2 = 21;

export interface Pt { f: number; o: number } // 연료 vol%, O2 vol% (N2 = 나머지)

export interface Island {
  fuel: Combustible;
  lfl: number; ufl: number; loc: number;
  /** 연료 1 mol 당 양론 O2 mol (CₓHᵧ → x + y/4) */
  z: number;
  /** 공기선 위 LFL·UFL 점, 코(양론선 ∩ LOC선) */
  a: Pt; b: Pt; nose: Pt;
}

/** 공기선 위 점 — 연료 f vol%, 나머지는 공기(O2 21 %) */
export const onAir = (f: number): Pt => ({ f, o: (AIR_O2 * (100 - f)) / 100 });

export function stoichZ(fuel: Combustible): number {
  const { c, h } = CXHY[fuel];
  return c + h / 4;
}

export function island(fuel: Combustible, table: 'zab' | 'iec' = 'zab'): Island {
  const lim = (table === 'iec' ? FLAMMABILITY_IEC : FLAMMABILITY)[fuel];
  const loc = LOC[fuel].n2;
  const z = stoichZ(fuel);
  return { fuel, lfl: lim.lfl, ufl: lim.ufl, loc, z, a: onAir(lim.lfl), b: onAir(lim.ufl), nose: { f: loc / z, o: loc } };
}

/** 공기 속 양론 농도 = 100 ÷ (1 + z ÷ 0.21) — 메탄 9.50 % (L25) */
export const stoichInAir = (z: number) => 100 / (1 + z / (AIR_O2 / 100));
/** LOC 어림 = z × LFL — 메탄 2 × 5.0 = 10 % (L25, 실측 12 % 보다 보수적) */
export const locEstimate = (z: number, lfl: number) => z * lfl;

/** 공기선보다 O2 가 많은 쪽(산소 부화) — 이 그림 밖 */
export const enriched = (p: Pt) => p.o > (AIR_O2 * (100 - p.f)) / 100 + 1e-9;
export const valid = (p: Pt) => p.f >= 0 && p.o >= 0 && p.f + p.o <= 100 + 1e-9;

const cross = (o: Pt, a: Pt, b: Pt) => (a.f - o.f) * (b.o - o.o) - (a.o - o.o) * (b.f - o.f);

/** 섬(삼각형) 안인가 — 경계 포함 */
export function inIsland(isl: Island, p: Pt): boolean {
  const d1 = cross(isl.a, isl.b, p), d2 = cross(isl.b, isl.nose, p), d3 = cross(isl.nose, isl.a, p);
  const neg = d1 < -1e-12 || d2 < -1e-12 || d3 < -1e-12;
  const pos = d1 > 1e-12 || d2 > 1e-12 || d3 > 1e-12;
  return !(neg && pos);
}

function segHit(p1: Pt, p2: Pt, q1: Pt, q2: Pt): boolean {
  const d1 = cross(q1, q2, p1), d2 = cross(q1, q2, p2), d3 = cross(p1, p2, q1), d4 = cross(p1, p2, q2);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/** 한 번에 바꾸는 길(직선 — 두 혼합물을 섞어 가면 조성은 직선을 따라간다)이 섬을 지나는가 */
export function pathCrosses(isl: Island, p: Pt, q: Pt): boolean {
  if (inIsland(isl, p) || inIsland(isl, q)) return true;
  const e: [Pt, Pt][] = [[isl.a, isl.b], [isl.b, isl.nose], [isl.nose, isl.a]];
  return e.some(([u, v]) => segHit(p, q, u, v));
}

/** 퍼지 목표 두 개 — 직선 섬에서 나온 기하 값
 *  OSFC: 연료로 찬 용기를 공기로 바꾸기 전, N2 로 연료를 이 아래로(공기점 → 코 연장선이 연료–N2 변과 만나는 점)
 *  ISOC: 공기로 찬 용기에 연료를 넣기 전, N2 로 O2 를 이 아래로(연료 꼭짓점 → 코 연장선이 O2–N2 변과 만나는 점) */
export function purgeTargets(isl: Island) {
  const { f, o } = isl.nose;
  const osfc = (AIR_O2 * f) / (AIR_O2 - o); // o = 21 − (21 − o_n)/f_n × F = 0
  const isoc = (o * 100) / (100 - f); // 연료 100 % 점과 코를 지나는 직선, F = 0
  return { osfc, isoc };
}

export type Verdict = 'out' | 'in' | 'enriched' | 'invalid';
export function verdict(isl: Island, p: Pt): Verdict {
  if (!valid(p)) return 'invalid';
  if (enriched(p)) return 'enriched';
  return inIsland(isl, p) ? 'in' : 'out';
}

/** 레슨이 말하는 두 길 — «연료 → 공기 바로» 와 «연료 → N2 → 공기» */
export function pathPresets(isl: Island) {
  const { osfc, isoc } = purgeTargets(isl);
  const fuel: Pt = { f: 100, o: 0 }, air: Pt = { f: 0, o: AIR_O2 }, n2: Pt = { f: 0, o: 0 };
  const osfcPt: Pt = { f: Math.floor(osfc * 0.9 * 10) / 10, o: 0 }; // 여유를 둔 점(OSFC 의 90 %)
  const isocPt: Pt = { f: 0, o: Math.floor(isoc * 0.9 * 10) / 10 };
  return {
    outDirect: { label: '사용 중지 — 연료를 공기로 바로 밀기', pts: [fuel, air] },
    outPurge: { label: `사용 중지 — N2 로 연료 ${osfcPt.f} % 까지 → 공기`, pts: [fuel, osfcPt, air] },
    inDirect: { label: '사용 개시 — 공기 속에 연료 바로 넣기', pts: [air, fuel] },
    inPurge: { label: `사용 개시 — N2 로 O2 ${isocPt.o} % 까지 → 연료`, pts: [air, isocPt, fuel] },
    pure: { fuel, air, n2 },
  };
}

/** %LEL = 연료 vol% ÷ LFL × 100 */
export const pctLel = (f: number, lfl: number) => (f / lfl) * 100;
