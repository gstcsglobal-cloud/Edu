// 4–20 mA 환산기 — 계산만(화면 없음). 화면은 index.tsx, 검사는 ma420.test.ts.
//
// 식은 IN03 그대로: 값 = (I − 4) ÷ 16 × (상한 − 하한) + 하한, 거꾸로 I = 4 + 16 × (값 − 하한) ÷ (상한 − 하한).
// 세 갈래를 한 줄로 잇는다:
//   전류 I ↔ 신호 비율 s = (I − 4) ÷ 16 ↔ (역동작이면 1 − s) ↔ (개평이면 √) ↔ 공정 비율 p ↔ 공학 값
//   원시값(PLC 칸)은 신호 비율 s 에 곧바로 비례한다(EL23: 0–4,000 ↔ 4–20 mA).
// NAMUR NE43(IN03 전문 카드): 측정 3.8–20.5 mA · 고장 ≤ 3.6 / ≥ 21 mA · 그 사이는 정하지 않은 틈.

export type InputKind = 'mA' | 'pct' | 'eng' | 'raw';

export interface Ma420Input {
  /** 무엇을 넣었나 */
  kind: InputKind;
  value: number;
  /** 범위 하한(LRV)·상한(URV) — 공학 단위. 개평이면 «유량» 범위 */
  lrv: number;
  urv: number;
  unit: string;
  /** 역동작: 4 mA = 상한, 20 mA = 하한 */
  reverse: boolean;
  /** 개평(제곱근) — 차압식 유량(IN07). 신호는 차압에 비례, 값은 유량 */
  sqrt: boolean;
  /** PLC 원시값 */
  rawOn: boolean;
  rawMin: number;
  rawMax: number;
}

export const DEFAULT_MA420: Ma420Input = {
  kind: 'mA', value: 12, lrv: 0, urv: 100, unit: 'kPa', reverse: false, sqrt: false, rawOn: false, rawMin: 0, rawMax: 4000,
};

export const RAW_PRESETS: readonly { min: number; max: number; label: string }[] = [
  { min: 0, max: 4000, label: '0–4,000' },
  { min: 0, max: 27648, label: '0–27,648' },
  { min: 0, max: 32000, label: '0–32,000' },
];

export type Zone = 'open' | 'failLow' | 'gapLow' | 'under' | 'normal' | 'over' | 'gapHigh' | 'failHigh';

/** NE43 판정. 경계: ≤ 3.6 고장, 3.6–3.8 틈, 3.8–4 범위 아래 측정, 4–20 정상, 20–20.5 범위 위 측정, 20.5–21 틈, ≥ 21 고장.
 *  1 mA 미만은 «거의 0 mA» — 선 끊김·전원부터(IN03 현장 카드). */
export function zoneOf(mA: number): Zone {
  if (mA < 1) return 'open';
  if (mA <= 3.6) return 'failLow';
  if (mA < 3.8) return 'gapLow';
  if (mA < 4) return 'under';
  if (mA <= 20) return 'normal';
  if (mA <= 20.5) return 'over';
  if (mA < 21) return 'gapHigh';
  return 'failHigh';
}

export const ZONE_TEXT: Record<Zone, { title: string; body: string }> = {
  open: { title: '거의 0 mA — 선 끊김 의심', body: '전송기는 0 mA 를 낼 수 없어요. 단선·단자 풀림·전원 차단부터 봐요(IN03).' },
  failLow: { title: '고장 신호 (≤ 3.6 mA)', body: 'NE43: 전송기가 자기 진단으로 고장을 알리는 값이에요. 값으로 쓰지 말고 전송기 진단부터.' },
  gapLow: { title: '정하지 않은 틈 (3.6–3.8 mA)', body: 'NE43 은 이 구간을 값도 고장도 아닌 틈으로 비워 둬요. 받는 쪽 설정을 확인해요.' },
  under: { title: '범위 아래 (3.8–4 mA)', body: '측정 신호예요 — 실제 값이 하한보다 조금 낮아요(NE43 은 3.8 mA 까지 값으로 봐요).' },
  normal: { title: '정상 범위 (4–20 mA)', body: '0–100 % 안의 측정값이에요.' },
  over: { title: '범위 위 (20–20.5 mA)', body: '측정 신호예요 — 실제 값이 상한보다 조금 높아요(NE43 은 20.5 mA 까지 값으로 봐요).' },
  gapHigh: { title: '정하지 않은 틈 (20.5–21 mA)', body: 'NE43 은 이 구간을 값도 고장도 아닌 틈으로 비워 둬요.' },
  failHigh: { title: '고장 신호 (≥ 21 mA)', body: 'NE43: 위쪽 고장 신호예요. 루프 부하가 크면 21 mA 자체가 안 나올 수도 있어요(IN03).' },
};

