/**
 * PFC 처리 계산 — 공정 배기(N2 + PFC) 를 LNG(CH4) 버너로 «목표 온도»까지 데우는 데 드는 연료·산화제와,
 * 분해로 생기는 HF(습식 세정부 부하)를 센다.
 *
 * 무엇을 하고 무엇을 하지 않나(화면에도 그대로 밝힌다):
 * - 에너지 수지는 flame.ts·calc.ts 의 combustion() 한 벌을 그대로 쓴다(NASA-7, 해리 무시, 단열 = 열손실 0).
 *   사본을 만들지 않는 이유: 같은 유량이면 연소 계산기와 «같은 화염 온도»가 나와야 숫자가 갈리지 않는다(pfc.test.ts 가 toBe 로 묶는다).
 * - PFC 는 에너지 수지에서 «N2 처럼» 본다(현열 = N2 현열, 분해 반응열 = 0). 1 % 이하 농도의 근사다.
 *   그 근사가 얼마나 틀릴 수 있는지 상한을 pfcSensibleBound 로 따로 센다(조용히 무시하지 않는다).
 * - 반응 속도·체류 시간·혼합은 넣지 않는다. 이 값은 «혼합 기체가 목표 온도에 닿기 위한 에너지 하한»이지 DRE 보증이 아니다.
 *
 * 유량은 모두 0 °C·1 atm(Nm3) 기준 LPM — engine 전체의 약속(units.REF_NORMAL)과 같다.
 */
import { combustion } from './calc';
import { firingKW, LHV_CH4_KJ_MOL } from './heat';
import { AIR_SIMPLE, o2PerFuel } from './stoich';
import { R, sensibleH } from './thermo';
import { REF_NORMAL } from './units';

/** IUPAC 2021 표준 원자량(약식값) — CONTENT_GUIDE §4 와 같은 글자. S 는 32.06(IUPAC 약식 표준 원자량). */
export const ATOMIC_WEIGHT = { C: 12.011, H: 1.008, N: 14.007, F: 18.998, S: 32.06, O: 15.999 } as const;

export type PfcId = 'CF4' | 'C2F6' | 'C3F8' | 'c-C4F8' | 'CHF3' | 'NF3' | 'SF6';

/** 분자 속 원자 수(O 는 이 목록의 가스에 없다). */
export interface PfcAtoms { C: number; H: number; F: number; N: number; S: number }

export interface PfcGas {
  id: PfcId;
  /** 화면 이름 */
  label: string;
  atoms: PfcAtoms;
  /**
   * IPCC AR6 GWP-100. 출처: IPCC AR6 WG1 7장 보충자료 Table 7.SM.7
   * (L28 과 같은 표 — CF4 7,380 · C2F6 12,400 · NF3 17,400 · SF6 25,200 은 L28 본문 그대로).
   * C3F8 9,290 · c-C4F8 10,200 · CHF3(HFC-23) 14,600 도 같은 표.
   */
  gwp100: number;
  /**
   * 연소식(burn-wet) 분해에 필요한 참고 온도 범위 [°C]. 문헌 근거가 있는 가스만 숫자를 둔다(refSources).
   * 장비·체류 시간·H 공급에 따라 값이 크게 갈리므로 «보증값»이 아니라 «어림 범위»다 — 화면은 언제나 «장비 사양 확인».
   * 근거를 찾지 못한 가스(C3F8 · c-C4F8)는 null 로 두고 지어내지 않는다.
   */
  refRangeC: readonly [number, number] | null;
  /** 숫자의 근거(문헌·조건) — 화면 «근거» 접기에 그대로. */
  refSources: readonly string[];
  /** 화면 기본 목표 온도 [°C]. */
  defaultTargetC: number;
  /** 기본값의 근거(화면에 그대로) */
  targetNote: string;
}

/** CF4 범위 상단 — 범위의 위쪽을 기본으로 잡아 연료를 모자라게 잡지 않는다. */
const CF4_TARGET_C = 1400;

