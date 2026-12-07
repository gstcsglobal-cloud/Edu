// 오답 간격 반복 — 라이트너 상자 다섯 칸.
// 틀리면 1번 상자(같은 세션 안에 다시), 복습에서 맞히면 한 칸 올라가고, 마지막 상자에서 맞히면 졸업(목록에서 빠짐).
// 모두 순수 함수: 상태를 받아 새 상태를 돌려준다(저장은 storage.ts 가 맡는다).

export const DAY_MS = 24 * 60 * 60 * 1000;
/** 상자 1..5 의 다음 복습까지 간격(일). 0 = 같은 세션. */
export const INTERVAL_DAYS = [0, 1, 3, 7, 14] as const;
export const LAST_BOX = INTERVAL_DAYS.length;

export interface SrsItem { box: number; due: number }
export type SrsState = Record<string, SrsItem>;

function dueAfter(box: number, now: number): number {
  return now + INTERVAL_DAYS[box - 1] * DAY_MS;
}

/** 틀림 — 어디에 있었든 1번 상자로. */
export function recordWrong(state: SrsState, id: string, now: number): SrsState {
  return { ...state, [id]: { box: 1, due: dueAfter(1, now) } };
}

/** 복습에서 맞힘 — 한 칸 위로. 마지막 상자에서 맞히면 졸업. 목록에 없던 문항은 그대로 둔다. */
export function recordRight(state: SrsState, id: string, now: number): SrsState {
  const cur = state[id];
  if (!cur) return state;
  const next = { ...state };
  if (cur.box >= LAST_BOX) {
    delete next[id];
    return next;
  }
  const box = cur.box + 1;
  next[id] = { box, due: dueAfter(box, now) };
  return next;
}

/** 지금 복습할 문항 id — 오래 기다린 것부터. */
export function dueQuestions(state: SrsState, now: number): string[] {
  return Object.entries(state)
    .filter(([, it]) => it.due <= now)
    .sort((a, b) => a[1].due - b[1].due || a[0].localeCompare(b[0]))
    .map(([id]) => id);
}

/** 저장소에서 읽은 값이 망가졌어도 쓸 수 있는 것만 남긴다. */
export function sanitizeSrs(raw: unknown): SrsState {
  const out: SrsState = {};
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
