import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL06');
const par = (a: number, b: number) => (a * b) / (a + b);
const PL = (Vth: number, Rth: number, RL: number) => (Vth / (Rth + RL)) ** 2 * RL;

describe('EL06 테브난·노턴 등가와 최대 전력 — 숫자 검산', () => {
  it('내부 저항: 24 ÷ (2 + 46) = 0.5 A · 부하 23 V (q1 오답 0.52 / 12)', () => {
    expect(24 / (2 + 46)).toBe(0.5);
    expect(0.5 * 46).toBe(23);
    has(txt, '24 ÷ (2 + 46) = **0.5 A**'); has(txt, '0.5 × 46 = **23 V**');
    right(lesson, 'EL06-q1', '0.5 A');
    expect(f(24 / 46, 2)).toBe('0.52'); opt(lesson, 'EL06-q1', '0.52 A');
    expect(24 / 2).toBe(12); opt(lesson, 'EL06-q1', '12 A');
  });

  it('R_th = 개방 ÷ 단락: 12 ÷ 3 = 4 Ω (q2 오답 36 / 0.25 / 15)', () => {
    expect(12 / 3).toBe(4);
    has(txt, 'R_th = 12 ÷ 3 = **4 Ω**');
    right(lesson, 'EL06-q2', '4 Ω');
    expect(12 * 3).toBe(36); opt(lesson, 'EL06-q2', '36 Ω');
    expect(3 / 12).toBe(0.25); opt(lesson, 'EL06-q2', '0.25 Ω');
    expect(12 + 3).toBe(15); opt(lesson, 'EL06-q2', '15 Ω');
  });

  it('4–20 mA 고리(IN03 숫자): 540 Ω → 13.2 V · 790 Ω → 8.2 V · 최대 15.19 mA → 69.9 % · 4 mA 3.2 V', () => {
    expect(250 + 40 + 250).toBe(540);
    expect(f(0.020 * 540, 1)).toBe('10.8'); expect(f(24 - 0.020 * 540, 1)).toBe('13.2');
    has(txt, '0.020 × 540 = 10.8 V'); has(txt, '**13.2 V**');
    expect(f(0.020 * 790, 1)).toBe('15.8'); expect(f(24 - 0.020 * 790, 1)).toBe('8.2');
    has(txt, '0.020 × 790 = 15.8 V'); has(txt, '**8.2 V**');
    const Imax = (24 - 12) / 790 * 1000;
    expect(f(Imax, 2)).toBe('15.19');
    has(txt, '(24 − 12) ÷ 790 ≈ **15.19 mA**');
    expect(f((Imax - 4) / 16 * 100, 1)).toBe('69.9');
    has(txt, '약 **69.9 %**');
    expect(f(0.004 * 790, 1)).toBe('3.2');
    has(txt, '0.004 × 790 ≈ 3.2 V');
    right(lesson, 'EL06-q4', '루프 부하가 늘어');
  });

  it('풀이 ① 분압기 + 10 kΩ: V_th 4.21 · R_th 0.825 kΩ · 3.89 V · −7.6 % · 약 12배 (q5 오답 2.68)', () => {
    const Vth = 24 * 1 / 5.7, Rth = par(4.7, 1);
    expect(f(Vth, 2)).toBe('4.21'); expect(f(Rth, 3)).toBe('0.825');
    has(txt, '24 × 1 ÷ (4.7 + 1) ≈ 4.21 V'); has(txt, '4.7 × 1 ÷ (4.7 + 1) ≈ 0.825 kΩ');
    const VL = Vth * 10 / (Rth + 10);
    expect(f(VL, 2)).toBe('3.89');
    has(txt, '4.21 × 10 ÷ (0.825 + 10) ≈ 3.89 V');
    expect(f((1 - VL / Vth) * 100, 1)).toBe('7.6');
    has(txt, '약 7.6 % 낮다');
    expect(Math.round(10 / Rth)).toBe(12);
    has(txt, 'R_th의 약 12배');
    right(lesson, 'EL06-q5', '3.89 V');
    opt(lesson, 'EL06-q5', '4.21 V');
    expect(f(Vth * 10 / (5.7 + 10), 2)).toBe('2.68'); opt(lesson, 'EL06-q5', '2.68 V');
    // EL03 부하 효과와 같은 값
    expect(f(12 * 10 / (0.5 + 10), 2)).toBe('11.43');
    has(txt, '12 × 10 ÷ (0.5 + 10) ≈ 11.43 V');
  });

  it('풀이 ② EL05 회로: V_th 20 V · R_th 4/3 Ω · I_N 15 A · R₃ 3.75 A · 15 V', () => {
    const Vth = (24 / 2 + 12 / 4) / (1 / 2 + 1 / 4);
    expect(Vth).toBe(20);
    has(txt, 'V_th = (24/2 + 12/4) ÷ (1/2 + 1/4) = 15 ÷ 0.75 = 20 V');
    const Rth = par(2, 4);
    expect(Rth).toBeCloseTo(4 / 3, 12);
    has(txt, 'R_th = 2 ∥ 4 = 2 × 4 ÷ (2 + 4) = 4/3 Ω(약 1.33 Ω)');
    expect(24 / 2 + 12 / 4).toBe(15);
    expect(Vth / Rth).toBeCloseTo(15, 12);
    has(txt, 'I_N = 24/2 + 12/4 = 12 + 3 = 15 A (확인: 20 ÷ 4/3 = 15 A ✔)');
    const I3 = Vth / (Rth + 4);
    expect(I3).toBeCloseTo(3.75, 12); expect(I3 * 4).toBeCloseTo(15, 12);
    has(txt, 'I = 20 ÷ (4/3 + 4) = 20 ÷ 16/3 = 3.75 A → 마디 전압 3.75 × 4 = 15 V');
  });

  it('최대 전력: 24 V·2 Ω → 1 Ω 64 W · 2 Ω 72 W · 4 Ω 64 W · 효율 50 % (q6·q7)', () => {
    expect(PL(24, 2, 1)).toBeCloseTo(64, 12);
    expect(PL(24, 2, 2)).toBeCloseTo(72, 12);
    expect(PL(24, 2, 4)).toBeCloseTo(64, 12);
    expect(24 ** 2 / (4 * 2)).toBe(72);
    has(txt, 'I = 24 ÷ 3 = 8 A → P = 8² × 1 = **64 W**');
    has(txt, 'I = 24 ÷ 4 = 6 A → P = 6² × 2 = **72 W** = 24² ÷ (4 × 2)');
    has(txt, 'I = 24 ÷ 6 = 4 A → P = 4² × 4 = **64 W**');
    // 최대인지: 주변 값보다 크다(음성 대조 — R_L = R_th 가 아니면 작다)
    for (const RL of [1.5, 1.9, 2.1, 3]) expect(PL(24, 2, RL)).toBeLessThan(72);
    // 절반·두 배 = V²/R × 2/9
    expect(24 ** 2 / 2 * 2 / 9).toBeCloseTo(64, 12);
    has(txt, '24² ÷ 2 × 2/9 = 64 W');
    right(lesson, 'EL06-q6', '72 W');
    expect(24 ** 2 / 2).toBe(288); opt(lesson, 'EL06-q6', '288 W');
    expect(24 ** 2 / (2 * 2)).toBe(144); opt(lesson, 'EL06-q6', '144 W');
    expect(12 ** 2 / 2).toBe(72);
    opt(lesson, 'EL06-q6', '64 W');
    expect(2 / (2 + 2)).toBe(0.5);
    right(lesson, 'EL06-q7', '50 %');
    expect(f(4 / (2 + 4) * 100, 1)).toBe('66.7'); opt(lesson, 'EL06-q7', '66.7 %');
  });

  it('정합 vs 전압 입력: 100/101 ≈ 0.990 → 약 1 % · 정합 전류 24 ÷ (2 × 2) = 6 A', () => {
    expect(f(100 / 101, 3)).toBe('0.990');
    has(txt, '100/101 ≈ 0.990 → 약 **1 %**');
    expect(24 / (2 * 2)).toBe(6);
    expect(opt(lesson, 'EL06-q8', '무한히').why).toContain('24 V·2 Ω → 6 A');
  });

  it('루프 부하 한도: 20 mA → 600 Ω · 21 mA → 571 Ω · 540 Ω 여유 31 Ω', () => {
    expect((24 - 12) / 0.020).toBeCloseTo(600, 9);
    has(txt, '(24 − 12) ÷ 0.020 = **600 Ω**');
    const m21 = (24 - 12) / 0.021;
    expect(Math.round(m21)).toBe(571);
    has(txt, '(24 − 12) ÷ 0.021 ≈ **571 Ω**');
    expect(Math.round(m21) - 540).toBe(31);
    has(txt, '여유는 31 Ω');
    expect(24 - 0.021 * 540).toBeGreaterThan(12); // IN03: 12.66 V 합격
  });
});
