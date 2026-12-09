import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN09');
const all = allText(l);
// CODATA/SI 2019 정의값
const R = 8.314462618, F = 96485.33212;
const nernst = (Tk: number) => (R * Tk * Math.LN10) / F * 1000; // mV/pH

describe('MN09 버너·히터·센서 보전 — 숫자 검산', () => {
  it('pH 이론 기울기 2.303RT/F: 25 °C 59.16 · 35 °C 61.14 mV/pH', () => {
    expect(fmt(nernst(298.15), 2)).toBe('59.16');
    expect(fmt(59.16 * 308.15 / 298.15, 2)).toBe('61.14');
    expect(fmt(2.303 * 8.314 * 298.15 / 96485, 4)).toBe('0.0592'); // 어림 상수로 한 줄 계산
    expect(fmt(Math.LN10 * R * 298.15 / F, 5)).toBe('0.05916');
    has(all, '2.303 × 8.314 × 298.15 ÷ 96,485 ≈ 0.0592 V');
    has(all, '59.16 mV/pH'); has(all, '59.16 × 308.15 ÷ 298.15 ≈ 61.14 mV/pH');
  });

  it('히터: 220² ÷ 2,000 = 24.2 Ω · 셋째 28.0 Ω 은 15.7 % 높다 · 전력 1,729 W(약 14 % 감소)', () => {
    expect(220 ** 2 / 2000).toBeCloseTo(24.2, 12);
    expect((24.0 + 24.4) / 2).toBeCloseTo(24.2, 12);
    expect(fmt((28.0 - 24.2) / 24.2 * 100, 1)).toBe('15.7');
    expect(Math.round(2000 * 24.2 / 28.0)).toBe(1729);
    expect(Math.round((1 - 24.2 / 28.0) * 100)).toBe(14);
    const f = text(card(l, '히터 점검 식'));
    has(f, 'R = 220² ÷ 2,000 = 48,400 ÷ 2,000 = **24.2 Ω**');
    has(f, '(28.0 − 24.2) ÷ 24.2 × 100 = **15.7 %**');
    has(all, '2,000 W × 24.2 ÷ 28.0 ≈ 1,729 W');
  });

  it('q2: 220² ÷ 2,200 = 22 Ω · 오답 10 A / 0.045 / 484', () => {
    expect(220 ** 2 / 2200).toBe(22); expect(2200 / 220).toBe(10);
    expect(fmt(2200 / 220 ** 2, 3)).toBe('0.045'); expect(220 ** 2 / 100).toBe(484);
    expect(correct(quiz(l, 'MN09-q2'))).toBe('22 Ω');
  });

  it('MFC 영점: 0.2 ÷ 2 = 10 % · 20 SLM 이면 1 % · q5 0.3 ÷ 5 = 6 %', () => {
    expect(0.2 / 2 * 100).toBeCloseTo(10, 12); expect(0.2 / 20 * 100).toBeCloseTo(1, 12);
    has(all, '0.2 ÷ 2 × 100 = **10 %**');
    expect(0.3 / 5 * 100).toBeCloseTo(6, 12); expect(0.3 / 50 * 100).toBeCloseTo(0.6, 12); expect(0.3 / 10 * 100).toBeCloseTo(3, 12);
    expect(correct(quiz(l, 'MN09-q5'))).toBe('6 %');
  });

  it('풀이 ①: 168 ÷ 2.99 = 56.19 · 95.0 % · pH 5.08 vs 5.31 (0.23) · 10^0.23 ≈ 1.7', () => {
    const s = (160 - -8) / (7.0 - 4.01);
    expect(fmt(s, 2)).toBe('56.19');
    expect(fmt(56.19 / 59.16 * 100, 1)).toBe('95.0');
    expect(fmt(108 / 56.19, 2)).toBe('1.92');
    expect(fmt(7 - 108 / 56.19, 2)).toBe('5.08');
    expect(fmt(100 / 59.16, 2)).toBe('1.69');
    expect(fmt(7 - 100 / 59.16, 2)).toBe('5.31');
    expect(fmt((7 - 100 / 59.16) - (7 - 108 / 56.19), 2)).toBe('0.23');
    expect(fmt(10 ** 0.23, 1)).toBe('1.7');
    const ex = text(card(l, '풀이 ①'));
    for (const t of ['168 ÷ 2.99 = **56.19 mV/pH**', '56.19 ÷ 59.16 × 100 = **95.0 %**', '7.00 − 108 ÷ 56.19 = 7.00 − 1.92 = **5.08**', '7.00 − 100 ÷ 59.16 = 7.00 − 1.69 = **5.31**', '5.31 − 5.08 = **0.23**']) has(ex, t);
  });

  it('q4: 171 ÷ 2.99 = 57.19 → 96.7 % · 오답 103.4 / 289 / 72.1', () => {
    const s = 171 / 2.99;
    expect(fmt(s, 2)).toBe('57.19');
    expect(fmt(s / 59.16 * 100, 1)).toBe('96.7');
    expect(fmt(59.16 / s * 100, 1)).toBe('103.4');
    expect(Math.round(171 / 59.16 * 100)).toBe(289);
    expect(fmt(171 / 4.01, 1)).toBe('42.6');
    expect(fmt(171 / 4.01 / 59.16 * 100, 1)).toBe('72.1');
    expect(correct(quiz(l, 'MN09-q4'))).toBe('약 96.7 %');
  });

  it('풀이 ②: 5.0 %p/주 · 10주(이력 평균 10.5) · 6주 · 52 ÷ 6 = 8.67 ≈ 9번', () => {
    const sig = [80, 75, 70, 65, 60];
    const rate = (sig[0] - sig[4]) / 4;
    expect(rate).toBe(5);
    expect((80 - 30) / rate).toBe(10);
    expect((9 + 10 + 11 + 12) / 4).toBe(10.5);
    expect((80 - 50) / rate).toBe(6); expect(9 - 6).toBe(3);
    expect(fmt(52 / 6, 2)).toBe('8.67'); expect(Math.round(52 / 6)).toBe(9);
    const ex = text(card(l, '풀이 ②'));
    for (const t of ['20 ÷ 4 = **5.0 %p/주**', '(80 − 30) ÷ 5.0 = **10주**', '(9 + 10 + 11 + 12) ÷ 4 = **10.5주**', '(80 − 50) ÷ 5.0 = **6주**', '52 ÷ 6 = 8.67']) has(ex, t);
  });

  it('q7: 2 ÷ 0.5 = 4개월 · 오답 0.25 / 8', () => {
    expect(2 / 0.5).toBe(4); expect(0.5 / 2).toBe(0.25); expect(4 / 0.5).toBe(8);
    expect(correct(quiz(l, 'MN09-q7'))).toContain('4개월');
  });
});
