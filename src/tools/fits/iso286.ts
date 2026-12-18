// ISO 286 끼워맞춤 계산 — 표 값(ISO 286-2 / KS B 0401, µm)을 그대로 담는다.
// 식(공차 단위 i, 기초 편차 식)은 표를 «검산»하는 데만 쓴다(iso286.test.ts). 표 값은 식을 정해진 규칙으로
// 반올림한 것이라 식만으로 계산하면 1 µm 씩 어긋나는 칸이 생긴다 — 그래서 계산은 언제나 표로 한다.

/** 지름 구간의 위 끝(mm) — «a 초과 b 이하». 첫 구간은 3 mm 이하. */
export const MAIN_UPPER = [3, 6, 10, 18, 30, 50, 80, 120, 180, 250, 315, 400, 500] as const;
/** r·s 축은 50 mm 위에서 구간을 더 잘게 나눈다. */
export const SUB_UPPER = [3, 6, 10, 18, 30, 50, 65, 80, 100, 120, 140, 160, 180, 200, 225, 250, 280, 315, 355, 400, 450, 500] as const;

export const IT_GRADES = [5, 6, 7, 8, 9] as const;
export type ITGrade = (typeof IT_GRADES)[number];

/** IT 기본 공차(µm), MAIN_UPPER 순서 */
export const IT_TABLE: Record<ITGrade, readonly number[]> = {
  5: [4, 5, 6, 8, 9, 11, 13, 15, 18, 20, 23, 25, 27],
  6: [6, 8, 9, 11, 13, 16, 19, 22, 25, 29, 32, 36, 40],
  7: [10, 12, 15, 18, 21, 25, 30, 35, 40, 46, 52, 57, 63],
  8: [14, 18, 22, 27, 33, 39, 46, 54, 63, 72, 81, 89, 97],
  9: [25, 30, 36, 43, 52, 62, 74, 87, 100, 115, 130, 140, 155],
};

/** 축 기초 편차(µm) — e·f·g 는 위 허용차 es, k·m·n·p 는 아래 허용차 ei. MAIN_UPPER 순서. */
export const SHAFT_FD_MAIN: Record<'e' | 'f' | 'g' | 'k' | 'm' | 'n' | 'p', readonly number[]> = {
  e: [-14, -20, -25, -32, -40, -50, -60, -72, -85, -100, -110, -125, -135],
  f: [-6, -10, -13, -16, -20, -25, -30, -36, -43, -50, -56, -62, -68],
  g: [-2, -4, -5, -6, -7, -9, -10, -12, -14, -15, -17, -18, -20],
  k: [0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4, 5], // IT4~IT7 일 때(k5·k6)
  m: [2, 4, 6, 7, 8, 9, 11, 13, 15, 17, 20, 21, 23],
  n: [4, 8, 10, 12, 15, 17, 20, 23, 27, 31, 34, 37, 40],
  p: [6, 12, 15, 18, 22, 26, 32, 37, 43, 50, 56, 62, 68],
};
/** r·s 아래 허용차 ei(µm), SUB_UPPER 순서 */
export const SHAFT_FD_SUB: Record<'r' | 's', readonly number[]> = {
  r: [10, 15, 19, 23, 28, 34, 41, 43, 51, 54, 63, 65, 68, 77, 80, 84, 94, 98, 108, 114, 126, 132],
  s: [14, 19, 23, 28, 35, 43, 53, 59, 71, 79, 92, 100, 108, 122, 130, 140, 158, 170, 190, 208, 232, 252],
};

export const HOLES = ['H6', 'H7', 'H8', 'H9', 'G6', 'G7', 'K6', 'K7', 'K8', 'M6', 'M7', 'N6', 'N7', 'N8', 'P6', 'P7'] as const;
export const SHAFTS = [
  'e7', 'e8', 'e9', 'f6', 'f7', 'f8', 'g5', 'g6', 'h5', 'h6', 'h7', 'h8', 'h9',
  'js6', 'js7', 'k5', 'k6', 'm5', 'm6', 'n6', 'p6', 'r6', 's6',
] as const;
export type HoleClass = (typeof HOLES)[number];
export type ShaftClass = (typeof SHAFTS)[number];

export const QUICK_PAIRS: readonly { hole: HoleClass; shaft: ShaftClass; use: string }[] = [
  { hole: 'H7', shaft: 'g6', use: '정밀 미끄럼' },
  { hole: 'H7', shaft: 'h6', use: '위치 맞춤' },
  { hole: 'H7', shaft: 'k6', use: '키와 함께' },
  { hole: 'H7', shaft: 'p6', use: '눌러 끼움' },
  { hole: 'H8', shaft: 'f7', use: '넉넉한 회전' },
];

