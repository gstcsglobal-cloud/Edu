import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA12');
const { PI, sqrt, acos } = Math;
const area = (d: number) => PI * d * d / 4;
/** 누운 원통: 수위 비율(h/D) → 부피 비율 */
const lying = (hD: number) => { const r = 0.5, h = hD; return (r * r * acos((r - h) / r) - (r - h) * sqrt(2 * r * h - h * h)) / area(1); };

describe('MA12 넓이·부피·원 — 숫자 검산', () => {
  it('타일 5 × 3 = 15, 주사위 15 × 4 = 60 · 지름 10 cm 원 78.5 cm²·둘레 31.4 cm · π/4 = 0.785 · 오답 314 · 100', () => {
    expect(5 * 3).toBe(15); expect(15 * 4).toBe(60);
    expect(fx(area(10), 1)).toBe('78.5'); expect(fx(PI * 10, 1)).toBe('31.4'); expect(fx(PI / 4, 3)).toBe('0.785');
    expect(fx(PI * 10 ** 2, 0)).toBe('314'); expect(fx(1 - PI / 4, 3)).toBe('0.215');
    has('5장 × 세로 3줄 = **15장**'); has('15 × 4 = **60개**'); has('3.1416 × 10² ÷ 4 = **78.5 cm²**'); has('3.1416 × 10 = **31.4 cm**');
    inWhy('네 귀퉁이 빈 곳이 약 21.5 %');
    ans('MA12-q4', '78.5 cm²'); opt('MA12-q4', '31.4 cm²'); opt('MA12-q4', '314 cm²'); opt('MA12-q4', '100 cm²');
    ans('MA12-q1', '4배'); opt('MA12-q1', '2배'); opt('MA12-q1', '8배');
  });
  it('단위: 1 m³ = 1,000,000 cm³ = 1,000 L · 1 L = 10³ cm³', () => {
    expect(100 ** 3).toBe(1_000_000); expect(1_000_000 / 1000).toBe(1000); expect(10 ** 3).toBe(1000);
    inWhy('1,000,000 ÷ 1,000 = **1,000 L**'); inWhy('10 × 10 × 10 = 1,000 cm³');
    ans('MA12-q3', '1,000 L'); opt('MA12-q3', '100 L'); opt('MA12-q3', '10,000 L'); opt('MA12-q3', '1,000,000 L');
  });
  it('탱크 0.8 m: 0.503 m² · 10 cm → 0.0503 m³ ≈ 50 L · 1 cm ≈ 5 L · 4 cm/h ≈ 20 L/h · 오답 201 · 63 · 5', () => {
    const A = area(0.8);
    expect(fx(A, 3)).toBe('0.503'); expect(fx(A * 0.1, 4)).toBe('0.0503'); expect(fx(A * 0.1 * 1000, 0)).toBe('50');
    expect(fx(A * 0.01 * 1000, 1)).toBe('5.0'); expect(fx(A * 0.04 * 1000, 0)).toBe('20');
    expect(fx(PI * 0.8 ** 2 * 0.1 * 1000, 0)).toBe('201'); expect(fx(PI / 4 * 0.8 * 0.1 * 1000, 0)).toBe('63');
    has('π × 0.8² ÷ 4 = 3.1416 × 0.64 ÷ 4 = **0.503 m²**'); has('0.503 × 0.10 = 0.0503 m³ = **약 50 L**');
    ans('MA12-q2', '50 L'); opt('MA12-q2', '201 L'); opt('MA12-q2', '63 L'); opt('MA12-q2', '5 L');
  });
  it('유속: 100 L/min · 40 mm → 1.33 m/s, 20 mm → 5.31 m/s · 오답 0.33 · 79.6', () => {
    const Q = 100 / 60000, A = area(0.04);
    expect(fx(Q, 6)).toBe('0.001667'); expect(fx(A, 6)).toBe('0.001257'); expect(fx(Q / A, 2)).toBe('1.33'); expect(fx(Q / A, 3)).toBe('1.326');
    expect(fx(Q / area(0.02), 2)).toBe('5.31'); expect(fx(1.326 * 4, 3)).toBe('5.304'); expect(fx(Q / A * 4, 3)).toBe('5.305');
    expect(fx(Q / (PI * 0.04 ** 2), 2)).toBe('0.33'); expect(fx((100 / 1000) / A, 1)).toBe('79.6');
    has('A = π × 0.04² ÷ 4 = 3.1416 × 0.0016 ÷ 4 = 0.001257 m²'); has('v = 0.001667 ÷ 0.001257 = 1.33 m/s');
    has('1.33 × 4 = 5.31 m/s (정확히 1.326 × 4 = 5.305)'); inWhy('100 ÷ 60,000 = 0.001667 m³/s');
    ans('MA12-q5', '1.33 m/s'); opt('MA12-q5', '0.33 m/s'); opt('MA12-q5', '79.6 m/s'); opt('MA12-q5', '5.31 m/s');
  });
  it('표면적 ÷ 부피 = 6 ÷ d: 1 mm 6,000, 0.1 mm 60,000 · 지름 1/10 → 개수 1,000배, 표면적 10배', () => {
    const ratio = (d: number) => (PI * d * d) / (PI * d ** 3 / 6);
    expect(ratio(0.001)).toBeCloseTo(6000, 6); expect(ratio(0.0001)).toBeCloseTo(60000, 4);
    const n = (1 / 0.1) ** 3; expect(n).toBeCloseTo(1000, 9); expect(n * 0.1 ** 2).toBeCloseTo(10, 9);
    has('6 ÷ 0.001 = **6,000 m²/m³**'); has('**60,000 m²/m³** (10배)'); has('10³ = **1,000배**, 전체 표면적은 **10배**');
    ans('MA12-q6', '10배'); opt('MA12-q6', '100배'); opt('MA12-q6', '1,000배');
  });
  it('원통 탱크 1.2 m × 1.5 m: 1.131 m² · 1,696 L · 80 % 1,357 L · 오답 5,429 · 339', () => {
    const A = area(1.2), V = A * 1.5;
    expect(fx(A, 3)).toBe('1.131'); expect(fx(V, 3)).toBe('1.696'); expect(fx(V * 0.8 * 1000, 0)).toBe('1357');
    expect(fx(PI * 1.44 * 1.5 * 0.8, 3)).toBe('5.429'); expect(fx(area(0.6) * 1.5 * 0.8 * 1000, 0)).toBe('339');
    has('3.1416 × 1.44 ÷ 4 = 1.131 m²'); has('V = 1.131 × 1.5 = 1.696 m³ = 1,696 L'); has('1,696 × 0.8 = 1,357 L');
    has('π × 1.44 × 1.5 × 0.8 = 5.429 m³');
    ans('MA12-q7', '1,357 L'); opt('MA12-q7', '1,696 L'); opt('MA12-q7', '5,429 L'); opt('MA12-q7', '339 L');
  });
  it('누운 원통: 수위 10 % → 5.2 %, 25 % → 19.6 %, 50 % → 50 %, 75 % → 80.4 % · 대칭 19.6 + 80.4 = 100', () => {
    expect(fx(lying(0.1) * 100, 1)).toBe('5.2'); expect(fx(lying(0.25) * 100, 1)).toBe('19.6');
    expect(fx(lying(0.5) * 100, 1)).toBe('50.0'); expect(fx(lying(0.75) * 100, 1)).toBe('80.4');
    expect(lying(0.25) + lying(0.75)).toBeCloseTo(1, 12);
    has('10 % → 약 **5.2 %**'); has('25 % → 약 **19.6 %**'); has('75 % → 약 **80.4 %**'); inWhy('19.6 % + 80.4 % = 100 %');
    ans('MA12-q8', '약 19.6 %');
  });
  it('공칭 지름 NPS 1: 33.4 − 2 × 3.38 = 26.64 · 33.4 − 2 × 4.55 = 24.30 · 유속 (26.64 ÷ 24.30)² = 1.20배', () => {
    expect(fx(33.4 - 2 * 3.38, 2)).toBe('26.64'); expect(fx(33.4 - 2 * 4.55, 2)).toBe('24.30'); expect(fx((26.64 / 24.30) ** 2, 2)).toBe('1.20');
    has('33.4 − 2 × 3.38 = **26.64 mm**'); has('33.4 − 2 × 4.55 = **24.30 mm**'); has('(26.64 ÷ 24.30)² = **1.20배**');
  });
});
