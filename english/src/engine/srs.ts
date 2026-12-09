// 간격 반복 — Leitner 5칸. 맞히면 한 칸 위로(그 칸의 간격 뒤에 다시), 틀리면 1칸으로.
// 반복 «농사» 막기: 아직 때가 안 된(due 전) 카드를 또 맞혀도 칸이 오르지 않는다 → 코인도 없다.
import type { SrsCard } from './types';
import { addDays } from './time';

/** 칸별 다음 복습까지 날 수: 1칸=1일, 2칸=2일, 3칸=4일, 4칸=7일, 5칸=14일 */
export const INTERVALS: Record<SrsCard['box'], number> = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 };
export const MASTER_BOX = 2;
export const RARE_WRONGS = 3;

export function newCard(today: string): SrsCard {
  return { box: 1, due: addDays(today, INTERVALS[1]), seen: 0, correct: 0, wrong: 0, lapses: 0, mastered: false, first: today, last: today };
}

export const isDue = (c: SrsCard, today: string) => c.due <= today;

export type ReviewOut = { card: SrsCard; newlyMastered: boolean; promoted: boolean };

/** 한 번 답한 결과를 카드에 반영한다(순수 함수). card 가 없으면 처음 본 것. */
export function review(card: SrsCard | undefined, correct: boolean, today: string): ReviewOut {
  if (!card) {
    // 처음 만남 — 1칸에서 시작, 내일 복습(맞혀도 바로 2칸으로 올리지 않는다: 하루 뒤에 기억하는지가 «익힘»)
    const c = newCard(today);
    return { card: { ...c, seen: 1, correct: correct ? 1 : 0, wrong: correct ? 0 : 1 }, newlyMastered: false, promoted: false };
  }
  const c: SrsCard = { ...card, seen: card.seen + 1, last: today };
  if (correct) {
    c.correct++;
    if (!isDue(card, today)) return { card: c, newlyMastered: false, promoted: false };
    const box = Math.min(5, card.box + 1) as SrsCard['box'];
    c.box = box;
    c.due = addDays(today, INTERVALS[box]);
    let newlyMastered = false;
    if (box >= MASTER_BOX && !card.mastered) {
      c.mastered = true;
      c.masteredAt = today;
      c.rare = card.wrong >= RARE_WRONGS;
      newlyMastered = true;
    }
    return { card: c, newlyMastered, promoted: box > card.box };
  }
  c.wrong++;
  if (card.box >= 2) c.lapses++;
  c.box = 1;
  c.due = addDays(today, INTERVALS[1]);
  return { card: c, newlyMastered: false, promoted: false };
}

/** 오늘 다시 볼 것 — 낮은 칸·오래된 것부터 */
export function dueIds(srs: Record<string, SrsCard>, today: string, limit = Infinity): string[] {
  return Object.entries(srs)
    .filter(([, c]) => isDue(c, today))
    .sort(([, a], [, b]) => a.box - b.box || a.due.localeCompare(b.due))
    .slice(0, limit)
    .map(([id]) => id);
}

export const masteredIds = (srs: Record<string, SrsCard>) => Object.keys(srs).filter((id) => srs[id].mastered);
