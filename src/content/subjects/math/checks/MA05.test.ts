import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA05');
const lg = Math.log10;

describe('MA05 로그 — 숫자 검산', () => {
  it('기본 로그값: log 2 = 0.301 · log 3 = 0.477 · log 5 = 0.699 · log 50 = 1.699 · log 50,000 ≈ 4.7 · 2ⁿ = 1,000 → 9.97', () => {
    expect(fx(lg(2), 3)).toBe('0.301'); expect(fx(lg(3), 3)).toBe('0.477'); expect(fx(lg(5), 3)).toBe('0.699');
    expect(fx(lg(50), 3)).toBe('1.699'); expect(fx(lg(50000), 1)).toBe('4.7');
    expect(fx(3 / lg(2), 2)).toBe('9.97'); expect(fx(3 / 0.301, 2)).toBe('9.97');
    has('log 2 ≈ **0.301**, log 3 ≈ 0.477, log 5 ≈ 0.699'); has('log 50 ≈ 1.699'); has('log 50,000 ≈ 4.7');
    inWhy('n × 0.301 = 3 → n = 3 ÷ 0.301 = **9.97**'); inWhy('약 **9.97번**');
  });
  it('로그 법칙: log 2,000 = 3.301 · log 0.5 = −0.301 · 10 × 0.301 = 3.01 · log 5 0.699 ≠ log 6 0.778', () => {
    expect(fx(lg(2000), 3)).toBe('3.301'); expect(fx(lg(0.5), 3)).toBe('-0.301');
    expect(fx(lg(6), 3)).toBe('0.778');
    has('0.301 + 3 = **3.301**'); has('0 − 0.301 = **−0.301**'); has('10 × 0.301 = **3.01**');
    has('log 5 = 0.699 ≠ log 2 + log 3 = 0.778');
  });
  it('로그 눈금: 2는 30.1 %, 5는 69.9 % 자리', () => {
    expect(fx(lg(2) * 100, 1)).toBe('30.1'); expect(fx(lg(5) * 100, 1)).toBe('69.9');
    has('**30.1 %** 자리(log 2)'); has('**69.9 %** 자리(log 5)');
  });
  it('pH: 2 → 4 는 1 % 남김(99 %) · 7 까지 99.999 % · pH 3 vs 5 = 100배 · 2→3 0.009 vs 6→8 2×10⁻⁶ ≈ 4,500배', () => {
    expect(1e-4 / 1e-2).toBeCloseTo(0.01, 12);
    expect(fx((1 - 1e-7 / 1e-2) * 100, 3)).toBe('99.999');
    expect(Math.round(1e-3 / 1e-5)).toBe(100);
    const big = 0.01 - 0.001, small = 2 * (1e-6 - 1e-8);
    expect(fx(big, 3)).toBe('0.009'); expect(Math.round(big / small / 100) * 100).toBe(4500);
    has('10⁻⁴ ÷ 10⁻² = 10⁻² = **1 %**'); has('**99 %**를 중화'); has('**99.999 %**');
    inWhy('**약 4,500배**');
    ans('MA05-q4', '99 %'); opt('MA05-q4', '99.999 %'); opt('MA05-q4', '50 %');
    ans('MA05-q2', '100배'); opt('MA05-q2', '20배');
  });
  it('dB: 10 log 2 = 3.01 · 20 log 2 = 6.02 · 1,000배 = 30 dB · 85+85 = 88.0 · 4대 91.0 · 75 dB 더하기 +0.41 → 85.4', () => {
    expect(fx(10 * lg(2), 2)).toBe('3.01'); expect(fx(20 * lg(2), 2)).toBe('6.02');
    expect(10 * lg(1000)).toBeCloseTo(30, 9); expect(20 * lg(1000)).toBeCloseTo(60, 9);
    const sum = (...d: number[]) => 10 * lg(d.reduce((s, x) => s + 10 ** (x / 10), 0));
    expect(fx(sum(85, 85), 1)).toBe('88.0'); expect(fx(sum(85, 85, 85, 85), 1)).toBe('91.0');
    expect(fx(sum(85, 75), 1)).toBe('85.4'); expect(fx(10 * lg(1.1), 2)).toBe('0.41'); expect(fx(lg(1.1), 4)).toBe('0.0414');
    has('10 × 0.301 = **3.01 dB ≈ 3 dB**'); has('20 × 0.301 = **6.02 dB**');
    has('+10 log 2 = +10 × 0.301 = +3.01 dB → 85 + 3.01 = 88.0 dB');
    has('+10 log 4 = +10 × 0.602 = +6.02 dB → 85 + 6.02 = 91.0 dB');
    has('+10 log 1.1 = +10 × 0.0414 = +0.41 dB → 85.4 dB');
    ans('MA05-q3', '30 dB'); opt('MA05-q3', '60 dB'); opt('MA05-q3', '3 dB');
    ans('MA05-q7', '88 dB'); opt('MA05-q7', '91 dB'); opt('MA05-q7', '170 dB');
  });
  it('e·ln: (1+1/12)¹² = 2.613 · (1+1/365)³⁶⁵ = 2.7146 · ln 10 = 2.303 · ln 2 = 0.693 · ln 1,000 = 6.908 · q6 6.908 ÷ 2.303 = 3.00', () => {
    expect(fx((1 + 1 / 12) ** 12, 3)).toBe('2.613'); expect(fx((1 + 1 / 365) ** 365, 4)).toBe('2.7146');
    expect(fx(Math.E, 5)).toBe('2.71828'); expect(fx(Math.LN10, 3)).toBe('2.303'); expect(fx(Math.LN2, 3)).toBe('0.693');
    expect(fx(3 * 2.303, 3)).toBe('6.909'); expect(fx(Math.log(1000), 3)).toBe('6.908');
    expect(fx(6.908 / 2.303, 2)).toBe('3.00'); expect(fx(6.908 * 2.303, 1)).toBe('15.9'); expect(fx(lg(6.908), 3)).toBe('0.839');
    expect(fx(6.908 - 2.303, 3)).toBe('4.605');
    has('(1 + 1/12)¹² = **2.613**'); has('(1 + 1/365)³⁶⁵ = **2.7146**'); has('ln 1,000 = 3 × 2.303 = 6.908');
    ans('MA05-q6', '3.00'); opt('MA05-q6', '15.9'); opt('MA05-q6', '0.839'); opt('MA05-q6', '4.605');
  });
  it('풀이 ①: −log(2.5×10⁻³) = 2.602 · q5 log 200 = 2.301 (오답 0.602·60.2·30.1)', () => {
    expect(fx(lg(2.5), 3)).toBe('0.398'); expect(fx(-lg(2.5e-3), 3)).toBe('2.602');
    has('= 0.398 + (−3) = −2.602'); has('pH = −(−2.602) = 2.602 ≈ 2.60');
    expect(fx(lg(200), 3)).toBe('2.301'); expect(fx(0.301 * 200, 1)).toBe('60.2');
    ans('MA05-q5', '2.301'); opt('MA05-q5', '0.602'); opt('MA05-q5', '60.2'); opt('MA05-q5', '30.1');
    ans('MA05-q1', '4'); opt('MA05-q1', '40');
  });
  it('전문: Ea = 6,000 × 8.314 = 49,884 J/mol · 1 Pa = 94.0 dB(p₀ 20 μPa) · pH 2·4 혼합 → 2.30 · 1 mV → 약 4 %', () => {
    expect(6000 * 8.314).toBeCloseTo(49884, 6);
    has('6,000 K × 8.314 J/(mol·K) = **49,884 J/mol ≈ 49.9 kJ/mol**'); ans('MA05-q8', '49.9 kJ/mol');
    expect(fx(20 * lg(1 / 20e-6), 1)).toBe('94.0'); has('20 × log(50,000) = **94.0 dB**');
    const h = (1e-2 + 1e-4) / 2;
    expect(fx(h * 1e3, 2)).toBe('5.05'); expect(fx(-lg(h), 2)).toBe('2.30');
    has('(10⁻² + 10⁻⁴) ÷ 2 = 5.05×10⁻³ → pH 2.30');
    expect(fx(10 ** (1 / 59.16), 3)).toBe('1.040'); has('10^(1/59.16) = 1.040');
  });
});