export const PFC_GASES: readonly PfcGas[] = [
  {
    id: 'CF4', label: 'CF4 사불화탄소', atoms: { C: 1, H: 0, F: 4, N: 0, S: 0 }, gwp100: 7380,
    refRangeC: [1200, 1400], defaultTargetC: CF4_TARGET_C,
    targetNote: '참고 범위 대략 1,200~1,400 °C 이상(L28) — 기본값은 범위 상단. 장비·체류 시간·H 공급에 따라 달라요.',
    refSources: ['L28 현장 카드 — US EPA PFC 감축 파트너십 자료 · IPCC 2006 지침 Vol.3 6장의 일반 범위'],
  },
  {
    id: 'C2F6', label: 'C2F6 육불화에탄', atoms: { C: 2, H: 0, F: 6, N: 0, S: 0 }, gwp100: 12400,
    refRangeC: [1000, 1100], defaultTargetC: 1100,
    targetNote: '참고 범위 대략 1,000~1,100 °C 이상 — 실험로에서 1,100 °C 에 90 % 넘게 분해. 기본값은 범위 상단. 식는 구간에서 CF4 가 다시 생길 수 있어 CF4 도 같이 재요(SE09). 장비 사양 확인.',
    refSources: [
      'C2F6 열분해 실험(950~1,100 °C 반응로, Ea 313.2 kJ/mol) — 1,100 °C 에서 분해율 90 % 이상 («Characteristics of perfluoroethane thermal decomposition»)',
      '반도체 PFC 처리 특허 — 열분해 온도 «C2F6 는 1,000 °C 이상, CF4 는 1,100 °C 이상»',
    ],
  },
  {
    id: 'C3F8', label: 'C3F8 팔불화프로판', atoms: { C: 3, H: 0, F: 8, N: 0, S: 0 }, gwp100: 9290, refRangeC: null, defaultTargetC: CF4_TARGET_C,
    targetNote: '참고 · 장비 사양 확인 — 연소식 분해 온도를 믿을 만한 문헌에서 찾지 못해 숫자를 넣지 않았어요. 플라스마 처리에선 C2F6 보다 잘 깨지는 편이라고 보고되지만, 기본값은 보수적으로 CF4 의 1,400 °C. 제조사 사양·실측으로 바꿔 넣으세요.',
    refSources: ['플라스마 스크러버 비교 연구(같은 장치·조건) — C3F8 제거율이 C2F6 보다 높게 보고됨. 온도 값은 없음'],
  },
  {
    id: 'c-C4F8', label: 'c-C4F8 팔불화사이클로부탄', atoms: { C: 4, H: 0, F: 8, N: 0, S: 0 }, gwp100: 10200, refRangeC: null, defaultTargetC: CF4_TARGET_C,
    targetNote: '참고 · 장비 사양 확인 — 연소식 분해 온도를 믿을 만한 문헌에서 찾지 못해 숫자를 넣지 않았어요. 고리는 열에 C2F4 두 조각으로 갈라진다는 연구는 있지만 처리 온도 값은 아니라서, 기본값은 보수적으로 CF4 의 1,400 °C. 제조사 사양·실측으로 바꿔 넣으세요.',
    refSources: ['충격파관 열분해 연구(약 880~2,030 °C 범위 실험) — 첫 단계는 거의 전부 c-C4F8 → 2 C2F4, 이어서 CF2. «분해가 시작되는 온도» 값은 아님'],
  },
  {
    id: 'CHF3', label: 'CHF3 삼불화메탄(HFC-23)', atoms: { C: 1, H: 1, F: 3, N: 0, S: 0 }, gwp100: 14600,
    refRangeC: [750, 1100], defaultTargetC: 1100,
    targetNote: '참고 범위 대략 750~1,100 °C — 열분해는 약 650 °C 에서 시작하고 750 °C 위에서 HF 가 크게 늘어요. 처리 순위로는 C2F6 보다 쉽지 않다고 보고돼 기본값은 C2F6 와 같은 1,100 °C. 장비 사양 확인.',
    refSources: [
      'CHF3 열분해 연구(Procedia Engineering) — 분해 시작 약 650 °C, 750 °C 이상에서 HF 생성 급증',
      '열 플라스마 토치 연구 — 분해 쉬운 순서 NF3 > C2F6 > CHF3 > SF6 ≫ CF4',
    ],
  },
  {
    id: 'NF3', label: 'NF3 삼불화질소', atoms: { C: 0, H: 0, F: 3, N: 1, S: 0 }, gwp100: 17400,
    refRangeC: [800, 1000], defaultTargetC: 1000,
    targetNote: '참고 범위 대략 800~1,000 °C — N–F 결합이 약해 PFC 중 가장 잘 깨져요. 연소식(번 박스)에서 1,000 °C 쯤이면 99 % 수준으로 보고돼요(같은 온도에서 CF4 는 50~70 %). 기본값은 범위 상단. 장비 사양 확인.',
    refSources: [
      '반도체 배기 처리 개요 — 번 박스 800~1,200 °C 에서 NF3 90~99 %, 1,000 °C 에서 99 % (같은 조건 CF4 50~70 %)',
      '열 플라스마 토치 연구 — 분해 쉬운 순서 NF3 > C2F6 > CHF3 > SF6 ≫ CF4',
    ],
  },
  {
    id: 'SF6', label: 'SF6 육불화황', atoms: { C: 0, H: 0, F: 6, N: 0, S: 1 }, gwp100: 25200,
    refRangeC: [1230, 1400], defaultTargetC: CF4_TARGET_C,
    targetNote: '참고 범위 대략 1,230 °C 이상 — 순수 SF6 는 약 1,500 K(≈ 1,230 °C) 넘게 데워야 분해돼요. CF4 다음으로 어려운 편이라 기본값은 CF4 와 같은 1,400 °C. 장비 사양 확인.',
    refSources: [
      '열 플라스마 SF6 전환 연구(ISPC 19) — 순수 SF6 는 1,500 K 이상에서 분해',
      '열 플라스마 토치 연구 — 분해 쉬운 순서 NF3 > C2F6 > CHF3 > SF6 ≫ CF4',
    ],
  },
];

