// FL16 NPSH와 캐비테이션: 증기압은 IAPWS-IF97 식(thermo 공용 _th)으로 다시 계산하고, 본문·풀이·문항·«왜?» 숫자를 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { psatIF97, K, solve } from '../../thermo/checks/_th';
import type { Why } from '../../../schema';

const L = load('FL16');
const g = 9.81, Patm = 101.325;
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const pv = (c: number) => psatIF97(K(c));

describe('FL16 숫자 검산', () => {
  it('증기압 표가 IF97 과 맞다(2.339·4.247·7.384·19.95·27.37·28.60·47.41 kPa, 25 °C 약 3.2)', () => {
    expect(f(pv(20), 3)).toBe('2.339');
    expect(f(pv(30), 3)).toBe('4.247');
    expect(f(pv(40), 3)).toBe('7.384');
    expect(f(pv(60), 2)).toBe('19.95');
    expect(f(pv(67), 2)).toBe('27.37');
    expect(f(pv(68), 2)).toBe('28.60');
    expect(f(pv(80), 2)).toBe('47.41');
    expect(f(pv(25), 1)).toBe('3.2');
    expect(f(pv(60) / pv(20), 1)).toBe('8.5');
    expect(text(card(L, 'NPSHa 식'))).toContain('20 °C 2.339 kPa · 40 °C 7.384 kPa · 60 °C 19.95 kPa · 80 °C 47.41 kPa');
    expect(all).toContain('40 °C 차이에 약 8.5배');
  });

  it('수두: 101.325 ÷ 9.81 = 10.33 m, 0.238 m, 2.03 m, 4.83 m', () => {
    expect(f(Patm / g, 2)).toBe('10.33');
    expect(f(2.339 / g, 3)).toBe('0.238');
    expect(f(19.95 / g, 2)).toBe('2.03');
    expect(f(47.41 / g, 2)).toBe('4.83');
    const c = text(card(L, 'NPSHa 식'));
    for (const s of ['101.325 ÷ 9.81 = **10.33 m**', '2.339 ÷ 9.81 = 0.238 m', '19.95 ÷ 9.81 = **2.03 m**', '80 °C면 4.83 m']) expect(c).toContain(s);
    expect(f(Patm / g - 2.339 / g, 1)).toBe('10.1');
  });

  it('현장: 평소 10.70 m, 이상 6.60 m', () => {
    expect(f((Patm - 4.247) / g, 3)).toBe('9.896');
    expect(f((Patm - 4.247) / g + 1.2 - 0.4, 2)).toBe('10.70');
    expect(f((Patm - 19.95) / g, 3)).toBe('8.295');
    expect(f((Patm - 19.95) / g + 0.3 - 2.0, 2)).toBe('6.60');
    const c = text(card(L, '수온이 오르고 수위가 내려가자'));
    for (const s of ['NPSHa = (101.325 − 4.247) ÷ 9.81 + 1.2 − 0.4 = 9.896 + 0.8 = **10.70 m**', 'NPSHa = (101.325 − 19.95) ÷ 9.81 + 0.3 − 2.0 = 8.295 − 1.7 = **6.60 m**']) expect(c).toContain(s);
  });

  it('풀이 ①: 20 °C 4.59 m(+1.09), 60 °C 2.80 m(−0.70); 실제 밀도 983.2 → 8.437 m(+0.14)', () => {
    const a = (Patm - 2.339) / g;
    expect(f(a, 3)).toBe('10.090');
    expect(f(a - 4 - 1.5, 2)).toBe('4.59');
    expect(f(4.59 - 3.5, 2)).toBe('1.09');
    const b = (Patm - 19.95) / g;
    expect(f(b - 5.5, 2)).toBe('2.80');
    expect(f(2.80 - 3.5, 2)).toBe('-0.70');
    const bReal = (Patm - 19.95) / (983.2 * g / 1000);
    expect(f(bReal, 3)).toBe('8.437');
    expect(f(bReal - b, 2)).toBe('0.14');
    const c = text(card(L, '풀이 ① — 빨아올리는 펌프'));
    for (const s of ['(101.325 − 2.339) ÷ 9.81 = 10.090 m → 10.090 − 4 − 1.5 = 4.59 m', '4.59 − 3.5 = 1.09 m 여유', '(101.325 − 19.95) ÷ 9.81 = 8.295 m → 8.295 − 5.5 = 2.80 m', '2.80 − 3.5 = −0.70 m']) expect(c).toContain(s);
    expect(all).toContain('(101.325 − 19.95) ÷ (983.2 × 9.81 ÷ 1,000) = 8.437 m로 약 0.14 m');
  });

  it('풀이 ②: P_v ≤ 27.75 kPa → 약 67 °C (IF97 67.3 °C)', () => {
    expect(f(7.5 * g, 3)).toBe('73.575');
    expect(f(Patm - 73.575, 2)).toBe('27.75');
    const T = solve((t) => pv(t) - 27.75, 40, 90);
    expect(f(T, 1)).toBe('67.3');
    expect(pv(67) < 27.75 && pv(68) > 27.75).toBe(true);
    const c = text(card(L, '풀이 ② — 이 배치에서'));
    for (const s of ['(101.325 − P_v) ÷ 9.81 ≥ 7.5 → 101.325 − P_v ≥ 7.5 × 9.81 = 73.575 kPa', 'P_v ≤ 101.325 − 73.575 = 27.75 kPa', '67 °C 27.37 kPa · 68 °C 28.60 kPa']) expect(c).toContain(s);
    expect(all).toContain('약 67.3 °C');
  });

  it('토마 계수: 0.08 × 50 = 4.0 m', () => {
    expect(f(0.08 * 50, 1)).toBe('4.0');
    expect(text(card(L, '토마 계수'))).toContain('NPSHr = 0.08 × 50 = **4.0 m**');
  });

  it('게이지 실측: (−30 + 101.325 − 19.95) ÷ 9.81 = 5.237 m + 0.204 m ≈ 5.44 m', () => {
    expect(f(-30 + Patm - 19.95, 3)).toBe('51.375');
    expect(f(51.375 / g, 3)).toBe('5.237');
    expect(f(4 / 19.62, 3)).toBe('0.204');
    expect(f(51.375 / g + 4 / (2 * g), 2)).toBe('5.44');
    const c = text(card(L, '캐비테이션인가, 공기를 먹었나'));
    for (const s of ['(−30 + 101.325 − 19.95) ÷ 9.81 = 51.375 ÷ 9.81 = 5.237 m', '+ 2² ÷ 19.62 = 0.204 m → **NPSHa ≈ 5.44 m**']) expect(c).toContain(s);
  });

  it('q2: 60 °C가 20 °C보다 약 1.8 m 더 빼앗는다', () => {
    expect(f((19.95 - 2.339) / g, 1)).toBe('1.8');
    expect(opt('FL16-q2', 2).why).toContain('약 1.8 m를 더 빼앗아요');
  });

  it('q5: 6.58 m · 오답 7.33(증기압 빠짐) / 10.58(부호) / −3.75(게이지 0)', () => {
    const base = (Patm - 7.38) / g;
    expect(correct(quiz(L, 'FL16-q5'))).toBe(`약 ${f(base - 3, 2)} m`);
    expect(opt('FL16-q5', 0).text).toBe(`약 ${f(Patm / g - 3, 2)} m`);
    expect(opt('FL16-q5', 2).text).toBe(`약 ${f(base + 2 - 1, 2)} m`);
    expect(opt('FL16-q5', 3).text).toBe(`약 ${f(-7.38 / g - 3, 2).replace('-', '−')} m`);
    expect(opt('FL16-q5', 1).why).toContain('(101.325 − 7.38) ÷ 9.81 = 9.58 m → 9.58 − 2 − 1.0 = 6.58 m');
  });

  it('q6: NPSHr 4.0 m · 오답 625 / 0.0016 / 50.08', () => {
    expect(correct(quiz(L, 'FL16-q6'))).toBe(`${f(0.08 * 50, 1)} m`);
    expect(opt('FL16-q6', 0).text).toBe(`${50 / 0.08} m`);
    expect(opt('FL16-q6', 1).text).toBe(`${0.08 / 50} m`);
    expect(opt('FL16-q6', 3).text).toBe(`${50 + 0.08} m`);
  });
});
