import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN08');
const all = allText(l);

describe('MN08 펌프·팬·전동기 보전 — 숫자 검산', () => {
  it('풀이 ①: PI A = 420 ÷ 150 = 2.8, B = 9 ÷ 8 = 1.125, 최소 5 MΩ', () => {
    expect(420 / 150).toBeCloseTo(2.8, 12); expect(9 / 8).toBe(1.125);
    expect(420 / 150 >= 2).toBe(true); expect(9 / 8 < 2).toBe(true); expect(8 > 5).toBe(true);
    const ex = text(card(l, '풀이 ①'));
    has(ex, 'PI = 420 ÷ 150 = **2.8**'); has(ex, 'PI = 9 ÷ 8 = **1.125**');
  });

  it('q4: 600 ÷ 250 = 2.4 · 오답 0.42 / 350', () => {
    expect(600 / 250).toBe(2.4); expect(fmt(250 / 600, 2)).toBe('0.42'); expect(600 - 250).toBe(350);
    expect(correct(quiz(l, 'MN08-q4'))).toBe('2.4 — 양호');
  });

  it('풀이 ②: 80 ÷ 200 = 40 %, 권장 140~240, MTBF 8,760 ÷ 6 = 1,460 h → 8,760 h (6배)', () => {
    expect(80 / 200).toBe(0.4); expect(200 * 0.7).toBe(140); expect(200 * 1.2).toBe(240);
    expect(8760 / 6).toBe(1460); expect(8760 / 1460).toBe(6);
    const ex = text(card(l, '풀이 ②'));
    for (const s of ['80 ÷ 200 = **40 %**', '200 × 0.7 ~ 200 × 1.2 = **140 ~ 240 L/min**', '8,760 h ÷ 6 = **1,460 h**', '8,760 ÷ 1 = **8,760 h**']) has(ex, s);
  });

  it('q5: 90 ÷ 150 = 60 %, 권장 105~180 · 오답 167 % / 40 %', () => {
    expect(90 / 150).toBe(0.6); expect(150 * 0.7).toBeCloseTo(105, 10); expect(150 * 1.2).toBe(180);
    expect(Math.round(150 / 90 * 100)).toBe(167); expect((150 - 90) / 150).toBe(0.4);
    expect(correct(quiz(l, 'MN08-q5'))).toContain('60 %');
    has(quiz(l, 'MN08-q5').options[0].why, '105~180 L/min');
  });

  it('q6: 800 ÷ 64 = 12.5 mm · 오답 8 / 50 / 1.25', () => {
    expect(800 / 64).toBe(12.5); expect(800 / 100).toBe(8); expect(800 / 16).toBe(50); expect(800 / 640).toBe(1.25);
    expect(correct(quiz(l, 'MN08-q6'))).toBe('12.5 mm');
  });

  it('기준값 글자: 5 MΩ · PI 2.0 · 0.05 mm · 스팬 ÷ 64 · BEP 70~120 %', () => {
    for (const s of ['**5 MΩ**', '**0.05 mm 이하**', '스팬 길이 ÷ 64', 'BEP 70~120 %', '1,460 h → 목표']) has(all, s);
  });
});