/**
 * CH4 를 H 공급원으로 쓴 전체 반응식(최소 정수 계수). 생성물 단순화: C→CO2, F→HF, N→N2, S→SO2(실제로는 SO3 도 일부).
 * pfc.test.ts 가 원자 수지와 pfcStoich 의 몰비를 대조한다.
 */
export const OVERALL_EQ: Readonly<Record<PfcId, string>> = {
  CF4: 'CF4 + CH4 + 2 O2 → 2 CO2 + 4 HF',
  C2F6: '2 C2F6 + 3 CH4 + 7 O2 → 7 CO2 + 12 HF',
  C3F8: 'C3F8 + 2 CH4 + 5 O2 → 5 CO2 + 8 HF',
  'c-C4F8': 'c-C4F8 + 2 CH4 + 6 O2 → 6 CO2 + 8 HF',
  CHF3: '2 CHF3 + CH4 + 3 O2 → 3 CO2 + 6 HF',
  NF3: '4 NF3 + 3 CH4 + 3 O2 → 2 N2 + 3 CO2 + 12 HF',
  SF6: '2 SF6 + 3 CH4 + 5 O2 → 2 SO2 + 3 CO2 + 12 HF',
};

export function pfcOf(id: PfcId): PfcGas {
  const g = PFC_GASES.find((x) => x.id === id);
  if (!g) throw new Error(`알 수 없는 PFC: ${id}`);
  return g;
}

export function isPfcId(v: unknown): v is PfcId {
  return typeof v === 'string' && PFC_GASES.some((g) => g.id === v);
}

/** 몰질량 [g/mol] = Σ 원자 수 × IUPAC 2021 원자량. CF4 = 88.003(L28 과 같은 값). */
export function molarMass(a: PfcAtoms): number {
  const W = ATOMIC_WEIGHT;
  return a.C * W.C + a.H * W.H + a.F * W.F + a.N * W.N + a.S * W.S;
}