export const MAX_SIZE = 500;

export interface Range { lo: number; hi: number; idx: number }

function findRange(size: number, uppers: readonly number[]): Range | undefined {
  if (!Number.isFinite(size) || size <= 0 || size > MAX_SIZE) return undefined;
  for (let i = 0; i < uppers.length; i++) {
    if (size <= uppers[i]) return { lo: i === 0 ? 0 : uppers[i - 1], hi: uppers[i], idx: i };
  }
  return undefined;
}
export const mainRange = (size: number) => findRange(size, MAIN_UPPER);
export const subRange = (size: number) => findRange(size, SUB_UPPER);

export const rangeLabel = (r: Range) => (r.lo === 0 ? `${r.hi} mm 이하` : `${r.lo} 초과 ~ ${r.hi} mm`);

export function itValue(grade: ITGrade, size: number): number | undefined {
  const r = mainRange(size);
  return r ? IT_TABLE[grade][r.idx] : undefined;
}

/** 공차대 하나 — 허용차는 µm, 한계는 mm */
export interface Zone {
  cls: string;
  kind: 'hole' | 'shaft';
  grade: ITGrade;
  it: number;         // µm
  upper: number;      // 위 허용차 µm (ES 또는 es)
  lower: number;      // 아래 허용차 µm (EI 또는 ei)
  max: number;        // mm
  min: number;        // mm
  rangeText: string;  // 표를 찾은 구간
  steps: string[];
}

const fmtUm = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : '0');
export const fmtDev = fmtUm;

function parseClass(cls: string): { letter: string; grade: ITGrade } {
  const m = /^([a-zA-Z]+)(\d+)$/.exec(cls);
  if (!m) throw new Error(`공차 기호를 읽지 못함: ${cls}`);
  const g = Number(m[2]);
  if (!(IT_GRADES as readonly number[]).includes(g)) throw new Error(`IT${g} 은 이 도구 범위 밖`);
  return { letter: m[1], grade: g as ITGrade };
}

const mm = (size: number, um: number) => Math.round((size * 1000 + um)) / 1000;

export function holeZone(cls: HoleClass, size: number): Zone | undefined {
  const r = mainRange(size);
  if (!r) return undefined;
  const { letter, grade } = parseClass(cls);
  const it = IT_TABLE[grade][r.idx];
  const steps: string[] = [`구멍 ${cls}: 지름 ${size} mm 는 «${rangeLabel(r)}» 구간 → IT${grade} = ${it} µm`];
  let EI: number; let ES: number;
  if (letter === 'H') {
    EI = 0;
    steps.push('H 구멍은 아래 허용차 EI = 0 (아래 한계 = 기준 치수)');
    ES = EI + it;
    steps.push(`위 허용차 ES = EI + IT = ${fmtUm(EI)} + ${it} = ${fmtUm(ES)} µm`);
  } else if (letter === 'G') {
    // G 구멍: EI = −es(g) — 같은 구간 g 축과 기준선을 사이에 두고 거울 대칭
    EI = -SHAFT_FD_MAIN.g[r.idx];
    steps.push(`G 구멍은 아래 허용차 EI = +${EI} µm (같은 구간 g 축 위 허용차 ${fmtUm(-EI)} 의 거울)`);
    ES = EI + it;
    steps.push(`위 허용차 ES = EI + IT = ${fmtUm(EI)} + ${it} = ${fmtUm(ES)} µm`);
  } else {
    // K·M·N(IT8 까지)·P(IT7 까지): ISO 286-1 «특별 규칙» ES = −ei(같은 글자 축) + Δ, Δ = ITn − IT(n−1).
    // 구멍을 축의 단순한 거울로 두면 «구멍 IT n + 축 IT n−1» 짝(H7/k6 같은 흔한 짝)에서 같은 틈새가 안 나와서
    // Δ 만큼 올려 맞춘다. 3 mm 이하는 Δ = 0(표).
    const low = letter.toLowerCase() as 'k' | 'm' | 'n' | 'p';
    const ei = SHAFT_FD_MAIN[low][r.idx];
    const delta = r.idx === 0 ? 0 : it - IT_TABLE[(grade - 1) as ITGrade][r.idx];
    ES = -ei + delta;
    if (letter === 'M' && grade === 6 && r.lo === 250) {
      // ISO 286-1 표 각주의 특례: M6 250 초과 315 이하는 ES = −9 µm(식으로는 −11).
      steps.push(`M6 의 250~315 mm 구간은 규격 특례로 ES = −9 µm (식 −${ei} + ${delta} = ${fmtUm(ES)} 대신)`);
      ES = -9;
    } else if (r.idx === 0) {
      steps.push(`${letter} 구멍 위 허용차 ES = −ei(${low} 축) = ${fmtUm(ES)} µm (3 mm 이하는 Δ = 0)`);
    } else {
      steps.push(`${letter} 구멍은 특별 규칙: ES = −ei(${low} 축) + Δ, Δ = IT${grade} − IT${grade - 1} = ${it} − ${it - delta} = ${delta} µm`);
      steps.push(`ES = ${fmtUm(-ei)} + ${delta} = ${fmtUm(ES)} µm`);
    }
    EI = ES - it;
    steps.push(`아래 허용차 EI = ES − IT = ${fmtUm(ES)} − ${it} = ${fmtUm(EI)} µm`);
  }
  const z: Zone = { cls, kind: 'hole', grade, it, upper: ES, lower: EI, max: mm(size, ES), min: mm(size, EI), rangeText: rangeLabel(r), steps };
  steps.push(`구멍 한계: ${fmtMM(z.min)} ~ ${fmtMM(z.max)} mm`);
  return z;
}

