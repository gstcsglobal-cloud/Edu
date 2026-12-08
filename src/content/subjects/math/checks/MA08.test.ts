import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA08');
const lg = Math.log10;

describe('MA08 그래프 읽기 — 숫자 검산', () => {
  it('기울기: (1.8 − 1.2) ÷ (14 − 8) = 0.1 kPa/h · 11시 1.5 kPa · 오답 0.6 / 10 / 0.3', () => {
    expect(fx((1.8 - 1.2) / (14 - 8), 1)).toBe('0.1'); expect(fx(1.2 + 0.1 * 3, 1)).toBe('1.5');
    expect(fx(6 / 0.6, 0)).toBe('10'); expect(fx(1.8 / 6, 1)).toBe('0.3');
    has('기울기 = 0.6 ÷ 6 = **0.1 kPa/h**'); has('약 **1.5 kPa**'); inWhy('1.2 + 0.1 × 3 = 1.5 kPa');
    ans('MA08-q1', '0.1 kPa/h'); opt('MA08-q1', '0.6 kPa/h'); opt('MA08-q1', '10 h/kPa'); opt('MA08-q1', '0.3 kPa/h');
  });
  it('경보까지: (4.0 − 2.4) ÷ 0.2 = 8일 · 오답 20 · 12 · 0.32', () => {
    expect(fx((4.0 - 2.4) / 0.2, 0)).toBe('8'); expect(fx(4.0 / 0.2, 0)).toBe('20'); expect(fx(2.4 / 0.2, 0)).toBe('12'); expect(fx(1.6 * 0.2, 2)).toBe('0.32');
    has('1.6 ÷ 0.2 = **8일**'); has('4.0 ÷ 0.2 = 20일'); has('2.4 ÷ 0.2 = 12일');
    ans('MA08-q2', '8일'); opt('MA08-q2', '20일'); opt('MA08-q2', '12일'); opt('MA08-q2', '0.32일');
  });
  it('풀이 ①: 기울기 0.2 kPa/일 · t = 2.4 ÷ 0.2 = 12일째 · 2일 남음', () => {
    expect(fx((3.6 - 1.6) / 10, 1)).toBe('0.2'); expect(fx((4.0 - 1.6) / 0.2, 0)).toBe('12');
    has('(3.6 − 1.6) ÷ (10 − 0) = 2.0 ÷ 10 = 0.2 kPa/일'); has('t = (4.0 − 1.6) ÷ 0.2 = 2.4 ÷ 0.2 = 12일째'); has('12 − 10 = 2일 남음');
  });
  it('풀이 ②·q5: log 3.375 ÷ log 1.5 = 0.5283 ÷ 0.1761 = 3.00 · 1.5³ = 3.375 · 오답 2.25·3.38·1.50 · 10배 → 1,000배 n = 3', () => {
    expect(2.70 / 0.80).toBeCloseTo(3.375, 12); expect(1.5 ** 3).toBe(3.375);
    expect(fx(lg(3.375), 4)).toBe('0.5283'); expect(fx(lg(1.5), 4)).toBe('0.1761'); expect(fx(lg(3.375) / lg(1.5), 2)).toBe('3.00');
    expect(fx(0.5283 / 0.1761, 2)).toBe('3.00'); expect(fx(3.375 / 1.5, 2)).toBe('2.25');
    expect(lg(1000) / lg(10)).toBeCloseTo(3, 12);
    has('n = 0.5283 ÷ 0.1761 = 3.00'); has('1.5³ = 3.375 ✓'); has('n = 3 ÷ 1 = **3**');
    ans('MA08-q5', '3.00'); opt('MA08-q5', '2.25'); opt('MA08-q5', '3.38'); opt('MA08-q5', '1.50');
  });
  it('운전점: 40 − 0.1Q = 10 + 0.2Q → Q = 100, H = 30 · 오답 133 / 300 / 400', () => {
    const Q = (40 - 10) / (0.1 + 0.2);
    expect(Q).toBeCloseTo(100, 9); expect(40 - 0.1 * Q).toBeCloseTo(30, 9); expect(10 + 0.2 * Q).toBeCloseTo(30, 9);
    expect(Math.round(40 / 0.3)).toBe(133); expect(Math.round(30 / 0.1)).toBe(300); expect(Math.round(40 / 0.1)).toBe(400);
    has('30 = 0.3Q → **Q = 100 L/min**, H = 40 − 10 = **30 m**');
    ans('MA08-q6', '100 L/min'); opt('MA08-q6', '133'); opt('MA08-q6', '300'); opt('MA08-q6', '400');
  });
  it('히스테리시스 300 − 250 = 50 Pa · 확대 축 49.8 → 50.2 = 0.8 % · 이동평균 10점: 튐 10 → 1, 지연 4.5', () => {
    expect(300 - 250).toBe(50); has('폭 **50 Pa**');
    expect(fx((50.2 - 49.8) / 50 * 100, 1)).toBe('0.8'); has('(**0.8 %** 변화)');
    const N = 10; expect(10 / N).toBe(1); expect((N - 1) / 2).toBe(4.5);
    // 직선 입력에 대한 후행 이동평균 지연 확인
    const x = Array.from({ length: 30 }, (_, i) => i);
    const t = 29, avg = x.slice(t - N + 1, t + 1).reduce((s, v) => s + v, 0) / N;
    expect(t - avg).toBe(4.5);
    has('(10 − 1) ÷ 2 = **4.5점**'); has('**+10**은 평균에서 **+1**');
    ans('MA08-q8', '4.5분'); opt('MA08-q8', '정확히 10분');
  });
});
