// SE01 숫자 검산 — 입구 농도(부피비 = 분자수비)·희석 전후 질량 유량
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';

const VM0 = 22.414; // L/mol, 0 °C·1 atm
const AW = { C: 12.011, F: 18.998 };
const M_CF4 = AW.C + 4 * AW.F;
const ppm = (gas: number, n2: number) => (gas / (gas + n2)) * 1e6;
const L = load('SE01');

describe('SE01 반도체 공정 한눈에', () => {
  it('공식 카드: SiH4 0.5 SLM + N2 50 SLM ≈ 9,901 ppm', () => {
    const v = ppm(0.5, 50);
    expect(Math.round(v)).toBe(9901);
    expect(shows(text(card(L, '입구 농도')), v, 0)).toBe(true);
    expect(correct(quiz(L, 'SE01-q4'))).toContain('9,901');
    // 오답 산수: 분모에 SiH4 를 빼면 10,000, 10배 작게 990, 10배 크게 99,010
    expect(Math.round((0.5 / 50) * 1e6)).toBe(10000);
    expect(Math.round(v / 10)).toBe(990);
    expect(Math.round(v * 10)).toBe(99010);
  });
  it('풀이: CF4 0.2 SLM — 3,322 ppm → 2,494 ppm, 질량 유량 47.1 g/h 그대로', () => {
    const c1 = ppm(0.2, 60), c2 = ppm(0.2, 80);
    expect(Math.round(c1)).toBe(3322);
    expect(Math.round(c2)).toBe(2494);
    expect(1 - c2 / c1).toBeCloseTo(0.25, 2);
    expect(M_CF4).toBeCloseTo(88.003, 3);
    const molMin = 0.2 / VM0;
    expect(molMin.toFixed(6)).toBe('0.008923');
    const gph = molMin * M_CF4 * 60;
    const t = text(card(L, 'N2 를 더 넣으면'));
    for (const s of ['3,322', '2,494', '0.008923', '88.003']) expect(t).toContain(s);
    expect(shows(t, gph, 1)).toBe(true);
    expect(correct(quiz(L, 'SE01-q5'))).toContain(gph.toFixed(1));
  });
  it('1 % = 10,000 ppm', () => {
    expect(card(L, '입구 농도').body).toContain('1 % = 10,000 ppm');
  });
});
