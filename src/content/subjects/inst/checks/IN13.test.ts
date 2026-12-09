import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN13');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
const closed = (G: number, H = 1) => G / (1 + G * H);

describe('IN13 되먹임과 블록 선도 — 숫자 검산', () => {
  it('편차 e = SV − PV: 25 − 28 = −3 °C · 부압 −0.50 − (−0.35) = −0.15 kPa (q3 오답 +0.15·−0.85)', () => {
    expect(25 - 28).toBe(-3);
    expect(f(-0.5 - -0.35, 2)).toBe('-0.15');
    expect(f(-0.35 - -0.5, 2)).toBe('0.15');
    expect(f(-0.5 + -0.35, 2)).toBe('-0.85');
    const c = text(card(l, '편차의 부호'));
    has(c, 'e = 25 − 28 = **−3 °C**');
    has(c, 'e = −0.50 − (−0.35) = **−0.15 kPa**');
    expect(correct(quiz(l, 'IN13-q3'))).toBe('−0.15 kPa');
    expect([0, 2].map((i) => opt('IN13-q3', i))).toEqual(['+0.15 kPa', '−0.85 kPa']);
  });

  it('풀이 ①: G 10 → 0.909(PV 90.9, 편차 9.1) · G 100 → 0.990 · G₂ 5→4 폐루프 −2.2 % vs 개루프 −20 %', () => {
    expect(f(closed(10), 3)).toBe('0.909');
    expect(f(100 * closed(10), 1)).toBe('90.9');
    expect(f(100 - 100 * closed(10), 1)).toBe('9.1');
    expect(f(closed(100), 3)).toBe('0.990');
    expect(f(100 - 100 * closed(100), 1)).toBe('1.0');
    expect(f(closed(8), 3)).toBe('0.889');
    expect(f(((closed(8) - closed(10)) / closed(10)) * 100, 1)).toBe('-2.2');
    expect((8 / 10 - 1) * 100).toBeCloseTo(-20, 9);
    const c = text(card(l, '풀이 ①'));
    for (const s of ['G = G₁ × G₂ = 2 × 5 = 10', 'C ÷ R = 10 ÷ (1 + 10) = 0.909 → PV = 90.9, 편차 = 100 − 90.9 = 9.1', 'G = 20 × 5 = 100 → 100 ÷ 101 = 0.990 → PV = 99.0, 편차 = 1.0', 'G = 2 × 4 = 8 → 8 ÷ 9 = 0.889 · (0.889 − 0.909) ÷ 0.909 × 100 = −2.2 %', '8 ÷ 10 = 0.8 → −20 %']) has(c, s);
  });

  it('H = 1.1 이면 실제 ≈ 100 ÷ 1.1 = 90.9 (고이득 극한)', () => {
    expect(f(100 / 1.1, 1)).toBe('90.9');
    expect(f(100 * closed(1e6, 1.1), 1)).toBe('90.9');
    has(why, '100 ÷ 1.1 = **약 90.9**');
  });

  it('q4: G 20 → 20 ÷ 21 = 95.2 (오답 4.8 = 1/(1+G), 105.3 = G/(G−1))', () => {
    expect(f(100 * closed(20), 1)).toBe('95.2');
    expect(f(100 / 21, 1)).toBe('4.8');
    expect(f((100 * 20) / 19, 1)).toBe('105.3');
    expect(correct(quiz(l, 'IN13-q4'))).toBe('약 95.2');
    expect([1, 2].map((i) => opt('IN13-q4', i))).toEqual(['4.8', '105.3']);
  });

  it('풀이 ②: 외란 6 °C → 6 ÷ 6 = 1.0 · 6 ÷ 30 = 0.2 · FF 80 % → 1.2 → 0.2', () => {
    expect(f(6 / (1 + 5), 1)).toBe('1.0');
    expect(f(6 / (1 + 29), 1)).toBe('0.2');
    expect(f(6 * (1 - 0.8), 1)).toBe('1.2');
    expect(f((6 * (1 - 0.8)) / (1 + 5), 1)).toBe('0.2');
    const c = text(card(l, '풀이 ②'));
    for (const s of ['6 ÷ (1 + 5) = 1.0 °C', '6 ÷ (1 + 29) = 0.2 °C', '6 × (1 − 0.8) = 1.2 °C', '1.2 ÷ (1 + 5) = 0.2 °C']) has(c, s);
  });

  it('비율 제어: 9.52 × 1.2 = 11.424 · 10 → 114.2 · 15 → 171.4 · 교차 제한 함정 λ = 0.8 (q7 오답 15 ÷ 12 = 1.25)', () => {
    expect(f(9.52 * 1.2, 3)).toBe('11.424');
    expect(f(10 * 9.52 * 1.2, 1)).toBe('114.2');
    expect(f(15 * 9.52 * 1.2, 1)).toBe('171.4');
    expect(f(114.24 / (15 * 9.52), 1)).toBe('0.8');
    const c = text(card(l, '비율 제어와 교차 제한'));
    for (const s of ['9.52 × 1.2 = **11.424**', '10 × 11.424 = **114.2 SLM**', '**171.4 SLM**', 'λ = 114.2 ÷ (15 × 9.52) = **0.8**']) has(c, s);
    expect(correct(quiz(l, 'IN13-q7'))).toContain('λ 약 0.8');
    expect(f(114.24 / 9.52, 1)).toBe('12.0');
    expect(f(15 / (114.24 / 9.52), 2)).toBe('1.25');
    has(quiz(l, 'IN13-q7').options[3].why, '15 ÷ (114.2 ÷ 9.52) = 15 ÷ 12 = 1.25');
  });
});
