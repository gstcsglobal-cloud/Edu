// 단어장 1,000 낱말 — 순수 함수(거르기·찾기·오늘 할 카드·주제별 진도·4지선다). 저장은 store.ts(vocab 칸).
// 낱말 데이터(words.json)는 네 언어가 한 줄에: zh 대만 번체 + p 병음 · zs 본토 간체 + ps(병음이 다를 때만) · ja + jk 가나 + jr 로마자.
// 낱말 id(v0001…)는 진도 열쇠라 바꾸지 않는다. 카드 열쇠는 «언어:id» — 같은 낱말도 언어마다 따로 외운다.
import type { LangCode } from '../schema';
import { dueIds, MASTERED_BOX, type Deck } from '../engine/srs';
import { dayKey } from '../engine/stats';
import { pinyinKey } from '../engine/pinyin';
import { makeChoices, shuffle, type Rng } from '../engine/quiz';
import { stripParens } from '../clips';

export interface Word {
  id: string;
  /** 주제 id(TOPICS) */
  t: string;
  /** 1 기초 · 2 일상 · 3 현장 */
  lv: 1 | 2 | 3;
  ko: string;
  en: string;
  zh: string;
  p: string;
  zs: string;
  ps?: string;
  ja: string;
  jk: string;
  jr: string;
}

export const TOPICS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'time', label: '시간·숫자' }, { id: 'people', label: '사람·직업' }, { id: 'food', label: '음식' },
  { id: 'move', label: '이동·길' }, { id: 'stay', label: '숙소·생활' }, { id: 'shop', label: '쇼핑·돈' },
  { id: 'health', label: '몸·병원' }, { id: 'nature', label: '날씨·자연' }, { id: 'talk', label: '대화 연결어' },
  { id: 'verb', label: '기본 동사' }, { id: 'adj', label: '형용사·부사' }, { id: 'office', label: '회사·사무' },
  { id: 'doc', label: '이메일·문서' }, { id: 'meet', label: '회의·일정' }, { id: 'unit', label: '단위·측정' },
  { id: 'cust', label: '고객·품질' }, { id: 'safe', label: '현장·안전' }, { id: 'equip', label: '설비·부품' },
  { id: 'elec', label: '전기·계측' }, { id: 'gas', label: '가스·배기' }, { id: 'fix', label: '고장·정비' },
];
export const TOPIC_LABEL: Record<string, string> = Object.fromEntries(TOPICS.map((t) => [t.id, t.label]));
export const LEVELS: Record<1 | 2 | 3, string> = { 1: '기초', 2: '일상', 3: '현장' };

export const wordKey = (lang: LangCode, id: string) => `${lang}:${id}`;

/** 그 언어로 쓴 낱말 */
export function termOf(w: Word, lang: LangCode): string {
  return lang === 'en' ? w.en : lang === 'ja' ? w.ja : lang === 'zh' ? w.zh : w.zs;
}

/** 소리 내어 읽을 글 — 영어는 괄호 풀이를 뺀다(«check (bill)» → «check»). 녹음도 이 글로 만들었다(clips.ts). */
export function sayOf(w: Word, lang: LangCode): string {
  return lang === 'en' ? stripParens(w.en) : termOf(w, lang);
}

/** 읽기 — 중국어: 병음(본토는 ps 가 있으면 그것) · 일본어: 가나(글자와 같으면 생략) + 로마자 · 영어: 없음 */
export function readingOf(w: Word, lang: LangCode): { pinyin?: string; kana?: string; romaji?: string } {
  if (lang === 'zh') return { pinyin: w.p };
  if (lang === 'zs') return { pinyin: w.ps ?? w.p };
  if (lang === 'ja') return { kana: w.jk !== w.ja ? w.jk : undefined, romaji: w.jr };
  return {};
}

export interface WordFilter { topics?: readonly string[]; lv?: 0 | 1 | 2 | 3; q?: string }

const low = (s: string) => s.normalize('NFKC').toLowerCase();
const stripMarks = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');

