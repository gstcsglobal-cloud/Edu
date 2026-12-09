import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN16');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
const lambdaKc = (tau: number, K: number, lam: number, th: number) => tau / (K * (lam + th));

describe('IN16 PID 튜닝 — 숫자 검산', () => {
  it('오버슈트 (63 − 60) ÷ (60 − 50) × 100 = 30 %', () => {
    expect(((63 - 60) / (60 - 50)) * 100).toBeCloseTo(30, 9);
    has(text(card(l, '응답 곡선 읽기')), '(63 − 60) ÷ (60 − 50) × 100 = **30 %**');
  });

  it('1 − e⁻¹ = 0.632 (63.2 %)', () => {
    expect(f(1 - Math.exp(-1), 3)).toBe('0.632');
    has(why, '1 − e⁻¹ = 0.632');
  });

  it('K = 8 ÷ 10 = 0.8 · q3 6 ÷ 10 = 0.6 (오답 1.67·6·1.4)', () => {
    has(text(card(l, '계단 시험의 세 숫자')), 'K = 8 ÷ 10 = **0.8**');
    expect(f(6 / 10, 1)).toBe('0.6');
    expect(f(10 / 6, 2)).toBe('1.67');
    expect(f(56 / 40, 1)).toBe('1.4');
    expect(correct(quiz(l, 'IN16-q3'))).toBe('0.6');
    expect([0, 3].map((i) => opt('IN16-q3', i))).toEqual(['약 1.67', '1.4']);
  });

  it('풀이 ①: −4.0 °C ÷ 50 = −8 % → K −0.8 · 63.2 % 지점 27.47 ≈ 27.5 °C · τ = 80 − 20 = 60 s', () => {
    expect((-4.0 / 50) * 100).toBe(-8);
    expect(-8 / 10).toBe(-0.8);
    expect(f(30.0 - 0.632 * 4.0, 2)).toBe('27.47');
    expect(f(30.0 - 0.632 * 4.0, 1)).toBe('27.5');
    expect(80 - 20).toBe(60);
    const c = text(card(l, '풀이 ①'));
    for (const s of ['ΔPV = 26.0 − 30.0 = −4.0 °C → −4.0 ÷ 50 × 100 = −8 %', 'K = −8 ÷ 10 = −0.8', '30.0 − 0.632 × 4.0 = 27.47 ≈ 27.5 °C', 'τ = 80 − 20 = 60 s']) has(c, s);
  });

  it('q4: 20.0 + 0.632 × 10.0 = 26.3 °C, τ = 75 − 15 = 60 s (오답 0.632 × 75 = 47)', () => {
    expect(f(20.0 + 0.632 * 10.0, 1)).toBe('26.3');
    expect(75 - 15).toBe(60);
    expect(f(0.632 * 75, 0)).toBe('47');
    expect(correct(quiz(l, 'IN16-q4'))).toBe('60 s');
    has(quiz(l, 'IN16-q4').options[3].why, '20.0 + 0.632 × 10.0 = 26.3 °C, 75 − 15 = 60 s');
  });

  it('풀이 ②: 람다 0.94·1.9 · ZN PI 3.4, 66.7 s · ZN 한계 PID 2.4, 20 s, 5 s · 비 3.6', () => {
    expect(lambdaKc(60, 0.8, 60, 20)).toBe(0.9375);
    expect(f(lambdaKc(60, 0.8, 60, 20), 2)).toBe('0.94');
    expect(lambdaKc(60, 0.8, 20, 20)).toBe(1.875);
    expect(f((0.9 * 60) / (0.8 * 20), 3)).toBe('3.375');
    expect(f(20 / 0.3, 1)).toBe('66.7');
    expect(f(0.6 * 4.0, 1)).toBe('2.4');
    expect(40 / 2).toBe(20); expect(40 / 8).toBe(5);
    expect(f(3.375 / 0.9375, 1)).toBe('3.6');
    const c = text(card(l, '풀이 ②'));
    for (const s of ['Kc = 60 ÷ (0.8 × (60 + 20)) = 60 ÷ 64 = 0.94 · Ti = 60 s', 'Kc = 60 ÷ (0.8 × (20 + 20)) = 60 ÷ 32 = 1.9 · Ti = 60 s', 'Kc = 0.9 × 60 ÷ (0.8 × 20) = 54 ÷ 16 = 3.4 · Ti = 20 ÷ 0.3 = 66.7 s', 'Kc = 0.6 × 4.0 = 2.4 · Ti = 40 ÷ 2 = 20 s · Td = 40 ÷ 8 = 5 s', '약 3.6배']) has(c, s);
  });

  it('q5 람다: 100 ÷ (0.5 × 125) = 1.6 (오답 2.0 = θ 빠짐, 8.0 = λ 빠짐)', () => {
    expect(lambdaKc(100, 0.5, 100, 25)).toBe(1.6);
    expect(100 / (0.5 * 100)).toBe(2);
    expect(100 / (0.5 * 25)).toBe(8);
    expect(correct(quiz(l, 'IN16-q5'))).toBe('Kc 1.6, Ti 100 s');
    expect([1, 2].map((i) => opt('IN16-q5', i))).toEqual(['Kc 2.0, Ti 100 s', 'Kc 8.0, Ti 25 s']);
  });

  it('q6 ZN 한계: 0.6 × 5 = 3.0, 30 ÷ 2 = 15, 30 ÷ 8 = 3.75 (오답 0.5 Ku 2.5, Pu ÷ 1.2 = 25, 0.45 Ku = 2.25, Pu ÷ 4 = 7.5)', () => {
    expect(0.6 * 5).toBe(3);
    expect(30 / 2).toBe(15);
    expect(30 / 8).toBe(3.75);
    expect(0.5 * 5).toBe(2.5);
    expect(30 / 1.2).toBe(25);
    expect(0.45 * 5).toBe(2.25);
    expect(30 / 4).toBe(7.5);
    expect(correct(quiz(l, 'IN16-q6'))).toBe('Kc 3.0, Ti 15 s, Td 3.75 s');
    expect(opt('IN16-q6', 3)).toBe('Kc 2.25, Ti 25 s, Td 0 s');
  });

  it('데드타임 20 ÷ 40 = 0.5 min(30 s)', () => {
    expect(20 / 40).toBe(0.5);
    has(text(card(l, '데드타임이 큰 공정')), '20 ÷ 40 = **0.5 min(30 s)**');
    has(text(card(l, '정리')), '관 20 L ÷ 40 L/min = 30 s');
  });

  it('pH 비선형: 0.01 M 강산 — 90 % → 3, 99 % → 4, 99.9 % → 5, 100.1 % → 9 · 0.11 vs 20 pH/%p → 180 배', () => {
    const C = 0.01;
    const pHacid = (frac: number) => -Math.log10(C * (1 - frac));
    const pHbase = (frac: number) => 14 + Math.log10(C * (frac - 1));
    expect(f(pHacid(0.9), 1)).toBe('3.0');
    expect(f(pHacid(0.99), 1)).toBe('4.0');
    expect(f(pHacid(0.999), 1)).toBe('5.0');
    expect(f(pHbase(1.001), 1)).toBe('9.0');
    expect(f(C * 0.001, 5)).toBe('0.00001');
    expect(f(1 / 9, 2)).toBe('0.11');
    expect(4 / 0.2).toBeCloseTo(20, 9);
    expect(f(20 / (1 / 9), 0)).toBe('180');
    const c = text(card(l, 'pH 의 비선형'));
    for (const s of ['1 ÷ 9 = **0.11 pH/%p**', '4 ÷ 0.2 = **20 pH/%p**', '20 ÷ (1/9) = **약 180 배**', '남은 OH⁻ 0.00001 mol/L → **pH 9**']) has(c, s);
    has(why, '0.01 × 0.001 = 0.00001 mol/L 이면 pOH = 5, pH = 14 − 5 = 9');
  });
});
