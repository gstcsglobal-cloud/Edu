// 배기 농도 변환기 — 계산만(화면 없음). 화면은 components/Converter.tsx, 검사는 convert.test.ts.
//
// 순서가 핵심이다: (mg → ppm) → wet → dry → O2 보정 → mg/Nm³ → 절대량.
// - 규제값(mg/Nm³)은 «건가스·0 °C·1 atm·표준산소» 기준이라 이 순서로 바꿔야 같은 잣대가 된다.
// - 절대량(g/h)은 «실제로 나간 양»이라 O2 보정 전 농도 × 실제 유량으로 센다(보정은 비교용 잣대일 뿐).
// 몰부피·wet/dry·O2 보정식은 engine 한 곳(units.ts)을 그대로 쓴다 — 사본을 만들지 않는다.
import {
  MOLAR_MASS, REF_NORMAL, REF_20C, REF_25C, O2_AIR_PCT, O2_AIR_PCT_KR,
  ppmToMgNm3, mgNm3ToPpm, wetToDry, dryToWet, o2Correct,
} from '../engine';

export type GasId = 'CO' | 'NO' | 'NO2' | 'SO2' | 'CH4' | 'CO2' | 'O2';

/** 몰질량 [g/mol]. CO·NO·NO2·SO2·CH4 는 engine MOLAR_MASS 그대로.
 *  CO2·O2 는 IUPAC 2021 표준 원자량(C 12.011, O 15.999)으로 계산: CO2 = 12.011 + 2×15.999 = 44.009, O2 = 31.998. */
export const GASES: readonly { id: GasId; label: string; M: number }[] = [
  { id: 'CO', label: 'CO 일산화탄소', M: MOLAR_MASS.CO },
  { id: 'NO', label: 'NO 일산화질소', M: MOLAR_MASS.NO },
  { id: 'NO2', label: 'NO2 이산화질소', M: MOLAR_MASS.NO2 },
  { id: 'SO2', label: 'SO2 이산화황', M: MOLAR_MASS.SO2 },
  { id: 'CH4', label: 'CH4 메탄', M: MOLAR_MASS.CH4 },
  { id: 'CO2', label: 'CO2 이산화탄소', M: 44.009 },
  { id: 'O2', label: 'O2 산소', M: 31.998 },
];

export function gasOf(id: GasId) {
  return GASES.find((g) => g.id === id) ?? GASES[0];
}

/** mg/m³ 의 «m³» 가 어느 온도의 부피인가(압력은 모두 101.325 kPa). 규제 mg/Nm³ 는 0 °C. */
export type RefT = 0 | 20 | 25;
export const REF_TS: readonly RefT[] = [0, 20, 25];
export const REF_VM: Record<RefT, number> = { 0: REF_NORMAL.vm, 20: REF_20C.vm, 25: REF_25C.vm };
export const REF_LABEL: Record<RefT, string> = { 0: '0 °C (Nm³, 규제 기준)', 20: '20 °C', 25: '25 °C' };
export function mgUnit(t: RefT): string { return t === 0 ? 'mg/Nm³' : `mg/m³ @${t} °C`; }

/** 공기 중 O2 %: 21 = 한국 대기환경보전법(기본) · 20.9 = 미국 EPA Method 19. */
export type AirPct = typeof O2_AIR_PCT_KR | typeof O2_AIR_PCT;
export const AIR_CHOICES: readonly { v: AirPct; label: string }[] = [
  { v: O2_AIR_PCT_KR, label: '21 % (한국 대기환경보전법)' },
  { v: O2_AIR_PCT, label: '20.9 % (US EPA)' },
];

/** 측정 O2 가 이 값 이상이면 보정 계수가 급격히 커진다(공기 21 % 에 가까워 분모가 0 으로 간다). */
export const O2_HIGH_WARN = 19;

export type Basis = 'wet' | 'dry';
export type FlowUnit = 'Nm3h' | 'LPM';