export function shaftZone(cls: ShaftClass, size: number): Zone | undefined {
  const r = mainRange(size);
  if (!r) return undefined;
  const { letter, grade } = parseClass(cls);
  const it = IT_TABLE[grade][r.idx];
  const steps: string[] = [`축 ${cls}: 지름 ${size} mm 는 «${rangeLabel(r)}» 구간 → IT${grade} = ${it} µm`];
  let es: number; let ei: number;
  switch (letter) {
    case 'e': case 'f': case 'g': {
      es = SHAFT_FD_MAIN[letter][r.idx];
      ei = es - it;
      steps.push(`${letter} 축 기초 편차 = 위 허용차 es = ${fmtUm(es)} µm (표)`);
      steps.push(`아래 허용차 ei = es − IT = ${fmtUm(es)} − ${it} = ${fmtUm(ei)} µm`);
      break;
    }
    case 'h': {
      es = 0; ei = -it;
      steps.push('h 축은 위 허용차 es = 0 (위 한계 = 기준 치수)');
      steps.push(`아래 허용차 ei = 0 − ${it} = ${fmtUm(ei)} µm`);
      break;
    }
    case 'js': {
      // ISO 286: ± IT/2. IT7 이상에서 IT 가 홀수면 1 µm 아래 짝수로 내려 반으로 나눈다(표의 관례).
      const half = grade >= 7 && it % 2 === 1 ? (it - 1) / 2 : it / 2;
      es = half; ei = -half;
      steps.push(grade >= 7 && it % 2 === 1
        ? `js 는 기준선 양쪽으로 반씩: IT${grade} = ${it} 이 홀수라 (${it} − 1) ÷ 2 = ± ${half} µm (표 관례)`
        : `js 는 기준선 양쪽으로 반씩: ${it} ÷ 2 = ± ${half} µm`);
      break;
    }
    case 'k': case 'm': case 'n': case 'p': {
      ei = SHAFT_FD_MAIN[letter][r.idx];
      es = ei + it;
      steps.push(`${letter} 축 기초 편차 = 아래 허용차 ei = ${fmtUm(ei)} µm (표)`);
      steps.push(`위 허용차 es = ei + IT = ${fmtUm(ei)} + ${it} = ${fmtUm(es)} µm`);
      break;
    }
    case 'r': case 's': {
      const sr = subRange(size)!;
      ei = SHAFT_FD_SUB[letter][sr.idx];
      es = ei + it;
      steps.push(`${letter} 축 기초 편차 = 아래 허용차 ei = ${fmtUm(ei)} µm (표, ${letter} 는 «${rangeLabel(sr)}» 세부 구간)`);
      steps.push(`위 허용차 es = ei + IT = ${fmtUm(ei)} + ${it} = ${fmtUm(es)} µm`);
      break;
    }
    default:
      throw new Error(`축 기호 ${cls} 는 지원하지 않음`);
  }
  const z: Zone = { cls, kind: 'shaft', grade, it, upper: es, lower: ei, max: mm(size, es), min: mm(size, ei), rangeText: rangeLabel(r), steps };
  steps.push(`축 한계: ${fmtMM(z.min)} ~ ${fmtMM(z.max)} mm`);
  return z;
}

export type FitType = 'clearance' | 'transition' | 'interference';
export const FIT_LABEL: Record<FitType, string> = { clearance: '헐거운 끼워맞춤', transition: '중간 끼워맞춤', interference: '억지 끼워맞춤' };

