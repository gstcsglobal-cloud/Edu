// 외국어 진도 — localStorage 'chemlab.lang.v1' 한 열쇠(화학 진도 'chemlab.v1' 과 따로).
// 사생활 보호 모드·용량 초과·깨진 JSON 이어도 절대 던지지 않는다: 메모리 사본으로 계속 돌아간다.
import { useSyncExternalStore } from 'react';
import type { LangCode } from './schema';
import { LANGS } from './schema';
import { sanitizeDeck, learn, right, wrong, type Deck } from './engine/srs';
import { addXp, dayKey, sanitizeStats, emptyStats, DEFAULT_GOAL, GOALS, XP_CORRECT, type Stats } from './engine/stats';

export const LANG_STORAGE_KEY = 'chemlab.lang.v1';

/** 읽기 속도 — 0.7·1 이 예전 값, 0.85·1.15 는 설정 화면에서 더했다 */
export const RATES = [0.7, 0.85, 1, 1.15] as const;
export type Rate = (typeof RATES)[number];

/** 단어장(1,000 낱말) — 레슨 문항과 따로 센다. 열쇠는 «언어:낱말 id»(ja:v0001). */
export interface VocabProgress {
  deck: Deck;
  /** 언어별 «오늘 새로 본 낱말 수» — 하루 새 단어 한도 */
  fresh: Record<string, { day: string; n: number }>;
}
export const emptyVocab = (): VocabProgress => ({ deck: {}, fresh: {} });

export interface LangProgress {
  v: 1;
  /** 마지막으로 고른 언어 */
  last: LangCode | null;
  /** 레슨 id → 처음 끝낸 시각 */
  done: Record<string, number>;
  /** 배치 시험으로 건너뛴 단원 id → 시각 */
  placed: Record<string, number>;
  deck: Deck;
  stats: Stats;
  goal: number;
  rate: Rate;
  /** 나중에 더한 칸 — 옛 저장값에 없으면 빈 단어장 */
  vocab: VocabProgress;
}

export function emptyLangProgress(): LangProgress {
  return { v: 1, last: null, done: {}, placed: {}, deck: {}, stats: emptyStats(), goal: DEFAULT_GOAL, rate: 1, vocab: emptyVocab() };
}

const stamps = (raw: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
  }
  return out;
};

export function sanitizeLang(raw: unknown): LangProgress {
  const p = emptyLangProgress();
  if (!raw || typeof raw !== 'object') return p;
  const o = raw as Record<string, unknown>;
  if (typeof o.last === 'string' && (LANGS as readonly string[]).includes(o.last)) p.last = o.last as LangCode;
  p.done = stamps(o.done);
  p.placed = stamps(o.placed);
  p.deck = sanitizeDeck(o.deck);
  p.stats = sanitizeStats(o.stats);
  if (typeof o.goal === 'number' && (GOALS as readonly number[]).includes(o.goal)) p.goal = o.goal;
  if ((RATES as readonly unknown[]).includes(o.rate)) p.rate = o.rate as Rate;
  p.vocab = sanitizeVocab(o.vocab);
  return p;
}

export function sanitizeVocab(raw: unknown): VocabProgress {
  const v = emptyVocab();
  if (!raw || typeof raw !== 'object') return v;
  const o = raw as Record<string, unknown>;
  v.deck = sanitizeDeck(o.deck);
  if (o.fresh && typeof o.fresh === 'object') {
    for (const [k, x] of Object.entries(o.fresh as Record<string, unknown>)) {
      if (!(LANGS as readonly string[]).includes(k) || !x || typeof x !== 'object') continue;
      const { day, n } = x as Record<string, unknown>;
      if (typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && typeof n === 'number' && Number.isFinite(n) && n >= 0) v.fresh[k] = { day, n: Math.floor(n) };
    }
  }
  return v;
}

function readStore(): LangProgress {
  try {
    const s = globalThis.localStorage?.getItem(LANG_STORAGE_KEY);
    return s ? sanitizeLang(JSON.parse(s)) : emptyLangProgress();
  } catch {
    return emptyLangProgress();
  }
}
function writeStore(p: LangProgress): void {
  try { globalThis.localStorage?.setItem(LANG_STORAGE_KEY, JSON.stringify(p)); } catch { /* 메모리 사본으로 계속 */ }
}

