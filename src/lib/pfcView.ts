// PFC 처리 계산기 — 입력 저장·표 행 만들기(화면 없음). 계산은 engine/pfc 한 곳, 화면은 pages/PfcPage.tsx.
// localStorage 열쇠는 진도(chemlab.v1)와 따로 둔다 — 이 칸이 깨져도 학습 기록은 그대로다.
import { isPfcId, pfcOf, pfcRequirement, type Oxidizer, type PfcId, type PfcResult } from '../engine';

export const PFC_KEY = 'chemlab.pfc.v1';

/** 표에 늘 보이는 N2 유량 [LPM] — 스크러버 한 입구의 흔한 범위를 넉넉히 덮는다. */
export const N2_PRESETS: readonly number[] = [50, 100, 150, 200, 300, 400, 500];

export interface PfcPrefs {
  gas: PfcId;
  ppm: number;
  targetC: number;
  oxidizer: Oxidizer;
  lambda: number;
  /** 표 아래 «내 유량» 한 줄 */
  customN2: number;
}

export const DEFAULT_PFC: PfcPrefs = {
  gas: 'CF4', ppm: 10000, targetC: pfcOf('CF4').defaultTargetC, oxidizer: 'cda', lambda: 1.2, customN2: 120,
};

/** 저장본을 믿지 않는다 — 칸마다 따로 검사하고, 못 쓰는 칸만 기본값으로. */
export function sanitizePfc(raw: unknown): PfcPrefs {
  const out: PfcPrefs = { ...DEFAULT_PFC };
  if (!raw || typeof raw !== 'object') return out;
  const o = raw as Record<string, unknown>;
  const num = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
  if (isPfcId(o.gas)) { out.gas = o.gas; out.targetC = pfcOf(o.gas).defaultTargetC; }
  if (num(o.ppm, 0, 100000) && (o.ppm as number) > 0) out.ppm = o.ppm as number;
  if (num(o.targetC, 200, 2500)) out.targetC = o.targetC as number;
  if (o.oxidizer === 'cda' || o.oxidizer === 'o2') out.oxidizer = o.oxidizer;
  if (num(o.lambda, 1, 10)) out.lambda = o.lambda as number;
  if (num(o.customN2, 0, 100000) && (o.customN2 as number) > 0) out.customN2 = o.customN2 as number;
  return out;
}

export function loadPfc(): PfcPrefs {
  try {
    const s = globalThis.localStorage?.getItem(PFC_KEY);
    return sanitizePfc(s ? JSON.parse(s) : null);
  } catch {
    return { ...DEFAULT_PFC };
  }
}

export function savePfc(v: PfcPrefs): void {
  try { globalThis.localStorage?.setItem(PFC_KEY, JSON.stringify(v)); } catch { /* 저장 못 해도 화면은 계속 */ }
}

/** 칸 글 → 숫자. 빈칸·글자는 NaN(엔진이 «넣어 주세요»로 답한다). 천 단위 쉼표 허용. */
export function parseNum(s: string): number {
  const t = s.replace(/,/g, '').trim();
  return t === '' ? NaN : Number(t);
}

export interface PfcRow { n2: number; r: PfcResult }

export function pfcRows(p: Omit<PfcPrefs, 'customN2'>, flows: readonly number[]): PfcRow[] {
  return flows.map((n2) => ({ n2, r: pfcRequirement({ gas: p.gas, n2Lpm: n2, ppm: p.ppm, targetC: p.targetC, oxidizer: p.oxidizer, lambda: p.lambda }) }));
}

/** 숫자 표시 — 크기에 따라 자릿수를 줄여 좁은 칸에 들어가게. */
export function fmtAuto(v: number): string {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  const d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3;
  return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}
