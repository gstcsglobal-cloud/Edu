/**
 * UI 계산기용 한 번에 묶은 연소 계산.
 * 입력 LPM 은 모두 Nm3 기준(0 °C, 101.325 kPa)이라고 둔다 — 다른 기준이면 units.convertLpm 으로 먼저 바꾼다.
 */
import { adiabaticFlame } from './flame';
import { firingKW } from './heat';
import { AIR_SIMPLE, lambda as lam, o2PerFuel, phi as phiOf, reactants, type AirModel } from './stoich';

export interface CombustionInput {
  fuelLpm: number;
  o2Lpm: number;
  cdaLpm: number;
  n2Lpm: number;
  /** 반응물 온도 [K], 기본 298.15 */
  tIn?: number;
  /** CDA 조성, 기본 O2 21 % / N2 79 % */
  air?: AirModel;
}

export interface CombustionResult {
  /** 양론 O2 [LPM] */
  o2Required: number;
  lambda: number;
  phi: number;
  /** LHV 기준 화력 [kW] */
  kW: number;
  /** 습배기 [LPM, Nm3 기준] — 수증기를 기체로 셈 */
  exhaustLpm: number;
  /** 건배기 [LPM] — 수분 제거 후(분석기가 보는 가스) */
  exhaustDryLpm: number;
  /** 건배기 중 O2 [%] */
  o2DryPct: number;
  flameK: number;
  flameC: number;
  notes: string[];
}

export function combustion(input: CombustionInput): CombustionResult {
  const feed = { fuel: input.fuelLpm, o2: input.o2Lpm, cda: input.cdaLpm, n2: input.n2Lpm, air: input.air ?? AIR_SIMPLE };
  const r = reactants(feed);
  const L = lam(r.CH4, r.O2);
  const fl = adiabaticFlame(feed, input.tIn ?? 298.15);
  const notes = [...fl.notes];

  let wet: number;
  let dry: number;
  let o2Out: number;
  if (fl.products) {
    const p = fl.products;
    wet = p.CO2 + p.H2O + p.O2 + p.N2 + p.Ar + p.CO + p.H2;
    dry = wet - p.H2O;
    o2Out = p.O2;
  } else if (!(r.CH4 > 0)) {
    // 연료 없음: 들어간 가스가 그대로 나간다.
    wet = r.O2 + r.N2 + r.Ar + r.CO2;
    dry = wet;
    o2Out = r.O2;
  } else {
    // 그을음 영역: 생성물을 모르니 숫자를 지어내지 않는다.
    wet = NaN; dry = NaN; o2Out = NaN;
  }
  notes.push('배기 유량은 수증기를 이상기체로 본 Nm3 환산값입니다(실제 0 °C 에서는 응축).');

  return {
    o2Required: o2PerFuel() * r.CH4,
    lambda: L,
    phi: phiOf(L),
    kW: firingKW(input.fuelLpm),
    exhaustLpm: wet,
    exhaustDryLpm: dry,
    o2DryPct: dry > 0 ? (o2Out / dry) * 100 : NaN,
    flameK: fl.T,
    flameC: fl.T - 273.15,
    notes,
  };
}
