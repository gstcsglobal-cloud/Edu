import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN01');
const all = allText(l);

describe('MN01 보전의 종류 — 숫자 검산', () => {
  it('풀이 ①: 고장 1회 230만 원, BM 460 vs PM 195만 원/년, 차이 265 · 효과 없는 PM 494', () => {
    const failCost = 50 + 6 * 30;
    expect(failCost).toBe(230);
    const bm = 2 * failCost;
    const pm = 2 * 40 + 0.5 * failCost;
    expect(bm).toBe(460);
    expect(pm).toBe(195);
    expect(bm - pm).toBe(265);
    expect(fmt(2 * 40 + 1.8 * failCost, 0)).toBe('494');
    const ex = text(card(l, '풀이 ①'));
    for (const s of ['**230만 원**', '**460만 원/년**', '80만 원/년', '115만 원/년', '**195만 원/년**', '265만 원/년', '494만 원']) has(ex, s);
  });

  it('q4: 정답 195만 원 · 오답 80(예방만) / 105(정지 손실 누락) / 460(BM)', () => {
    const q = quiz(l, 'MN01-q4');
    expect(correct(q)).toBe('195만 원');
    expect(2 * 40 + 0.5 * 50).toBe(105);
    expect(q.options.map((o) => o.text)).toEqual(['80만 원', '195만 원', '105만 원', '460만 원']);
    expect(q.options[2].why).toContain('80 + 0.5 × 50 = 105');
  });

  it('OEE: 0.90 × 0.95 × 0.99 = 84.6 % · 오답 평균 94.7 / 두 항 85.5', () => {
    expect(fmt(0.9 * 0.95 * 0.99 * 100, 1)).toBe('84.6');
    expect(fmt((90 + 95 + 99) / 3, 1)).toBe('94.7');
    expect(fmt(0.9 * 0.95 * 100, 1)).toBe('85.5');
    expect(90 * 0.95).toBe(85.5);
    const q = quiz(l, 'MN01-q5');
    expect(correct(q)).toBe('약 84.6 %');
    has(q.options[0].text, '94.7'); has(q.options[3].text, '85.5');
    has(all, '90 × 0.95 = 85.5시간어치');
  });

  it('P–F 간격 8주 → 측정 4주 이하(절반)', () => {
    expect(8 / 2).toBe(4);
    has(text(card(l, 'P–F 간격')), '약 8주라면, 4주 이하');
    expect(correct(quiz(l, 'MN01-q6'))).toBe('4주 이하마다');
  });
});
