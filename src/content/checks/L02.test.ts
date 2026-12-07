import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from './_lesson';

const L = load('L02');

describe('L02 숫자', () => {
  it('염소 평균 원자량 35.45', () => {
    const a = 34.969 * 0.7576, b = 36.966 * 0.2424;
    const t = text(card(L, '염소의 평균 원자량'));
    expect(shows(t, a, 4)).toBe(true);
    expect(shows(t, b, 4)).toBe(true);
    expect(shows(t, a + b, 4)).toBe(true);
    expect((a + b).toFixed(2)).toBe('35.45');
    // 정밀 동위원소 질량(AME2020)으로도 35.45
    expect((34.968853 * 0.7576 + 36.965903 * 0.2424).toFixed(2)).toBe('35.45');
  });

  it('탄소 평균 원자량 12.011', () => {
    const c = 0.9893 * 12 + 0.0107 * 13.00335;
    expect(c.toFixed(3)).toBe('12.011');
  });

  it('q5 ¹⁸O 중성자 = 18 − 8', () => {
    expect(correct(quiz(L, 'L02-q5'))).toBe(`${18 - 8}개`);
  });

  it('q6 붕소 평균 원자량 10.81 과 오답값', () => {
    const q = quiz(L, 'L02-q6');
    expect(correct(q)).toBe((10.013 * 0.199 + 11.009 * 0.801).toFixed(2));
    const texts = q.options.map((o) => o.text);
    expect(texts).toContain(((10.013 + 11.009) / 2).toFixed(2));
    expect(texts).toContain((10.013 * 0.801 + 11.009 * 0.199).toFixed(2));
    expect(texts).toContain((10.013 + 11.009).toFixed(2));
  });

  it('전자 질량 ≈ 양성자의 1/1836', () => {
    expect(Math.round(1.67262e-27 / 9.10938e-31)).toBe(1836);
  });

  it('¹⁶O 질량 결손: 8(p+e) + 8n ≈ 16.13 u', () => {
    expect((8 * 1.007825 + 8 * 1.008665).toFixed(2)).toBe('16.13');
  });
});
