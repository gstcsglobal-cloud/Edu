/**
 * 혼합 연료 단열화염온도·계산기 묶음·시뮬레이터 곡선.
 *
 * 에너지 수지·탐색 범위·경고문은 flame.solveFlame 한 벌을 그대로 쓴다(해리 무시, 완전연소/단순 농후 근사).
 * 사본을 만들지 않는 이유: 순수 CH4 혼합이 adiabaticFlame·combustion 과 «정확히» 같아야
 * 메탄 강의에서 본 숫자와 혼합 화면의 숫자가 갈리지 않는다(mixFlame.test.ts 가 toBe 로 묶는다).
 */
import type { CombustionInput, CombustionResult } from './calc';
import { solveFlame, type FlameResult } from './flame';
import {
  COMBUSTIBLES, lhvMix, productsCompleteMix, productsRichMix, reactantsMix,
  type FuelMix, type MixFeedInput,
} from './fuel';
import { AIR_SIMPLE, type AirModel } from './stoich';
import { h } from './thermo';
import { REF_NORMAL } from './units';

/** 순수 메탄 — flameCurve 등에서 조성을 안 주면 이것으로 본다. */
export const MIX_CH4: FuelMix = { CH4: 1 };

/** MixFeedInput 으로 바로 받는 단열화염온도. */
export function adiabaticFlameMixFeed(inp: MixFeedInput, tIn: number = 298.15): FlameResult {
  const notes: string[] = [];
  const r = reactantsMix(inp);
  const L = r.o2Need > 0 ? r.O2 / r.o2Need : Infinity;
  if (!(r.o2Need > 0)) {
    return { T: NaN, richApprox: false, extrapolated: false, products: null, lambda: L, notes: ['연료가 없어 화염이 없습니다.'] };
  }
  const richApprox = L < 1;
  const p = richApprox ? productsRichMix(inp) : productsCompleteMix(inp);
  if (!p) {
    return {
      T: NaN, richApprox: true, extrapolated: false, products: null, lambda: L,
      notes: ['산소가 너무 부족해 그을음이 생기는 영역(경계 λ 는 조성마다 다름: CH4 0.75, C3H8 0.70) — 이 단순 모델로는 계산하지 않습니다.'],
    };
  }
  if (richApprox) notes.push('λ<1: 단순 농후 근사(H→H2O 우선, C→CO, 남은 O 로 CO→CO2). 평형 계산이 아닙니다.');

  // 반응물 엔탈피 — 연료 성분부터 adiabaticFlame 과 같은 순서(연료, O2, N2, Ar, CO2)로 더한다.
  // 순서를 맞춰야 순수 CH4 에서 부동소수 합이 비트 단위로 같다(0 + x = x 는 정확하다).
  let Hr = 0;
  for (const k of COMBUSTIBLES) {
    const n = r.fuel[k];
    if (!(n > 0)) continue;
    Hr = Hr + n * h(k, tIn);
  }
  Hr = Hr + r.O2 * h('O2', tIn) + r.N2 * h('N2', tIn) + r.Ar * h('Ar', tIn) + r.CO2 * h('CO2', tIn);
  return solveFlame(p, Hr, L, richApprox, notes);
}

/**
 * 혼합 연료 단열화염온도(해리 무시). 유량은 모두 Nm3 기준 LPM(또는 같은 기준의 몰 유량).
 * fuelLpm 은 희석 N2·CO2 를 포함한 연료 가스 총 유량이다.
 */
export function adiabaticFlameMix(
  fuelMix: FuelMix, fuelLpm: number, o2Lpm: number, cdaLpm: number, n2Lpm: number,
  tIn: number = 298.15, air: AirModel = AIR_SIMPLE,
): FlameResult {
  return adiabaticFlameMixFeed({ mix: fuelMix, fuel: fuelLpm, o2: o2Lpm, cda: cdaLpm, n2: n2Lpm, air }, tIn);
}

/** 혼합 연료 계산기 입력 — combustion() 입력에 조성을 더했다. */
export interface CombustionMixInput extends CombustionInput {
  mix: FuelMix;
}

