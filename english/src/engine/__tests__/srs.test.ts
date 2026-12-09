import { describe, it, expect } from 'vitest';
import { review, dueIds, INTERVALS } from '../srs';
import { addDays } from '../time';

describe('SRS — Leitner 5칸', () => {
  const t = '2026-03-02';
  it('처음 본 항목은 1칸, 내일 복습', () => {
    const { card, newlyMastered } = review(undefined, true, t);
    expect(card.box).toBe(1);
    expect(card.due).toBe(addDays(t, 1));
    expect(newlyMastered).toBe(false);
  });
  it('때가 된 카드를 맞히면 한 칸 위 + 칸 간격 뒤에 다시', () => {
    let c = review(undefined, true, t).card;
    const r = review(c, true, addDays(t, 1));
    expect(r.card.box).toBe(2);
    expect(r.newlyMastered).toBe(true);
    expect(r.card.due).toBe(addDays(t, 1 + INTERVALS[2]));
    c = r.card;
    const r3 = review(c, true, c.due);
    expect(r3.card.box).toBe(3);
    expect(r3.newlyMastered).toBe(false); // «익힘»은 한 번만
  });
  it('때가 안 된 카드를 또 맞혀도 칸이 오르지 않는다(반복 농사 막기)', () => {
    const c = review(undefined, true, t).card;
    for (let i = 0; i < 10; i++) {
      const r = review(c, true, t);
      expect(r.card.box).toBe(1);
      expect(r.newlyMastered).toBe(false);
    }
  });
  it('틀리면 1칸으로, 익힘 표시는 남는다(코인 두 번 없음)', () => {
    let c = review(undefined, true, t).card;
    c = review(c, true, addDays(t, 1)).card; // 2칸 · mastered
    const w = review(c, false, addDays(t, 3));
    expect(w.card.box).toBe(1);
    expect(w.card.lapses).toBe(1);
    expect(w.card.mastered).toBe(true);
    const again = review(w.card, true, w.card.due);
    expect(again.card.box).toBe(2);
    expect(again.newlyMastered).toBe(false);
  });
  it('3번 이상 틀리다 익히면 희귀 카드', () => {
    let c = review(undefined, false, t).card;
    c = review(c, false, t).card;
    c = review(c, false, t).card;
    const r = review(c, true, c.due);
    expect(r.newlyMastered).toBe(true);
    expect(r.card.rare).toBe(true);
  });
  it('dueIds — 낮은 칸부터, 때가 된 것만', () => {
    const a = { ...review(undefined, true, t).card, box: 3 as const, due: t };
    const b = { ...review(undefined, true, t).card, box: 1 as const, due: t };
    const c = { ...review(undefined, true, t).card, due: addDays(t, 2) };
    expect(dueIds({ a, b, c }, t)).toEqual(['b', 'a']);
  });
});
