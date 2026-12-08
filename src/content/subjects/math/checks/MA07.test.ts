import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA07');
const tx = (I: number, lo: number, hi: number) => (I - 4) / 16 * (hi - lo) + lo;

describe('MA07 비례·반비례와 일차식 — 숫자 검산', () => {
  it('비례·반비례 예: 50 LPM 10·20분 · 250 Ω 4/20 mA → 1/5 V · 보일 100 × 50 = 250 × 20 · 퍼지 250 L 50/100 LPM', () => {
    expect(50 * 10).toBe(500); expect(50 * 20).toBe(1000);
    expect(250 * 0.004).toBeCloseTo(1, 12); expect(250 * 0.02).toBeCloseTo(5, 12);
    expect(100 * 50 / 250).toBe(20); expect(250 * 20).toBe(5000);
    expect(250 / 50).toBe(5); expect(250 / 100).toBe(2.5);
    has('50 ÷ 1 = 500 ÷ 10 = 1,000 ÷ 20 = 50'); has('100 × 50 = 250 × 20 = 5,000'); has('**V = 20 L**'); has('100 LPM은 **2.5분**');
  });
  it('°F = 1.8 °C + 32: 10 → 50, 20 → 68 · 택시 5,200 ÷ 5,000 = 1.04', () => {
    expect(1.8 * 10 + 32).toBe(50); expect(1.8 * 20 + 32).toBe(68);
    expect(5200 / 5000).toBeCloseTo(1.04, 12);
    has('10 °C → 18 + 32 = **50 °F**'); has('20 °C → 36 + 32 = **68 °F**'); inWhy('1.04배');
  });
  it('0~100 kPa: P = 6.25·I − 25 · 4/8/12/16/20 mA · 오답 60 kPa', () => {
    expect(100 / 16).toBe(6.25);
    for (const I of [4, 8, 12, 16, 20]) expect(6.25 * I - 25).toBeCloseTo(tx(I, 0, 100), 12);
    expect(tx(12, 0, 100)).toBe(50); expect(tx(8, 0, 100)).toBe(25); expect(tx(16, 0, 100)).toBe(75);
    expect(12 / 20 * 100).toBe(60); expect(tx(16, 0, 100) / tx(8, 0, 100)).toBe(3);
    has('**P = 6.25 × I − 25**'); has('12 mA → 75 − 25 = **50 kPa**'); has('20 mA → 125 − 25 = **100 kPa**');
    has('(12 − 4) ÷ 16 × 100 = **50 kPa**'); has('12 ÷ 20 × 100 = **60 kPa**');
    ans('MA07-q3', '50 kPa'); opt('MA07-q3', '60 kPa'); opt('MA07-q3', '75 kPa');
    ans('MA07-q4', '3배');
  });
  it('0~250 kPa: a = 15.625, b = −62.5 (오답 12.5)', () => {
    expect(250 / 16).toBe(15.625); expect(0 - 15.625 * 4).toBe(-62.5); expect(250 / 20).toBe(12.5);
    has('a = (250 − 0) ÷ (20 − 4) = **15.625 kPa/mA**'); has('b = 0 − 15.625 × 4 = **−62.5 kPa**');
    ans('MA07-q5', 'a = 15.625 kPa/mA, b = −62.5 kPa'); opt('MA07-q5', 'a = 12.5');
  });
  it('풀이 ①·q6: 100 ÷ 15.2 = 6.579 · 6.579 × 10.6 = 69.7 · 이상 식 68.8 · 차이 1.0 · 오답 98.7 / 75.0', () => {
    const a = 100 / 15.2;
    expect(fx(a, 3)).toBe('6.579'); expect(fx(a * (15.0 - 4.4), 1)).toBe('69.7'); expect(fx(6.579 * 10.6, 1)).toBe('69.7');
    expect(fx(tx(15, 0, 100), 1)).toBe('68.8'); expect(fx(a * 10.6 - tx(15, 0, 100), 1)).toBe('1.0');
    expect(fx(6.579 * 15.0, 1)).toBe('98.7'); expect(fx(15 / 20 * 100, 1)).toBe('75.0');
    has('100 ÷ 15.2 = 6.579 °C/mA'); has('T = 6.579 × (15.0 − 4.4) = 6.579 × 10.6 = 69.7 °C');
    has('(15.0 − 4) ÷ 16 × 100 = 11 ÷ 16 × 100 = 68.8 °C'); has('69.7 − 68.8 ≈ 1.0 °C');
    ans('MA07-q6', '69.7 °C'); opt('MA07-q6', '68.8 °C'); opt('MA07-q6', '98.7 °C'); opt('MA07-q6', '75.0 °C');
  });
  it('풀이 ②·q7: 10 × 101.3 ÷ 251.3 = 4.03 L · 오답 6.75 / 24.8', () => {
    expect(fx(10 * 101.3 / 251.3, 2)).toBe('4.03'); expect(fx(10 * 101.3 / 150, 2)).toBe('6.75'); expect(fx(10 * 251.3 / 101.3, 1)).toBe('24.8');
    has('V₂ = V₁ × P₁ ÷ P₂ = 10 × 101.3 ÷ 251.3 = 4.03 L'); has('10 × 101.3 ÷ 150 = 6.75 L'); has('10 × 251.3 ÷ 101.3 = 24.8 L');
    ans('MA07-q7', '4.03 L'); opt('MA07-q7', '6.75 L'); opt('MA07-q7', '24.8 L');
  });
  it('전문: 오프셋 0.5 kPa → 50 kPa 1 % · 5 kPa 10 % · ±0.1 % × 1,000 Pa = 1 Pa → 20 Pa의 5 %', () => {
    expect(0.5 / 50 * 100).toBe(1); expect(0.5 / 5 * 100).toBe(10);
    expect(0.001 * 1000 / 20 * 100).toBeCloseTo(5, 9);
    has('0.5 ÷ 50 = **1 %**'); has('0.5 ÷ 5 = **10 %**'); inWhy('측정값의 5 %');
    ans('MA07-q8', '50 kPa에서 1 %, 5 kPa에서 10 %');
  });
});
