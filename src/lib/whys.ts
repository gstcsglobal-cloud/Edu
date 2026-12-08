// «왜?» 꼬리물기 — 카드의 whys 나무를 화면이 쓰기 좋게 펴고·세고·거르고·찾는 순수 함수(저장은 whyRead.ts).
// 콘텐츠는 손으로 쓰는 JSON 이라 형식이 어긋날 수 있다: 화면이 죽지 않게 먼저 sanitizeWhys 로 다듬는다.
import type { Lesson, Level, Why } from '../content/schema';
import { levelRank } from './level';
import { choseong, normalizeQuery } from './glossarySearch';

/** schema 약속: 깊이 최대 5. 그보다 깊은 것은 화면에 올리지 않는다(무한 재귀 방어 겸). */
export const MAX_WHY_DEPTH = 5;

/** 나무 안의 자리 — 뿌리부터 고른 번호들. [] = 맨 위 질문 목록. */
export type WhyPath = number[];

/** q·a 가 글자가 아닌 항목은 버리고, more 는 깊이 5 까지만 남긴다. */
export function sanitizeWhys(raw: unknown, depth = 1): Why[] {
  if (!Array.isArray(raw) || depth > MAX_WHY_DEPTH) return [];
  const out: Why[] = [];
  for (const it of raw) {
    if (!it || typeof it !== 'object') continue;
    const o = it as Record<string, unknown>;
    if (typeof o.q !== 'string' || !o.q.trim() || typeof o.a !== 'string') continue;
    const w: Why = { q: o.q.trim(), a: o.a };
    if (typeof o.level === 'string') w.level = o.level as Level;
    const more = sanitizeWhys(o.more, depth + 1);
    if (more.length) w.more = more;
    out.push(w);
  }
  return out;
}

/** 자리에 있는 질문. 없는 자리면 undefined. */
export function whyAt(whys: readonly Why[], path: WhyPath): Why | undefined {
  let list: readonly Why[] | undefined = whys;
  let cur: Why | undefined;
  for (const i of path) {
    cur = list?.[i];
    if (!cur) return undefined;
    list = cur.more;
  }
  return cur;
}

/** 뿌리 → 그 자리까지 지나온 질문들(빵부스러기). 중간에 끊기면 거기까지만. */
export function whyTrail(whys: readonly Why[], path: WhyPath): Why[] {
  const out: Why[] = [];
  let list: readonly Why[] | undefined = whys;
  for (const i of path) {
    const w: Why | undefined = list?.[i];
    if (!w) break;
    out.push(w);
    list = w.more;
  }
  return out;
}

export interface FlatWhy { why: Why; path: WhyPath; depth: number; trail: string[] }

/** 앞 순서(부모 → 자식)로 편다. trail = 뿌리부터 자기까지의 질문 글. */
export function flattenWhys(whys: readonly Why[]): FlatWhy[] {
  const out: FlatWhy[] = [];
  const walk = (list: readonly Why[] | undefined, path: WhyPath, trail: string[]) => {
    if (!list || path.length >= MAX_WHY_DEPTH) return;
    list.forEach((w, i) => {
      const p = [...path, i];
      const t = [...trail, w.q];
      out.push({ why: w, path: p, depth: p.length, trail: t });
      walk(w.more, p, t);
    });
  };
  walk(whys, [], []);
  return out;
}

export function countWhys(whys: readonly Why[] | undefined): number {
  return whys ? flattenWhys(whys).length : 0;
}

/** 가장 깊은 꼬리(1 = 꼬리 없음). 빈 목록은 0. */
export function whyDepth(whys: readonly Why[] | undefined): number {
  return whys ? flattenWhys(whys).reduce((m, f) => Math.max(m, f.depth), 0) : 0;
}

