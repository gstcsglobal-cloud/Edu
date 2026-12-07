// 레슨 데이터 형식 — 콘텐츠(JSON)와 화면 코드가 서로 약속하는 단 한 곳.
// 레슨 파일: src/content/lessons/LNN.json (NN = 01..34). 코드를 고치지 않고 내용만 바꿀 수 있게 한다.

/** 카드 한 장 = 화면 한 장. 레슨은 «비유 → 시각 → 개념 → 수식 → 현장 적용» 순서로 카드를 늘어놓는다. */
export type CardKind = 'analogy' | 'visual' | 'concept' | 'formula' | 'field' | 'summary';

export interface Card {
  kind: CardKind;
  title: string;
  /** 본문. 간단한 마크다운(**굵게**, 줄바꿈, "- " 목록)만. 용어는 [[용어]] 로 감싸면 용어집 팝업이 뜬다. */
  body: string;
  /** kind='visual' 일 때 그릴 그림(컴포넌트 이름). 없으면 본문만. */
  visual?: VisualId;
  /** kind='formula' 일 때 강조해 보일 식 한 줄(예: "CH4 + 2 O2 → CO2 + 2 H2O"). 아래첨자는 숫자를 자동으로 내린다. */
  formula?: string;
}

export type VisualId =
  | 'air-pie'          // 공기 조성 원그래프 (N2 78.08, O2 20.95, Ar 0.93, CO2 0.04 vol%)
  | 'atom-lego'        // 원자=레고 블록, 분자=조립품
  | 'molecule-gallery' // CH4·O2·CO2·H2O·N2·CO 분자 모형
  | 'states'           // 고체·액체·기체 입자 배치
  | 'change-compare'   // 물리 변화 vs 화학 변화
  | 'mass-balance'     // 반응 전후 저울
  | 'balance-game';    // 반응식 맞추기 게임을 카드 안에 띄움

export interface QuizOption {
  text: string;
  /** 이 보기를 골랐을 때 보여줄 해설 — 정답이면 «왜 맞나», 오답이면 «왜 틀렸나·어디서 헷갈렸나». 반드시 채운다. */
  why: string;
}

export interface Quiz {
  /** 전역 고유 id: "L01-q1" 형식. 오답 반복 학습(간격 반복)이 이 id 로 기록한다. */
  id: string;
  question: string;
  options: QuizOption[];   // 3~4개
  answer: number;          // options 의 0-based 인덱스
}

export interface Lesson {
  id: string;              // "L01"
  part: 1 | 2 | 3 | 4;
  no: number;              // 1..34
  title: string;
  minutes: number;         // 5~10
  /** 이 레슨이 처음 소개하는 용어 — 이전 레슨에서 배운 것만 써야 하므로 «새로 나온 말»을 밝혀 둔다. */
  newTerms: string[];
  cards: Card[];
  quiz: Quiz[];            // 3~5문항
  /** 수치의 출처(표준값). 화면 하단 «출처»에 그대로 보인다. */
  sources?: string[];
}

export interface GlossaryEntry {
  term: string;            // [[term]] 과 정확히 같은 글자
  plain: string;           // 쉬운 말 한두 문장
  lesson?: string;         // 처음 나온 레슨 id
}
