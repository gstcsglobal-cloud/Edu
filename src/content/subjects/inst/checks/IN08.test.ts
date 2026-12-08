import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN08');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i];
const R = 8.314462618; // CODATA/SI 2019
const CF = { N2: 1.0, Ar: 1.39 };
const actual = (shown: number, gas: number, cal: number) => (shown * gas) / cal;

describe('IN08 MFC·기타 유량계 — 숫자 검산', () => {
  it('Ar 교정 → N2: 5.0 → 3.60 · 최대 7.19 · 설정 3.0 × 1.39 = 4.17 · 1.39 배(39 %) · q3 오답 6.95', () => {
    expect(f(actual(5, CF.N2, CF.Ar), 2)).toBe('3.60');
    expect(f(actual(10, CF.N2, CF.Ar), 2)).toBe('7.19');
    expect(f(3.0 * CF.Ar, 2)).toBe('4.17');
    expect(Math.round((5 / actual(5, CF.N2, CF.Ar) - 1) * 100)).toBe(39);
    expect(f(5 * 1.39, 2)).toBe('6.95');
    has(text(card(l, '다른 가스로 교정된')), '5.0 × (1.00 ÷ 1.39) = **3.60 SLM**');
    const c = text(card(l, '풀이 ①'));
    for (const s of ['5.0 × 1.00 ÷ 1.39 = 3.60 SLM', '10 × 1.00 ÷ 1.39 = 7.19 SLM', '3.0 × 1.39 = 4.17', '약 39 %', '5.0 ÷ 3.60 = 1.39']) has(c, s);
    expect(correct(quiz(l, 'IN08-q3'))).toBe('약 3.60 SLM');
    expect(opt('IN08-q3', 0).text).toBe('약 6.95 SLM');
  });

  it('Ar 몰 열용량 5/2 R ≈ 20.8, N2 29.1 → 29.1 ÷ 20.8 ≈ 1.40', () => {
    expect(f(2.5 * R, 1)).toBe('20.8');
    expect(f(29.1 / 20.8, 2)).toBe('1.40');
    has(why, '약 20.8 J/mol·K'); has(why, '29.1 ÷ 20.8 ≈ 1.40');
  });

  it('풀이 ②·q5: 센서 몫 90 % → 11.1 SLM, λ 1.04 · 110 % → 9.09, λ 1.27 · 설계 23.1 ÷ 20 = 1.155', () => {
    expect(f(110 * 0.21, 1)).toBe('23.1');
    expect(f(23.1 / 20, 3)).toBe('1.155');
    expect(f(10 / 0.9, 1)).toBe('11.1');
    expect(f(23.1 / (2 * (10 / 0.9)), 2)).toBe('1.04');
    expect(f(10 / 1.1, 2)).toBe('9.09');
    expect(f(23.1 / (2 * (10 / 1.1)), 2)).toBe('1.27');
    const c = text(card(l, '풀이 ②'));
    for (const s of ['110 × 0.21 = 23.1 SLM', '23.1 ÷ 20 = 1.155', '10 ÷ 0.9 = 11.1 SLM (+11 %)', '23.1 ÷ (2 × 11.11) = 1.04', '10 ÷ 1.1 = 9.09 SLM (−9 %)', '23.1 ÷ (2 × 9.09) = 1.27']) has(c, s);
    expect(correct(quiz(l, 'IN08-q5'))).toBe('약 11.1 SLM');
    expect(f(10 * 0.9, 1)).toBe('9.0');
    expect([0, 1].map((i) => opt('IN08-q5', i).text)).toEqual(['약 9.0 SLM', '약 9.09 SLM']);
  });

  it('임계 압력비 γ 1.4 → 0.528, 300 kPa → 158 kPa · 오답 150 (0.5) · 212 (1/√2)', () => {
    const r = (2 / 2.4) ** 3.5;
    expect(f(r, 3)).toBe('0.528');
    expect(Math.round(300 * r)).toBe(158);
    expect(Math.round(300 / Math.SQRT2)).toBe(212);
    const c = text(card(l, '압력식 MFC'));
    has(c, '**0.528**'); has(c, '약 158 kPa(절대)');
    expect(correct(quiz(l, 'IN08-q7'))).toBe('약 158 kPa');
    expect([1, 2].map((i) => opt('IN08-q7', i).text)).toEqual(['약 150 kPa', '약 212 kPa']);
  });

  it('순수 물: H⁺·OH⁻ 각 10⁻⁷ mol/L, 전도도 약 0.055 μS/cm (= 1/18.2 MΩ·cm)', () => {
    expect(f(1 / 18.2, 3)).toBe('0.055');
    expect(Math.sqrt(1.0e-14)).toBeCloseTo(1e-7, 12);
    has(why, '0.055 μS/cm'); has(why, '10⁻⁷ mol/L');
  });
});
