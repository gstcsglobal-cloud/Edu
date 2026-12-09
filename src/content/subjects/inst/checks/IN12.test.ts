import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN12');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
const leaked = (slm: number, s: number) => (slm / 60) * s; // L

describe('IN12 화염 감시 — 숫자 검산', () => {
  it('새어 든 연료: 10 SLM × 3 s = 0.5 L · q3 12 SLM → 0.6 (오답 0.4·36)', () => {
    expect(f(leaked(10, 3), 1)).toBe('0.5');
    has(text(card(l, '몇 초에 얼마나')), '10 ÷ 60 × 3 = **0.5 L**');
    expect(f(leaked(12, 3), 1)).toBe('0.6');
    expect(f(leaked(12, 2), 1)).toBe('0.4');
    expect(12 * 3).toBe(36);
    expect(correct(quiz(l, 'IN12-q3'))).toBe('약 0.6 L');
    expect([1, 2].map((i) => opt('IN12-q3', i))).toEqual(['약 0.4 L', '약 36 L']);
  });

  it('풀이 ①: 0.5 L / 20 L = 2.5 vol% → 50 %LEL(5.0) · 56.8 %LEL(4.4) · 메탄+CDA 8.3 vol%', () => {
    expect(f(0.5 / 20 * 100, 1)).toBe('2.5');
    expect(f(2.5 / 5.0 * 100, 0)).toBe('50');
    expect(f(2.5 / 4.4 * 100, 1)).toBe('56.8');
    const x = 10 / (10 + 110) * 100;
    expect(f(x, 1)).toBe('8.3');
    expect(x > 5.0 && x < 15.0).toBe(true);
    const c = text(card(l, '풀이 ①'));
    for (const s of ['10 ÷ 60 × (2 + 1) = 0.5 L', '0.5 ÷ 20 × 100 = 2.5 vol%', '2.5 ÷ 5.0 × 100 = 50 %LEL', '2.5 ÷ 4.4 × 100 = 56.8 %LEL', '10 ÷ (10 + 110) × 100 = 8.3 vol%']) has(c, s);
    has(why, '20 L 공간에 0.5 L 면 2.5 vol%');
  });

  it('풀이 ②·q7: (80 − 20) ÷ 5 = 12 주 · (80 − 40) ÷ 5 = 8 주 · 오답 4 주', () => {
    expect((80 - 20) / 5).toBe(12);
    expect((80 - 40) / 5).toBe(8);
    expect((40 - 20) / 5).toBe(4);
    const c = text(card(l, '풀이 ②'));
    has(c, '(80 − 20) ÷ 5 = 12 주'); has(c, '(80 − 40) ÷ 5 = 8 주');
    expect(correct(quiz(l, 'IN12-q7'))).toBe('8 주');
    expect([0, 2].map((i) => opt('IN12-q7', i))).toEqual(['12 주', '4 주']);
    has(text(card(l, '정리')), '40 % 청소면 8 주');
  });
});
