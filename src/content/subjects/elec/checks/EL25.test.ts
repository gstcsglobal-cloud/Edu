import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL25');

describe('EL25 안전 회로 — 숫자 검산', () => {
  it('직렬 접촉기 = AND: 하나만 열려도 멈춘다 · 병렬은 둘 다 열려야 멈춘다', () => {
    const series = (k1: boolean, k2: boolean) => k1 && k2;
    const parallel = (k1: boolean, k2: boolean) => k1 || k2;
    // K₁ 용착(늘 닫힘) + K₂ 열림 → 직렬은 멈춤, 병렬은 계속 돎
    expect(series(true, false)).toBe(false); expect(parallel(true, false)).toBe(true);
    has(txt, '운전 = K₁ · K₂');
    right(lesson, 'EL25-q2', '하나가 용착돼도');
  });

  it('풀이 ① 범주 1: 45 ÷ 60 × 20 = 15 s · 20 × 1.2 = 24 s · 10 s 뒤 15 Hz (q5: 40 ÷ 60 × 30 = 20 s)', () => {
    expect((45 / 60) * 20).toBeCloseTo(15, 9); has(txt, '45 ÷ 60 × 20 s = **15 s**');
    expect(20 * 1.2).toBeCloseTo(24, 9); has(txt, '20 s × 1.2 = **24 s**');
    expect(45 - (60 * 10) / 20).toBeCloseTo(15, 9); has(txt, '45 − 60 × 10 ÷ 20 = **15 Hz**');
    expect((40 / 60) * 30).toBeCloseTo(20, 9); expect((60 / 40) * 30).toBeCloseTo(45, 9); expect(((60 - 40) / 60) * 30).toBeCloseTo(10, 9);
    right(lesson, 'EL25-q5', '20 s'); opt(lesson, 'EL25-q5', '30 s'); opt(lesson, 'EL25-q5', '45 s'); opt(lesson, 'EL25-q5', '10 s');
    has(txt, '40 ÷ 60 × 30 s = 20 s');
    has(txt, '60 − 40 = 20 Hz만큼 내리는 시간(20 ÷ 60 × 30 = 10 s)');
  });

  it('풀이 ② 이중화와 공통 원인: 0.01² = 0.0001 · (0.9×0.01)² + 0.1×0.01 = 0.001081 · 약 9.3배', () => {
    const p = 0.01, b = 0.1;
    expect(p * p).toBeCloseTo(0.0001, 12); has(txt, '0.01 × 0.01 = **0.0001 = 0.01 %**');
    const ind = ((1 - b) * p) ** 2, ccf = b * p;
    expect(f(ind, 6)).toBe('0.000081'); has(txt, '0.009 × 0.009 = **0.000081**');
    expect(f(ccf, 3)).toBe('0.001'); has(txt, '0.1 × 0.01 = **0.001**');
    expect(f(ind + ccf, 6)).toBe('0.001081'); has(txt, '0.000081 + 0.001 = **0.001081 ≈ 0.11 %**');
    expect(f(p / (ind + ccf), 1)).toBe('9.3'); has(txt, '0.01 ÷ 0.001081 ≈ **9.3배**');
    expect(p / (p * p)).toBeCloseTo(100, 9);
  });

  it('q7: p = 0.02, β = 0.05 → 0.000361 + 0.001 ≈ 0.14 % · 함정 0.04 % · 0.10 % · 2 %', () => {
    const p = 0.02, b = 0.05;
    const ind = ((1 - b) * p) ** 2, ccf = b * p;
    expect(f(ind, 6)).toBe('0.000361'); expect(f(ccf, 3)).toBe('0.001');
    expect(f((ind + ccf) * 100, 2)).toBe('0.14'); has(txt, '(0.95 × 0.02)² + 0.05 × 0.02 = 0.000361 + 0.001 ≈ 0.00136');
    expect(f(p * p * 100, 2)).toBe('0.04'); expect(f(ccf * 100, 2)).toBe('0.10');
    right(lesson, 'EL25-q7', '0.14 %'); opt(lesson, 'EL25-q7', '0.04 %'); opt(lesson, 'EL25-q7', '0.10 %'); opt(lesson, 'EL25-q7', '2 %');
  });

  it('q6: DC = 3.8 ÷ 4.0 = 95 % → 중간(90 이상 99 미만) · 함정 5 %', () => {
    const dc = 3.8e-6 / 4.0e-6;
    expect(f(dc * 100, 0)).toBe('95'); expect(dc >= 0.9 && dc < 0.99).toBe(true);
    expect(f((0.2 / 4.0) * 100, 0)).toBe('5');
    right(lesson, 'EL25-q6', '95 % — 중간'); opt(lesson, 'EL25-q6', '95 % — 높음'); opt(lesson, 'EL25-q6', '5 % — 없음');
    has(txt, '90 % 이상 99 % 미만 «중간»');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL25-q1', '리셋과 기동'); right(lesson, 'EL25-q3', 'b 접점은 안 닫힌다');
    right(lesson, 'EL25-q4', '감속한 뒤'); right(lesson, 'EL25-q8', '독립된 경로');
  });
});