export interface Ma420Result {
  ok: boolean;
  errors: string[];
  warnings: string[];
  mA: number;
  /** 신호 비율(0–1, 4–20 mA 위치). 개평이면 «차압» 비율 */
  sig: number;
  /** 공정 비율(0–1, 범위 위치). 개평이면 «유량» 비율 */
  proc: number;
  value: number;
  raw: number;
  zone: Zone;
  /** 식 한 줄(일반식) */
  formula: string;
  /** 숫자를 넣은 계산 과정 */
  steps: string[];
  /** 원시값 한 칸 = ? mA · ? 단위(선형일 때만) */
  perCount?: { mA: number; eng?: number };
}

const fail = (errors: string[]): Ma420Result => ({
  ok: false, errors, warnings: [], mA: NaN, sig: NaN, proc: NaN, value: NaN, raw: NaN, zone: 'normal', formula: '', steps: [],
});

/** 표기: 유효 자리 정리 + 쉼표. 음수는 «−». */
export function f(v: number, maxFrac = 3): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(maxFrac));
  const s = Math.abs(r).toLocaleString('ko-KR', { maximumFractionDigits: maxFrac });
  return r < 0 ? `−${s}` : s;
}
/** 식 안에 넣을 때 음수는 괄호 */
const fp = (v: number, d = 3) => (v < 0 ? `(${f(v, d)})` : f(v, d));
const pct = (x: number, d = 2) => `${f(x * 100, d)} %`;

export function compute(inp: Ma420Input): Ma420Result {
  const errors: string[] = [];
  const { lrv, urv, value: v } = inp;
  if (!Number.isFinite(v)) errors.push('값을 숫자로 넣어 주세요.');
  if (!Number.isFinite(lrv) || !Number.isFinite(urv)) errors.push('범위 하한·상한을 숫자로 넣어 주세요.');
  else if (lrv === urv) errors.push('하한과 상한이 같아요 — 범위(스팬)가 0 이면 환산할 수 없어요.');
  if (inp.rawOn || inp.kind === 'raw') {
    if (!Number.isFinite(inp.rawMin) || !Number.isFinite(inp.rawMax) || inp.rawMin === inp.rawMax) errors.push('원시값 범위(4 mA 칸 ↔ 20 mA 칸)를 다르게 넣어 주세요.');
  }
  if (errors.length) return fail(errors);

  const span = urv - lrv;
  const u = inp.unit.trim();
  const U = u ? ` ${u}` : '';
  const rawSpan = inp.rawMax - inp.rawMin;
  const warnings: string[] = [];
  const steps: string[] = [];

  // 공정 비율 p → 선형 신호 비율 → 신호 비율 s (그리고 거꾸로)
  const pToS = (p: number) => { const lin = inp.sqrt ? p * p : p; return inp.reverse ? 1 - lin : lin; };
  const sToP = (s: number): number => {
    const lin = inp.reverse ? 1 - s : s;
    if (!inp.sqrt) return lin;
    return lin <= 0 ? 0 : Math.sqrt(lin);
  };

  let s: number;
  let p: number;
  switch (inp.kind) {
    case 'mA': {
      s = (v - 4) / 16;
      steps.push(`신호 위치 = (I − 4) ÷ 16 = (${f(v)} − 4) ÷ 16 = ${f(v - 4)} ÷ 16 = **${pct(s)}**`);
      p = sToP(s);
      break;
    }
    case 'raw': {
      s = (v - inp.rawMin) / rawSpan;
      steps.push(`신호 위치 = (원시값 − ${f(inp.rawMin, 0)}) ÷ ${f(rawSpan, 0)} = (${f(v, 1)} − ${f(inp.rawMin, 0)}) ÷ ${f(rawSpan, 0)} = **${pct(s)}**`);
      p = sToP(s);
      break;
    }
    case 'pct': {
      p = v / 100;
      s = pToS(p);
      break;
    }
    case 'eng': {
      p = (v - lrv) / span;
      steps.push(`범위 위치 = (값 − 하한) ÷ (상한 − 하한) = (${f(v)} − ${fp(lrv)}) ÷ (${f(urv)} − ${fp(lrv)}) = ${f(v - lrv)} ÷ ${f(span)} = **${pct(p)}**`);
      s = pToS(p);
      break;
    }
  }

  // 신호 ↔ 공정 사이의 갈림길(역동작·개평) 문장
  const fromSignal = inp.kind === 'mA' || inp.kind === 'raw';
  if (fromSignal) {
    const lin = inp.reverse ? 1 - s : s;
    if (inp.reverse) steps.push(`역동작(4 mA = 상한): 1 − ${pct(s)} = **${pct(lin)}**`);
    if (inp.sqrt) {
      if (lin < 0) { steps.push(`차압 ${pct(lin)} 는 0 아래 — 제곱근을 씌울 수 없어 유량 0 으로 봐요`); }
      else steps.push(`개평: 유량 = √(차압 ${pct(lin)}) = √${f(lin, 4)} = **${pct(p)}**`);
    }
    steps.push(`값 = 하한 + 위치 × (상한 − 하한) = ${f(lrv)} + ${f(p, 4)} × ${fp(span)} = **${f(lrv + p * span)}${U}**`);
  } else {
    const lin = inp.sqrt ? p * p : p;
    if (inp.kind === 'pct') steps.push(`범위 위치 = **${pct(p)}** → 값 = ${f(lrv)} + ${f(p, 4)} × ${fp(span)} = **${f(lrv + p * span)}${U}**`);
    if (inp.sqrt) {
      if (p < 0) warnings.push('개평에서 유량이 0 아래면 되돌릴 차압이 없어요 — 0 이상으로 넣어 주세요.');
      steps.push(`개평 되돌리기: 차압 = 유량² = ${f(p, 4)}² = **${pct(lin)}**`);
    }
    if (inp.reverse) steps.push(`역동작(4 mA = 상한): 신호 = 1 − ${pct(lin)} = **${pct(s)}**`);
    steps.push(`I = 4 + 16 × 신호 위치 = 4 + 16 × ${f(s, 4)} = **${f(4 + 16 * s)} mA**`);
  }

  const mA = 4 + 16 * s;
  const value = lrv + p * span;
  const raw = inp.rawMin + s * rawSpan;
  if (inp.rawOn && inp.kind !== 'raw') steps.push(`원시값 = ${f(inp.rawMin, 0)} + 신호 위치 × ${f(rawSpan, 0)} = ${f(inp.rawMin, 0)} + ${f(s, 4)} × ${f(rawSpan, 0)} = **${f(raw, 1)}**`);
  if (inp.kind === 'raw') steps.push(`전류 = 4 + 16 × ${f(s, 4)} = **${f(mA)} mA**`);

  const formula = inp.sqrt
    ? `값 = 하한 + √(${inp.reverse ? '1 − ' : ''}(I − 4) ÷ 16) × (상한 − 하한)`
    : inp.reverse
      ? '값 = 상한 − (I − 4) ÷ 16 × (상한 − 하한)'
      : '값 = (I − 4) ÷ 16 × (상한 − 하한) + 하한';

  if (inp.kind === 'pct' && (v < -25 || v > 125)) warnings.push('범위를 크게 벗어난 % 예요 — 전송기가 낼 수 없는 전류일 수 있어요.');
  if (inp.sqrt && fromSignal && (inp.reverse ? 1 - s : s) > 0 && p < 0.1) {
    warnings.push('유량 10 % 아래 — 개평은 낮은 유량에서 차압 오차가 크게 부풀어요(IN07 풀이 ②). 계기는 보통 «저유량 차단»을 둬요.');
  }

  const perCount = inp.rawOn || inp.kind === 'raw'
    ? { mA: 16 / Math.abs(rawSpan), eng: inp.sqrt ? undefined : Math.abs(span / rawSpan) }
    : undefined;

  return { ok: true, errors: [], warnings, mA, sig: s, proc: p, value, raw, zone: zoneOf(mA), formula, steps, perCount };
}