/** HF 몰질량 = 1.008 + 18.998 = 20.006 g/mol. */
export const M_HF = ATOMIC_WEIGHT.H + ATOMIC_WEIGHT.F;

/** PFC 1 mol 당 양론값. */
export interface PfcStoich {
  /** 생기는 HF [mol] = F 원자 수 */
  hf: number;
  /** HF 를 만들려고 밖에서 받아야 하는 H [mol] = F − (PFC 속 H) */
  hNeed: number;
  /** H 를 CH4 로만 댈 때 최소 CH4 [mol] = hNeed / 4 */
  ch4Min: number;
  /**
   * PFC 1 mol 이 바꾸는 O2 요구량 [mol] = C + S − F/4 + H/4 (원자 수지: C→CO2, S→SO2, H 는 F 부터 채운다).
   * 같이 태우는 CH4 의 2 O2 위에 «더하는» 값이다. NF3·SF6 처럼 스스로 산화력이 있으면 음수.
   * CH4 가 H 를 충분히(≥ ch4Min) 대 준다는 전제의 값이다.
   */
  o2Delta: number;
  /** 생기는 CO2·N2·SO2 [mol] */
  co2: number;
  n2: number;
  so2: number;
}

export function pfcStoich(a: PfcAtoms): PfcStoich {
  const hNeed = Math.max(0, a.F - a.H);
  return {
    hf: a.F,
    hNeed,
    ch4Min: hNeed / 4,
    o2Delta: a.C + a.S - a.F / 4 + a.H / 4,
    co2: a.C,
    n2: a.N / 2,
    so2: a.S,
  };
}

/**
 * ppm 정의: 공정 배기 «전체(N2 + PFC)» 중 PFC 몰분율 × 10⁶ — 분석기가 읽는 값과 같은 정의이고,
 * L28 풀이 ①(N2 100 + CF4 0.2 → 1,996 ppm)과 같다.
 * 그래서 PFC = N2 × x/(1 − x). «N2 × ppm/10⁶» 로 어림하면 10,000 ppm 에서 1 % 작게 나온다.
 */
export function pfcFlowFromPpm(n2Lpm: number, ppm: number): number {
  if (!(n2Lpm >= 0) || !Number.isFinite(n2Lpm)) throw new Error('N2 유량은 0 이상의 유한수');
  if (!(ppm >= 0 && ppm < 1e6)) throw new Error('ppm 은 0 이상 1,000,000 미만');
  const x = ppm / 1e6;
  return n2Lpm * x / (1 - x);
}

/** LPM(0 °C) → g/h. */
export function lpmToGPerH(lpm: number, M: number): number {
  return lpm * 60 / REF_NORMAL.vm * M;
}

export type Oxidizer = 'cda' | 'o2';

export interface PfcInput {
  gas: PfcId;
  /** 공정 N2 [LPM, 0 °C] */
  n2Lpm: number;
  /** 공정 배기(N2 + PFC) 중 PFC 농도 [ppm, 부피] */
  ppm: number;
  /** 혼합 기체가 닿아야 할 목표 온도 [°C] */
  targetC: number;
  oxidizer: Oxidizer;
  /** 공기비(산소비) λ = 공급 O2 / (CH4 + PFC 완전 전환에 필요한 O2). 1 미만은 받지 않는다. */
  lambda: number;
  /** 반응물 온도 [K], 기본 298.15 */
  tIn?: number;
}