export interface ConvertInput {
  gas: GasId;
  value: number;
  unit: 'ppm' | 'mg';
  /** unit='mg' 일 때 입력한 mg/m³ 의 기준 온도 · 결과에 함께 보일 기준 온도 */
  refT: RefT;
  basis: Basis;
  /** 습가스 중 수분 vol% (0 이상 100 미만) */
  h2oPct: number;
  o2On: boolean;
  /** 측정 O2 vol% (건가스) */
  o2Meas: number;
  /** 표준산소 vol% (시설마다 법정값이 다르다 — 예: 가스 연소 4 %, 소각 12 %) */
  o2Ref: number;
  air: AirPct;
  flowOn: boolean;
  flow: number;
  flowUnit: FlowUnit;
  /** 유량이 wet 인지 dry 인지 — 농도의 basis 와 따로 받아서 안에서 맞춘다 */
  flowBasis: Basis;
}

export type O2Status = 'off' | 'ok' | 'high' | 'invalid';

export interface ConvertResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
  M: number;
  ppmWet: number;
  ppmDry: number;
  /** 건가스 mg/Nm³ (0 °C) */
  mgDry: number;
  /** 건가스 mg/m³ @refT (refT=0 이면 mgDry 와 같다) */
  mgDryRefT: number;
  o2Status: O2Status;
  /** (A − O2ref)/(A − O2meas) */
  o2Factor: number;
  ppmDryO2: number;
  mgDryO2: number;
  flowDryNm3h: number;
  flowWetNm3h: number;
  gPerH: number;
  kgPerDay: number;
  /** «계산 과정» 줄 — InlineText(**굵게**) 형식 */
  steps: string[];
}

const NaNs = { ppmWet: NaN, ppmDry: NaN, mgDry: NaN, mgDryRefT: NaN, o2Factor: NaN, ppmDryO2: NaN, mgDryO2: NaN, flowDryNm3h: NaN, flowWetNm3h: NaN, gPerH: NaN, kgPerDay: NaN };

/** 화면용 숫자 — 유효숫자 감각: 큰 수는 쉼표, 작은 수는 소수 자리 늘림. */
export function fmtN(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  const d = a !== 0 && a < 1 ? Math.max(digits, 3) : digits;
  return v.toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
}

/** LPM(0 °C 기준) ↔ Nm³/h */
export function toNm3h(v: number, unit: FlowUnit): number { return unit === 'LPM' ? (v * 60) / 1000 : v; }

/** 절대량 [g/h] = ppm × 10⁻⁶ × Q[Nm³/h] × 1000 L/m³ ÷ 22.414 L/mol × M — 농도와 유량은 같은 basis(둘 다 dry 또는 둘 다 wet). */
export function gramsPerHour(ppm: number, flowNm3h: number, M: number): number {
  return (ppm * 1e-6 * flowNm3h * 1000 / REF_NORMAL.vm) * M;
}

