// 연소 계산기 화면용 순수 도우미 — 숫자 꾸미기·판정 글·계산 과정 줄. 계산 자체는 engine/combustion() 만 한다.
import { AIR_SIMPLE, DISSOCIATION_NOTE, LHV_CH4_KJ_MOL, REF_NORMAL, o2PerFuel, type CombustionResult } from '../engine';
import type { CalcInputs } from './storage';

export const OUT_OF_RANGE = '계산 범위 밖';

/** NaN·무한은 숫자처럼 보이게 하지 않는다. */
export function fmt(n: number, digits = 1): string {
  if (!Number.isFinite(n)) return OUT_OF_RANGE;
  return n.toLocaleString('ko-KR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export type VerdictTone = 'rich' | 'stoich' | 'lean' | 'none';
export interface Verdict { tone: VerdictTone; text: string }

/** λ 판정. ±1 % 안은 «이론(양론)». */
export function verdict(lambda: number): Verdict {
  if (!Number.isFinite(lambda)) return { tone: 'none', text: '연료가 없어요 — 불꽃 없음' };
  if (Math.abs(lambda - 1) <= 0.01) return { tone: 'stoich', text: '이론 공기비 — 산소가 딱 맞아요' };
  if (lambda < 1) return { tone: 'rich', text: '연료 과잉(농후) — 산소가 모자라요' };
  return { tone: 'lean', text: '공기 과잉(희박) — 산소가 남아요' };
}

/** λ·φ 표시: 연료 0 이면 λ=∞, φ=0. */
export function fmtLambda(l: number): string {
  if (l === Infinity) return '∞';
  return fmt(l, 3);
}

/** 화면 아래 «참고» 목록 — 해리 경고는 따로 늘 보이므로 겹치지 않게 뺀다. */
export function extraNotes(r: CombustionResult): string[] {
  return r.notes.filter((n) => n !== DISSOCIATION_NOTE);
}

const n = (v: number, d = 2) => (Number.isFinite(v) ? Number(v.toFixed(d)).toLocaleString('ko-KR', { maximumFractionDigits: d }) : '?');

/** «계산 과정 보기» 줄 — 엔진과 같은 상수(O2 2배, 공기 O2 21 %, LHV, 22.414 L/mol)를 그대로 쓴다. */
export function stoichLines(inp: CalcInputs, r: CombustionResult): string[] {
  const fo = AIR_SIMPLE.o2, fn = AIR_SIMPLE.n2;
  const airO2 = inp.cda * fo;
  const o2Tot = inp.o2 + airO2;
  const lines = [
    `반응식: CH4 + 2 O2 → CO2 + 2 H2O (부피비 = 분자 수 비)`,
    `필요 O2 = ${o2PerFuel()} × CH4 = ${o2PerFuel()} × ${n(inp.fuel)} = ${n(r.o2Required)} LPM`,
    `CDA 속 O2 = CDA × ${fo} = ${n(inp.cda)} × ${fo} = ${n(airO2)} LPM (공기 O2 ${fo * 100} %)`,
    `공급 O2 = 순산소 + CDA 속 O2 = ${n(inp.o2)} + ${n(airO2)} = ${n(o2Tot)} LPM`,
    `λ = 공급 O2 ÷ 필요 O2 = ${n(o2Tot)} ÷ ${n(r.o2Required)} = ${fmtLambda(r.lambda)}`,
    `φ = 1 ÷ λ = ${r.lambda === Infinity ? '0' : fmt(r.phi, 3)}`,
    `화력 = CH4 ${n(inp.fuel)} LPM ÷ 60 ÷ ${REF_NORMAL.vm} L/mol × ${n(LHV_CH4_KJ_MOL, 1)} kJ/mol(LHV) = ${fmt(r.kW, 2)} kW`,
  ];
  if (r.lambda >= 1 && inp.fuel > 0) {
    const left = o2Tot - r.o2Required;
    const n2 = inp.n2 + inp.cda * fn;
    lines.push(
      `배기(습) = CO2 ${n(inp.fuel)} + H2O ${n(2 * inp.fuel)} + 남은 O2 ${n(left)} + N2 ${n(n2)} = ${fmt(r.exhaustLpm, 1)} LPM`,
      `배기(건) = 습배기 − H2O = ${fmt(r.exhaustDryLpm, 1)} LPM`,
      `배기 O2(건) = 남은 O2 ÷ 건배기 = ${n(left)} ÷ ${fmt(r.exhaustDryLpm, 1)} = ${fmt(r.o2DryPct, 2)} %`,
    );
  } else if (inp.fuel > 0) {
    lines.push('λ<1: 산소가 모자라 CO 가 남는 농후 근사로 배기를 셉니다(평형 계산 아님).');
  }
  lines.push('화염 온도 = 반응물 엔탈피(25 °C) = 생성물 엔탈피(T) 가 되는 T (NASA 다항식, 해리 무시)');
  return lines;
}

export interface Preset { label: string; inputs: CalcInputs }
export const PRESETS: Preset[] = [
  { label: '메탄-공기 이론비', inputs: { fuel: 10, o2: 0, cda: 95.24, n2: 0 } },
  { label: '순산소 이론비', inputs: { fuel: 10, o2: 20, cda: 0, n2: 0 } },
  { label: 'N2 희석 예', inputs: { fuel: 10, o2: 0, cda: 95.24, n2: 200 } },
];

/** 입력 칸 글 → 숫자. 비었거나 이상하면 0, 음수는 0. */
export function parseLpm(s: string): number {
  const v = Number(s.replace(/,/g, '').trim());
  return Number.isFinite(v) && v > 0 ? v : 0;
}