export interface PfcResult {
  ok: boolean;
  /** ok=false 일 때 이유(화면에 그대로) */
  error?: string;
  gas: PfcGas;
  pfcLpm: number;
  pfcSccm: number;
  pfcGPerH: number;
  /** 필요 CH4 [LPM] */
  ch4Lpm: number;
  /** H 공급 최소 CH4 [LPM] — 온도로 정한 값이 이보다 작으면 이 값이 쓰인다 */
  ch4MinH: number;
  /** H 공급 하한이 연료량을 정했다(목표보다 더 뜨거워진다) */
  hLimited: boolean;
  /** 산화제 유량 [LPM] — CDA 또는 순산소 */
  oxLpm: number;
  /** 산화제 속 O2 [LPM] */
  o2SupplyLpm: number;
  /** CH4 + PFC 완전 전환 이론 O2 [LPM] */
  o2NeedLpm: number;
  kW: number;
  /** 에너지 수지로 다시 센 혼합 기체 온도 [°C] (= 목표, hLimited 이면 더 높다) */
  mixC: number;
  hfLpm: number;
  hfGPerH: number;
  hfKgDay: number;
  /** 원자 수지로 센 습배기 [LPM] — CO2·H2O·HF·N2·O2·Ar·SO2 */
  exhaustLpm: number;
  /** H2O 만 뺀 건배기 중 O2 [%] (HF 는 기체로 셈 — 습식 세정 전 버너 출구 기준) */
  o2DryPct: number;
  /** PFC 를 N2 로 본 현열 근사의 오차 상한 — 연료 열(LHV) 대비 [%] */
  sensibleBoundPct: number;
  notes: string[];
}

/**
 * PFC 를 «N2 처럼» 본 현열 근사의 오차 상한 [J/mol PFC].
 * 원자 n 개 비선형 분자의 cp 는 조화 진동자 고전 극한 (3n − 2)R 을 넘지 않는다(병진 3/2R + 회전 3/2R + 진동 (3n−6)R + R).
 * 그래서 «PFC 현열 − N2 현열» ≤ (3n − 2)R·(T − 298.15) − [h_N2(T) − h_N2(298.15)].
 * 실제 cp 는 낮은 온도에서 이 극한보다 작으므로 실제 차이는 이보다 작다(그래서 «상한»).
 */
export function pfcSensibleBound(a: PfcAtoms, T: number): number {
  const n = a.C + a.H + a.F + a.N + a.S;
  const cpMax = (3 * n - 2) * R;
  return Math.max(0, cpMax * (T - 298.15) - sensibleH('N2', T));
}

const LAMBDA_MAX = 10;
const T_TOL = 0.01; // K

/** 한 연료 유량에서 «PFC 를 N2 로 본» 혼합 단열 온도 [K] — combustion() 그대로. */
function mixTempK(fuel: number, inp: PfcInput, pfcLpm: number): { K: number; ox: number; o2: number } {
  const st = pfcStoich(pfcOf(inp.gas).atoms);
  const o2Need = o2PerFuel() * fuel + st.o2Delta * pfcLpm;
  const o2 = inp.lambda * Math.max(0, o2Need);
  const ox = inp.oxidizer === 'cda' ? o2 / AIR_SIMPLE.o2 : o2;
  const r = combustion({
    fuelLpm: fuel,
    o2Lpm: inp.oxidizer === 'o2' ? ox : 0,
    cdaLpm: inp.oxidizer === 'cda' ? ox : 0,
    n2Lpm: inp.n2Lpm + pfcLpm,
    tIn: inp.tIn,
    air: AIR_SIMPLE,
  });
  return { K: r.flameK, ox, o2 };
}

/** 입력 검사 — 화면이 쓰는 문장 그대로. 문제 없으면 null. */
export function pfcInputError(inp: PfcInput): string | null {
  if (!isPfcId(inp.gas)) return '가스를 고르세요.';
  if (!(inp.n2Lpm > 0) || !Number.isFinite(inp.n2Lpm)) return 'N2 유량은 0 보다 커야 해요.';
  if (!(inp.ppm > 0) || !(inp.ppm <= 100000)) return '농도는 0 초과 100,000 ppm(10 %) 이하로 넣어 주세요.';
  if (!Number.isFinite(inp.lambda)) return 'λ 를 숫자로 넣어 주세요.';
  if (inp.lambda < 1) {
    return 'λ<1(산소 부족)은 계산하지 않아요. 미연 CH4·CO 가 생기고, PFC 분해도 불완전해 HF 대신 F2·COF2 같은 위험 물질이 남을 수 있어요. λ 1 이상으로 넣어 주세요.';
  }
  if (inp.lambda > LAMBDA_MAX) return `λ 는 ${LAMBDA_MAX} 이하로 넣어 주세요.`;
  if (!(inp.targetC >= 200 && inp.targetC <= 2500)) return '목표 온도는 200~2,500 °C 사이로 넣어 주세요.';
  return null;
}

