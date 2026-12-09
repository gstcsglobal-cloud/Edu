import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA09');
const sq = Math.sqrt;
/** 근의 공식 — 큰 근(+)과 작은 근(−) */
const roots = (a: number, b: number, c: number) => {
  const D = b * b - 4 * a * c;
  return { D, p: (-b + sq(D)) / (2 * a), m: (-b - sq(D)) / (2 * a) };
};

describe('MA09 이차식·제곱근 — 숫자 검산', () => {
  it('제곱근 값 · 피자 20 → 40 cm 넓이 4배 · 홀수 증가 3 + 3 − 1 = 5', () => {
    expect(fx(sq(2), 3)).toBe('1.414'); expect(fx(sq(3), 3)).toBe('1.732'); expect(fx(sq(10), 3)).toBe('3.162'); expect(fx(sq(0.5), 3)).toBe('0.707');
    expect(fx(sq(50), 2)).toBe('7.07');
    expect((40 / 20) ** 2).toBe(4); expect(3 + 3 - 1).toBe(5); expect(3 * 3 - 2 * 2).toBe(5);
    has('√2 ≈ **1.414**'); has('√10 ≈ **3.162**'); has('약 7.07'); has('2 × 2 = **4배**'); inWhy('3 + 3 − 1 = 5장');
    ans('MA09-q3', '4배'); opt('MA09-q3', '2배'); opt('MA09-q3', '8배'); opt('MA09-q3', '1.41배');
  });
  it('Q ∝ √ΔP: 4배 → 2배, 1/4 → 절반, 유량 10 % → 차압 1 % · 노즐 100 → 400 kPa: 20 → 40 L/min · 1.2² = 1.44', () => {
    expect(sq(4)).toBe(2); expect(0.5 ** 2).toBe(0.25); expect(0.1 ** 2).toBeCloseTo(0.01, 12);
    expect(20 * sq(400 / 100)).toBe(40); expect(fx(1.2 ** 2, 2)).toBe('1.44');
    has('20 × √(400 ÷ 100) = 20 × √4 = 20 × 2 = **40 L/min**'); inWhy('1.2² = **1.44배**');
    ans('MA09-q1', '2배'); opt('MA09-q1', '4배'); opt('MA09-q1', '16배');
    ans('MA09-q2', '1/4'); opt('MA09-q2', '절반'); opt('MA09-q2', '0.707');
  });
  it('풀이 ①·q5: 0.002Q² + 0.1Q − 30 = 0 → 판별식 0.25 → 100 L/min·30 m, 다른 근 −150 · 막힘 0.004 → 0.49 → 75 L/min·32.5 m · 오답 122', () => {
    const r1 = roots(0.002, 0.1, -30);
    expect(r1.D).toBeCloseTo(0.25, 12); expect(r1.p).toBeCloseTo(100, 9); expect(r1.m).toBeCloseTo(-150, 9);
    expect(40 - 0.1 * r1.p).toBeCloseTo(30, 9); expect(10 + 0.002 * r1.p ** 2).toBeCloseTo(30, 9);
    const r2 = roots(0.004, 0.1, -30);
    expect(r2.D).toBeCloseTo(0.49, 12); expect(r2.p).toBeCloseTo(75, 9); expect(40 - 0.1 * r2.p).toBeCloseTo(32.5, 9);
    expect(10 + 0.004 * r2.p ** 2).toBeCloseTo(32.5, 9);
    expect(fx(sq(30 / 0.002), 1)).toBe('122.5'); expect((0.1 + 0.5) / 0.004).toBeCloseTo(150, 9);
    has('판별식 = 0.1² − 4 × 0.002 × (−30) = 0.01 + 0.24 = 0.25 → √0.25 = 0.5');
    has('Q = (−0.1 + 0.5) ÷ (2 × 0.002) = 0.4 ÷ 0.004 = 100 L/min'); has('(−0.1 − 0.5) ÷ 0.004 = −150');
    has('10 + 0.002 × 100² = 10 + 20 = 30 m ✓'); has('0.01 + 0.48 = 0.49 → √0.49 = 0.7');
    has('Q = (−0.1 + 0.7) ÷ 0.008 = 0.6 ÷ 0.008 = 75 L/min, H = 40 − 7.5 = 32.5 m');
    ans('MA09-q5', '100 L/min'); opt('MA09-q5', '122'); opt('MA09-q5', '150'); opt('MA09-q5', '75');
  });
  it('운동 에너지·동압: 1 kg 2 → 2 J, 4 → 8 J · 물 1 m/s 499 Pa, 2 m/s 1,996 Pa · 오답 998 · 3,992 · v = √(2ΔP/ρ)', () => {
    expect(0.5 * 1 * 2 ** 2).toBe(2); expect(0.5 * 1 * 4 ** 2).toBe(8);
    expect(0.5 * 998 * 1).toBe(499); expect(0.5 * 998 * 4).toBe(1996); expect(0.5 * 998 * 2).toBe(998); expect(998 * 4).toBe(3992);
    has('½ × 1 × 2² = **2 J**'); has('½ × 1 × 4² = **8 J**'); has('½ × 998 × 1² = **499 Pa**'); has('½ × 998 × 2² = **1,996 Pa**');
    ans('MA09-q6', '2.0 kPa'); opt('MA09-q6', '1.0 kPa'); opt('MA09-q6', '4.0 kPa'); opt('MA09-q6', '0.5 kPa');
  });
  it('풀이 ②·q4: 10 × √1.5 = 12.2 L/min · 2 × (15 ÷ 10)² = 4.5 bar · 오답 15 · 22.5 · 6.7', () => {
    expect(fx(sq(1.5), 4)).toBe('1.2247'); expect(fx(10 * sq(1.5), 1)).toBe('12.2'); expect(2 * (15 / 10) ** 2).toBeCloseTo(4.5, 12);
    expect(10 * 1.5).toBe(15); expect(10 * 1.5 ** 2).toBe(22.5); expect(fx(10 * 2 / 3, 1)).toBe('6.7');
    has('Q₂ = 10 × √(3 ÷ 2) = 10 × √1.5 = 10 × 1.2247 = 12.2 L/min'); has('ΔP₂ = ΔP₁ × (Q₂ ÷ Q₁)² = 2 × (15 ÷ 10)² = 2 × 2.25 = 4.5 bar');
    ans('MA09-q4', '12.2 L/min'); opt('MA09-q4', '15 L/min'); opt('MA09-q4', '22.5 L/min'); opt('MA09-q4', '6.7 L/min');
  });
  it('½ 규칙·턴다운: √1.02 = 1.00995 · √1.1 = 1.0488 · √2 = 1.414 · 오차 0.05·0.2·5 % · 0 근처 √0.001 = 3.2 % · √0.5 = 70.7 %', () => {
    expect(fx(sq(1.02), 5)).toBe('1.00995'); expect(fx(1.02 ** 2, 4)).toBe('1.0404'); expect(fx(sq(1.1), 4)).toBe('1.0488');
    // 차압 상대오차 → 유량 상대오차(½ 규칙): 0.1 ÷ (차압 %)
    expect(0.1 / 100 / 2 * 100).toBeCloseTo(0.05, 12); expect(0.1 / 25 * 100).toBeCloseTo(0.4, 12); expect(0.4 / 2).toBeCloseTo(0.2, 12);
    expect(0.1 / 1 * 100).toBeCloseTo(10, 12); expect(0.5 ** 2 * 100).toBe(25); expect(0.1 ** 2 * 100).toBeCloseTo(1, 12);
    expect(fx(sq(0.001) * 100, 1)).toBe('3.2'); expect(sq(0.25)).toBe(0.5); expect(fx(sq(0.5) * 100, 1)).toBe('70.7');
    has('√1.02 = 1.00995 → 약 **+1 %**'); has('√1.1 = 1.0488 → +4.9 %'); has('0.1 ÷ 25 = 0.4 % → 유량 약 **±0.2 %**');
    has('0.1 ÷ 1 = 10 % → 유량 약 **±5 %**'); has('√0.001 = 0.0316 → **약 3.2 %**'); has('√0.5 = **70.7 %**');
    inWhy('√2 = 1.414로 41 %');
    ans('MA09-q7', '1 %'); opt('MA09-q7', '2 %'); opt('MA09-q7', '4 %');
    ans('MA09-q8', '약 ±5 %');
  });
});