export function convert(inp: ConvertInput): ConvertResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const g = gasOf(inp.gas);
  const M = g.M;
  const vmT = REF_VM[inp.refT];
  const steps: string[] = [];
  const fail = (o2Status: O2Status = 'off'): ConvertResult => ({ ok: false, errors, warnings, M, ...NaNs, o2Status, steps });

  if (!(Number.isFinite(inp.value) && inp.value >= 0)) errors.push('농도는 0 이상의 숫자여야 해요.');
  if (!(Number.isFinite(inp.h2oPct) && inp.h2oPct >= 0 && inp.h2oPct < 100)) errors.push('수분은 0 이상 100 % 미만이어야 해요.');
  if (errors.length) return fail();
  const h = inp.h2oPct / 100;
  if (inp.h2oPct > 40) warnings.push(`수분 ${inp.h2oPct} % 는 연소 배기로는 매우 높아요(메탄-공기 양론 배기도 약 19 %). 입력을 확인하세요.`);

  // 1) 입력 해석 — mg/m³ 이면 같은 basis 의 ppm 으로 먼저 바꾼다(몰부피는 그 mg/m³ 의 기준 온도).
  let ppmIn = inp.value;
  if (inp.unit === 'mg') {
    ppmIn = mgNm3ToPpm(inp.value, M, vmT);
    steps.push(`**① 단위 → ppm**: ${fmtN(inp.value, 2)} ${mgUnit(inp.refT)} (${inp.basis}) × ${vmT} L/mol ÷ ${M} g/mol = **${fmtN(ppmIn, 2)} ppm ${inp.basis}**`);
  } else {
    steps.push(`**① 입력**: ${fmtN(ppmIn, 2)} ppm (${inp.basis === 'wet' ? '습가스 wet' : '건가스 dry'})`);
  }

  // 2) wet → dry (분석기·규제값은 건가스 기준)
  const ppmWet = inp.basis === 'wet' ? ppmIn : dryToWet(ppmIn, h);
  const ppmDry = inp.basis === 'dry' ? ppmIn : wetToDry(ppmIn, h);
  steps.push(inp.basis === 'wet'
    ? `**② wet → dry**: ${fmtN(ppmWet, 2)} ÷ (1 − ${fmtN(h, 3)}) = **${fmtN(ppmDry, 2)} ppm dry** — 물을 빼면 남은 가스가 줄어 농도는 올라간다`
    : `**② dry → wet**(참고): ${fmtN(ppmDry, 2)} × (1 − ${fmtN(h, 3)}) = ${fmtN(ppmWet, 2)} ppm wet — 이후 계산은 dry 로`);

  // 3) 표준산소 보정 (건가스 O2 로)
  let o2Status: O2Status = 'off';
  let o2Factor = NaN, ppmDryO2 = NaN, mgDryO2 = NaN;
  if (inp.o2On) {
    const A = inp.air;
    if (!Number.isFinite(inp.o2Meas) || !Number.isFinite(inp.o2Ref) || inp.o2Meas < 0 || inp.o2Ref < 0) {
      o2Status = 'invalid';
      warnings.push('O2 값을 0 이상의 숫자로 넣어 주세요.');
    } else if (inp.o2Meas >= A || inp.o2Ref >= A) {
      o2Status = 'invalid';
      warnings.push(`측정·기준 O2 가 공기 값(${A} %) 이상이면 보정식 (${A} − O2ref)/(${A} − O2meas) 의 분모가 0 이하가 되어 쓸 수 없어요. 대기 그대로이거나 측정 오류입니다.`);
    } else {
      o2Factor = (A - inp.o2Ref) / (A - inp.o2Meas);
      ppmDryO2 = o2Correct(ppmDry, inp.o2Meas, inp.o2Ref, A);
      o2Status = inp.o2Meas >= O2_HIGH_WARN ? 'high' : 'ok';
      if (o2Status === 'high') warnings.push(`측정 O2 ${inp.o2Meas} % 는 공기(${A} %)에 가까워 보정 계수(×${fmtN(o2Factor, 2)})가 폭발적으로 커져요. O2 0.1 % 오차가 결과를 크게 흔듭니다 — 보정값을 믿기 전에 희석·누설을 먼저 확인하세요.`);
      steps.push(`**③ O2 보정**: × (${A} − ${inp.o2Ref}) ÷ (${A} − ${inp.o2Meas}) = × ${fmtN(o2Factor, 4)} → **${fmtN(ppmDryO2, 2)} ppm dry @${inp.o2Ref} % O2**`);
    }
    if (o2Status === 'invalid') steps.push('**③ O2 보정**: 계산할 수 없음(아래 경고)');
    if (inp.gas === 'O2') warnings.push('O2 자체 농도에는 표준산소 보정을 하지 않아요 — 보정은 오염물질(CO·NOx·SO2 등)에만 씁니다.');
  } else {
    steps.push('**③ O2 보정**: 끔(실측 O2 기준 그대로)');
  }

  // 4) mg/Nm³ (0 °C 규제 기준) — 필요하면 다른 기준 온도도
  const mgDry = ppmToMgNm3(ppmDry, M);
  const mgDryRefT = ppmToMgNm3(ppmDry, M, vmT);
  if (Number.isFinite(ppmDryO2)) mgDryO2 = ppmToMgNm3(ppmDryO2, M);
  steps.push(`**④ ppm → mg/Nm³**: ${fmtN(ppmDry, 2)} × ${M} ÷ ${REF_NORMAL.vm} = **${fmtN(mgDry, 2)} mg/Nm³ dry**`
    + (Number.isFinite(mgDryO2) ? ` · O2 보정 후 **${fmtN(mgDryO2, 2)} mg/Nm³ @${inp.o2Ref} % O2**` : '')
    + (inp.refT !== 0 ? ` · 참고 ${inp.refT} °C 기준이면 ÷ ${vmT} → ${fmtN(mgDryRefT, 2)} ${mgUnit(inp.refT)}` : ''));

  // 5) 절대량 — 보정 전 농도 × 같은 basis 의 실제 유량
  let flowDryNm3h = NaN, flowWetNm3h = NaN, gPerH = NaN, kgPerDay = NaN;
  if (inp.flowOn) {
    if (!(Number.isFinite(inp.flow) && inp.flow >= 0)) {
      warnings.push('배기 유량은 0 이상의 숫자여야 해요.');
    } else {
      const q = toNm3h(inp.flow, inp.flowUnit);
      flowDryNm3h = inp.flowBasis === 'dry' ? q : q * (1 - h);
      flowWetNm3h = inp.flowBasis === 'wet' ? q : (h < 1 ? q / (1 - h) : NaN);
      gPerH = gramsPerHour(ppmDry, flowDryNm3h, M);
      kgPerDay = (gPerH * 24) / 1000;
      const qTxt = inp.flowUnit === 'LPM' ? `${fmtN(inp.flow, 1)} LPM × 60 ÷ 1000 = ${fmtN(q, 3)} Nm³/h` : `${fmtN(q, 2)} Nm³/h`;
      steps.push(`**⑤ 절대량**: 유량 ${qTxt} (${inp.flowBasis})`
        + (inp.flowBasis === 'wet' ? ` → dry ${fmtN(flowDryNm3h, 3)} Nm³/h` : '')
        + ` · ${fmtN(ppmDry, 2)} ppm dry × 10⁻⁶ × ${fmtN(flowDryNm3h, 3)} Nm³/h × 1000 ÷ ${REF_NORMAL.vm} × ${M} = **${fmtN(gPerH, 2)} g/h** = ${fmtN(kgPerDay, 3)} kg/day`
        + ' — O2 보정 전 실측 농도로 센다');
    }
  }

  return { ok: true, errors, warnings, M, ppmWet, ppmDry, mgDry, mgDryRefT, o2Status, o2Factor, ppmDryO2, mgDryO2, flowDryNm3h, flowWetNm3h, gPerH, kgPerDay, steps };
}

