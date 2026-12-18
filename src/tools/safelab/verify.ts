// 확인 경로 카드(SF02) — «숫자를 외우기보다 어디서 확인하나». 카드 글자는 SF02 본문 그대로(검사가 레슨 JSON 과 대조).
import { shuffle } from './ppe';

// 법령 숫자는 개정되므로 여기 담지 않는다 — 레슨이 «예»로 든 두 값(적정 공기·CO TWA)만 «어느 층에 있나»를 보이려고 쓴다.

export type StepKind = '문서' | '사람' | '표시' | '원칙';

export interface VStep {
  kind: StepKind;
  title: string;
  detail: string;
}

export interface VPath {
  id: string;
  /** 상황 — «이럴 때» */
  title: string;
  lead: string;
  steps: VStep[];
  /** 이 경로의 근거 카드(SF02 카드 제목 일부) */
  card: string;
}

export const PATHS: readonly VPath[] = [
  {
    id: 'law', card: '확인 경로', title: '이 숫자, 지금도 맞나?',
    lead: '교육 자료·옛 메모의 법령 숫자를 쓰기 전에. 법·고시·규격은 바뀌어요.',
    steps: [
      { kind: '문서', title: '국가법령정보센터', detail: '법·시행령·시행규칙·기준 규칙의 현행 조문과 시행일, 개정 이력' },
      { kind: '문서', title: '고시는 «행정규칙»에서', detail: '노출 기준, 위험성평가 지침, 보호구 인증 같은 세부' },
      { kind: '원칙', title: '원문을 본다', detail: '블로그·요약본은 개정 전 내용일 수 있어요' },
      { kind: '표시', title: '판·시행일을 함께 적는다', detail: '내 메모·자료에 «언제 기준»인지 남겨요' },
      { kind: '원칙', title: '시험은 출제 시점, 현장은 작업 시점', detail: '현장은 작업 시점 법령 + 사이트 절차' },
    ],
  },
  {
    id: 'msds', card: '풀이 ①', title: '이 물질로 작업하기 전',
    lead: '불화수소가 섞일 수 있는 세정수 배관을 분해한다 — MSDS(SDS)에서 먼저 볼 칸(SF02 풀이 ①).',
    steps: [
      { kind: '표시', title: '2번 유해성·위험성', detail: '무엇이 위험한가 — 그림 표지·신호어 «위험»' },
      { kind: '문서', title: '8번 노출 방지 및 개인 보호구', detail: '무엇을 입고 어디까지 괜찮은가 — 노출 기준, 장갑 재질, 호흡 보호구' },
      { kind: '문서', title: '4번 응급조치 요령', detail: '닿으면 무엇을 하나 — 작업 전에 위치까지 확인(SF08)' },
      { kind: '문서', title: '6번 누출 사고 시 대처 방법', detail: '새면 어떻게 하나' },
      { kind: '문서', title: '10번 안정성 및 반응성', detail: '무엇과 섞으면 안 되나' },
    ],
  },
  {
    id: 'abroad', card: '해외 팹 첫 출입', title: '해외 팹에 처음 들어가기 전',
    lead: '고객사 팹 첫 출입 전에 확인할 목록이에요(예시 — 실제로는 고객사·우리 회사 절차가 우선).',
    steps: [
      { kind: '사람', title: '출입 안전 교육 이수, 출입증', detail: '대개 현지에서 받고 시험을 봐요' },
      { kind: '사람', title: '사이트 EHS 규정과 작업 허가 체계', detail: '누가 허가서를 내주나' },
      { kind: '문서', title: '장비에 쓰는 물질의 SDS', detail: '현지어·영어판, 비상 시 응급조치 항목' },
      { kind: '문서', title: '장비 잠금(LOTO) 절차서', detail: '잠금 장치를 현지에서 주는지 가져가는지' },
      { kind: '표시', title: '요구하는 보호구와 인증 표시', detail: '나라마다 달라요(SF03)' },
      { kind: '표시', title: '비상 연락처·집결지·비상 신호', detail: '사이렌 뜻, 현지 말로 «멈춰», «대피» 정도' },
      { kind: '문서', title: 'SEMI S2 평가 보고서·안전 설계 자료', detail: '고객사가 요구하는 경우' },
      { kind: '문서', title: '일할 수 있는 체류·작업 자격', detail: '법적 조건' },
    ],
  },
  {
    id: 'clash', card: '확인 경로', title: '규정이 서로 다를 때',
    lead: '법·고객사 규정·회사 규정·제조사 지침이 겹칠 때의 판단 원칙.',
    steps: [
      { kind: '문서', title: '법', detail: '모든 일터에 걸리는 최소선' },
      { kind: '문서', title: '고객사 규정', detail: '출입·계약 조건' },
      { kind: '문서', title: '회사 규정', detail: '우리 회사 절차' },
      { kind: '문서', title: '제조사 지침', detail: '그 장비의 매뉴얼' },
      { kind: '원칙', title: '겹치면 가장 엄한 것', detail: '법은 최소 기준, 사이트 절차가 더 엄할 수 있어요' },
      { kind: '사람', title: '부딪치거나 모르겠으면 멈추고 묻는다', detail: '«원래 이렇게 해 왔다»는 근거가 아니에요' },
    ],
  },
  {
    id: 'layer', card: '법의 층', title: '이 숫자는 어느 층에 있나?',
    lead: '위로 갈수록 큰 원칙, 아래로 갈수록 구체적인 숫자예요.',
    steps: [
      { kind: '문서', title: '산업안전보건법', detail: '사업주·근로자의 큰 의무' },
      { kind: '문서', title: '시행령', detail: '법이 맡긴 대상·범위' },
      { kind: '문서', title: '시행규칙', detail: '절차·서식' },
      { kind: '문서', title: '산업안전보건기준에 관한 규칙', detail: '기술 기준 — 예: 적정 공기(산소 18 % 이상 23.5 % 미만)' },
      { kind: '문서', title: '고시·예규', detail: '세부 — 예: CO 노출 기준 TWA 30 ppm 은 노출 기준 고시' },
      { kind: '문서', title: 'KOSHA GUIDE', detail: '법적 강제는 아닌 권고 기술 기준' },
    ],
  },
];

