import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN11');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
const R = 8.314462618, F = 96485.33212; // CODATA/SI 2019
const slope = (tC: number) => (Math.LN10 * R * (tC + 273.15)) / F * 1000; // mV/10배

describe('IN11 수질 측정 — 숫자 검산', () => {
  it('네른스트 25 °C 59.16 · 50 °C 64.12 mV, 56.2 → 95.0 % · q2 오답 105·2.96', () => {
    expect(f(slope(25), 2)).toBe('59.16');
    expect(f(slope(50), 2)).toBe('64.12');
    expect(f(56.2 / 59.16 * 100, 1)).toBe('95.0');
    expect(Math.round(59.16 / 56.2 * 100)).toBe(105);
    expect(f(59.16 - 56.2, 2)).toBe('2.96');
    const c = text(card(l, '네른스트 식'));
    has(c, '**25 °C 에서 59.16 mV/pH**, 50 °C 에서 64.12 mV/pH'); has(c, '56.2 ÷ 59.16 × 100 = **95.0 %**');
    expect(correct(quiz(l, 'IN11-q2'))).toBe('약 95.0 %');
    expect([1, 2].map((i) => opt('IN11-q2', i))).toEqual(['약 105 %', '약 2.96 %']);
    has(why, '0.05916 V = 59.16 mV');
  });

  it('풀이 ①·q4: 171.0 ÷ 3.00 = 57.0 (96.3 %), +60.0 mV → 5.84 · 이상 전극 5.99 · 오답 8.16', () => {
    const s = (165.0 - -6.0) / 3.0;
    expect(f(s, 1)).toBe('57.0');
    expect(f(s / 59.16 * 100, 1)).toBe('96.3');
    expect(f(7 - (60 + 6) / s, 2)).toBe('5.84');
    expect(f(7 - 60 / 59.16, 2)).toBe('5.99');
    expect(f(7 - 60 / 59.16 - (7 - 66 / 57), 2)).toBe('0.14');
    expect(f(7 - 60 / 59.16, 3)).toBe('5.986'); expect(f(7 - 66 / 57, 3)).toBe('5.842');
    expect(f(7 + 66 / 57, 2)).toBe('8.16');
    const c = text(card(l, '풀이 ①'));
    for (const s2 of ['171.0 ÷ 3.00 = 57.0 mV/pH', '57.0 ÷ 59.16 × 100 = 96.3 %', '7.00 − 66.0 ÷ 57.0 = 5.84', '7 − 60.0 ÷ 59.16 = 5.99', '약 0.14 높게 본다(5.986 − 5.842)']) has(c, s2);
    expect(correct(quiz(l, 'IN11-q4'))).toBe('약 5.84');
    expect([0, 2].map((i) => opt('IN11-q4', i))).toEqual(['약 5.99', '약 8.16']);
  });

  it('전도도: 1.0 /cm × 2.5 mS = 2,500 μS/cm · 30 °C 2,750 → 2,500 · q5 오답 3,025', () => {
    expect(1.0 * 2.5 * 1000).toBe(2500);
    expect(Math.round(2750 / (1 + 0.02 * 5))).toBe(2500);
    expect(Math.round(2750 * (1 + 0.02 * 5))).toBe(3025);
    has(text(card(l, '전도도·ORP')), '2.5 mS/cm = **2,500 μS/cm**');
    expect(correct(quiz(l, 'IN11-q5'))).toBe('약 2,500 μS/cm');
    expect(opt('IN11-q5', 0)).toBe('약 3,025 μS/cm');
    has(quiz(l, 'IN11-q5').options[1].why, '2,750 ÷ (1 + 0.020 × 5) = 2,500');
  });

  it('불소 ISE: −57.0 mV/10배, +45.0 → log 0.614 → 4.11 mg/L · 직선 오답 6.53 · 부호 오답 0.24', () => {
    const s = (23.0 - 80.0) / 1;
    const lg = (45.0 - 80.0) / s;
    expect(f(lg, 3)).toBe('0.614');
    expect(f(10 ** 0.614, 2)).toBe('4.11');
    expect(f(1.0 + ((80 - 45) / 57) * 9, 2)).toBe('6.53');
    expect(f(10 ** -0.614, 2)).toBe('0.24');
    const c = text(card(l, '풀이 ②'));
    for (const s2 of ['−57.0 ÷ 1 = −57.0 mV/10배', '(45.0 − 80.0) ÷ (−57.0) = 0 + 0.614', 'C = 10^0.614 = 4.11 mg/L', '× 9.0 = 6.53 mg/L']) has(c, s2);
    expect(correct(quiz(l, 'IN11-q7'))).toBe('약 4.11 mg/L');
    expect([0, 2].map((i) => opt('IN11-q7', i))).toEqual(['약 6.53 mg/L', '약 0.24 mg/L']);
  });

  it('HF pKa 3.17: pH 2.17 → F⁻ 9.1 % · pH 5.2 → 약 99 %', () => {
    const frac = (pH: number) => 1 / (1 + 10 ** (3.17 - pH));
    expect(f(frac(2.17) * 100, 1)).toBe('9.1');
    expect(Math.round(frac(5.2) * 100)).toBe(99);
    expect(frac(3.17)).toBeCloseTo(0.5, 10);
    has(why, '1 ÷ (1 + 10) ≈ 9.1 %'); has(why, '약 99 % 가 F⁻');
  });

  it('막 저항 100 MΩ × 1 nA = 100 mV ≈ pH 1.7', () => {
    expect(1e-9 * 100e6 * 1000).toBeCloseTo(100, 9);
    expect(f(100 / 59.16, 1)).toBe('1.7');
    has(why, '0.1 V = 100 mV'); has(why, 'pH 로 약 1.7');
  });
});
