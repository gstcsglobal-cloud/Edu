import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL11');

describe('EL11 유효·무효·피상 전력과 역률 — 숫자 검산', () => {
  it('전력 삼각형 10 kW·0.8 → 12.5 kVA·7.5 kvar (q1 오답 8 / 17.5 / 10)', () => {
    expect(10 / 0.8).toBe(12.5); expect(Math.sqrt(12.5 ** 2 - 10 ** 2)).toBeCloseTo(7.5, 12);
    has(txt, 'S = P ÷ 역률 = 10 ÷ 0.8 = **12.5 kVA**');
    has(txt, 'Q = √(12.5² − 10²) = √(156.25 − 100) = **7.5 kvar**');
    expect(10 + 7.5).toBe(17.5); has(txt, '10 + 7.5 = 17.5 ✗');
    right(lesson, 'EL11-q1', '12.5 kVA');
    expect(10 * 0.8).toBe(8); opt(lesson, 'EL11-q1', '8 kVA'); opt(lesson, 'EL11-q1', '17.5 kVA');
  });

  it('2.2 kW·220 V: 역률 1 → 10 A, 0.8 → 12.5 A, 손실 1.5625배 (q3 오답 10 / 8 / 15.6)', () => {
    expect(2200 / 220).toBe(10); expect(2200 / 0.8).toBe(2750); expect(2750 / 220).toBe(12.5);
    has(txt, 'I = 2,200 ÷ 220 = **10 A**');
    has(txt, 'S = 2,200 ÷ 0.8 = 2,750 VA → I = 2,750 ÷ 220 = **12.5 A**');
    expect((12.5 / 10) ** 2).toBe(1.5625); has(txt, '(12.5 ÷ 10)² = **1.5625배**');
    right(lesson, 'EL11-q3', '12.5 A');
    expect(f(2200 / 0.8 / 0.8 / 220, 1)).toBe('15.6'); opt(lesson, 'EL11-q3', '15.6 A');
    opt(lesson, 'EL11-q3', '8 A');
  });

  it('풀이 ① 0.8 → 0.95: tan 0.75 / 0.3287 · 4.21 kvar · 10.53 kVA · 15.8 % · 0.709 · 231 µF · 3.29 kvar (q6·q7)', () => {
    const t1 = 0.6 / 0.8, s2 = Math.sqrt(1 - 0.95 ** 2), t2 = s2 / 0.95;
    expect(t1).toBeCloseTo(0.75, 12); expect(f(s2, 4)).toBe('0.3122'); expect(f(t2, 4)).toBe('0.3287');
    has(txt, 'sin θ₂ = √(1 − 0.9025) ≈ 0.3122 → tan θ₂ ≈ 0.3122 ÷ 0.95 ≈ 0.3287');
    const qc = 10 * (t1 - t2);
    expect(f(qc, 2)).toBe('4.21'); has(txt, 'Q_C = 10 × (0.75 − 0.3287) ≈ 4.21 kvar');
    expect(f(10 / 0.95, 2)).toBe('10.53'); expect(f((1 - 0.8 / 0.95) * 100, 1)).toBe('15.8');
    has(txt, '후: 10 ÷ 0.95 ≈ 10.53 kVA → 전류도 같은 비율로 약 15.8 % 감소');
    expect(f((0.8 / 0.95) ** 2, 3)).toBe('0.709'); has(txt, '(10.53 ÷ 12.5)² ≈ 0.709배 (약 29 % 감소)');
    expect(Math.round((1 - (0.8 / 0.95) ** 2) * 100)).toBe(29);
    const C = qc * 1000 / (2 * Math.PI * 60 * 220 ** 2);
    expect(Math.round(C * 1e6)).toBe(231); expect(fc(220 ** 2)).toBe('48,400');
    has(txt, 'C = Q_C ÷ (2πfV²) = 4,213 ÷ (377.0 × 48,400) ≈ 0.000231 F ≈ 231 µF');
    expect(f(7.5 - qc, 2)).toBe('3.29'); has(txt, '0.95 이후에 3.29 kvar가 더 든다');
    right(lesson, 'EL11-q6', '7.5 kvar');
    expect(10 * (1 - 0.8)).toBeCloseTo(2, 12); opt(lesson, 'EL11-q6', '2 kvar'); opt(lesson, 'EL11-q6', '4.21 kvar');
    right(lesson, 'EL11-q7', '0.709배');
    expect(f(0.8 / 0.95, 3)).toBe('0.842'); opt(lesson, 'EL11-q7', '0.842배');
    expect(f((0.95 / 0.8), 2)).toBe('1.19'); opt(lesson, 'EL11-q7', '1.19배');
  });

  it('풀이 ② 계기 세 개: 2,750 VA · 0.8 · 1,650 var (q5 오답 550 / 4,950 / 2,200)', () => {
    expect(220 * 12.5).toBe(2750); expect(2200 / 2750).toBe(0.8);
    expect(2750 ** 2).toBe(7562500); expect(2200 ** 2).toBe(4840000);
    expect(Math.sqrt(2750 ** 2 - 2200 ** 2)).toBe(1650);
    has(txt, 'Q = √(2,750² − 2,200²) = √(7,562,500 − 4,840,000) = √2,722,500 = 1,650 var');
    has(txt, '2,750 × sin θ = 2,750 × 0.6 = 1,650 var');
    right(lesson, 'EL11-q5', '1,650 var');
    expect(2750 - 2200).toBe(550); opt(lesson, 'EL11-q5', '550 var');
    expect(2750 + 2200).toBe(4950); opt(lesson, 'EL11-q5', '4,950 var');
  });

  it('진역률: THD 80 % → 0.781 · 0.98 × 0.781 ≈ 0.765 (q8)', () => {
    const df = 1 / Math.sqrt(1 + 0.8 ** 2);
    expect(f(df, 3)).toBe('0.781'); has(txt, '1 ÷ √1.64 ≈ 0.781');
    expect(f(0.98 * df, 3)).toBe('0.765'); has(txt, '0.98 × 0.781 ≈ **0.765**');
    expect(f(0.98 * df, 2)).toBe('0.77');
    right(lesson, 'EL11-q8', '고조파');
    right(lesson, 'EL11-q2', '유효 전력'); right(lesson, 'EL11-q4', '박자가 같기');
  });
});
