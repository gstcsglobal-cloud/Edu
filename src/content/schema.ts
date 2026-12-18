// 레슨 데이터 형식 — 콘텐츠(JSON)와 화면 코드가 서로 약속하는 단 한 곳.
// 레슨 파일: 연소·화학 = src/content/lessons/LNN.json · 그 밖의 과목 = src/content/subjects/<과목 id>/lessons/<PREFIX><NN>.json
// (과목·머리글자는 src/content/subjects.ts). 코드를 고치지 않고 내용만 바꿀 수 있게 한다.

/** 카드 한 장 = 화면 한 장. 레슨은 «비유 → 시각 → 개념 → 수식 → 현장 적용» 순서로 카드를 늘어놓는다. */
export type CardKind = 'analogy' | 'visual' | 'concept' | 'formula' | 'field' | 'summary' | 'example';

/** 깊이 — 초등학생부터 박사·자격증까지 한 레슨 안에서 «계단»으로 올라간다.
 *  basic: 아무 지식 없이 읽힌다(초·중학생) · deep: 고교~대학 일반화학, 자격증 필기 수준 ·
 *  expert: 대학원·실무 전문가 수준(유도·한계·예외·현장 판단). 없으면 basic. 화면은 «기초만 / 심화까지 / 전문까지» 로 거른다. */
export type Level = 'basic' | 'deep' | 'expert';

export interface Card {
  kind: CardKind;
  title: string;
  /** 본문. 간단한 마크다운(**굵게**, 줄바꿈, "- " 목록)만. 용어는 [[용어]] 로 감싸면 용어집 팝업이 뜬다. */
  body: string;
  /** kind='visual' 일 때 그릴 그림(컴포넌트 이름). 없으면 본문만. */
  visual?: VisualId;
  /** kind='formula' 일 때 강조해 보일 식 한 줄(예: "CH4 + 2 O2 → CO2 + 2 H2O"). 아래첨자는 숫자를 자동으로 내린다. */
  formula?: string;
  level?: Level;
  /** kind='example'(풀이 예제): 문제(body) → 단계별 풀이(steps) → 답(answer). 숫자는 엔진·테스트로 검증된 값만. */
  steps?: string[];
  answer?: string;
  /** «왜?» 꼬리물기 — 이 카드를 읽다 생기는 질문과 답. 선생님에게 바로 물을 수 없는 학습자를 위해
   *  «그래서 왜? → 그건 또 왜?» 를 몇 단계까지 미리 답해 둔다. 화면은 카드 아래 «왜?» 칩으로 펼친다. */
  whys?: Why[];
}

/** 꼬리물기 질문 한 마디. 답(a)에서 다시 생길 질문을 more 에 단다(깊이 최대 5).
 *  사슬의 끝은 «더 내려가면 자연의 기본 규칙(실험으로 확인된 사실) — 어느 레슨/어느 학문에서 다룬다»로 정직하게 닫는다. */
export interface Why {
  /** 학습자 말투의 질문. 반드시 «?»로 끝난다. 예: "그럼 산소가 모자라면 왜 CO가 남아요?" */
  q: string;
  /** 답. 본문 규칙과 같다(**굵게**, "- " 목록, [[용어]]). 짧게(대개 2~6문장), 비유 먼저. */
  a: string;
  /** 이 답을 이해하는 데 필요한 깊이. 없으면 basic */
  level?: Level;
  /** 이 답을 읽고 생길 다음 질문들 */
  more?: Why[];
}

