// 콘텐츠 형식 — docs/DESIGN.md §5 그대로 + docs/SCHEMA-NOTES.md 의 보충(알파벳 형식 · 이야기 end/next).
// 콘텐츠 담당이 쓰는 JSON 이 이 모양이어야 한다(검사: validate.ts).

export type Pos = 'n' | 'v' | 'adj' | 'adv' | 'prep' | 'pron' | 'det' | 'conj' | 'int' | 'phr';
export type LevelNo = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type Word = {
  id: string; // 'w-apple'
  en: string; // 'apple'
  ko: string; // '사과'
  emoji: string; // '🍎' (없으면 '' — 그때는 글자 카드)
  pos: Pos;
  level: LevelNo; // 월드 번호와 같은 눈금
  ex?: { en: string; ko: string };
  tags?: string[];
  /** 로더가 채움: 이 단어가 든 묶음의 world (단어 level 은 난이도 1–6 눈금) */
  world?: number;
};

/** content/words/<pack>.json */
export type WordPack = { pack: string; title: string; world: number; level: number; words: Word[] };

/** content/phonics.json : { units } */
export type PhonicsUnit = {
  id: string;
  title: string;
  sound: string; // 'short a'
  graphemes: string[]; // ['a']
  words: string[]; // Word.id
  minimalPairs?: [string, string][];
  tipKo: string;
  level?: number;
  /** 해독 가능한 짧은 문장(파닉스 놀이·수업에 보여 줌) */
  sentences?: { en: string; ko: string }[];
};
export type PhonicsFile = { units: PhonicsUnit[] };

/** content/alphabet.json : { letters } — SCHEMA-NOTES §1 (알파벳 담당이 쓴 형식에 맞춤) */
export type Letter = {
  id?: string; // 'abc-a'
  upper: string;
  lower: string;
  name?: string; // 글자 이름(영어로 읽어 줄 글) — 없으면 대문자
  nameKo?: string; // '에이'
  ipa?: string;
  sound: string; // '/æ/'
  soundKo?: string; // '애'
  words?: string[]; // 예시 Word.id
  examples?: { id?: string; en: string; ko: string; emoji: string }[];
  tipKo?: string;
  /** 로더가 채움: 대표 예시 단어(Word.id 또는 영어)와 그림 */
  word: string;
  emoji: string;
};
export type AlphabetFile = { letters: Letter[] };

export type Question =
  | { kind: 'choice'; q: string; qKo?: string; options: string[]; answer: number; why?: string }
  | { kind: 'order'; ko: string; tokens: string[]; answer: string; alts?: string[] }
  | { kind: 'blank'; en: string; ko: string; options: string[]; answer: number; why?: string }
  | { kind: 'listen'; say: string; options: string[]; answer: number }
  | { kind: 'spell'; say: string; ko: string; answer: string };

export type Pattern = {
  id: string;
  level: number;
  title: string; // '이름 묻고 답하기'
  /** 바꿔 끼우기 틀 — '{slot}' 이름은 slots[].name */
  frame?: string[];
  /** who = 말하는 사람(A·B·C — 말풍선) */
  model: { en: string; ko: string; who?: 'A' | 'B' | 'C' }[];
  slots?: { name: string; options: string[] }[];
  noteKo: string;
  check: Question[];
};
/** content/patterns/<world>.json */
export type PatternFile = { world: number; patterns: Pattern[] };

/** content/grammar/<unit>.json */
export type GrammarUnit = {
  id: string;
  world: number;
  level: number;
  title: string;
  explainKo: string[];
  examples: { en: string; ko: string }[];
  /** «이렇게 틀리기 쉬워요» */
  mistakes?: { wrong: string; right: string; ko: string }[];
  check: Question[];
};

export type StoryPage = {
  en: string;
  ko: string;
  emoji?: string;
  /** goto = 0 부터 센 쪽 번호 */
  choices?: { en: string; ko: string; goto: number }[];
  /** SCHEMA-NOTES §2 — 이 쪽에서 끝남 */
  end?: boolean;
  /** SCHEMA-NOTES §2 — «다음» 이 갈 쪽 */
  next?: number;
};
/** content/stories/<id>.json */
export type Story = {
  id: string;
  level: number;
  title: string;
  titleKo: string;
  emoji: string;
  pages: StoryPage[];
  quiz: Question[];
  /** 핵심 단어 — 영어 단어(또는 Word.id) */
  words: string[];
  /** 이야기 담당 추가(선택): 월드 · 읽기 방식 · 뜻 풀이 */
  world?: number;
  mode?: 'picture' | 'branch';
  vocab?: { en: string; ko: string; emoji: string }[];
};

/** 로더가 내놓는 한 벌 */
export type Content = {
  letters: Letter[];
  phonics: PhonicsUnit[];
  packs: WordPack[];
  words: Word[];
  patterns: (Pattern & { world: number })[];
  grammar: GrammarUnit[];
  stories: Story[];
  /** 어느 종류가 _seed 에서 왔는지(진짜 파일이 아직 없을 때) */
  seeded: string[];
};
