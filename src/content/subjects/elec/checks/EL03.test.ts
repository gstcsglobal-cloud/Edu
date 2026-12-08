import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL03');
const par = (...r: number[]) => 1 / r.reduce((s, x) => s + 1 / x, 0);

describe('EL03 직렬·병렬·분압·분류 — 숫자 검산', () => {
  it('직렬 10+20+30 = 60 Ω, 24 V → 0.4 A, 4·8·12 V · q4 오답 2.4 / 0.8 / 1,440', () => {
    const I = 24 / (10 + 20 + 30);
    expect(I).toBe(0.4);
    has(txt, '24 ÷ 60 = **0.4 A**');
    expect([10, 20, 30].map((r) => f(r * I, 0))).toEqual(['4', '8', '12']);
    has(txt, '4 V · 8 V · 12 V');
    right(lesson, 'EL03-q4', '0.4 A');
    expect(24 / 10).toBe(2.4); opt(lesson, 'EL03-q4', '2.4 A');
    expect(24 / 30).toBe(0.8); opt(lesson, 'EL03-q4', '0.8 A');
    expect(fc(24 * 60)).toBe('1,440'); opt(lesson, 'EL03-q4', '1,440 A');
  });

  it('합성: 32+32 = 64, 32∥32 = 1,024 ÷ 64 = 16 Ω · q2 오답 64 / 32 / 8', () => {
    expect(32 + 32).toBe(64);
    expect(fc(32 * 32)).toBe('1,024');
    expect(par(32, 32)).toBe(16);
    has(txt, '1,024 ÷ 64 = **16 Ω**');
    right(lesson, 'EL03-q2', '16 Ω');
    opt(lesson, 'EL03-q2', '64 Ω'); opt(lesson, 'EL03-q2', '32 Ω');
    expect(16 / 2).toBe(8); opt(lesson, 'EL03-q2', '8 Ω');
  });

  it('병렬 히터: 소자 약 32 Ω 두 개 → 16 Ω, 13.6 A · 하나 끊기면 6.8 A, 32 Ω · q3 오답 73 / 660', () => {
    const Rel = 220 ** 2 / 1500;          // 1.5 kW 소자 하나
    expect(Math.round(Rel)).toBe(32);
    expect(f(220 / par(Rel, Rel), 1)).toBe('13.6');
    expect(f(220 / Rel, 1)).toBe('6.8');
    has(txt, '약 6.8 A'); has(txt, '**약 32 Ω**');
    right(lesson, 'EL03-q3', '220 V');
    expect(Math.round(220 / 3)).toBe(73); opt(lesson, 'EL03-q3', '73 V');
    expect(220 * 3).toBe(660); opt(lesson, 'EL03-q3', '660 V');
    right(lesson, 'EL03-q7', '소자 하나가 끊겨');
    opt(lesson, 'EL03-q7', '직렬로 바뀌었다'); expect(32 + 32).toBe(64);
  });

  it('풀이 ①·q5: 24 V, 4.7 k/1 k → 4.21 V, 4.21 mA, R₁ 19.79 V · 오답 5.11', () => {
    expect(f(24 / 5.7, 2)).toBe('4.21');
    expect(f(24 * 4.7 / 5.7, 2)).toBe('19.79');
    expect(f(24 - 24 / 5.7, 2)).toBe('19.79');
    expect(f(24 / 5.7 * 4.7, 2)).toBe('19.79');
    has(txt, '≈ 4.21 mA'); has(txt, '≈ 4.21 V'); has(txt, '≈ 19.79 V');
    right(lesson, 'EL03-q5', '4.21 V');
    opt(lesson, 'EL03-q5', '19.79 V');
    expect(f(24 / 4.7, 2)).toBe('5.11'); opt(lesson, 'EL03-q5', '5.11 V');
  });

  it('풀이 ②·q6: 10 A, 6 Ω ∥ 3 Ω → 2 Ω, 20 V, 3.33 / 6.67 A', () => {
    expect(par(6, 3)).toBeCloseTo(2, 12);
    expect(f(10 * 3 / 9, 2)).toBe('3.33'); expect(f(20 / 6, 2)).toBe('3.33');
    expect(f(10 * 6 / 9, 2)).toBe('6.67'); expect(f(20 / 3, 2)).toBe('6.67');
    has(txt, '≈ 3.33 A'); has(txt, '≈ 6.67 A');
    right(lesson, 'EL03-q6', '6.67 A');
    opt(lesson, 'EL03-q6', '3.33 A'); opt(lesson, 'EL03-q6', '5 A');
  });

  it('브리지: Rx = R₂·R₃/R₁ — R₁ = R₂ = 100 Ω, R₃ = 138.5 → 138.5 Ω (Pt100 100 °C) · 1 °C에 0.385 Ω', () => {
    const Rx = (R1: number, R2: number, R3: number) => R2 * R3 / R1;
    expect(Rx(100, 100, 138.5)).toBe(138.5);
    // 평형: 두 분압 출력이 같다 (전원 V 에 무관)
    for (const V of [10, 24]) expect(V * 100 / 200).toBeCloseTo(V * 138.5 / (138.5 + 138.5), 12);
    has(txt, 'Rx = R₂ × R₃ / R₁'); has(txt, '138.5 Ω');
    expect(f(100 * 0.00385, 3)).toBe('0.385');
    has(txt, '**0.385 Ω**');
  });

  it('부하 효과·q8: 1 MΩ ∥ 10 MΩ = 0.909 MΩ → 11.43 V(약 4.8 % 낮음) · 100배 → 약 1 %', () => {
    const p = par(1, 10);
    expect(f(p, 3)).toBe('0.909');
    const v = 24 * p / (1 + p);
    expect(f(v, 2)).toBe('11.43');
    expect(f((12 - v) / 12 * 100, 1)).toBe('4.8');
    has(txt, '≈ 0.909 MΩ'); has(txt, '≈ **11.43 V**'); has(txt, '약 4.8 %');
    right(lesson, 'EL03-q8', '0.909 MΩ');
    expect(par(1, 1)).toBe(0.5); has(txt, '0.5 MΩ');
    // 계기 입력 저항 = 테브난 저항 × 100 → 오차 Rth/(Rth+Rin) = 1/101
    expect(f(1 / 101 * 100, 2)).toBe('0.99');
    has(txt, '약 1 % 이내');
  });

  it('3상 Y 히터 소자 단선: 380 ÷ √3 ≈ 220 · 190 V, (190/220)² ≈ 75 %, 전체 ≈ 50 % · 중성선/Δ 2/3 ≈ 67 %', () => {
    expect(Math.round(380 / Math.sqrt(3))).toBe(219); // 220 V 계통의 380 V 표기(√3 × 220 = 381)
    expect(Math.round(220 * Math.sqrt(3))).toBe(381);
    expect(f(380 / 220, 2)).toBe('1.73');
    expect(380 / 2).toBe(190);
    const each = (190 / 220) ** 2;
    expect(Math.round(each * 100)).toBe(75);
    expect(Math.round(2 * each / 3 * 100)).toBe(50);
    expect(Math.round(2 / 3 * 100)).toBe(67);
    has(txt, '각 **190 V**'); has(txt, '≈ **75 %**'); has(txt, '약 **50 %**'); has(txt, '약 67 %(2/3)');
  });
});
