import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA17');
const g = 9.80665;
const w = (rpm: number) => (2 * Math.PI * rpm) / 60;

describe('MA17 힘과 뉴턴 법칙 — 숫자 검산', () => {
  it('무게: 100 kg → 980.7 N · 사과 0.1 kg → 0.98 N · q1 50 kg → 490.3 N, 오답 5.10 · 50 · 9.8', () => {
    expect(fx(100 * g, 1)).toBe('980.7'); expect(fx(0.1 * g, 2)).toBe('0.98'); expect(fx(50 * g, 1)).toBe('490.3'); expect(fx(50 / g, 2)).toBe('5.10');
    has('100 × 9.80665 = **980.7 N ≈ 0.98 kN**'); inWhy('0.1 × 9.80665 = **0.98 N**');
    ans('MA17-q1', '490.3 N'); opt('MA17-q1', '5.10 N'); opt('MA17-q1', '50 N'); opt('MA17-q1', '9.8 N');
    ans('MA17-q2', '60 kg 그대로'); ans('MA17-q4', '200 N, 작업자 쪽');
  });
  it('F = ma: 40 ÷ 20 = 2 · 오답 800 · 0.5 · 20', () => {
    expect(40 / 20).toBe(2); expect(40 * 20).toBe(800); expect(20 / 40).toBe(0.5); expect(40 - 20).toBe(20);
    has('a = F ÷ m = 40 ÷ 20 = **2 m/s²**');
    ans('MA17-q3', '2 m/s²'); opt('MA17-q3', '800 m/s²'); opt('MA17-q3', '0.5 m/s²'); opt('MA17-q3', '20 m/s²');
  });
  it('체인블록: m(g + a) = 1,030.7 · 약 5 % · 아래로 930.7 · ma 50', () => {
    expect(fx(100 * (g + 0.5), 1)).toBe('1030.7'); expect(fx(100 * (g - 0.5), 1)).toBe('930.7'); expect(100 * 0.5).toBe(50);
    expect(Math.round((100 * (g + 0.5)) / (100 * g) * 100 - 100)).toBe(5);
    has('100 × (9.80665 + 0.5) = **1,030.7 N**'); has('멈춰 있을 때보다 약 5 % 커요');
    ans('MA17-q5', '1,030.7 N'); opt('MA17-q5', '980.7 N'); opt('MA17-q5', '930.7 N'); opt('MA17-q5', '50 N');
  });
  it('마찰: 1,961.3 N · 588.4 N · 111.6 N · 0.558 m/s² · 오답 60 · 6,537.8', () => {
    const N = 200 * g, f = 0.3 * N;
    expect(fx(N, 1)).toBe('1961.3'); expect(fx(f, 1)).toBe('588.4'); expect(fx(700 - f, 1)).toBe('111.6'); expect(fx((700 - f) / 200, 3)).toBe('0.558');
    expect(fx(N / 0.3, 1)).toBe('6537.8'); expect(0.3 * 200).toBe(60);
    has('200 × 9.80665 = 1,961.3 N'); has('0.3 × 1,961.3 = 588.4 N'); has('700 − 588.4 = 111.6 N'); has('a = 111.6 ÷ 200 = 0.558 m/s²');
    ans('MA17-q6', '588.4 N'); opt('MA17-q6', '60 N'); opt('MA17-q6', '1,961.3 N'); opt('MA17-q6', '6,537.8 N');
  });
  it('충격량: 50 kg·m/s · 5,000 N · 500 N · 높이 1.27 m · 오답 0.5', () => {
    expect(10 * 5).toBe(50); expect(50 / 0.01).toBeCloseTo(5000, 9); expect(50 / 0.1).toBeCloseTo(500, 9); expect(50 * 0.01).toBe(0.5);
    expect(fx(25 / (2 * g), 2)).toBe('1.27'); expect(fx(2 * g, 2)).toBe('19.61');
    has('10 × 5 = 50 kg·m/s'); has('F = 50 ÷ 0.01 = 5,000 N'); has('F = 50 ÷ 0.1 = 500 N'); inWhy('25 ÷ 19.61 ≈ 1.27 m');
    ans('MA17-q7', '5,000 N'); opt('MA17-q7', '50 N'); opt('MA17-q7', '0.5 N'); opt('MA17-q7', '500 N');
  });
  it('회전: I = 4 · ω 188.5 · α 37.7 · τ 150.8 · 원심력 71.1 → 284.2(4배)', () => {
    expect(0.5 * 50 * 0.4 ** 2).toBeCloseTo(4, 12); expect(fx(w(1800), 1)).toBe('188.5'); expect(fx(w(1800) / 5, 1)).toBe('37.7');
    expect(fx(4 * (w(1800) / 5), 1)).toBe('150.8');
    expect(fx(0.01 * 0.2 * w(1800) ** 2, 1)).toBe('71.1'); expect(fx(0.01 * 0.2 * w(3600) ** 2, 1)).toBe('284.2');
    has('I = 0.5 × 50 × 0.4² = **4 kg·m²**'); has('ω = 2π × 1,800 ÷ 60 = 188.5 rad/s'); has('α = 188.5 ÷ 5 = 37.7 rad/s²');
    has('4 × 37.7 = **150.8 N·m**'); has('0.01 × 0.2 × 188.5² = **71.1 N**'); has('**4배(284.2 N)**');
    ans('MA17-q8', 'ω²'); opt('MA17-q8', '2배로 늘어나므로');
  });
  it('kgf 환산: 100 kgf·cm = 9.81 N·m · 10 kgf/cm² = 980.7 kPa · tf 9,806.65 N', () => {
    expect(fx((100 * g) / 100, 2)).toBe('9.81'); expect(fx(10 * 98.0665, 1)).toBe('980.7'); expect(fx(1000 * g, 2)).toBe('9806.65');
    has('100 × 9.80665 ÷ 100 = **9.81 N·m**'); has('10 × 98.0665 = **980.7 kPa ≈ 0.98 MPa**'); has('tf(톤힘) = 9,806.65 N');
  });
});