export interface FitResult {
  ok: true;
  size: number;
  hole: Zone;
  shaft: Zone;
  /** 최대 틈새 = ES − ei (µm). 음수면 그만큼 «최소 죔새» */
  maxClearance: number;
  /** 최소 틈새 = EI − es (µm). 음수면 그만큼 «최대 죔새» */
  minClearance: number;
  type: FitType;
  steps: string[];
}
export type FitOut = FitResult | { ok: false; error: string };

export function fmtMM(v: number) { return v.toFixed(3); }
/** µm → «0.023 mm» */
export const umToMM = (um: number) => (um / 1000).toFixed(3).replace('-', '−');

export function computeFit(size: number, hole: HoleClass, shaft: ShaftClass): FitOut {
  if (!Number.isFinite(size)) return { ok: false, error: '기준 치수를 숫자로 넣어 주세요.' };
  if (size <= 0) return { ok: false, error: '기준 치수는 0 보다 커야 해요.' };
  if (size > MAX_SIZE) return { ok: false, error: `이 도구는 ${MAX_SIZE} mm 까지예요(ISO 286 표의 이 부분).` };
  const h = holeZone(hole, size)!;
  const s = shaftZone(shaft, size)!;
  const maxC = h.upper - s.lower;
  const minC = h.lower - s.upper;
  const type: FitType = minC >= 0 ? 'clearance' : maxC <= 0 ? 'interference' : 'transition';
  const steps = [
    ...h.steps, ...s.steps,
    `가장 큰 구멍 − 가장 작은 축 = ${fmtMM(h.max)} − ${fmtMM(s.min)} = ${maxC >= 0 ? `최대 틈새 ${umToMM(maxC)} mm` : `${umToMM(maxC)} mm (음수 → 최소 죔새 ${umToMM(-maxC)} mm)`}`,
    `가장 작은 구멍 − 가장 큰 축 = ${fmtMM(h.min)} − ${fmtMM(s.max)} = ${minC >= 0 ? `최소 틈새 ${umToMM(minC)} mm` : `${umToMM(minC)} mm (음수 → 최대 죔새 ${umToMM(-minC)} mm)`}`,
    type === 'clearance' ? '가장 꽉 끼는 짝도 틈이 0 이상 → 언제나 헐겁다'
      : type === 'interference' ? '가장 헐거운 짝도 틈이 0 이하 → 언제나 죄어 있다'
        : '짝에 따라 틈새도 죔새도 생긴다 → 중간',
  ];
  return { ok: true, size, hole: h, shaft: s, maxClearance: maxC, minClearance: minC, type, steps };
}

// ── 공차 누적 ───────────────────────────────────────────────
export interface StackItem { nominal: number; tol: number }
export interface StackResult {
  ok: boolean;
  n: number;
  nominal: number;
  worst: number;   // ± 산술 합
  rss: number;     // ± 제곱합의 제곱근
  errors: string[];
  steps: string[];
}

const trim = (v: number, d = 4) => String(Number(v.toFixed(d)));

export function stackUp(items: readonly StackItem[]): StackResult {
  const errors: string[] = [];
  items.forEach((it, i) => {
    if (!Number.isFinite(it.nominal) || !Number.isFinite(it.tol)) errors.push(`${i + 1}번 줄에 숫자가 아닌 칸이 있어요.`);
    else if (it.tol < 0) errors.push(`${i + 1}번 줄: ± 공차는 0 이상으로 넣어 주세요.`);
  });
  if (items.length === 0) errors.push('부품을 한 줄 이상 넣어 주세요.');
  if (errors.length) return { ok: false, n: items.length, nominal: NaN, worst: NaN, rss: NaN, errors, steps: [] };
  const nominal = items.reduce((a, b) => a + b.nominal, 0);
  const worst = items.reduce((a, b) => a + b.tol, 0);
  const sumSq = items.reduce((a, b) => a + b.tol * b.tol, 0);
  const rss = Math.sqrt(sumSq);
  const steps = [
    `기준 합 = ${items.map((i) => trim(i.nominal)).join(' + ')} = ${trim(nominal)} mm`,
    `최악 조건 = ± (${items.map((i) => trim(i.tol)).join(' + ')}) = ± ${trim(worst)} mm → ${trim(nominal - worst)} ~ ${trim(nominal + worst)} mm`,
    `RSS = ± √(${items.map((i) => `${trim(i.tol)}²`).join(' + ')}) = ± √${trim(sumSq, 6)} = ± ${trim(rss)} mm → ${trim(nominal - rss)} ~ ${trim(nominal + rss)} mm`,
  ];
  return { ok: true, n: items.length, nominal, worst, rss, errors, steps };
}