/** 찾기 — 한국어 뜻 · 영어 · 그 언어 글자 · 읽기(병음은 성조 없이·숫자 성조로도, 가나·로마자) */
export function matchWord(w: Word, lang: LangCode, q: string): boolean {
  const s = low(q.trim());
  if (!s) return true;
  if (w.ko.includes(q.trim()) || low(w.en).includes(s) || low(termOf(w, lang)).includes(s)) return true;
  const r = readingOf(w, lang);
  if (r.pinyin) {
    const plain = stripMarks(low(r.pinyin)).replace(/[\s']/g, '');
    if (plain.includes(stripMarks(s).replace(/[\s']/g, ''))) return true;
    const kq = pinyinKey(s);
    if (kq && /\d/.test(s) && (pinyinKey(r.pinyin) ?? '').includes(kq)) return true;
  }
  if (r.kana && r.kana.includes(q.trim())) return true;
  if (r.romaji && stripMarks(low(r.romaji)).includes(stripMarks(s))) return true;
  if (lang === 'ja' && w.jk.includes(q.trim())) return true;
  return false;
}

export function filterWords(words: readonly Word[], lang: LangCode, f: WordFilter = {}): Word[] {
  return words.filter((w) => (!f.topics?.length || f.topics.includes(w.t)) && (!f.lv || w.lv === f.lv) && (!f.q || matchWord(w, lang, f.q)));
}

/** 오늘 더 볼 수 있는 새 낱말 수 */
export function freshLeft(fresh: Record<string, { day: string; n: number }>, lang: LangCode, limit: number, now: number): number {
  const f = fresh[lang];
  const used = f && f.day === dayKey(now) ? f.n : 0;
  return Math.max(0, limit - used);
}

export interface Session { due: Word[]; fresh: Word[] }

/**
 * 오늘의 카드 — 복습할 때가 된 것(오래 기다린 것부터, 최대 maxDue) + 새 낱말(하루 한도 안, 기초 → 현장, id 순).
 * 거르기(주제·급)는 둘 다에 걸린다.
 */
export function buildSession(words: readonly Word[], deck: Deck, lang: LangCode, opts: { limit: number; fresh: Record<string, { day: string; n: number }>; now: number; filter?: WordFilter; maxDue?: number }): Session {
  const pool = filterWords(words, lang, opts.filter);
  const byKey = new Map(pool.map((w) => [wordKey(lang, w.id), w]));
  const due = dueIds(deck, opts.now, (k) => byKey.has(k)).slice(0, opts.maxDue ?? 30).map((k) => byKey.get(k)!);
  const left = freshLeft(opts.fresh, lang, opts.limit, opts.now);
  const fresh = pool
    .filter((w) => !deck[wordKey(lang, w.id)])
    .sort((a, b) => a.lv - b.lv || a.id.localeCompare(b.id))
    .slice(0, left);
  return { due, fresh };
}

export interface TopicStat { total: number; seen: number; mastered: number; due: number }

export function topicStats(words: readonly Word[], deck: Deck, lang: LangCode, now: number, lv: 0 | 1 | 2 | 3 = 0): Map<string, TopicStat> {
  const out = new Map<string, TopicStat>(TOPICS.map((t) => [t.id, { total: 0, seen: 0, mastered: 0, due: 0 }]));
  for (const w of words) {
    if (lv && w.lv !== lv) continue;
    const s = out.get(w.t);
    if (!s) continue;
    s.total++;
    const c = deck[wordKey(lang, w.id)];
    if (c) {
      s.seen++;
      if (c.box >= MASTERED_BOX) s.mastered++;
      if (c.due <= now) s.due++;
    }
  }
  return out;
}

export type VocabQuizMode = 'meaning' | 'listen';
export interface VocabQ { word: Word; mode: VocabQuizMode; choices: string[]; answer: string }

/**
 * 4지선다 — 정답 뜻 + 같은 주제의 다른 뜻 → 모자라면 전체에서. 본 적 있는 낱말(상자에 있는 것)을 먼저 낸다.
 * 뜻이 같은 낱말 둘이 보기에 같이 나오지 않도록 글자로 겹침을 거른다.
 */
export function buildQuiz(words: readonly Word[], deck: Deck, lang: LangCode, n: number, mode: VocabQuizMode, rng: Rng, filter?: WordFilter): VocabQ[] {
  const pool = filterWords(words, lang, filter);
  const seen = shuffle(pool.filter((w) => deck[wordKey(lang, w.id)]), rng);
  const rest = shuffle(pool.filter((w) => !deck[wordKey(lang, w.id)]), rng);
  const pick = [...seen, ...rest].slice(0, n);
  return pick.map((w) => {
    const sameTopic = words.filter((x) => x.t === w.t && x.id !== w.id).map((x) => x.ko);
    const all = words.filter((x) => x.id !== w.id).map((x) => x.ko);
    return { word: w, mode, answer: w.ko, choices: makeChoices(w.ko, [sameTopic, all], 4, rng) };
  });
}