/** combustion() 과 같은 출력. 순수 CH4 조성이면 combustion() 과 같은 값. */
export function combustionMix(input: CombustionMixInput): CombustionResult {
  const air = input.air ?? AIR_SIMPLE;
  const feed: MixFeedInput = { mix: input.mix, fuel: input.fuelLpm, o2: input.o2Lpm, cda: input.cdaLpm, n2: input.n2Lpm, air };
  const r = reactantsMix(feed);
  const fl = adiabaticFlameMixFeed(feed, input.tIn ?? 298.15);
  const L = fl.lambda;
  const notes = [...fl.notes];

  let wet: number;
  let dry: number;
  let o2Out: number;
  if (fl.products) {
    const p = fl.products;
    wet = p.CO2 + p.H2O + p.O2 + p.N2 + p.Ar + p.CO + p.H2;
    dry = wet - p.H2O;
    o2Out = p.O2;
  } else if (!(r.o2Need > 0)) {
    // 가연분 없음: 들어간 가스(연료 속 희석분 포함)가 그대로 나간다.
    wet = r.O2 + r.N2 + r.Ar + r.CO2;
    dry = wet;
    o2Out = r.O2;
  } else {
    wet = NaN; dry = NaN; o2Out = NaN;
  }
  notes.push('배기 유량은 수증기를 이상기체로 본 Nm3 환산값입니다(실제 0 °C 에서는 응축).');

  return {
    o2Required: r.o2Need,
    lambda: L,
    phi: 1 / L,
    // 화력 = 혼합 LHV × 몰 유량. heat.firingKW 와 같은 식·같은 연산 순서.
    kW: lhvMix(input.mix) * (input.fuelLpm / 60 / REF_NORMAL.vm),
    exhaustLpm: wet,
    exhaustDryLpm: dry,
    o2DryPct: dry > 0 ? (o2Out / dry) * 100 : NaN,
    flameK: fl.T,
    flameC: fl.T - 273.15,
    notes,
  };
}

export type CurveVar = 'n2Lpm' | 'fuelLpm' | 'cdaLpm' | 'o2Lpm';

export interface FlameCurveInput {
  base: CombustionInput;
  vary: CurveVar;
  from: number;
  to: number;
  /** 점 개수(양 끝 포함), 정수 2–200. */
  steps: number;
  /** 연료 조성. 기본 순수 CH4. */
  mix?: FuelMix;
}

export interface CurvePoint {
  x: number;
  lambda: number;
  /** NaN = 모델 범위 밖(그을음 영역, 300 K 아래, 6000 K 초과, 연료 없음) — 그래프는 끊어 그린다. */
  flameK: number;
  kW: number;
  exhaustLpm: number;
}

export const FLAME_CURVE_MAX_POINTS = 200;

/**
 * 시뮬레이터 곡선 — 한 유량만 from→to 로 바꿔 가며 λ·화염온도·화력·배기량을 계산한다.
 * 순수 함수(입력을 바꾸지 않는다). 200 점에 수 ms(점마다 이분법 ~40 회).
 * 점 개수를 조용히 깎지 않고 범위 밖이면 던진다 — 화면이 «200 점을 그렸다»고 믿게 두지 않는다.
 */
export function flameCurve(inp: FlameCurveInput): CurvePoint[] {
  const { base, vary, from, to, steps } = inp;
  if (!Number.isInteger(steps) || steps < 2 || steps > FLAME_CURVE_MAX_POINTS) {
    throw new Error(`steps 는 2~${FLAME_CURVE_MAX_POINTS} 의 정수: ${steps}`);
  }
  if (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to < 0) throw new Error('from·to 는 0 이상의 유한수');
  const mix = inp.mix ?? MIX_CH4;
  const out: CurvePoint[] = [];
  for (let i = 0; i < steps; i++) {
    const x = from + ((to - from) * i) / (steps - 1);
    const r = combustionMix({ ...base, [vary]: x, mix });
    out.push({ x, lambda: r.lambda, flameK: r.flameK, kW: r.kW, exhaustLpm: r.exhaustLpm });
  }
  return out;
}
