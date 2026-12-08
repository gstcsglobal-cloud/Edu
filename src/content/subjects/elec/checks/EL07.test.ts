import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL07');
const fill = (n: number) => 1 - Math.exp(-n); // n τ 뒤 채워진 비율

describe('EL07 커패시터·인덕터와 과도 현상 — 숫자 검산', () => {
  it('Q = CV: 100 µF × 24 V = 0.0024 C (q1 오답 2,400 / 4.17 µC)', () => {
    expect(f(100e-6 * 24, 4)).toBe('0.0024');
    has(txt, 'Q = 0.0001 × 24 = **0.0024 C**(2.4 mC)');
    right(lesson, 'EL07-q1', '0.0024 C');
    expect(100 * 24).toBe(2400); opt(lesson, 'EL07-q1', '2,400 C');
    expect(f(100 / 24, 2)).toBe('4.17'); opt(lesson, 'EL07-q1', '4.17 µC');
  });

  it('τ = RC: 10 kΩ × 100 µF = 1 s (q2 오답 10⁶ / 0.001 / 1,000)', () => {
    expect(10000 * 100e-6).toBeCloseTo(1, 12);
    has(txt, '10 kΩ × 100 µF = 10,000 × 0.0001 = **1 s**');
    right(lesson, 'EL07-q2', '1 s');
    expect(fc(10000 * 100)).toBe('1,000,000'); opt(lesson, 'EL07-q2', '1,000,000 s');
    expect(10 * 0.0001).toBeCloseTo(0.001, 12); opt(lesson, 'EL07-q2', '0.001 s');
    expect(10000 * 0.1).toBe(1000); opt(lesson, 'EL07-q2', '1,000 s');
  });

  it('충전 곡선: 1τ 63.2 · 2τ 86.5 · 3τ 95.0 · 4τ 98.2 · 5τ 99.3 % · e⁻¹ 0.368 · 반감 0.693τ (q3)', () => {
    expect([1, 2, 3, 4, 5].map((n) => f(fill(n) * 100, 1))).toEqual(['63.2', '86.5', '95.0', '98.2', '99.3']);
    has(txt, '1τ 63.2 % · 2τ 86.5 % · 3τ 95.0 % · 4τ 98.2 % · **5τ 99.3 %**');
    expect(f(Math.exp(-1), 3)).toBe('0.368'); expect(f(fill(1), 3)).toBe('0.632');
    has(txt, 'e⁻¹ ≈ 0.368'); has(txt, '1 − 0.368 ≈ 0.632');
    expect(f(Math.LN2, 3)).toBe('0.693'); has(txt, '0.693τ');
    expect(f(Math.E, 3)).toBe('2.718'); has(txt, '약 2.718');
    right(lesson, 'EL07-q3', '63 %');
    opt(lesson, 'EL07-q3', '37 %'); opt(lesson, 'EL07-q3', '50 %');
  });

  it('풀이 ① RC: τ 4.7 s · 1τ 15.17 V · 5τ 23.5 s · 23.84 V · 0.135 J · 2.4 mA (q5 오답 0.0056 / 0.27 / 135)', () => {
    const tau = 10000 * 470e-6;
    expect(tau).toBeCloseTo(4.7, 12);
    has(txt, 'τ = R × C = 10,000 Ω × 0.000470 F = 4.7 s');
    expect(f(24 * fill(1), 2)).toBe('15.17');
    has(txt, '24 × (1 − e⁻¹) = 24 × 0.632 ≈ 15.17 V');
    expect(f(5 * tau, 1)).toBe('23.5');
    expect(f(24 * fill(5), 2)).toBe('23.84');
    has(txt, '5τ = 5 × 4.7 = 23.5 s → 99.3 %, 약 23.84 V');
    const W = 0.5 * 470e-6 * 24 ** 2;
    expect(24 ** 2).toBe(576); expect(f(W, 3)).toBe('0.135');
    has(txt, '0.5 × 0.000470 × 576 ≈ 0.135 J');
    expect(f(24 / 10000 * 1000, 1)).toBe('2.4'); has(txt, '24 ÷ 10,000 = 2.4 mA');
    right(lesson, 'EL07-q5', '0.135 J');
    expect(f(0.5 * 470e-6 * 24, 4)).toBe('0.0056'); opt(lesson, 'EL07-q5', '0.0056 J');
    expect(f(470e-6 * 576, 2)).toBe('0.27'); opt(lesson, 'EL07-q5', '0.27 J');
    expect(Math.round(0.5 * 470e-3 * 576)).toBe(135); opt(lesson, 'EL07-q5', '135 J');
  });

  it('풀이 ② 코일: ½LI² 0.025 J · L di/dt 10,000 V · τ = L/R 4.17 ms (q6 오답 9.6 / 240)', () => {
    expect(0.5 * 0.2 * 0.5 ** 2).toBeCloseTo(0.025, 12);
    has(txt, '0.5 × 0.2 × 0.5² = 0.025 J');
    expect(24 / 48).toBe(0.5);
    expect(Math.round(0.2 * 0.5 / 10e-6)).toBe(10000);
    has(txt, '0.2 H × 0.5 A ÷ 0.000010 s = 10,000 V');
    expect(f(0.2 / 48 * 1000, 2)).toBe('4.17');
    has(txt, 'τ = L ÷ R = 0.2 ÷ 48 ≈ 0.00417 s = 4.17 ms');
    right(lesson, 'EL07-q6', '4.17 ms');
    expect(f(0.2 * 48, 1)).toBe('9.6'); opt(lesson, 'EL07-q6', '9.6 s');
    expect(48 / 0.2).toBe(240); opt(lesson, 'EL07-q6', '240 s');
  });

  it('직류 링크: 380 × 1.414 ≈ 537 V · SF04 값(345 J · 231 s) 그대로', () => {
    expect(Math.round(380 * Math.SQRT2)).toBe(537);
    has(txt, '380 × 1.414 ≈ 537 V');
    expect(Math.round(0.5 * 2200e-6 * 560 ** 2)).toBe(345);
    const tau = 47000 * 2200e-6;
    expect(Math.round(tau * Math.log(560 / 60))).toBe(231);
    has(txt, '2,200 µF·560 V → 저장 345 J, 방전 저항 47 kΩ이면 60 V까지 약 231 s(약 3.8분)');
    expect(f(tau * Math.log(560 / 60) / 60, 1)).toBe('3.8');
  });

  it('정답 위치·핵심 판단 문항', () => {
    right(lesson, 'EL07-q4', 'v = L di/dt');
    right(lesson, 'EL07-q7', '빈 커패시터: 순간 단락');
    right(lesson, 'EL07-q8', '다이오드 + 제너');
  });
});
