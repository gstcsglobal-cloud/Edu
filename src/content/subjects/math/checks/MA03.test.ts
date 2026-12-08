import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA03');
const VM0 = 22.414, VM25 = 24.465; // L/mol, 1 atm (chem L09 과 같은 글자)
const mix = (c1: number, q1: number, c2: number, q2: number) => (c1 * q1 + c2 * q2) / (q1 + q2);

describe('MA03 비·비율·퍼센트·ppm — 숫자 검산', () => {
  it('계란: 3/30 = 10 % · q2 6/30 = 20 % (오답 6/24 = 25 %, 30/6 = 5)', () => {
    expect(3 / 30).toBeCloseTo(0.1, 12);
    expect(6 / 30 * 100).toBeCloseTo(20, 12);
    expect(6 / 24 * 100).toBe(25);
    expect(30 / 6).toBe(5);
    has('3 ÷ 30 = **0.1**'); has('**10 %**'); ans('MA03-q2', '20 %'); opt('MA03-q2', '25 %'); opt('MA03-q2', '5 %');
  });

  it('비 1 : 2 → 1/3 ≈ 33 %, 2/3 ≈ 67 % · 90 LPM → 30 / 60 LPM', () => {
    expect(Math.round(100 / 3)).toBe(33);
    expect(Math.round(200 / 3)).toBe(67);
    expect(90 / 3).toBe(30); expect(90 * 2 / 3).toBe(60);
    has('**1/3** ≈ 33 %'); has('**2/3** ≈ 67 %'); has('**30 LPM**'); has('**60 LPM**');
  });

  it('사다리: 1 % = 10,000 ppm · 1 ppm = 1,000 ppb · 25 ppm = 0.0025 % · O2 20.9 % = 209,000 ppm · CO 30 ppm = 0.003 % · 1 km = 10⁶ mm', () => {
    expect(0.01 * 1e6).toBe(10000);
    expect(1e-6 / 1e-9).toBeCloseTo(1000, 9);
    expect(fx(25 / 10000, 4)).toBe('0.0025');
    expect(Math.round(20.9 * 10000)).toBe(209000);
    expect(fx(30 / 10000, 3)).toBe('0.003');
    expect(1000 * 1000).toBe(1e6);
    has('1 % = **10,000 ppm**'); has('1 ppm = **1,000 ppb**'); has('25 ppm = 0.0025 %'); has('209,000 ppm'); has('0.003 %'); has('1 km = 1,000,000 mm');
    ans('MA03-q1', '10,000'); ans('MA03-q3', '0.0025 %'); opt('MA03-q3', '0.025 %'); opt('MA03-q3', '0.25 %');
  });

  it('섞기·q4: NF3 1 + N2 100 SLM → 1/101 = 9,901 ≈ 9,900 ppm (0.99 %) · 오답 10,000 · 990 · 99,000', () => {
    const c = mix(1, 1, 0, 100);
    expect(Math.round(c * 1e6)).toBe(9901);
    expect(Math.round(c * 1e6 / 100) * 100).toBe(9900);
    expect(fx(c * 100, 2)).toBe('0.99');
    expect(fx(c, 4)).toBe('0.0099');
    expect(1 / 100 * 1e6).toBe(10000);
    has('1 ÷ 101 = 0.0099 = **약 9,900 ppm**'); has('≈ 0.99 %');
    ans('MA03-q4', '9,900'); opt('MA03-q4', '990'); opt('MA03-q4', '10,000'); opt('MA03-q4', '99,000');
  });

  it('유량 가중 평균: 1,000 ppm 1 L + 0 ppm 1 L = 500 · 0 ppm 9 L 이면 100 ppm', () => {
    expect(mix(1000, 1, 0, 1)).toBe(500);
    expect(mix(1000, 1, 0, 9)).toBe(100);
    inWhy('500 ppm'); inWhy('(1,000 × 1) ÷ 10 = **100 ppm**');
  });

  it('%LEL·q7: LFL 5.0 vol% × 10 % = 0.5 vol% = 5,000 ppm · IEC 4.4 → 0.44 vol% · 10 %와 10 %LEL은 20배', () => {
    expect(fx(5.0 * 0.1, 1)).toBe('0.5');
    expect(Math.round(0.5 * 10000)).toBe(5000);
    expect(fx(4.4 * 0.1, 2)).toBe('0.44');
    expect(10 / 0.5).toBe(20);
    has('5.0 vol% × 10 % = **0.5 vol%** = **5,000 ppm**'); inWhy('0.44 vol%'); has('**20배**');
    ans('MA03-q7', '5,000 ppm'); opt('MA03-q7', '500 ppm'); opt('MA03-q7', '50,000 ppm'); opt('MA03-q7', '100,000 ppm');
    expect(5 * 10000).toBe(50000); expect(10 * 10000).toBe(100000);
  });

  it('ppm → mg/Nm³: CO 28.01/22.414 = 1.25 · 25 °C 24.465 → 1.14', () => {
    expect(fx(28.01 / VM0, 2)).toBe('1.25');
    expect(fx(28.01 / VM25, 2)).toBe('1.14');
    has('1 ppm = **1.25 mg/Nm³**'); inWhy('28.01 ÷ 24.465 = **1.14 mg/m³**');
  });

  it('풀이 ②: HF M = 1.008 + 18.998 = 20.006 · ÷ 22.414 = 0.8926 · × 3 = 2.678 → 2.7 mg/Nm³', () => {
    const M = 1.008 + 18.998;
    expect(fx(M, 3)).toBe('20.006');
    expect(fx(M / VM0, 4)).toBe('0.8926');
    expect(fx(3 * M / VM0, 3)).toBe('2.678');
    expect(fx(3 * M / VM0, 1)).toBe('2.7');
    has('1.008 + 18.998 = 20.006'); has('20.006 ÷ 22.414 = 0.8926'); has('3 ppm × 0.8926 = 2.678'); has('약 2.7 mg/Nm³');
    has('3 ppm × 0.8926 = 2.678 mg/Nm³'); has('1,000 ppm × Q₁ = 50 ppm × 2.0 L/min'); has('0.10 × 1,000 ÷ 2.0 = 50 ppm');
  });

  it('풀이 ①·q5: C1Q1 = C2Q2 → 50 × 2.0 / 1,000 = 0.10 L/min, N2 1.90, 희석 20배 · 오답 0.05 / 40', () => {
    const q1 = 50 * 2.0 / 1000;
    expect(fx(q1, 2)).toBe('0.10');
    expect(fx(2.0 - q1, 2)).toBe('1.90');
    expect(1000 / 50).toBe(20);
    expect(mix(1000, q1, 0, 2.0 - q1)).toBeCloseTo(50, 9);
    expect(fx(50 / 1000, 2)).toBe('0.05');
    expect(1000 * 2.0 / 50).toBe(40);
    has('Q₁ = 50 × 2.0 ÷ 1,000 = 0.10 L/min'); has('2.0 − 0.10 = 1.90 L/min'); has('희석 배수 = 1,000 ÷ 50 = 20배');
    ans('MA03-q5', '0.10 L/min'); opt('MA03-q5', '0.05'); opt('MA03-q5', '1.90'); opt('MA03-q5', '40');
  });

  it('%p·q6: O2 3 → 6 % = +3 %p, +100 % · 효율 95 → 97: +2 %p, 상대 약 2.1 %, 남는 몫 5 → 3 = 40 % 감소 · 95 × 1.02 = 96.9', () => {
    expect(6 - 3).toBe(3);
    expect((6 - 3) / 3 * 100).toBe(100);
    expect(fx(2 / 95 * 100, 1)).toBe('2.1');
    expect((5 - 3) / 5 * 100).toBe(40);
    expect(fx(95 * 1.02, 1)).toBe('96.9');
    expect(fx((6 - 3) / 6 * 100, 0)).toBe('50');
    has('**3 %p**'); has('**100 %**'); has('약 +2.1 %'); has('**40 % 감소**'); inWhy('95 × 1.02 = 96.9 %');
    ans('MA03-q6', '3 %p'); opt('MA03-q6', '50 %'); opt('MA03-q6', '200 %');
  });

  it('효율 함정·q8: 1,000 → 1 ppm = 99.9 %, → 2 ppm = 99.8 %, 남는 몫 0.1 → 0.2 % (2배)', () => {
    expect(fx((1000 - 1) / 1000 * 100, 1)).toBe('99.9');
    expect(fx((1000 - 2) / 1000 * 100, 1)).toBe('99.8');
    expect(fx(100 - 99.9, 1)).toBe('0.1');
    expect(fx(100 - 99.8, 1)).toBe('0.2');
    expect(2 / 1).toBe(2);
    has('**99.9 %**'); has('**99.8 %**'); has('**0.1 %p**'); has('0.1 % → 0.2 %');
    ans('MA03-q8', '0.1 %에서 0.2 %로 두 배');
  });

  it('건/습: 수분 10 % → 습 90 ppm = 건 100 ppm (약 11 %)', () => {
    expect(fx(90 / 0.9, 0)).toBe('100');
    expect(Math.round((1 / 0.9 - 1) * 100)).toBe(11);
    has('90 ÷ 0.9 = **100 ppm**'); has('약 11 % 차이');
  });
});