/** 고른 깊이에서 바로 보일 것과 «심화 질문 N개 더»로 접을 것. 원래 순서와 번호(i)를 지킨다. */
export function splitWhysByLevel(list: readonly Why[] | undefined, setting: Level): { shown: { why: Why; i: number }[]; folded: { why: Why; i: number }[] } {
  const shown: { why: Why; i: number }[] = [], folded: { why: Why; i: number }[] = [];
  (list ?? []).forEach((why, i) => (levelRank(why.level) <= levelRank(setting) ? shown : folded).push({ why, i }));
  return { shown, folded };
}

/** 읽음 표시 열쇠 — 카드 순서가 바뀌어도 살아남게 «레슨 + 질문 글»로. */
export function whyKey(lessonId: string, q: string): string {
  return `${lessonId}|${normalizeQuery(q)}`;
}

// ── 모아 보기(#/whys) ──

export interface WhyEntry extends FlatWhy {
  lessonId: string;
  lessonNo: number;
  lessonTitle: string;
  /** 레슨 cards 배열 안의 번호(깊이 거르기 전) */
  cardIndex: number;
  cardTitle: string;
  /** 그 카드의 whys(다듬은 것) — 같은 꼬리물기 화면을 이 자리에서 열려고 */
  root: Why[];
}

export function collectWhys(lessons: readonly Pick<Lesson, 'id' | 'no' | 'title' | 'cards'>[]): WhyEntry[] {
  const out: WhyEntry[] = [];
  for (const l of lessons) {
    if (!Array.isArray(l.cards)) continue;
    l.cards.forEach((c, cardIndex) => {
      const root = sanitizeWhys(c?.whys);
      for (const f of flattenWhys(root)) {
        out.push({ ...f, lessonId: l.id, lessonNo: l.no, lessonTitle: l.title, cardIndex, cardTitle: c.title ?? '', root });
      }
    });
  }
  return out;
}

/** 검색용으로 답의 표시 글자(**, [[ ]])를 걷어 낸다. */
export function plainWhyText(s: string): string {
  return s.replace(/\*\*/g, '').replace(/\[\[([^\]]+)\]\]/g, '$1');
}

export interface IndexedWhy { e: WhyEntry; q: string; a: string; cho: string }

export function indexWhys(entries: readonly WhyEntry[]): IndexedWhy[] {
  return entries.map((e) => {
    const q = normalizeQuery(plainWhyText(e.why.q));
    return { e, q, a: normalizeQuery(plainWhyText(e.why.a)), cho: choseong(q) };
  });
}

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const isAllCho = (q: string) => q.length > 0 && [...q].every((c) => CHO.includes(c));

/** 빈 검색 = 맨 위 질문만(꼬리는 그 안에서 연다). 검색하면 모든 깊이에서: 질문에서 맞은 것 먼저, 답에서만 맞은 것은 뒤로.
 *  각 무리 안에서는 레슨·카드 순서를 지킨다. 초성만 치면 질문의 초성과 맞춘다. */
export function searchWhys(index: readonly IndexedWhy[], query: string): WhyEntry[] {
  const q = normalizeQuery(query);
  if (!q) return index.filter((x) => x.e.depth === 1).map((x) => x.e);
  const cho = isAllCho(q);
  const inQ: WhyEntry[] = [], inA: WhyEntry[] = [];
  for (const x of index) {
    if (cho) { if (x.cho.includes(q)) inQ.push(x.e); continue; }
    if (x.q.includes(q)) inQ.push(x.e);
    else if (x.a.includes(q)) inA.push(x.e);
  }
  return [...inQ, ...inA];
}

/** 레슨별로 묶는다(들어온 순서 그대로). */
export function groupByLesson<T extends { lessonId: string }>(list: readonly T[]): { lessonId: string; items: T[] }[] {
  const m = new Map<string, T[]>();
  for (const it of list) {
    const g = m.get(it.lessonId);
    if (g) g.push(it); else m.set(it.lessonId, [it]);
  }
  return [...m].map(([lessonId, items]) => ({ lessonId, items }));
}
