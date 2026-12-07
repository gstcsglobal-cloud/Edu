import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { adiabaticFlame, AIR_SIMPLE, ppmToMgNm3, mgNm3ToPpm, wetToDry, dryToWet, MOLAR_MASS, REF_NORMAL, REF_25C } from '../../engine';

const { lesson, text } = load('L24');
const corr21 = (c: number, o2m: number, o2ref: number) => c * (21 - o2ref) / (21 - o2m);
/** GRI-Mech 3.0: OH + CO <=> H + CO2, A = 4.76e7, b = 1.228, Ea = 70 cal/mol */
const kCO = (T: number) => 4.76e7 * T ** 1.228 * Math.exp(-70 * 4.184 / (8.314462618 * T));
const why = (qid: string, i: number) => lesson.quiz.find((q) => q.id === qid)!.options[i].why;

describe('L24 불완전 연소와 CO — 숫자 검산', () => {
  it('1 ppm CO = 1.250 mg/Nm³ (28.01 ÷ 22.414), q4: 100 ppm → 125 mg/Nm³ · 오답 80 / 114 / 2,801', () => {
    expect(MOLAR_MASS.CO).toBe(28.010);
    expect(fmt(ppmToMgNm3(1, MOLAR_MASS.CO), 3)).toBe('1.250');
    expect(fmt(ppmToMgNm3(1, MOLAR_MASS.CO), 2)).toBe('1.25');
    shows(text, '1 ppm CO = 1.25 mg/Nm³');
    expect(fmt(ppmToMgNm3(100, MOLAR_MASS.CO), 0)).toBe('125');
    answerHas(lesson, 'L24-q4', '125 mg/Nm³');
    expect(fmt(mgNm3ToPpm(100, MOLAR_MASS.CO), 0)).toBe('80');
    optionHas(lesson, 'L24-q4', 0, '80 mg/Nm³');
    expect(fmt(ppmToMgNm3(100, MOLAR_MASS.CO, REF_25C.vm), 0)).toBe('114');
    optionHas(lesson, 'L24-q4', 2, '114 mg/Nm³');
    expect(fmt(100 * 28.01, 0, true)).toBe('2,801');
    optionHas(lesson, 'L24-q4', 3, '2,801 mg/Nm³');
  });

  it('풀이 ①·q5: 80 ppm @ O2 10 % → 6 % 보정 109.1 ppm → 136.3 mg/Nm³ · 오답 58.7 / 48', () => {
    const c = corr21(80, 10, 6);
    expect(fmt(c, 1)).toBe('109.1');
    const mg = ppmToMgNm3(c, MOLAR_MASS.CO, REF_NORMAL.vm);
    expect(fmt(mg, 1)).toBe('136.3');
    exampleHas(lesson, 'mg/Nm³로', '109.1 ppm');
    exampleHas(lesson, 'mg/Nm³로', '136.3 mg/Nm³');
    exampleHas(lesson, 'mg/Nm³로', '1.250 mg/Nm³');
    answerHas(lesson, 'L24-q5', '109 ppm');
    expect(fmt(80 * 11 / 15, 1)).toBe('58.7');
    optionHas(lesson, 'L24-q5', 0, '58.7');
    expect(80 * 6 / 10).toBe(48);
    optionHas(lesson, 'L24-q5', 1, '48');
  });

  it('q6 습 → 건: 50 ppm, 수분 18 % → 61.0 ppm · 오답 41 / 59', () => {
    expect(fmt(wetToDry(50, 0.18), 1)).toBe('61.0');
    answerHas(lesson, 'L24-q6', '61 ppm');
    expect(fmt(dryToWet(50, 0.18), 0)).toBe('41');
    optionHas(lesson, 'L24-q6', 0, '41 ppm');
    expect(fmt(50 * 1.18, 0)).toBe('59');
    optionHas(lesson, 'L24-q6', 2, '59 ppm');
  });

  it('풀이 ② TWA: (60×3 + 10×5)/8 = 28.75 ppm — 국내 30 미만, ACGIH 25 초과', () => {
    const twa = (60 * 3 + 10 * 5) / 8;
    expect(twa).toBe(28.75);
    expect(fmt(twa, 1)).toBe('28.8');
    expect(twa).toBeLessThan(30);
    expect(twa).toBeGreaterThan(25);
    exampleHas(lesson, 'TWA', '28.75 ppm');
    exampleHas(lesson, 'TWA', '28.8 ppm');
    for (const s of ['TWA **30 ppm**', 'STEL **200 ppm**', 'TLV-TWA **25 ppm**', '**1,200 ppm**', 'CO **30 ppm 미만**']) shows(text, s);
  });

  it('CO + OH 속도 상수는 온도에 둔하다: k(1,000)/k(1,500) ≈ 0.60', () => {
    expect(fmt(kCO(1000) / kCO(1500), 2)).toBe('0.60');
    shows(text, '≈ **0.60**');
    expect(why('L24-q7', 2)).toContain('0.60');
  });

  it('λ 1.2 → 약 2,069 K, λ 2.0 → 약 1,481 K (엔진)', () => {
    const T = (lam: number) => adiabaticFlame({ fuel: 1, cda: (2 / AIR_SIMPLE.o2) * lam }).T;
    expect(fmt(T(1.2), 0, true)).toBe('2,069');
    expect(fmt(T(2.0), 0, true)).toBe('1,481');
    shows(text, 'λ = 1.2 약 2,069 K'); shows(text, 'λ = 2.0 약 1,481 K');
  });

  it('850 °C = 약 1,123 K', () => {
    expect(Math.round(850 + 273.15)).toBe(1123);
    shows(text, '850 °C(약 1,123 K)');
  });
});
