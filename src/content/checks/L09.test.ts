import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, exampleHas } from './_p2a';
import { R, molarVolume, REF_NORMAL, REF_20C, REF_25C, P_STD } from '../../engine';

const { lesson, text } = load('L09');

describe('L09 기체 법칙 — 숫자 검산', () => {
  it('몰부피 0/20/25 °C 와 R', () => {
    expect(R).toBe(8.314462618);
    expect(fmt(molarVolume(273.15), 3)).toBe('22.414');
    expect(fmt(molarVolume(293.15), 3)).toBe('24.055');
    expect(fmt(molarVolume(298.15), 3)).toBe('24.465');
    for (const r of [REF_NORMAL, REF_20C, REF_25C]) shows(text, r.vm, 3);
    // R 을 L·atm 으로: 8.314462618 / 101.325 = 0.08206
    expect(fmt(R / 101.325, 5)).toBe('0.08206');
    expect(text).toContain('0.08206');
    // 1 Nm³ = 44.6 mol
    expect(fmt(1000 / REF_NORMAL.vm, 1)).toBe('44.6');
    expect(text).toContain('44.6 mol');
    expect(P_STD).toBe(101325);
    // SATP(25 °C·1 bar = 100 kPa) 몰부피 24.790 — 101.325 kPa 값(24.465)과 구별
    expect(fmt(molarVolume(298.15, 100000), 3)).toBe('24.790');
    expect(text).toContain('24.790');
  });

  it('예제 1: 25 °C 100 L → 91.61 NL', () => {
    const v2 = 100 * 273.15 / 298.15;
    exampleHas(lesson, '25 °C', fmt(v2, 2));
    exampleHas(lesson, '25 °C', fmt(v2 / 1000, 4));
    const n = 100 / REF_25C.vm;
    exampleHas(lesson, '25 °C', fmt(n, 3));
    expect(fmt(n * REF_NORMAL.vm, 1)).toBe(fmt(v2, 1));
    answerHas(lesson, 'L09-q4', fmt(v2, 1));
    expect(fmt(100 * 298.15 / 273.15, 1)).toBe('109.2'); // 오답(T 비 거꾸로)
  });

  it('예제 2: 50 L, 300 kPa(abs), 25 °C → 6.051 mol, 0.136 Nm³', () => {
    const n = 300000 * 0.05 / (R * 298.15);
    exampleHas(lesson, '탱크', fmt(n, 3));
    exampleHas(lesson, '탱크', fmt(n * REF_NORMAL.vm, 1));
    exampleHas(lesson, '탱크', fmt(n * REF_NORMAL.vm / 1000, 3));
    exampleHas(lesson, '탱크', fmt(300 + 101.325, 1)); // 게이지일 때 절대압력
  });

  it('퀴즈: 25 °C → 298.15 K · 27 °C 2 atm 10 L → 0.81 mol · 0.2 MPa(g) → 0.30 MPa', () => {
    expect(25 + 273.15).toBeCloseTo(298.15, 10);
    answerHas(lesson, 'L09-q2', '298.15');
    const n = 2 * 10 / (0.082 * 300);
    expect(fmt(n, 2)).toBe('0.81');
    answerHas(lesson, 'L09-q5', '0.81');
    expect(fmt(2 * 10 / (0.082 * 27), 1)).toBe('9.0');
    expect(fmt(10 / (0.082 * 300), 2)).toBe('0.41');
    expect(fmt(20 / 22.4, 2)).toBe('0.89');
    expect(fmt(0.2 + 0.101325, 3)).toBe('0.301');
    answerHas(lesson, 'L09-q6', '0.3');
    // 함정 카드: 10 °C → 20 °C 는 1.035 배
    expect(fmt(293.15 / 283.15, 3)).toBe('1.035');
    expect(text).toContain('1.035');
  });

  it('전문: 메탄 Z — 반데르발스(a 2.283, b 0.04278)로 0 °C 1 atm Z ≈ 0.997', () => {
    const a = 2.283, b = 0.04278; // L²·bar/mol², L/mol
    const RT = (R / 100) * 273.15; // L·bar/mol
    const P = 1.01325; // bar
    let V = RT / P;
    for (let i = 0; i < 100; i++) V = RT / (P + a / (V * V)) + b;
    const Z = P * V / RT;
    expect(fmt(Z, 3)).toBe('0.997');
    expect(text).toContain('Z ≈ 0.997');
    // 실제 몰부피 22.414 × 0.998 ≈ 22.37
    expect(fmt(22.414 * 0.998, 2)).toBe('22.37');
    expect(text).toContain('22.37');
  });
});