/** 빠른 표: 4·8·12·16·20 mA 가 이 설정에서 몇 % · 얼마인가 */
export function quickTable(inp: Ma420Input): { mA: number; pct: number; value: number }[] {
  return [4, 8, 12, 16, 20].map((mA) => {
    const r = compute({ ...inp, kind: 'mA', value: mA });
    return { mA, pct: r.proc * 100, value: r.value };
  });
}

/** 레슨 예제 바로 넣기 */
export interface Ma420Preset { id: string; label: string; sub: string; inp: Ma420Input }
export const PRESETS: readonly Ma420Preset[] = [
  { id: 'in03', label: 'IN03 · 압력 12 mA', sub: '0–100 kPa → 50 kPa', inp: { ...DEFAULT_MA420 } },
  { id: 'in03duct', label: 'IN03 풀이 ① · 덕트 부압', sub: '−1,000–0 Pa · 13.6 mA', inp: { ...DEFAULT_MA420, value: 13.6, lrv: -1000, urv: 0, unit: 'Pa' } },
  { id: 'in07', label: 'IN07 · 차압 유량 √', sub: '12 mA → 유량 70.7 %', inp: { ...DEFAULT_MA420, value: 12, lrv: 0, urv: 100, unit: '%', sqrt: true } },
  { id: 'el23', label: 'EL23 · PLC 원시값', sub: '0–150 °C · 2,400 / 4,000', inp: { ...DEFAULT_MA420, kind: 'raw', value: 2400, lrv: 0, urv: 150, unit: '°C', rawOn: true, rawMin: 0, rawMax: 4000 } },
];
