import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA06');
const G = 9.80665;

describe('MA06 단위 분석 — 숫자 검산', () => {
  it('동압 ½ρv²: 0.5 × 1.2 × 100 = 60 Pa ≈ 6.1 mmH2O · g/cm³ 0.06 · m/min 216,000(3,600배) · 오답 120·6', () => {
    expect(0.5 * 1.2 * 10 ** 2).toBeCloseTo(60, 9);
    expect(fx(60 / G, 1)).toBe('6.1');
    expect(0.5 * 0.0012 * 100).toBeCloseTo(0.06, 12);
    expect(0.5 * 1.2 * 600 ** 2).toBeCloseTo(216000, 6); expect(60 ** 2).toBe(3600);
    has('ΔP = 0.5 × 1.2 × 10² = 0.5 × 1.2 × 100 = **60 Pa**'); has('≈ **6.1 mmH2O**');
    has('0.5 × 0.0012 × 100 = 0.06'); has('0.5 × 1.2 × 600² = **216,000**');
    ans('MA06-q3', '60 Pa'); opt('MA06-q3', '120 Pa'); opt('MA06-q3', '6 Pa'); opt('MA06-q3', '216,000 Pa');
    ans('MA06-q4', '1.2 kg/m³'); opt('MA06-q4', '1,200 kg/m³'); opt('MA06-q4', '0.0012 kg/m³');
  });
  it('지수 안의 단위: 50 ÷ (8.314 × 300) = 0.0200 vs 50,000 ÷ 2,494.2 = 20.0 · e^(−20) ≈ 2×10⁻⁹', () => {
    expect(fx(8.314 * 300, 1)).toBe('2494.2');
    expect(fx(50 / (8.314 * 300), 4)).toBe('0.0200'); expect(fx(50000 / 2494.2, 1)).toBe('20.0');
    expect(Math.round(Math.exp(-20) * 1e9)).toBe(2); expect(fx(Math.exp(-0.02), 2)).toBe('0.98');
    has('50 ÷ (8.314 × 300) = **0.0200**'); has('50,000 ÷ 2,494.2 = **20.0**');
    ans('MA06-q7', '−20.0');
  });
  it('수동력 ρgQH: 100 L/min, 20 m → 326.9 W · 오답 19.6 MW · 33 W · 0.33 W', () => {
    const Q = 0.1 / 60;
    expect(fx(1000 * G * Q * 20, 1)).toBe('326.9'); expect(fx(9806.65 * 20 / 600, 1)).toBe('326.9');
    expect(fx(1000 * G * 100 * 20, 0)).toBe('19613300'); expect(Math.round((1000 * G * 100 * 20) / (1000 * G * Q * 20))).toBe(60000);
    expect(fx(1000 * Q * 20, 1)).toBe('33.3'); expect(fx(1 * G * Q * 20, 2)).toBe('0.33');
    has('= 9,806.65 × 20 ÷ 600 = 326.9 W ≈ 327 W'); has('1,000 × 9.80665 × 100 × 20 = 19,613,300 W ≈ 19.6 MW');
    ans('MA06-q6', '327 W'); opt('MA06-q6', '19.6 MW'); opt('MA06-q6', '33 W'); opt('MA06-q6', '0.33 W');
  });
  it('차원 해석 풀이 ②: a = 1/2, b = −1/2 · L 확인 −1/2 + 3/2 = 1', () => {
    const a = 0.5, b = -0.5;
    expect(a + b).toBe(0); expect(-2 * a).toBe(-1); expect(-a - 3 * b).toBe(1);
    has('T: −2a = −1 → a = 1/2 → b = −1/2'); has('−a − 3b = −1/2 + 3/2 = 1 ✓');
  });
  it('버킹엄 π: 6 − 3 = 3 · 경험식 367 = 3.6e6 ÷ 9,806.65 · q8 6 m³/h × 20 m → 0.327 kW, 6 × 20 ÷ 3,960 = 0.03 · 토크 한 바퀴 628 J', () => {
    expect(6 - 3).toBe(3);
    expect(fx(3.6e6 / (1000 * G), 1)).toBe('367.1'); has('3,600,000 ÷ (1,000 × 9.80665) = **367.1**');
    expect(fx(1000 * G * (6 / 3600) * 20, 1)).toBe('326.9'); expect(fx(6 * 20 / 367, 3)).toBe('0.327');
    expect(fx(6 * 20 / 3960, 2)).toBe('0.03');
    ans('MA06-q8', '0.33 kW'); ans('MA06-q8', '÷ 367');
    expect(Math.round(100 * 2 * Math.PI)).toBe(628); inWhy('약 628 J');
  });
});
