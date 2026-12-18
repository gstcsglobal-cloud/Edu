// 치수 읽기 퀴즈 — 치수 기호·척도·인치 환산·직렬 치수 공차 누적(DR03). 문제·정답·풀이 문장은 여기 한 곳.

export const MM_PER_INCH = 25.4; // 정의값(정확)

/** «.250», «1.500», «3/8», «2-1/8», «Ø.250» 같은 인치 표기를 인치 수로 */
export function parseInch(s: string): number {
  const t = s.trim().replace(/^[Øφ]/, '').replace(/"$/, '').trim();
  const mixed = /^(\d+)[- ](\d+)\/(\d+)$/.exec(t);
  if (mixed) return +mixed[1] + +mixed[2] / +mixed[3];
  const frac = /^(\d+)\/(\d+)$/.exec(t);
  if (frac) return +frac[1] / +frac[2];
  const n = Number(t);
  return t !== '' && Number.isFinite(n) ? n : NaN;
}
export const inchToMm = (inch: number) => inch * MM_PER_INCH;

/** 직렬 치수 n 개(각 a ± t)의 최악 누적 범위 */
export function chainStack(n: number, a: number, t: number) {
  return { nominal: n * a, tol: n * t, min: n * a - n * t, max: n * a + n * t };
}

/** 복사본 배율: 자로 잰 길이 ÷ (치수 숫자 ÷ 척도 분모 × 분자) */
export function copyRatio(measured: number, dimNumber: number, scaleA: number, scaleB: number) {
  const shouldBe = (dimNumber * scaleA) / scaleB;
  return { shouldBe, ratio: measured / shouldBe };
}

// ── 문제 ───────────────────────────────────────────────

export type Shape = 'hole' | 'arc' | 'ball' | 'square' | 'plate' | 'chamfer' | 'ref' | 'line';
export interface ChoiceQ {
  type: 'choice'; id: string; shape: Shape; label: string; question: string;
  options: string[]; answer: number; why: string;
}
export interface NumQ {
  type: 'num'; id: string; shape: Shape; label: string; question: string;
  unit: string; answer: number; tol: number; steps: string[];
}
export type DimQ = ChoiceQ | NumQ;

const r3 = (v: number) => Number(v.toFixed(3));
const fmt = (v: number) => String(Number(v.toFixed(4)));

const SYMBOLS: ChoiceQ[] = [
  { type: 'choice', id: 'phi', shape: 'hole', label: 'φ30', question: '«φ30» 의 뜻은?', options: ['반지름 30 mm', '지름 30 mm 인 원(구멍·축)', '두께 30 mm', '한 변 30 mm 정사각형'], answer: 1, why: 'φ(해외 도면은 Ø) = 지름. 단위는 적지 않아도 mm 예요.' },
  { type: 'choice', id: 'r', shape: 'arc', label: 'R5', question: '둥근 모서리의 «R5» 는?', options: ['지름 5 mm', '반지름 5 mm 원호', '45° 모따기 5 mm', '구의 지름 5 mm'], answer: 1, why: 'R = 반지름. 둥근 모서리·원호에 붙여요. 지름은 φ 예요.' },
  { type: 'choice', id: 'sphi', shape: 'ball', label: 'Sφ20', question: '«Sφ20» 은?', options: ['지름 20 mm 인 구(공)', '나사 지름 20 mm', '정사각형 20 mm', '반지름 20 mm 원호'], answer: 0, why: 'S 가 붙으면 구(공). Sφ = 구의 지름, SR = 구의 반지름이에요.' },
  { type: 'choice', id: 'sq', shape: 'square', label: '□20', question: '«□20» 은?', options: ['지름 20 mm', '두께 20 mm', '한 변이 20 mm 인 정사각형', '참고 치수 20 mm'], answer: 2, why: '□ = 정사각형 단면, 숫자는 한 변이에요.' },
  { type: 'choice', id: 't', shape: 'plate', label: 't3', question: '판에 적힌 «t3» 은?', options: ['판 두께 3 mm', '나사 3 개', '모따기 3 mm', '공차 ±3'], answer: 0, why: 't = 두께(thickness). 판재 도면에서 한 장으로 두께를 알려 줘요.' },
  { type: 'choice', id: 'c', shape: 'chamfer', label: 'C2', question: '모서리의 «C2» 는?', options: ['반지름 2 mm 로 둥글게', '두께 2 mm', '45° 모따기, 양쪽 2 mm', '구멍 2 개'], answer: 2, why: 'C = 모따기(Chamfer). 45° 일 때만 C 를 쓰고 숫자는 깎는 길이예요.' },
  { type: 'choice', id: 'ref', shape: 'ref', label: '(80)', question: '괄호 친 «(80)» 은?', options: ['가장 중요한 치수', '참고 치수 — 다른 치수로 계산되는 값, 검사 대상 아님', '가공하지 않는 치수', '인치 값'], answer: 1, why: '중복 금지 원칙 때문에 계산값을 보여 줄 땐 괄호로 «참고»임을 밝혀요. 불일치하면 괄호 없는 치수가 이겨요.' },
  { type: 'choice', id: 'scale', shape: 'line', label: '100', question: '척도 «1 : 2» 도면에 «100» 이라는 치수. 실물 길이는?', options: ['50 mm', '100 mm', '200 mm', '자로 재 봐야 안다'], answer: 1, why: '척도와 관계없이 치수 숫자는 언제나 실물 크기예요. 그림이 50 mm 로 그려져 있을 뿐이에요.' },
  { type: 'choice', id: 'scale5', shape: 'line', label: '200', question: '척도 «1 : 5» 도면에 «200» 이라는 치수. 실물 길이는?', options: ['40 mm', '1,000 mm', '200 mm'], answer: 2, why: '숫자에 척도를 곱하거나 나누지 않아요 — 숫자가 그림을 이겨요.' },
];

/** 레슨(DR03)에 나온 인치 치수 그대로 */
export const INCH_DIMS = ['Ø.250', '1.500', '3/8', '2-1/8', '1/4', '1/2', '.125'];

function inchQ(s: string): NumQ {
  const inch = parseInch(s);
  const mm = inchToMm(inch);
  const isFrac = s.includes('/');
  return {
    type: 'num', id: `in:${s}`, shape: s.startsWith('Ø') ? 'hole' : 'line', label: `${s}`,
    question: `인치 도면의 «${s}» 는 몇 mm 인가요?`, unit: 'mm', answer: r3(mm), tol: 0.0015,
    steps: [
      ...(isFrac ? [`분수 인치를 소수로: ${s.replace(/^Ø/, '')} = ${fmt(inch)} in`] : [`${s.replace(/^Ø/, '')} in = ${fmt(inch)} in`]),
      `${fmt(inch)} in × 25.4 mm/in = ${fmt(mm)} mm`,
      '1 inch = 25.4 mm 는 정의값이라 정확해요. 비슷한 mm 공구로 대신하지 않아요.',
    ],
  };
}

function stackQ(n: number, a: number, t: number): NumQ {
  const s = chainStack(n, a, t);
  return {
    type: 'num', id: `stack:${n}:${a}:${t}`, shape: 'line', label: `${a} ± ${t} × ${n}`,
    question: `구멍 간격이 직렬로 «${a} ± ${t}» 가 ${n}번 이어져요. 첫 구멍~마지막 구멍 거리의 최악 공차(±)는 몇 mm?`,
    unit: 'mm', answer: r3(s.tol), tol: 0.0005,
    steps: [
      `기준 값: ${a} × ${n} = ${fmt(s.nominal)} mm`,
      `최악은 모든 공차가 같은 쪽: ± (${Array(n).fill(t).join(' + ')}) = ± ${fmt(s.tol)} mm`,
      `범위 ${fmt(s.min)} ~ ${fmt(s.max)} mm. 병렬(한 기준) 치수로 적으면 ± ${t} 그대로예요.`,
    ],
  };
}

function copyQ(): NumQ {
  const c = copyRatio(45, 88, 1, 2);
  const pct = (c.ratio - 1) * 100;
  return {
    type: 'num', id: 'copy', shape: 'line', label: '88',
    question: '척도 1 : 2 복사 도면. 자로 재니 45 mm 인 곳의 치수 숫자가 «88». 복사본은 몇 % 확대됐나요?',
    unit: '%', answer: Number(pct.toFixed(1)), tol: 0.06,
    steps: [
      '실물은 치수 숫자 그대로 88 mm(자로 잰 45 × 2 = 90 이 아니에요).',
      `원본이라면 도면 위 길이 = 88 ÷ 2 = ${fmt(c.shouldBe)} mm`,
      `배율 = 45 ÷ ${fmt(c.shouldBe)} ≈ ${c.ratio.toFixed(3)} → 약 ${pct.toFixed(1)} % 확대`,
      '숫자가 없는 곳을 자로 재 쓰면 모두 그만큼 크게 읽혀요 — 발행처에 확인해요.',
    ],
  };
}

/** 문제 묶음(순서 고정 — 화면은 섞어서 낸다) */
export const DIM_QUESTIONS: DimQ[] = [
  ...SYMBOLS,
  ...INCH_DIMS.map(inchQ),
  stackQ(3, 20, 0.1),
  stackQ(4, 15, 0.05),
  copyQ(),
];

/** 숫자 답 채점 — 쉼표·공백 허용 */
export function checkNum(q: NumQ, input: string): boolean | null {
  const v = Number(input.replace(/,/g, '').trim());
  if (input.trim() === '' || !Number.isFinite(v)) return null;
  return Math.abs(v - q.answer) <= q.tol;
}
