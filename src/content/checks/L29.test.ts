import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { REF_NORMAL, REF_20C, REF_25C, molarVolume, convertLpm, lambda, cp, combustion, P_STD } from '../../engine';

const { lesson, text } = load('L29');
const M_CH4 = 16.043;
const opt = (id: string, i: number) => lesson.quiz.find((q) => q.id === id)!.options[i].text;

/** 메탄 f, CDA c(O2 21 %) 완전 연소의 건배기 O2·CO2 분율 */
const dry = (f: number, c: number) => {
  const o2 = 0.21 * c - 2 * f, tot = f + o2 + 0.79 * c;
  return { o2: o2 / tot, co2: f / tot };
};

describe('L29 MFC와 단위 — 숫자 검산', () => {
  it('기준상태별 몰 유량: 10 SLM → 0.446 · 0.416 · 0.409 mol/min, 약 7 % · 8 % 적다', () => {
    expect(fmt(10 / REF_NORMAL.vm, 3)).toBe('0.446');
    expect(fmt(10 / REF_20C.vm, 3)).toBe('0.416');
    expect(fmt(10 / REF_25C.vm, 3)).toBe('0.409');
    expect(Math.round((1 - REF_NORMAL.vm / REF_20C.vm) * 100)).toBe(7);
    expect(Math.round((1 - REF_NORMAL.vm / REF_25C.vm) * 100)).toBe(8);
    for (const s of ['**0.446 mol**', '**0.416 mol**', '**0.409 mol**', '**10.00** NLPM', '**9.32** NLPM', '**9.16** NLPM']) shows(text, s);
  });

  it('기준 환산 20 °C 10 → 9.32, 25 °C → 9.16 (q2 정답·오답 10.73·9.16)', () => {
    const a = convertLpm(10, REF_20C, REF_NORMAL), b = convertLpm(10, REF_25C, REF_NORMAL);
    expect(fmt(a, 2)).toBe('9.32'); expect(fmt(b, 2)).toBe('9.16');
    shows(text, '24.055 = **9.32**'); shows(text, '24.465 = **9.16**');
    answerHas(lesson, 'L29-q2', fmt(a, 2));
    optionHas(lesson, 'L29-q2', 0, fmt(convertLpm(10, REF_NORMAL, REF_20C), 2));
    optionHas(lesson, 'L29-q2', 1, fmt(b, 2));
    // L21 의 0.932 와 같은 비
    expect(fmt(REF_NORMAL.vm / REF_20C.vm, 3)).toBe('0.932');
    shows(text, '0.932');
  });

  it('예제 1: 20 °C 기준 CH4 10 SLM → 9.32 NLM, 0.4157 mol/min, 6.67 g/min, 25 °C·301.325 kPa 실제 3.42 L/min', () => {
    const n = 10 / REF_20C.vm;
    expect(fmt(n, 4)).toBe('0.4157');
    expect(fmt(n * M_CH4, 2)).toBe('6.67');
    const vAct = molarVolume(298.15, P_STD + 200e3);
    expect(fmt(vAct, 3)).toBe('8.227');
    expect(fmt(n * vAct, 2)).toBe('3.42');
    for (const s of ['9.32 NLM', '0.4157 mol/min', '6.67 g/min', '301.325 kPa', '8.227 L/mol', '3.42 L/min']) exampleHas(lesson, '기준상태·질량', s);
  });

  it('q6: 0 °C 기준 CH4 10 SLM = 7.16 g/min (오답 6.67·0.446·160)', () => {
    answerHas(lesson, 'L29-q6', fmt(10 / REF_NORMAL.vm * M_CH4, 2));
    optionHas(lesson, 'L29-q6', 0, fmt(10 / REF_20C.vm * M_CH4, 2));
    optionHas(lesson, 'L29-q6', 1, fmt(10 / REF_NORMAL.vm, 3));
    optionHas(lesson, 'L29-q6', 2, fmt(10 * M_CH4, 0));
  });

  it('몰 열용량 비 N2/CH4 (25 °C) ≈ 0.82 < 1 — 메탄은 N2 눈금으로 많게 읽힌다', () => {
    const r = cp('N2', 298.15) / cp('CH4', 298.15);
    expect(fmt(cp('N2', 298.15), 1)).toBe('29.1');
    expect(fmt(cp('CH4', 298.15), 1)).toBe('35.7');
    expect(fmt(r, 2)).toBe('0.82');
    shows(text, '≈ **0.82**');
  });

  it('예제 2 / q4: GCF 0.72 — 10.0 → 7.20, FS 14.4, 7.0 → 9.72, 1.39 · 12.0 → 8.64', () => {
    const g = 0.72;
    for (const s of [fmt(10 * g, 2) + ' SLM', fmt(20 * g, 1) + ' SLM', fmt(7 / g, 2), fmt(10 / (10 * g), 2)]) exampleHas(lesson, 'N2 교정', s);
    expect(Math.round((10 / (10 * g) - 1) * 100)).toBe(39);
    answerHas(lesson, 'L29-q4', fmt(12 * g, 2));
    optionHas(lesson, 'L29-q4', 0, fmt(12 / g, 2));
    optionHas(lesson, 'L29-q4', 3, fmt(12 * (1 - g), 2));
  });

  it('예제 3 / q3 / q5: % FS · 영점 · 스팬', () => {
    const fs = 100, e = 0.01 * fs;
    expect([100, 50, 10].map((q) => Math.round((e / q) * 100))).toEqual([1, 2, 10]);
    exampleHas(lesson, '영점 이동', '10 에서 ±10 %');
    exampleHas(lesson, '영점 이동', '50 에서 ±0.5');
    expect(fmt(10 - 0.3, 1)).toBe('9.7'); expect(Math.round(-0.3 / 10 * 100)).toBe(-3);
    expect(fmt(3 - 0.3, 1)).toBe('2.7'); expect(Math.round(-0.3 / 3 * 100)).toBe(-10);
    exampleHas(lesson, '영점 이동', '9.7 SLM (−3 %)'); exampleHas(lesson, '영점 이동', '2.7 SLM (−10 %)');
    expect(fmt(10 / 1.02, 2)).toBe('9.80');
    exampleHas(lesson, '영점 이동', '10 ÷ 1.02 = 9.80');
    answerHas(lesson, 'L29-q3', '±10 %');
    answerHas(lesson, 'L29-q5', fmt(5 - 0.5, 1)); answerHas(lesson, 'L29-q5', '−10 %');
    optionHas(lesson, 'L29-q5', 1, fmt(5 + 0.5, 1));
    optionHas(lesson, 'L29-q5', 3, fmt(5 * 0.99, 2));
  });

  it('현장: FS 50 ±1 % → ±0.5, 메탄 9.5~10.5 → λ 1.22~1.10 (CDA 110)', () => {
    expect(fmt(110 * 0.21, 1)).toBe('23.1'); shows(text, '110 × 0.21 = 23.1 SLM');
    expect(fmt(lambda(9.5, 110 * 0.21), 2)).toBe('1.22');
    expect(fmt(lambda(10.5, 110 * 0.21), 2)).toBe('1.10');
    expect(fmt(lambda(10, 110 * 0.21), 3)).toBe('1.155');
    shows(text, '23.1 ÷ 19 = **1.22**'); shows(text, '23.1 ÷ 21 = **1.10**'); shows(text, '**±0.5 SLM**');
  });

  it('전문: 희석 전 O2 3.1 % → 실측 2.0 % — 가설 A 메탄 10.56(+5.6 %), B CDA 104.2(−5.3 %), CO2 둘 다 10.61 %', () => {
    expect(fmt(combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 110, n2Lpm: 0 }).o2DryPct, 1)).toBe('3.1');
    // 가설 A: (23.1 − 2f)/(110 − f) = 0.02
    const fA = (23.1 - 0.02 * 110) / (2 - 0.02);
    // 가설 B: (0.21c − 20)/(c − 10) = 0.02
    const cB = (20 - 0.02 * 10) / (0.21 - 0.02);
    expect(fmt(fA, 2)).toBe('10.56'); expect(fmt((fA / 10 - 1) * 100, 1)).toBe('5.6');
    expect(fmt(cB, 1)).toBe('104.2'); expect(fmt((cB / 110 - 1) * 100, 1)).toBe('-5.3');
    // 엔진으로 되짚기
    expect(combustion({ fuelLpm: fA, o2Lpm: 0, cdaLpm: 110, n2Lpm: 0 }).o2DryPct).toBeCloseTo(2.0, 9);
    expect(combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: cB, n2Lpm: 0 }).o2DryPct).toBeCloseTo(2.0, 9);
    const a = dry(fA, 110), b = dry(10, cB);
    expect(fmt(a.co2 * 100, 2)).toBe('10.61'); expect(fmt(b.co2 * 100, 2)).toBe('10.61');
    expect(Math.abs(a.co2 - b.co2)).toBeLessThan(1e-12);
    for (const s of ['**10.56 SLM**(+5.6 %)', '**104.2 SLM**(−5.3 %)', '**10.61 %**']) shows(text, s);
    expect(opt('L29-q7', 2)).toContain('10.61 %');
    expect(opt('L29-q7', 2)).toContain('+5.6 %');
    expect(opt('L29-q7', 2)).toContain('−5.3 %');
  });
});
