// 외국어 간격 반복 — 화학 레슨의 라이트너 상자(src/lib/srs.ts)와 같은 생각, 다른 점 둘:
// 1) 단어는 «틀린 것»만이 아니라 «배운 것» 전부가 상자에 들어간다(레슨을 마치면 1번 상자, 다음 날 복습).
// 2) 마지막 상자에서 맞혀도 지우지 않는다 — «외운 단어» 수를 세야 하고, 두 달 뒤 한 번 더 확인한다.
// 순수 함수만. 저장은 store.ts.

export const DAY_MS = 24 * 60 * 60 * 1000;
/** 상자 1..6 의 다음 복습까지(일). */
export const INTERVAL_DAYS = [0, 1, 3, 7, 16, 35] as const;
export const LAST_BOX = INTERVAL_DAYS.length;
/** 마지막 상자에서 또 맞혔을 때 */
export const KEEP_DAYS = 60;
/** 이 상자 이상이면 «외웠다»로 센다 */
export const MASTERED_BOX = 4;

export interface Card { box: number; due: number }
export type Deck = Record<string, Card>;

/** 레슨에서 새로 배운 것 — 없던 것만 1번 상자, 복습은 내일부터. */
export function learn(deck: Deck, ids: readonly string[], now: number): Deck {
  let out = deck;
  for (const id of ids) {
    if (out[id]) continue;
    if (out === deck) out = { ...deck };
    out[id] = { box: 1, due: now + DAY_MS };
  }
  return out;
}

/** 틀림 — 1번 상자, 바로 다시. */
export function wrong(deck: Deck, id: string, now: number): Deck {
  return { ...deck, [id]: { box: 1, due: now } };
}

/** 맞힘 — 한 칸 위로(상자에 없던 것은 그대로). */
export function right(deck: Deck, id: string, now: number): Deck {
  const cur = deck[id];
  if (!cur) return deck;
  if (cur.box >= LAST_BOX) return { ...deck, [id]: { box: LAST_BOX, due: now + KEEP_DAYS * DAY_MS } };
  const box = cur.box + 1;
  return { ...deck, [id]: { box, due: now + INTERVAL_DAYS[box - 1] * DAY_MS } };
}

/** 지금 복습할 카드 — 오래 기다린 것부터, 낮은 상자부터. */
export function dueIds(deck: Deck, now: number, only?: (id: string) => boolean): string[] {
  return Object.entries(deck)
    .filter(([id, c]) => c.due <= now && (!only || only(id)))
    .sort((a, b) => a[1].due - b[1].due || a[1].box - b[1].box || a[0].localeCompare(b[0]))
    .map(([id]) => id);
}

export function masteredCount(deck: Deck, only?: (id: string) => boolean): number {
  return Object.entries(deck).filter(([id, c]) => c.box >= MASTERED_BOX && (!only || only(id))).length;
}

export function sanitizeDeck(raw: unknown): Deck {
  const out: Deck = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const { box, due } = v as Record<string, unknown>;
    if (typeof box === 'number' && typeof due === 'number' && box >= 1 && box <= LAST_BOX && Number.isFinite(due)) {
      out[id] = { box: Math.floor(box), due };
    }
  }
  return out;
}
