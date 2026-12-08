import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL04');
const rhoCu = 1.7241e-8;
const Rwire = rhoCu * 100 / 2.5e-6; // EL02 풀이 ① 왕복 전선
const cWater = 4.18;                 // J/g·K (L13)

describe('EL04 전력·전력량·줄열 — 숫자 검산', () => {
  it('P = VI: 24 × 0.5 = 12 W · 220 × 13.6 ≈ 3,000 W · q1 오답 48 / 0.02 / 24.5', () => {
    expect(24 * 0.5).toBe(12);
    has(txt, '24 × 0.5 = **12 W**');
    expect(Math.round(220 * 13.6 / 100) * 100).toBe(3000);
    has(txt, '220 × 13.6 ≈ **3,000 W = 3 kW**');
    right(lesson, 'EL04-q1', '12 W');
    expect(24 / 0.5).toBe(48); opt(lesson, 'EL04-q1', '48 W');
    expect(f(0.5 / 24, 2)).toBe('0.02'); opt(lesson, 'EL04-q1', '0.02 W');
    expect(24 + 0.5).toBe(24.5); opt(lesson, 'EL04-q1', '24.5 W');
  });

  it('V²/R: 220² ÷ 16 ≈ 3,025 W', () => {
    expect(fc(220 ** 2 / 16)).toBe('3,025');
    has(txt, '220² ÷ 16 ≈ 3,025 W');
  });

  it('전력량·q3: 1 kWh = 3.6 MJ · 3 kW × 8 h = 24 kWh = 86.4 MJ · 오답 0.375 / 11', () => {
    expect(1000 * 3600).toBe(3.6e6);
    has(txt, '**3.6 MJ**');
    expect(3 * 8).toBe(24);
    expect(f(24 * 3.6, 1)).toBe('86.4');
    has(txt, '**24 kWh**(= 86.4 MJ)');
    right(lesson, 'EL04-q3', '24 kWh');
    expect(3 / 8).toBe(0.375); opt(lesson, 'EL04-q3', '0.375 kWh');
    expect(3 + 8).toBe(11); opt(lesson, 'EL04-q3', '11 kWh');
    opt(lesson, 'EL04-q3', '86.4 kWh');
  });

  it('380 V 오결선·q4: (380/220)² = 2.98 ≈ 3배 → 약 9 kW · 110 V → 1/4 · 오답 1.73 / 0.33', () => {
    const r = (380 / 220) ** 2;
    expect(f(r, 2)).toBe('2.98');
    expect(Math.round(r)).toBe(3);
    expect(Math.round(3 * r)).toBe(9);
    has(txt, '(380/220)² ≈ 3배'); has(txt, '약 **9 kW**');
    right(lesson, 'EL04-q4', '약 3배');
    has(txt, '≈ 2.98');
    expect(f(380 / 220, 2)).toBe('1.73'); opt(lesson, 'EL04-q4', '1.73배');
    expect(f((220 / 380) ** 2, 2)).toBe('0.34'); // 약 1/3
    opt(lesson, 'EL04-q4', '1/3배');
    expect((110 / 220) ** 2).toBe(0.25);
    has(txt, '(110/220)² = **1/4**');
  });

  it('풀이 ①·q5: 전압 −10 % → 0.81 → 2.43 kW(−19 %) · +10 % → 1.21 · 오답 90 / 80 / 72.9', () => {
    expect(198 / 220).toBeCloseTo(0.9, 12);
    expect(f(0.9 ** 2, 2)).toBe('0.81');
    expect(f(3 * 0.81, 2)).toBe('2.43');
    has(txt, '= 2.43 kW');
    has(txt, '19 % 감소');
    expect(f(1.1 ** 2, 2)).toBe('1.21');
    has(txt, '1.1² = 1.21');
    right(lesson, 'EL04-q5', '81 %');
    expect(f(0.9 ** 3 * 100, 1)).toBe('72.9'); opt(lesson, 'EL04-q5', '72.9 %');
    opt(lesson, 'EL04-q5', '90 %'); opt(lesson, 'EL04-q5', '80 %');
  });

  it('풀이 ②·q6: 3 kW × 1 h = 10.8 MJ → 100 kg 물 25.8 K · 오답 2.6 / 0.43 / 108', () => {
    const Q = 3000 * 3600;
    expect(fc(Q)).toBe('10,800,000');
    has(txt, '10,800,000 J = 10.8 MJ');
    expect(f(Q / (100000 * cWater), 1)).toBe('25.8');
    has(txt, '≈ 25.8 K');
    right(lesson, 'EL04-q6', '25.8 K');
    expect(f(Q / (1000000 * cWater), 1)).toBe('2.6'); opt(lesson, 'EL04-q6', '2.6 K');
    expect(f(3000 * 60 / (100000 * cWater), 2)).toBe('0.43'); opt(lesson, 'EL04-q6', '0.43 K');
    expect(Q / 100000).toBe(108); opt(lesson, 'EL04-q6', '108 K');
  });

  it('풀이 ③: 전선 0.69 Ω × 13.6² → 약 128 W, 8 h 1.02 kWh, 히터 대비 4.3 %', () => {
    expect(f(13.6 ** 2, 0)).toBe('185');
    expect(Math.round(13.6 ** 2 * 0.69)).toBe(128);
    expect(Math.round(13.6 ** 2 * Rwire)).toBe(128);
    has(txt, '≈ 128 W');
    expect(f(128 * 8 / 1000, 2)).toBe('1.02');
    has(txt, '≈ 1.02 kWh');
    expect(f(13.6 ** 2 * Rwire / (220 * 13.6) * 100, 1)).toBe('4.3');
    has(txt, '약 4.3 %');
  });

  it('히터 대 전선 열: 16 ÷ 0.69 ≈ 23배 (q7)', () => {
    expect(Math.round(16 / 0.69)).toBe(23);
    has(txt, '약 **23배**');
    right(lesson, 'EL04-q7', '23배');
  });

  it('220 → 380 V: 전류 0.58배, 같은 전선 손실 약 1/3 (q8)', () => {
    expect(f(220 / 380, 2)).toBe('0.58');
    expect(f((220 / 380) ** 2, 2)).toBe('0.34');
    expect(f(0.58 ** 2, 2)).toBe('0.34');
    has(txt, '≈ **0.58배**'); has(txt, '0.58² ≈ **1/3**');
    right(lesson, 'EL04-q8', '약 1/3');
  });
});
