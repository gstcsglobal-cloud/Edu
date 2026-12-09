import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA11');
const { exp, log: ln, PI } = Math;

describe('MA11 지수 함수 — 숫자 검산', () => {
  it('반씩 10번 = 1/1,024 ≈ 0.1 % · 반감기 30 s × 4 = 2분 → 6.25 % · 오답 25 · 12.5 %', () => {
    expect(2 ** 10).toBe(1024); expect(fx(100 / 1024, 1)).toBe('0.1');
    expect(0.5 ** 4 * 100).toBe(6.25); expect(0.5 ** 2 * 100).toBe(25); expect(0.5 ** 3 * 100).toBe(12.5);
    has('10번이면 1/1,024, 약 **0.1 %**'); has('(1/2)⁴ = 1/16 = 6.25 %'); inWhy('2¹⁰ = 1,024');
    ans('MA11-q1', '6.25 %'); opt('MA11-q1', '0 %'); opt('MA11-q1', '25 %'); opt('MA11-q1', '12.5 %');
  });
  it('τ 표: e⁻¹ 36.8/63.2 · e⁻² 13.5/86.5 · e⁻³ 5.0/95.0 · e⁻⁴ 1.8/98.2 · e⁻⁵ 0.7/99.3 · 반감기 0.693 τ', () => {
    const row = [[1, '36.8', '63.2'], [2, '13.5', '86.5'], [3, '5.0', '95.0'], [4, '1.8', '98.2'], [5, '0.7', '99.3']] as const;
    for (const [n, left, done] of row) { expect(fx(exp(-n) * 100, 1)).toBe(left); expect(fx((1 - exp(-n)) * 100, 1)).toBe(done); }
    expect(fx(exp(1), 5)).toBe('2.71828'); expect(fx(exp(-1), 3)).toBe('0.368'); expect(fx(ln(2), 3)).toBe('0.693'); expect(fx(exp(-5), 4)).toBe('0.0067');
    has('1τ: **36.8 %** 남음 → **63.2 %** 진행'); has('5τ: **0.7 %** → **99.3 %**'); has('**반감기 = τ × ln 2 = 0.693 τ**');
    inWhy('1 − 0.368 = 0.632'); inWhy('e⁻⁵ = 0.0067 → 99.3 %');
    ans('MA11-q2', '63.2 %'); opt('MA11-q2', '50 %'); opt('MA11-q2', '36.8 %');
    ans('MA11-q3', '99.3 %'); opt('MA11-q3', '95.0 %'); opt('MA11-q3', '86.5 %');
  });
  it('퍼지 50 L · 100 LPM: τ 0.5 min · 1/100 → 0.5 × 4.605 = 2.30 min, 4.6 부피 · e⁻⁴ = 1.8 % · 오답 2 · 50 · 1.0 · 49.5', () => {
    const tau = 50 / 100;
    expect(tau).toBe(0.5); expect(fx(ln(100), 3)).toBe('4.605'); expect(fx(tau * ln(100), 2)).toBe('2.30'); expect(fx(tau * ln(100) * 60, 0)).toBe('138');
    expect(fx(100 * 2.30 / 50, 1)).toBe('4.6'); expect(fx(exp(-4), 4)).toBe('0.0183');
    expect(100 / 50).toBe(2); expect(tau * Math.log10(100)).toBe(1); expect(fx(2 * 2.303, 3)).toBe('4.606');
    has('τ = V ÷ Q = 50 L ÷ 100 L/min = **0.5 min**'); has('t = τ × ln 100 = 0.5 × 4.605 = **2.30 min**'); has('n = 100 × 2.30 ÷ 50 = **4.6배**');
    has('e⁻⁴ = 0.0183 → **1.8 %**'); inWhy('t = 0.5 × 2 = 1.0 min');
    ans('MA11-q4', '0.5 min'); opt('MA11-q4', '2 min'); opt('MA11-q4', '50 min');
    ans('MA11-q5', '2.30 min'); opt('MA11-q5', '0.5 min'); opt('MA11-q5', '1.0 min'); opt('MA11-q5', '49.5 min');
  });
  it('풀이 ①: 50 LPM → τ 1.0, 4.61 min, e^(−2.30) ≈ 0.10 · 1/1,000 → 0.5 × 6.908 = 3.45 min (+1.15)', () => {
    expect(fx(1.0 * ln(100), 2)).toBe('4.61'); expect(fx(exp(-2.30), 2)).toBe('0.10');
    expect(fx(ln(1000), 3)).toBe('6.908'); expect(fx(0.5 * ln(1000), 2)).toBe('3.45'); expect(fx(0.5 * ln(10), 2)).toBe('1.15');
    has('τ = 50 ÷ 50 = 1.0 min → t = 1.0 × 4.605 = 4.61 min'); has('e^(−2.30) ≈ 0.10'); has('t = 0.5 × ln 1,000 = 0.5 × 6.908 = 3.45 min');
    has('1.15 min만 더');
    ans('MA11-q8', '약 1/10');
  });
  it('센서 25 → 85 °C: 63.2 % 지점 62.9 °C, 5τ 60 s → 84.6 °C · 오답 55.0 · 37.9 · 47.1', () => {
    expect(fx(25 + 0.632 * 60, 1)).toBe('62.9'); expect(fx(25 + (1 - exp(-5)) * 60, 1)).toBe('84.6'); expect(5 * 12).toBe(60);
    expect(25 + 0.5 * 60).toBe(55); expect(fx(0.632 * 60, 1)).toBe('37.9'); expect(fx(25 + 0.368 * 60, 1)).toBe('47.1');
    has('25 + 0.632 × 60 = **62.9 °C**'); has('25 + 0.993 × 60 = **84.6 °C**');
    ans('MA11-q6', '62.9 °C'); opt('MA11-q6', '55.0 °C'); opt('MA11-q6', '37.9 °C'); opt('MA11-q6', '47.1 °C');
  });
  it('풀이 ②·q7: τ = 30 ÷ 0.693 = 43.3 s · 43.3 × 4.605 = 199 s · ln 100 ÷ ln 2 = 6.64번 · 7번 210 s · 오답 20.8', () => {
    const tau = 30 / ln(2);
    expect(fx(tau, 1)).toBe('43.3'); expect(fx(tau * ln(100), 0)).toBe('199'); expect(fx(43.3 * 4.605, 0)).toBe('199');
    expect(fx(ln(100) / ln(2), 2)).toBe('6.64'); expect(fx(6.64 * 30, 0)).toBe('199'); expect(2 ** 7).toBe(128); expect(7 * 30).toBe(210);
    expect(fx(30 * ln(2), 1)).toBe('20.8');
    has('τ = 30 ÷ 0.693 = 43.3 s'); has('t = τ × ln 100 = 43.3 × 4.605 = 199 s'); has('ln 100 ÷ ln 2 = 6.64번 → 6.64 × 30 = 199 s');
    has('τ = 30 × 0.693 = 20.8 s');
    ans('MA11-q7', '43.3 s'); opt('MA11-q7', '20.8 s'); opt('MA11-q7', '30 s'); opt('MA11-q7', '60 s');
  });
  it('70의 규칙: 70 ÷ 5 = 14번 (정확히 14.2) · 100 × ln 2 = 69.3', () => {
    expect(70 / 5).toBe(14); expect(fx(ln(2) / ln(1.05), 1)).toBe('14.2'); expect(fx(100 * ln(2), 1)).toBe('69.3');
    has('70 ÷ 5 = **14번**(정확히는 ln 2 ÷ ln 1.05 = 14.2)'); has('100 × ln 2 = 69.3');
  });
  it('데드타임: 4 mm × 10 m 배관 125.7 cm³ ≈ 0.126 L → 1 L/min 에서 약 7.5 s', () => {
    const cm3 = PI * 0.4 ** 2 / 4 * 1000;
    expect(fx(cm3, 1)).toBe('125.7'); expect(fx(cm3 / 1000, 3)).toBe('0.126'); expect(fx(cm3 / 1000 * 60, 1)).toBe('7.5');
    has('π × 0.4² ÷ 4 × 1,000 = 125.7 cm³ ≈ 0.126 L → **약 7.5 s**');
  });
  it('측정 τ: 1.6 ÷ ln 10 = 0.695 min · 유효 유량 50 ÷ 0.695 = 72 L/min · 1/100 → 3.20 min', () => {
    const tau = 1.6 / ln(10);
    expect(fx(ln(10), 3)).toBe('2.303'); expect(fx(tau, 3)).toBe('0.695'); expect(fx(50 / tau, 0)).toBe('72');
    expect(fx(tau * ln(100), 2)).toBe('3.20'); expect(fx(0.695 * 4.605, 2)).toBe('3.20'); expect(fx(3.20 - 2.30, 1)).toBe('0.9');
    has('측정 τ = 1.6 ÷ ln 10 = 1.6 ÷ 2.303 = **0.695 min**'); has('V ÷ τ = 50 ÷ 0.695 = **약 72 L/min**'); has('0.695 × 4.605 = **3.20 min**');
  });
});