let current: LangProgress | null = null;
const listeners = new Set<() => void>();

export function getLang(): LangProgress {
  if (!current) current = readStore();
  return current;
}
export function updateLang(fn: (p: LangProgress) => LangProgress): LangProgress {
  let next: LangProgress;
  try { next = fn(getLang()); } catch { return getLang(); }
  current = next;
  writeStore(next);
  for (const l of listeners) { try { l(); } catch { /* 구독자 오류가 저장을 막지 않게 */ } }
  return next;
}
export function subscribeLang(l: () => void): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
export function useLang(): LangProgress {
  return useSyncExternalStore(subscribeLang, getLang, getLang);
}

// ── 동작
export function setLast(lang: LangCode): void {
  if (getLang().last !== lang) updateLang((p) => ({ ...p, last: lang }));
}
export function answer(itemId: string, ok: boolean, xp: number, now = Date.now()): void {
  updateLang((p) => ({
    ...p,
    deck: ok ? right(p.deck, itemId, now) : wrong(p.deck, itemId, now),
    stats: ok ? addXp(p.stats, xp, now) : p.stats,
  }));
}
export function finishLesson(lessonId: string, learnedIds: readonly string[], bonus: number, now = Date.now()): void {
  updateLang((p) => ({
    ...p,
    done: p.done[lessonId] ? p.done : { ...p.done, [lessonId]: now },
    deck: learn(p.deck, learnedIds, now),
    stats: addXp(p.stats, bonus, now),
  }));
}
export function placeUnits(unitIds: readonly string[], now = Date.now()): void {
  updateLang((p) => {
    const placed = { ...p.placed };
    for (const id of unitIds) if (!placed[id]) placed[id] = now;
    return { ...p, placed };
  });
}
export function setGoal(goal: number): void {
  if ((GOALS as readonly number[]).includes(goal)) updateLang((p) => ({ ...p, goal }));
}
export function setRate(rate: number): void {
  if ((RATES as readonly number[]).includes(rate)) updateLang((p) => ({ ...p, rate: rate as Rate }));
}

// ── 단어장 — 레슨 상자(deck)와 섞이지 않는다. 맞히면 XP 는 같이 쌓인다(하루 목표).
export function vocabLearn(key: string, lang: LangCode, ok: boolean, now = Date.now()): void {
  updateLang((p) => {
    const isNew = !p.vocab.deck[key];
    let deck = isNew ? learn(p.vocab.deck, [key], now) : p.vocab.deck;
    // 처음 보는 카드: «알았어요» = 내일, «다시» = 바로 다시. 본 적 있는 카드: 상자 한 칸 위/1번으로.
    if (isNew) { if (!ok) deck = wrong(deck, key, now); } else deck = ok ? right(deck, key, now) : wrong(deck, key, now);
    const today = dayKey(now);
    const f = p.vocab.fresh[lang];
    const fresh = isNew ? { ...p.vocab.fresh, [lang]: { day: today, n: (f && f.day === today ? f.n : 0) + 1 } } : p.vocab.fresh;
    return { ...p, vocab: { deck, fresh }, stats: ok ? addXp(p.stats, XP_CORRECT, now) : p.stats };
  });
}
/** 4지선다 — 상자에 있는 낱말만 오르내린다(퀴즈로 새 낱말을 상자에 넣지 않는다). */
export function vocabAnswer(key: string, ok: boolean, now = Date.now()): void {
  updateLang((p) => {
    const has = !!p.vocab.deck[key];
    const deck = !has ? p.vocab.deck : ok ? right(p.vocab.deck, key, now) : wrong(p.vocab.deck, key, now);
    return { ...p, vocab: { ...p.vocab, deck }, stats: ok ? addXp(p.stats, XP_CORRECT, now) : p.stats };
  });
}

/** 시험용 */
export function _resetLangForTest(): void { current = null; }