export interface VQuiz {
  id: string;
  q: string;
  answer: string;
  wrong: string[];
  why: string;
  /** 답의 근거가 SF02 본문에 그대로 있는 글자(검사) */
  source: string;
}

export const QUIZ: readonly VQuiz[] = [
  { id: 'v1', q: '법·시행령의 현행 조문과 시행일은 어디서 확인하나요?', answer: '국가법령정보센터 원문',
    wrong: ['검색해서 나온 블로그 요약', '작년 교육 자료', '오래 일한 동료의 기억'],
    why: '블로그·요약본·옛 자료는 개정 전 내용일 수 있어요. 원문과 시행일을 봐요.', source: '국가법령정보센터' },
  { id: 'v2', q: '불화수소가 섞일 수 있는 배관 분해 전, MSDS 에서 먼저 볼 칸의 순서는?', answer: '2 → 8 → 4',
    wrong: ['1 → 2 → 3', '16 → 1 → 2', '10 → 6 → 4'],
    why: '«위험(2) · 막기(8) · 다쳤을 때(4)»를 먼저, 그다음 6·10.', source: '2 → 8 → 4' },
  { id: 'v3', q: '법·고객사 규정·회사 규정·제조사 지침이 겹치면 무엇을 따르나요?', answer: '가장 엄한 것',
    wrong: ['법만 지키면 된다', '가장 최근에 받은 것', '가장 빨리 끝나는 것'],
    why: '법은 최소 기준이에요. 사이트 절차가 더 엄할 수 있어요.', source: '가장 엄한 것' },
  { id: 'v4', q: '규정이 서로 부딪치거나 모르겠으면?', answer: '멈추고 묻는다',
    wrong: ['원래 해 오던 대로 한다', '혼자 판단해 빨리 끝낸다', '가장 느슨한 쪽을 고른다'],
    why: '«원래 이렇게 해 왔다»는 근거가 아니에요.', source: '멈추고 묻는다' },
  { id: 'v5', q: 'SEMI S2 는 무엇인가요?', answer: '법이 아닌 가이드라인 — 고객사가 구매 조건으로 요구하면 계약상 의무',
    wrong: ['국내 산업안전보건법의 시행규칙', '미국 연방 법률', '제조사가 마음대로 정하는 사내 규칙'],
    why: 'SEMI S2 는 반도체 제조 장비의 안전·보건·환경 가이드라인이에요.', source: '계약상 의무' },
  { id: 'v6', q: 'KOSHA GUIDE 는?', answer: '법적 강제는 아닌 권고 기술 기준',
    wrong: ['국회가 만든 법', '대통령령', '위반하면 바로 처벌되는 고시'],
    why: '한국산업안전보건공단 기술지침 — 권고예요. 그래도 좋은 확인 자료예요.', source: '법적 강제는 아닌' },
  { id: 'v7', q: 'CO 노출 기준 TWA 같은 세부 숫자는 어느 층에 있나요?', answer: '고시(노출 기준 고시)',
    wrong: ['산업안전보건법 본문', '시행령', 'KOSHA GUIDE'],
    why: '노출 기준·위험성평가 지침·보호구 인증 같은 세부는 고시·예규에 있어요(L24).', source: '노출 기준 고시' },
];

export interface QItem { id: string; q: string; options: string[]; answer: string; why: string }

/** 문항 순서와 보기 자리를 섞는다 — 같은 seed 면 같은 판 */
export function buildQuiz(rand: () => number): QItem[] {
  return shuffle(QUIZ, rand).map((x) => ({ id: x.id, q: x.q, options: shuffle([x.answer, ...x.wrong], rand), answer: x.answer, why: x.why }));
}

export function gradeQuiz(items: readonly QItem[], picks: Record<string, string>): { right: number; total: number } {
  return { right: items.filter((it) => picks[it.id] === it.answer).length, total: items.length };
}

/** 확인한 카드 수 */
export function progress(path: VPath, checked: ReadonlySet<number>): { done: number; total: number; all: boolean } {
  const done = path.steps.filter((_, i) => checked.has(i)).length;
  return { done, total: path.steps.length, all: done === path.steps.length };
}

/** 경로를 글로 — 현장 메모에 붙여 쓰기 */
export function pathText(p: VPath): string {
  return [`[확인 경로] ${p.title}`, p.lead, ...p.steps.map((s, i) => `${i + 1}. (${s.kind}) ${s.title} — ${s.detail}`),
    '※ 사이트 절차·제조사 매뉴얼이 우선. 숫자는 출제·작업 시점 원문으로 확인(SF02).'].join('\n');
}