export type VisualId =
  | 'air-pie'          // 공기 조성 원그래프 (N2 78.08, O2 20.95, Ar 0.93, CO2 0.04 vol%)
  | 'atom-lego'        // 원자=레고 블록, 분자=조립품
  | 'molecule-gallery' // CH4·O2·CO2·H2O·N2·CO 분자 모형
  | 'states'           // 고체·액체·기체 입자 배치
  | 'change-compare'   // 물리 변화 vs 화학 변화
  | 'mass-balance'     // 반응 전후 저울
  | 'balance-game'     // 반응식 맞추기 게임을 카드 안에 띄움
  // Part 2
  | 'mol-bridge'       // 낱개 ↔ 몰 ↔ 질량 ↔ 기체 부피 다리 그림
  | 'gas-piston'       // 피스톤: 압력·부피·온도 (보일·샤를) — 슬라이더로 움직인다
  | 'volume-ratio'     // CH4 1칸 + O2 2칸 → CO2 1칸 + H2O 2칸 (부피비 = 분자수비, LPM)
  | 'energy-diagram'   // 반응 전후 에너지 언덕: 활성화 에너지·ΔH
  | 'heat-vs-temp'     // 같은 열을 받아도 물·쇠의 온도 상승이 다르다 (비열)
  | 'arrhenius'        // 온도에 따른 반응 속도 곡선 (지수)
  | 'equilibrium'      // 시소/양방향 화살표: 정반응·역반응 속도가 같아진 상태, 고온 해리
  | 'redox'            // 전자 주고받기·산화수 변화
  | 'ph-scale'         // pH 0~14 막대, 현장 예(스크러버 세정수·HF·NaOH)
  | 'calculator'       // 연소 계산기를 카드 안에 띄움
  // Part 3
  | 'fire-triangle'    // 연소 삼각형(연료·산소·점화원) + 3T(온도·시간·혼합)
  | 'lng-composition'  // LNG 조성 막대(메탄·에탄·프로판·부탄·N2)와 HHV/LHV 비교
  | 'air-requirement'  // 연료 1 → 산소 2 → 공기 9.52 상자 그림(이론 산소·공기량)
  | 'lambda-scale'     // λ 눈금: 연료 과잉 ← 1 → 공기 과잉, φ = 1/λ, 배기 O2·CO 경향
  | 'flame-sim'        // 슬라이더 시뮬레이터(N2·연료·CDA 유량 → 단열 화염 온도 그래프)를 카드 안에 띄움
  | 'dilution'         // N2 가 열을 «나눠 가져» 온도가 내려가는 그림
  | 'co-quench'        // 차가운 벽·희석으로 OH 가 사라져 CO → CO2 산화가 멈추는 그림
  | 'flammability'     // 농도 축 위 LFL–UFL 범위(메탄 5–15 vol%), LOC
  | 'mechanism'        // 소수 반응식 → 수백 개 반응망(GRI-Mech 53종·325반응) 그림
  | 'nox-paths'        // 열적(Zeldovich)·즉발(Fenimore)·연료 NOx 경로
  | 'pfc-destruction'  // CF4·NF3 분해 조건(온도·체류 시간·H)·생성물(HF) → 습식 스크러버
  // Part 4
  | 'mfc-units'        // MFC 표시값 → 기준상태(0/20/25 °C) 환산 · 가스 보정 계수 · 영점 이동
  | 'wet-dry'          // 같은 배기를 습가스/건가스로 잰 농도 차이(수분 빼기)
  | 'converter'        // ppm ↔ mg/Nm³ ↔ 절대량(g/h) · wet/dry · 표준산소 보정 변환기를 카드 안에 띄움
  | 'case-timeline'    // 사례 연구: 증상 → 측정값 → 가설 → 확인 → 조치 흐름
  | 'lel-meter'        // %LEL 눈금(0–100 %LEL = 0–LFL), 경보 단계, 리크 테스트 압력 강하
  | 'report-template'; // 트러블슈팅 보고서 뼈대(현상·데이터·원인·조치·재발 방지)

export interface QuizOption {
  text: string;
  /** 이 보기를 골랐을 때 보여줄 해설 — 정답이면 «왜 맞나», 오답이면 «왜 틀렸나·어디서 헷갈렸나». 반드시 채운다. */
  why: string;
}

export interface Quiz {
  /** 전역 고유 id: "<레슨 id>-q<번호>" 형식(예: "L01-q1", "EL03-q2"). 오답 반복 학습(간격 반복)이 이 id 로 기록한다. */
  id: string;
  question: string;
  options: QuizOption[];   // 3~4개
  answer: number;          // options 의 0-based 인덱스
  level?: Level;
  /** 계산 문제면 true — 화면이 «계산기 꺼내기»를 붙인다. */
  calc?: boolean;
  /** 관련 자격증 시험 범위 — src/content/certs.ts 의 글자 그대로, 그 과목(subjects.ts certs)에 허용된 것만. 근거 있는 것만. */
  cert?: string[];
}

export interface Lesson {
  /** 과목 머리글자 + 두 자리 번호: "L01"(연소·화학) · "EL03"(전기·제어). 모든 과목에서 고유(진도·복습 열쇠). 과목은 머리글자로 정한다. */
  id: string;
  /** 과목 안의 파트 번호 — subjects.ts 의 그 과목 parts 에 있는 번호 */
  part: number;
  /** 과목 안의 레슨 번호(1부터) — id 의 숫자와 같다 */
  no: number;
  title: string;
  minutes: number;         // 기초 카드 기준 5~10분 (심화·전문 카드는 덧붙인다)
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
  /** 과목 id(subjects.ts). 파일 자리에서 채워진다(chem 파일 = 'chem', subjects/<id>/glossary = <id>) — 적어 두면 그 값이 이긴다. */
  subject?: string;
}

/** 파트별 한 장 요약: 연소·화학 = src/content/summaries/P1.json … P4.json · 그 밖의 과목 = src/content/subjects/<id>/summaries/P<n>.json.
 *  레슨을 다 본 뒤 «한눈에» 다시 훑는 화면. */
export interface PartSummary {
  part: number;
  title: string;
  /** 이 파트를 한 문장으로 */
  oneLine: string;
  /** 레슨마다 핵심 2~4줄. 본문 규칙은 Card.body 와 같다([[용어]] 가능). */
  lessons: { id: string; title: string; points: string[] }[];
  /** 외워 둘 식 — formula 한 줄 + 뜻 한 줄 */
  formulas: { formula: string; meaning: string }[];
  /** 꼭 알아 둘 숫자 — 값·단위·조건·출처 */
  numbers: { label: string; value: string; note?: string }[];
  /** 자주 틀리는 함정 */
  pitfalls: string[];
  /** 자격증 연결: 라벨(CERTS 목록 글자) → 이 파트의 어느 레슨 */
  exam: { cert: string; lessons: string[] }[];
}
