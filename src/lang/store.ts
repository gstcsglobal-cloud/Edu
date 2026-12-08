// 외국어 진도 — localStorage 'chemlab.lang.v1' 한 열쇠(화학 진도 'chemlab.v1' 과 따로).
// 사생활 보호 모드·용량 초과·깨진 JSON 이어도 절대 던지지 않는다: 메모리 사본으로 계속 돌아간다.
import { useSyncExternalStore } from 'react';
import type { LangCode } from './schema';
import { LANGS } from './schema';
import { sanitizeDeck, learn, right, wrong, type Deck } from './engine/srs';
import { addXp, sanitizeStats, emptyStats, DEFAULT_GOAL, GOALS, type Stats } from './engine/stats';

export const LANG_STORAGE_KEY = 'chemlab.lang.v1';

export type Rate = 0.7 | 1;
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
}

export function emptyLangProgress(): LangProgress {
  return { v: 1, last: null, done: {}, placed: {}, deck: {}, stats: emptyStats(), goal: DEFAULT_GOAL, rate: 1 };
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
  if (o.rate === 0.7 || o.rate === 1) p.rate = o.rate;
  return p;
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
export function setGoal(goal: number): void { updateLang((p) => ({ ...p, goal })); }
export function setRate(rate: Rate): void { updateLang((p) => ({ ...p, rate })); }

/** 시험용 */
export function _resetLangForTest(): void { current = null; }
