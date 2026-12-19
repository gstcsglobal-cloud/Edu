// 외국어 학습 — 데이터 형식은 이 파일 한 곳. 콘텐츠는 src/lang/content/<lang>/ 의 JSON(코드 없이 고친다).
// 계층: Course(언어) → Stage(단계: 소리와 글자 → 생존 표현 → … ) → Unit → Lesson → Item.
// 검사: content.test.ts 가 모든 JSON 을 이 형식·읽기 규칙에 맞춰 대조한다. 자세한 집필 규칙은 README.md.

// zh = 대만 화어(번체자 · 주음부호 + 병음) · zs = 본토 보통화(간체자 · 병음만). 둘은 따로 과정이다 — 글자도 낱말도 다르다.
export type LangCode = 'en' | 'ja' | 'zh' | 'zs';
export const LANGS: readonly LangCode[] = ['en', 'ja', 'zh', 'zs'];

/** 중국어 갈래(대만 zh · 본토 zs) — 병음 채점·한자 읽기 규칙을 같이 쓴다. 주음부호는 zh 에만. */
export const isChinese = (lang: string): lang is 'zh' | 'zs' => lang === 'zh' || lang === 'zs';

/** 과정 파일이 없어도(단어장·설정 화면) 쓸 언어 기본값. 과정(course.json)이 있으면 그쪽 tts 가 먼저다. */
export const LANG_META: Record<LangCode, { title: string; native: string; tts: string[] }> = {
  en: { title: '영어', native: 'English', tts: ['en-US', 'en-GB'] },
  ja: { title: '일본어', native: '日本語', tts: ['ja-JP'] },
  zh: { title: '중국어(대만)', native: '臺灣華語', tts: ['zh-TW', 'zh-CN'] },
  zs: { title: '중국어(본토)', native: '普通话', tts: ['zh-CN'] },
};

/** 시험 꼬리표(이 목록 밖의 꼬리표는 검사가 잡는다) — 시험 대비 탭의 이름표. */
export const EXAM_TAGS: Record<string, string> = {
  'JLPT-N5': 'JLPT N5', 'JLPT-N4': 'JLPT N4', 'JLPT-N3': 'JLPT N3',
  'TOCFL-A1': 'TOCFL A1', 'TOCFL-A2': 'TOCFL A2', 'TOCFL-B1': 'TOCFL B1',
  'HSK-1': 'HSK 1급', 'HSK-2': 'HSK 2급', 'HSK-3': 'HSK 3급', 'HSK-4': 'HSK 4급',
  'CEFR-A2': 'CEFR A2', 'CEFR-B1': 'CEFR B1', OPIc: 'OPIc', 'TOEIC-S': '토익 스피킹',
};

/** «왜 이렇게 말해요?» 꼬리물기 — src/content/schema.ts 의 Why 와 같은 모양({q,a,more}). */
export interface LangWhy {
  /** 학습자 말투의 질문. «?» 로 끝난다. */
  q: string;
  /** 한국어 답(**굵게**, "- " 목록). 2~6문장. */
  a: string;
  more?: LangWhy[];
}

/** 예문 한 줄 — t: 외국어, r: 읽기(일본어 가나 · 중국어 병음), ko: 한국어 뜻. */
export interface Example { t: string; r?: string; ko: string }

/** 단계의 갈래 — main: 본 과정, field: 현장 부록, exam: 시험 대비. */
export type Track = 'main' | 'field' | 'exam';

export interface Stage {
  id: string;
  /** 한국어 단계 이름. 예: "소리와 글자" */
  title: string;
  /** 한 줄 설명 */
  goal: string;
  track: Track;
  /** 이 단계의 단원 id(순서대로). 비어 있으면 화면에 «준비 중». */
  units: string[];
}

export interface Course {
  lang: LangCode;
  /** 한국어 이름: 영어 · 일본어 · 중국어(대만) */
  title: string;
  /** 그 언어로 쓴 이름 */
  native: string;
  /** 음성 합성 언어 태그(앞 것부터 찾는다). 예: ["ja-JP"] */
  tts: string[];
  stages: Stage[];
}

export interface Unit {
  id: string;
  lang: LangCode;
  /** 소속 단계 id(course.json 의 stages[].id) */
  stage: string;
  title: string;
  /** 이 단원을 마치면 할 수 있는 것(한국어 한 문장) */
  goal: string;
  /** 시험 꼬리표 — JLPT-N5 · TOCFL-A1 · HSK-1 · OPIc 등(EXAM_TAGS) */
  tags?: string[];
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  title: string;
  items: Item[];
}

interface Base {
  /** 전역 유일 id. 언어 접두어로 시작(ja- / zh- / zs- / en-). */
  id: string;
  /** 시험 꼬리표(단원 tags 에 더해짐) */
  tags?: string[];
  /** 맞히고/틀린 뒤 보여 줄 한국어 설명 */
  explain?: string;
}