/**
 * 필요 연료 풀이. λ 를 고정하면 연료를 늘릴수록 혼합 온도가 단조 증가한다(공정 N2 의 몫이 줄어든다).
 * 연료를 무한히 늘린 극한 = 공정 N2 가 없는 «맨 화염» 온도다. 목표가 그보다 높으면 어떤 연료로도 닿지 않는다 — 실패로 말한다.
 * 이분법: 상한을 두 배씩 넓혀 근을 가둔 뒤 0.01 K 까지 좁힌다.
 */
export function pfcRequirement(inp: PfcInput): PfcResult {
  const gas = isPfcId(inp.gas) ? pfcOf(inp.gas) : PFC_GASES[0];
  const notes: string[] = [];
  const fail = (error: string): PfcResult => ({
    ok: false, error, gas, pfcLpm: NaN, pfcSccm: NaN, pfcGPerH: NaN, ch4Lpm: NaN, ch4MinH: NaN, hLimited: false,
    oxLpm: NaN, o2SupplyLpm: NaN, o2NeedLpm: NaN, kW: NaN, mixC: NaN, hfLpm: NaN, hfGPerH: NaN, hfKgDay: NaN,
    exhaustLpm: NaN, o2DryPct: NaN, sensibleBoundPct: NaN, notes,
  });
  const bad = pfcInputError(inp);
  if (bad) return fail(bad);

  const M = molarMass(gas.atoms);
  const st = pfcStoich(gas.atoms);
  const pfcLpm = pfcFlowFromPpm(inp.n2Lpm, inp.ppm);
  const targetK = inp.targetC + 273.15;
  const tIn = inp.tIn ?? 298.15;
  if (targetK <= tIn) return fail('목표 온도가 들어오는 가스 온도보다 낮아요.');

  // 극한(공정 N2·PFC 가 연료에 비해 0) — 맨 화염 온도. 이보다 높은 목표는 닿을 수 없다.
  const capK = combustion({
    fuelLpm: 1, o2Lpm: inp.oxidizer === 'o2' ? inp.lambda * o2PerFuel() : 0,
    cdaLpm: inp.oxidizer === 'cda' ? inp.lambda * o2PerFuel() / AIR_SIMPLE.o2 : 0, n2Lpm: 0, tIn, air: AIR_SIMPLE,
  }).flameK;
  if (!(capK > targetK + 0.5)) {
    const capC = Number.isFinite(capK) ? Math.round(capK - 273.15).toLocaleString('en-US') : '계산 범위 밖';
    return fail(
      `이 산화제·λ 로는 연료를 아무리 늘려도 목표에 닿지 않아요(공정 N2 없이도 단열 화염이 약 ${capC} °C). ` +
      `λ 를 낮추거나(1 이상), 순수 O2 를 쓰거나, 목표 온도를 확인하세요.`,
    );
  }

  const T = (f: number) => mixTempK(f, { ...inp, tIn }, pfcLpm).K;
  let lo = 0;
  let hi = Math.max(1e-6, inp.n2Lpm * 0.01);
  let guard = 0;
  while (!(T(hi) >= targetK)) {
    lo = hi;
    hi *= 2;
    if (++guard > 80) return fail('연료 풀이가 수렴하지 않았어요(입력을 확인하세요).');
  }
  for (let i = 0; i < 200 && hi - lo > 1e-12 * hi; i++) {
    const mid = 0.5 * (lo + hi);
    const tm = T(mid);
    if (tm >= targetK) hi = mid; else lo = mid;
    if (Math.abs(tm - targetK) < T_TOL && hi - lo < 1e-9 * hi) break;
  }
  let fuel = 0.5 * (lo + hi);

  const ch4MinH = st.ch4Min * pfcLpm;
  const hLimited = fuel < ch4MinH;
  if (hLimited) {
    fuel = ch4MinH;
    notes.push('온도보다 HF 를 만들 H 공급이 연료량을 정했어요 — 혼합 온도가 목표보다 높게 나와요.');
  }
  const at = mixTempK(fuel, { ...inp, tIn }, pfcLpm);

  // 배기 조성 — 원자 수지(근사 없이): CH4 → CO2 + H2O, PFC → CO2 + HF + N2 + SO2, 남는 O2, 산화제의 N2.
  const o2Need = o2PerFuel() * fuel + st.o2Delta * pfcLpm;
  const hf = st.hf * pfcLpm;
  const hTotal = 4 * fuel + gas.atoms.H * pfcLpm;
  const h2o = Math.max(0, (hTotal - hf) / 2);
  const co2 = fuel + st.co2 * pfcLpm;
  const o2Left = at.o2 - o2Need;
  const oxN2 = inp.oxidizer === 'cda' ? at.ox * AIR_SIMPLE.n2 : 0; // AIR_SIMPLE 은 Ar·CO2 0
  const n2Out = inp.n2Lpm + oxN2 + st.n2 * pfcLpm;
  const so2 = st.so2 * pfcLpm;
  const wet = co2 + h2o + hf + o2Left + n2Out + so2;
  const dry = wet - h2o;

  const boundJ = pfcSensibleBound(gas.atoms, targetK) * pfcLpm; // J/mol × LPM → 같은 «LPM» 척도
  const fuelJ = LHV_CH4_KJ_MOL * 1000 * fuel;
  const sensibleBoundPct = fuelJ > 0 ? (boundJ / fuelJ) * 100 : NaN;

  return {
    ok: true, gas,
    pfcLpm, pfcSccm: pfcLpm * 1000, pfcGPerH: lpmToGPerH(pfcLpm, M),
    ch4Lpm: fuel, ch4MinH, hLimited,
    oxLpm: at.ox, o2SupplyLpm: at.o2, o2NeedLpm: o2Need,
    kW: firingKW(fuel),
    mixC: at.K - 273.15,
    hfLpm: hf, hfGPerH: lpmToGPerH(hf, M_HF), hfKgDay: lpmToGPerH(hf, M_HF) * 24 / 1000,
    exhaustLpm: wet,
    o2DryPct: dry > 0 ? (o2Left / dry) * 100 : NaN,
    sensibleBoundPct,
    notes,
  };
}

