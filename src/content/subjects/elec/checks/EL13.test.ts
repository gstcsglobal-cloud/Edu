import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL13');

describe('EL13 변압기 — 숫자 검산', () => {
  it('권수비 1,100:120 · 220 V → 24 V · 2 A ↔ 0.218 A · 48 VA (q1 오답 2,017 V)', () => {
    expect(220 * 120 / 1100).toBe(24); has(txt, 'V₂ = 220 × 120 ÷ 1,100 = **24 V**');
    expect(f(2 * 120 / 1100, 3)).toBe('0.218'); has(txt, 'I₁ = 2 × 120 ÷ 1,100 ≈ **0.218 A**');
    expect(24 * 2).toBe(48); expect(Math.round(220 * 0.218)).toBe(48); has(txt, '24 × 2 = 48 VA, 220 × 0.218 ≈ 48 VA');
    right(lesson, 'EL13-q1', '24 V');
    expect(fc(220 * 1100 / 120)).toBe('2,017'); opt(lesson, 'EL13-q1', '2,017 V');
    expect(f(220 * 220 / 380, 0)).toBe('127'); has(txt, '약 127 V가 나와요(220 × 220 ÷ 380)');
  });

  it('풀이 ① 효율 96.15 · 96.62 · 57.7 % · 96.65 % (q5·q6 오답 97.09 / 99.01 / 96.00 / 33.3)', () => {
    expect(f(10000 / 10400 * 100, 2)).toBe('96.15'); has(txt, 'η = 10,000 ÷ 10,400 ≈ 96.15 %');
    expect(0.5 ** 2 * 300).toBe(75); expect(f(5000 / 5175 * 100, 2)).toBe('96.62');
    has(txt, '동손 = 0.5² × 300 = 75 W → η = 5,000 ÷ (5,000 + 100 + 75) = 5,000 ÷ 5,175 ≈ 96.62 %');
    const x = Math.sqrt(100 / 300);
    expect(f(x, 3)).toBe('0.577'); expect(f(x * 100, 1)).toBe('57.7'); expect(f(x * x * 300, 0)).toBe('100');
    has(txt, 'x = √(100 ÷ 300) ≈ 0.577 → 부하율 약 57.7 %');
    expect(fc(x * 10000)).toBe('5,774'); expect(f(x * 10000 / (x * 10000 + 200) * 100, 2)).toBe('96.65');
    has(txt, 'η ≈ 5,774 ÷ (5,774 + 200) ≈ 96.65 %');
    expect(f(10000 / 10300 * 100, 2)).toBe('97.09'); expect(f(10000 / 10100 * 100, 2)).toBe('99.01');
    expect(f((10000 - 400) / 10000 * 100, 2)).toBe('96.00');
    has(txt, '10,000 ÷ 10,300 ≈ 97.09 %'); has(txt, '10,000 ÷ 10,100 ≈ 99.01 %'); has(txt, '(10,000 − 400) ÷ 10,000 = 96.00 %');
    right(lesson, 'EL13-q5', '96.15 %'); opt(lesson, 'EL13-q5', '97.09 %'); opt(lesson, 'EL13-q5', '99.01 %'); opt(lesson, 'EL13-q5', '96.00 %');
    right(lesson, 'EL13-q6', '57.7 %');
    expect(f(100 / 300 * 100, 1)).toBe('33.3'); opt(lesson, 'EL13-q6', '33.3 %');
  });

  it('풀이 ② a 9.167 · a² 84.03 · 1,008 Ω · 0.218 A · 변동률 5.0 % / 4.76 % (q7)', () => {
    const a = 1100 / 120;
    expect(f(a, 3)).toBe('9.167'); expect(f(220 / a, 6)).toBe('24.000000'); expect(24 / 12).toBe(2);
    has(txt, 'a = 1,100 ÷ 120 ≈ 9.167 → V₂ = 220 ÷ 9.167 = 24 V → I₂ = 24 ÷ 12 = 2 A');
    expect(f(a * a, 2)).toBe('84.03'); expect(fc(a * a * 12)).toBe('1,008'); expect(f(220 / (a * a * 12), 3)).toBe('0.218');
    has(txt, 'a² ≈ 84.03 → Z₁ = 84.03 × 12 ≈ 1,008 Ω → I₁ = 220 ÷ 1,008 ≈ 0.218 A');
    expect(f(2 / a, 3)).toBe('0.218'); has(txt, 'I₁ = I₂ ÷ a = 2 ÷ 9.167 ≈ 0.218 A');
    expect(f((25.2 - 24) / 24 * 100, 1)).toBe('5.0'); has(txt, 'ε = (25.2 − 24) ÷ 24 × 100 = 5.0 %');
    expect(f(1.2 / 25.2 * 100, 2)).toBe('4.76'); has(txt, '1.2 ÷ 25.2 ≈ 4.76 %');
    expect(f(24 / 25.2 * 100, 1)).toBe('95.2');
    right(lesson, 'EL13-q7', '5.0 %'); opt(lesson, 'EL13-q7', '4.76 %'); opt(lesson, 'EL13-q7', '95.2 %');
  });

  it('V = 4.44 f N Φ: 60 Hz 0.751 mWb · 50 Hz 0.901 mWb · 1.2배 · 183.3 V · 4.44 = 2π/√2', () => {
    expect(f(2 * Math.PI / Math.SQRT2, 2)).toBe('4.44');
    expect(f(220 / (4.44 * 60 * 1100) * 1000, 3)).toBe('0.751'); has(txt, 'Φₘ = 220 ÷ (4.44 × 60 × 1,100) ≈ **0.751 mWb**');
    expect(f(220 / (4.44 * 50 * 1100) * 1000, 3)).toBe('0.901'); has(txt, 'Φₘ = 220 ÷ (4.44 × 50 × 1,100) ≈ **0.901 mWb**');
    expect(60 / 50).toBe(1.2); has(txt, '60/50 = **1.2배**');
    expect(f(220 * 50 / 60, 1)).toBe('183.3'); has(txt, '220 × 50/60 ≈ **183.3 V**');
    right(lesson, 'EL13-q8', '1.2배');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL13-q2', '두 배'); right(lesson, 'EL13-q3', '철손'); right(lesson, 'EL13-q4', '차단·잠금·검전');
  });
});