export const DEFAULT_CONVERT: ConvertInput = {
  gas: 'CO', value: 100, unit: 'ppm', refT: 0, basis: 'dry', h2oPct: 18,
  o2On: true, o2Meas: 15, o2Ref: 4, air: O2_AIR_PCT_KR,
  flowOn: true, flow: 100, flowUnit: 'Nm3h', flowBasis: 'dry',
};

// ── 입력 기억 — 진도 저장(chemlab.v1)과 열쇠를 나눈다. 깨진 값·사생활 모드에서도 던지지 않는다.
export const CONVERT_KEY = 'chemlab.convert.v1';

export function sanitizeConvert(raw: unknown): ConvertInput {
  const out: ConvertInput = { ...DEFAULT_CONVERT };
  if (!raw || typeof raw !== 'object') return out;
  const o = raw as Record<string, unknown>;
  const num = (k: keyof ConvertInput, min = 0, max = Infinity) => {
    const v = o[k];
    if (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max) (out as unknown as Record<string, unknown>)[k] = v;
  };
  if (GASES.some((g) => g.id === o.gas)) out.gas = o.gas as GasId;
  if (o.unit === 'ppm' || o.unit === 'mg') out.unit = o.unit;
  if (o.refT === 0 || o.refT === 20 || o.refT === 25) out.refT = o.refT;
  if (o.basis === 'wet' || o.basis === 'dry') out.basis = o.basis;
  if (o.flowBasis === 'wet' || o.flowBasis === 'dry') out.flowBasis = o.flowBasis;
  if (o.flowUnit === 'Nm3h' || o.flowUnit === 'LPM') out.flowUnit = o.flowUnit;
  if (o.air === O2_AIR_PCT || o.air === O2_AIR_PCT_KR) out.air = o.air;
  if (typeof o.o2On === 'boolean') out.o2On = o.o2On;
  if (typeof o.flowOn === 'boolean') out.flowOn = o.flowOn;
  num('value'); num('h2oPct', 0, 99.9); num('o2Meas', 0, 100); num('o2Ref', 0, 100); num('flow');
  return out;
}

export function loadConvert(): ConvertInput {
  try {
    const s = globalThis.localStorage?.getItem(CONVERT_KEY);
    return sanitizeConvert(s ? JSON.parse(s) : null);
  } catch {
    return { ...DEFAULT_CONVERT };
  }
}

export function saveConvert(v: ConvertInput): void {
  try { globalThis.localStorage?.setItem(CONVERT_KEY, JSON.stringify(v)); } catch { /* 저장 못 해도 화면은 계속 */ }
}