/** 화면 아래 «가정과 한계» — 페이지가 그대로 싣는다. */
export const PFC_NOTES: readonly string[] = [
  '해리·반응 속도·체류 시간을 넣지 않은 에너지 수지 «하한값»이에요. 이 온도에 닿는다고 DRE 가 보장되지 않아요.',
  '단열(열손실 0) 가정이에요. 실제 버너는 벽·세정수로 열을 잃어서 필요한 연료가 이보다 많아요.',
  '실제 DRE 는 체류 시간·혼합·장비 구조에 따라 달라요. 목표 온도와 연료량은 제조사 사양과 실측으로 확인하세요.',
  'PFC 는 에너지 수지에서 N2 처럼 봤어요(현열 = N2, 분해 반응열 0). CF4 가수분해는 약 −70 kJ/mol 발열(L28)이라 반응열을 빼면 연료를 조금 넉넉히 잡는 쪽이고, 현열을 N2 로 본 쪽은 모자라게 잡는 쪽이에요 — 그 상한을 표 아래에 % 로 보여요.',
  '생성물은 C→CO2, F→HF, N→N2, S→SO2 로 단순화했어요(SF6 은 실제로 SO3·SO2F2 등도 생길 수 있어요). H 가 모자라면 F2·COF2 가 남을 수 있어요.',
  '유량은 모두 0 °C·1 atm(Nm³) 기준 LPM 이고, sccm 도 같은 기준이에요. MFC 의 표준 온도가 다르면 먼저 환산하세요.',
];