/** 글자·소리 익히기 — 가나 · 주음부호 · 영어 소리. 퀴즈는 같은 레슨의 다른 글자로 보기를 만든다. */
export interface ScriptItem extends Base {
  type: 'script';
  /** 보여 줄 글자. 예: "あ", "ㄅ", "th" */
  char: string;
  /** 정답 읽기(로마자 · 병음 글자 · 영어 소리 이름). 퀴즈의 정답. */
  answer: string;
  /** 한국어로 가장 가까운 소리(근사) */
  ko: string;
  /** 외우기 도움말(한국어) */
  mnemonic?: string;
  /** 음성으로 읽을 글. 없으면 char. 중국어 주음부호는 대표 글자(예: 玻). */
  say?: string;
  /** say 의 읽기 — 중국어는 성조 부호 병음 */
  sayReading?: string;
  /** 같은 글자 집합(예: 히라가나·가타카나) — 보기 섞을 때 같은 집합에서만 고른다 */
  set?: string;
  /** 소리만으로는 다른 글자와 구별되지 않음(を=お, ぢ=じ) — «듣고 고르기»로 내지 않는다 */
  noListen?: boolean;
}

/** 단어·표현 카드 — 배우기 화면 + 복습 퀴즈(뜻 고르기·듣고 고르기)의 재료. */
export interface VocabItem extends Base {
  type: 'vocab';
  /** 외국어 표기(zh 번체자 · zs 간체자) */
  term: string;
  /** 읽기 — ja: 가나 · zh/zs: 성조 부호 병음 · en: 생략 가능(발음 힌트) */
  reading?: string;
  /** 한국어 뜻 — 퀴즈 정답 */
  ko: string;
  /** 품사·쓰임 꼬리말(한국어) */
  note?: string;
  ex?: Example;
  /** 이 표현이 구(phrase)이면 true — 상황 표현집에서 묶어 보인다 */
  phrase?: boolean;
}

/** 듣고 고르기 — audio 를 음성으로 들려주고 choices 중 answer 를 고른다. */
export interface ListenItem extends Base {
  type: 'listen';
  audio: string;
  /** 질문(한국어). 예: "들린 단어는?" */
  q: string;
  choices: string[];
  answer: string;
}

/** 읽고 고르기 — prompt(외국어)를 읽고 choices 중 answer 를 고른다(뜻·강세·알맞은 말 등). */
export interface ReadItem extends Base {
  type: 'read';
  prompt: string;
  reading?: string;
  q: string;
  choices: string[];
  answer: string;
}

/** 문장 만들기 — 낱말 조각을 순서대로. answer = tiles 를 sep 로 이은 것. */
export interface BuildItem extends Base {
  type: 'build';
  /** 만들 문장의 한국어 뜻 */
  ko: string;
  /** 정답 순서의 조각 */
  tiles: string[];
  /** 섞어 넣을 헷갈리는 조각(정답에 쓰지 않음) */
  extra?: string[];
  /** 조각을 이을 때 넣을 글자 — 영어 " ", 일본어·중국어 "" */
  sep: string;
  answer: string;
  /** 다른 정답 순서(조각 배열) */
  alts?: string[][];
  reading?: string;
}

/** 빈칸 채우기 — text 의 "___" 자리에 answer. choices 가 있으면 고르기, 없으면 입력. */
export interface FillItem extends Base {
  type: 'fill';
  text: string;
  ko: string;
  answer: string;
  /** 같이 맞다고 볼 답(한자 표기·가나 표기·성조 숫자 표기는 엔진이 알아서 맞춘다) */
  alts?: string[];
  choices?: string[];
  reading?: string;
}

/** 따라 말하기(섀도잉) — 듣고 따라 한다. 음성 인식이 있으면 비교, 없으면 스스로 확인. 진도를 막지 않는다. */
export interface SpeakItem extends Base {
  type: 'speak';
  text: string;
  reading?: string;
  ko: string;
  tip?: string;
}

export interface DialogueLine { who: string; t: string; r?: string; ko: string }
/** 대화 — 역할 나눠 말하기. role 의 줄은 가려 두었다가 «내 차례»에 연다. */
export interface DialogueItem extends Base {
  type: 'dialogue';
  title: string;
  /** 장면 설명(한국어) */
  scene: string;
  lines: DialogueLine[];
  /** 학습자가 맡을 역할(lines[].who 중 하나) */
  role: string;
}

/** 문법 카드 — 한국어 설명 + 예문 + «왜 이렇게 말해요?» */
export interface GrammarItem extends Base {
  type: 'grammar';
  title: string;
  /** 한국어 본문(**굵게**, "- " 목록, 빈 줄 = 문단) */
  body: string;
  examples: Example[];
  whys?: LangWhy[];
}

/** 시험 말하기 문제 — OPIc · TOEIC Speaking 형식. 모범 답안 + 구조 + 요령. */
export interface PromptItem extends Base {
  type: 'prompt';
  exam: string;
  q: string;
  qko: string;
  model: string;
  modelKo: string;
  /** 답의 뼈대(한국어 단계 이름 + 쓰는 표현) */
  structure: string[];
  tips: string[];
}

export type Item =
  | ScriptItem | VocabItem | ListenItem | ReadItem | BuildItem
  | FillItem | SpeakItem | DialogueItem | GrammarItem | PromptItem;
export type ItemType = Item['type'];

/** 정답이 있는 문항(진도·XP·SRS 대상) */
export type QuizItem = ScriptItem | VocabItem | ListenItem | ReadItem | BuildItem | FillItem;
export function isQuiz(it: Item): it is QuizItem {
  return it.type === 'script' || it.type === 'vocab' || it.type === 'listen'
    || it.type === 'read' || it.type === 'build' || it.type === 'fill';
}
/** 복습 상자에 넣는 문항 — 카드형(글자·단어)과 고정 문항 */
export function isSrsItem(it: Item): it is QuizItem { return isQuiz(it); }
