// DR06 나사·용접·배관 — 피치(25.4 ÷ TPI), 테이퍼 각, 필릿 a·z, 직관 절단 길이 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR06');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR06 에 «${s}» 없음`).toBe(true);
const IN = 25.4;

describe('DR06 숫자 검산', () => {
  it('1/4-20 UNC 피치 1.27 · 1/4 inch 6.35 · M6 와 0.35 차 · q5 오답 0.79', () => {
    expect((IN / 20).toFixed(2)).toBe('1.27'); expect((IN / 4).toFixed(2)).toBe('6.35');
    expect((6.35 - 6).toFixed(2)).toBe('0.35');
    has('6.35 − 6 = 0.35 mm'); has('25.4 ÷ 20 = 1.27 mm');
    const q = quiz(L, 'DR06-q5');
    expect(correct(q)).toBe(`${(IN / 20).toFixed(2)} mm`);
    expect(q.options.map((o) => o.text)).toEqual([`${(20 / IN).toFixed(2)} mm`, '1.27 mm', `${(0.25 * IN).toFixed(2)} mm`, '1.25 mm']);
  });

  it('풀이 ①: 18 TPI 1.411 · 19 TPI 1.337 · 차 0.074 · 8산 0.59 · 피치의 40 % 넘음', () => {
    const p18 = IN / 18, p19 = IN / 19, d = p18 - p19;
    expect(p18.toFixed(3)).toBe('1.411'); expect(p19.toFixed(3)).toBe('1.337'); expect(d.toFixed(3)).toBe('0.074');
    expect((8 * 0.074).toFixed(2)).toBe('0.59'); expect((8 * d).toFixed(2)).toBe('0.59');
    expect((0.59 / 1.411).toFixed(2)).toBe('0.42'); expect(0.59 / 1.411).toBeGreaterThan(0.4);
    expect((2 * d).toFixed(3)).toBe('0.149');
    const ex = text(card(L, '풀이 ①'));
    for (const s of ['25.4 ÷ 18 ≈ 1.411 mm', '25.4 ÷ 19 ≈ 1.337 mm', '1.411 − 1.337 = 0.074 mm', '8 × 0.074 ≈ 0.59 mm', '0.59 ÷ 1.411 ≈ 0.42']) expect(ex).toContain(s);
    has('1산 0.074 mm, 2산 0.149 mm');
  });

  it('테이퍼 1 : 16 → 한쪽 기울기 1/32, tan⁻¹ ≈ 1.79°', () => {
    expect(((Math.atan(1 / 32) * 180) / Math.PI).toFixed(2)).toBe('1.79');
    has('tan⁻¹(1/32) ≈ 1.79°');
  });

  it('1/4" 관 바깥 지름 0.540 inch ≈ 13.7 mm · 안지름 0.364 inch ≈ 9.2 mm', () => {
    expect((0.54 * IN).toFixed(1)).toBe('13.7'); expect((0.364 * IN).toFixed(1)).toBe('9.2');
    has('0.540 × 25.4 ≈ 13.7 mm'); has('0.364 inch, 약 9.2 mm');
  });

  it('필릿: z = a × √2 (a5 → 7.07), 1/4" 다리 6.35 → 목 4.49, q6 a4 → 5.66 (오답 2.83 · 4 · 8)', () => {
    expect((5 * Math.SQRT2).toFixed(2)).toBe('7.07');
    expect((0.25 * IN).toFixed(2)).toBe('6.35');
    expect((6.35 / Math.SQRT2).toFixed(2)).toBe('4.49');
    expect(Math.round((Math.SQRT2 - 1) * 100)).toBe(41);
    const ex = text(card(L, '풀이 ②'));
    for (const s of ['z = 5 × √2 ≈ 5 × 1.414 = 7.07 mm', '0.25 × 25.4 = 6.35 mm', '6.35 ÷ √2 ≈ 4.49 mm', '√2 배(약 41 %)']) expect(ex).toContain(s);
    const q = quiz(L, 'DR06-q6');
    expect(correct(q)).toBe(`약 ${(4 * Math.SQRT2).toFixed(2)} mm`);
    expect(q.options.map((o) => o.text)).toEqual([`약 ${(4 / Math.SQRT2).toFixed(2)} mm`, '4 mm', '약 5.66 mm', `${4 * 2} mm`]);
  });

  it('직관 절단 길이 1,000 − 2 × 38 = 924', () => {
    expect(1000 - 2 * 38).toBe(924);
    has('1,000 − 2 × 38 = 924 mm');
  });
});
