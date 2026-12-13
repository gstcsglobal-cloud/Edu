import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL27');

describe('EL27 접지와 등전위 — 숫자 검산', () => {
  it('풀이 ① TN: 220 ÷ 0.6 = 366.7 A ≥ 200 A · 외함 366.7 × 0.3 = 110 V', () => {
    const If = 220 / 0.6;
    expect(f(If, 1)).toBe('366.7'); has(txt, '220 ÷ 0.6 = **366.7 A**');
    expect(If >= 20 * 10).toBe(true);
    expect(f(If * 0.3, 0)).toBe('110'); has(txt, '366.7 × 0.3 = **110 V**');
  });

  it('풀이 ① TT: 220 ÷ 50 = 4.4 A < 200 A · 외함 4.4 × 40 = 176 V (SF05 풀이 ②와 같은 숫자)', () => {
    const If = 220 / (10 + 40);
    expect(f(If, 1)).toBe('4.4'); has(txt, '220 ÷ (10 + 40) = **4.4 A**');
    expect(If < 200).toBe(true);
    expect(f(If * 40, 0)).toBe('176'); has(txt, '4.4 × 40 = **176 V**');
    expect(f((220 * 40) / 50, 0)).toBe('176');
  });

  it('TT 조건 R_A ≤ 50 ÷ I_Δn: 30 mA → 약 1,667 Ω · q5 100 mA → 500 Ω · 함정 5 · 2,000', () => {
    expect(fc(50 / 0.03)).toBe('1,667'); has(txt, '50 ÷ 0.03 = **약 1,667 Ω**');
    expect(50 / 0.1).toBeCloseTo(500, 9); expect(50 * 0.1).toBeCloseTo(5, 9); expect(50 / 0.025).toBeCloseTo(2000, 9);
    right(lesson, 'EL27-q5', '500 Ω'); opt(lesson, 'EL27-q5', '5 Ω'); opt(lesson, 'EL27-q5', '1,667 Ω'); opt(lesson, 'EL27-q5', '2,000 Ω');
  });

  it('q4: 220 ÷ 0.8 = 275 A ≥ 200 A · 함정 176 A(곱셈) · 2.75 A · 4.4 A', () => {
    expect(220 / 0.8).toBeCloseTo(275, 9); expect(220 / 0.8 >= 200).toBe(true);
    expect(f(220 * 0.8, 0)).toBe('176'); expect(f(220 / 80, 2)).toBe('2.75'); expect(220 / 50).toBeCloseTo(4.4, 9);
    right(lesson, 'EL27-q4', '275 A — 순간 동작한다'); opt(lesson, 'EL27-q4', '176 A'); opt(lesson, 'EL27-q4', '2.75 A'); opt(lesson, 'EL27-q4', '4.4 A');
  });

  it('Dalziel 0.4 s 한계 165 ÷ √0.4 ≈ 261 mA', () => {
    expect(f(165 / Math.sqrt(0.4), 0)).toBe('261'); has(txt, '165 ÷ √0.4 ≈ **261 mA**');
  });

  it('전위 강하법: 0.5 ÷ 0.02 = 25 Ω · (√5 − 1) ÷ 2 = 0.618', () => {
    expect(0.5 / 0.02).toBeCloseTo(25, 9); has(txt, 'R = 0.5 ÷ 0.02 = **25 Ω**');
    expect(f((Math.sqrt(5) - 1) / 2, 3)).toBe('0.618'); has(txt, '(√5 − 1) ÷ 2 ≈ 0.618');
    // 반구 전극 이론: 겉보기 저항 ∝ 1/r_e − 1/D − 1/x + 1/(D−x) 가 진짜 값(1/r_e)과 같아지는 t = x/D → −1 − 1/t + 1/(1−t) = 0
    const g = (t: number) => -1 - 1 / t + 1 / (1 - t);
    let lo = 0.5, hi = 0.8;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (g(m) < 0) lo = m; else hi = m; }
    expect(f(lo, 3)).toBe('0.618');
    expect(g(0.5) < 0).toBe(true); // 50 % 자리는 진짜 값보다 작게 읽힌다(q7 해설)
    right(lesson, 'EL27-q7', '62 %');
  });

  it('누설: 4 × 6 = 24 mA · 부동작 15 mA(30 × 0.5) · q6 4대째(20 mA) · 3대 15 · 6대 30', () => {
    expect(30 * 0.5).toBe(15); has(txt, '그 **50 %(15 mA)까지는 동작하지 않게**');
    expect(4 * 6).toBe(24); has(txt, '장비 4대 × 6 mA = **24 mA**');
    const firstOver = [1, 2, 3, 4, 5, 6].find((n) => n * 5 > 15);
    expect(firstOver).toBe(4); expect(3 * 5).toBe(15); expect(6 * 5).toBe(30); expect(2 * 5).toBe(10);
    right(lesson, 'EL27-q6', '4대째'); opt(lesson, 'EL27-q6', '3대째'); opt(lesson, 'EL27-q6', '6대째'); opt(lesson, 'EL27-q6', '2대째');
    has(txt, '4 × 5 = 20 mA > 15 mA');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL27-q1', '새는 전류의 길'); right(lesson, 'EL27-q2', '녹색-노란색');
    right(lesson, 'EL27-q3', '전압 차'); right(lesson, 'EL27-q8', '양 끝 넓게');
  });
});
