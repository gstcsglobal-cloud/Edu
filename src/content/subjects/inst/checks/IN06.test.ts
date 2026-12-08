import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN06');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i];
const lin = (t: number) => 100 * (1 + 0.00385 * t);
/** IEC 60751 캘린더–반 뒤젠 식(0 °C 이상) */
const cvd = (t: number) => 100 * (1 + 3.9083e-3 * t - 5.775e-7 * t * t);
const ntc = (tc: number, r25 = 10000, B = 3435) => r25 * Math.exp(B * (1 / (tc + 273.15) - 1 / 298.15));

describe('IN06 측온 저항체·서미스터·적외선 — 숫자 검산', () => {
  it('Pt100 직선: 100 °C 138.5 · 50 °C 119.25 · 역산 50 °C · 정밀식 50 °C 119.40 · 최대 어긋남 약 0.4 °C', () => {
    expect(f(lin(100), 1)).toBe('138.5');
    expect(f(lin(50), 2)).toBe('119.25');
    expect(f((119.25 / 100 - 1) / 0.00385, 1)).toBe('50.0');
    expect(f(cvd(50), 2)).toBe('119.40');
    expect(f(cvd(100), 1)).toBe('138.5');
    let worst = 0; for (let t = 0; t <= 100; t++) worst = Math.max(worst, (cvd(t) - lin(t)) / 0.385);
    expect(f(worst, 1)).toBe('0.4');
    expect(f((cvd(50) - lin(50)), 2)).toBe('0.15');
    const c = text(card(l, '0.00385 의 직선'));
    for (const s of ['= **138.5 Ω**', '= **119.25 Ω**', '= **50 °C**', '최대 약 **0.4 °C**', '119.40 Ω']) has(c, s);
    has(why, '0.15 Ω(≈ 0.4 °C)');
    expect(f(0.385 / 0.041, 0)).toBe('9'); has(why, '약 9배');
  });

  it('현장·풀이 ①: 0.5 mm² 구리 0.0345 Ω/m, 왕복 30 m 1.03 Ω → 2.7 °C · 불균형 0.1 Ω → 0.26 °C · Pt1000 → 0.27 °C', () => {
    const r = 1.724e-8 / 0.5e-6;
    expect(f(r, 4)).toBe('0.0345');
    expect(f(30 * r, 2)).toBe('1.03');
    expect(f(30 * r / 0.385, 1)).toBe('2.7');
    expect(f(0.1 / 0.385, 2)).toBe('0.26');
    expect(f(30 * r / 3.85, 2)).toBe('0.27');
    const c = text(card(l, '풀이 ①'));
    for (const s of ['= 0.0345 Ω/m', '30 m × 0.0345 Ω/m = 1.03 Ω → 1.03 ÷ 0.385 ≈ 2.7 °C', '0.1 ÷ 0.385 ≈ 0.26 °C', '1.03 ÷ 3.85 ≈ 0.27 °C']) has(c, s);
    const fld = text(card(l, '세정수 온도'));
    for (const s of ['약 0.0345 Ω', '약 **1.03 Ω**', '1.03 ÷ 0.385 ≈ **2.7 °C**']) has(fld, s);
    has(why, '0.1 ÷ 0.385 ≈ 0.26 °C');
  });

  it('서미스터: 0 °C 28.7 · 50 °C 4.10 kΩ, 25 °C 감도 −3.9 %/°C, 4,101 Ω → 50.0 °C · q5 오답 24.4 kΩ', () => {
    expect(f(ntc(0) / 1000, 1)).toBe('28.7');
    expect(f(ntc(50) / 1000, 2)).toBe('4.10');
    expect(f(-3435 / 298.15 ** 2 * 100, 1)).toBe('-3.9');
    const x = 1 / 323.15 - 1 / 298.15;
    expect(f(x * 1e4, 3)).toBe('-2.595');
    expect(f(3435 * x, 3)).toBe('-0.891');
    expect(f(Math.exp(3435 * x), 3)).toBe('0.410');
    const invT = 1 / 298.15 + Math.log(4101 / 10000) / 3435;
    expect(f(1 / 298.15, 7)).toBe('0.0033540');
    expect(f(invT, 7)).toBe('0.0030945');
    expect(f(1 / invT - 273.15, 1)).toBe('50.0');
    const c = text(card(l, '서미스터 —'));
    for (const s of ['약 **28.7 kΩ**', '약 **4.10 kΩ**', '≈ **−3.9 %/°C**']) has(c, s);
    const e = text(card(l, '풀이 ②'));
    for (const s of ['= −2.595×10⁻⁴ /K', 'exp(−0.891) = 0.410', '0.0033540 − 0.0002595 = 0.0030945 /K', '50.0 °C']) has(e, s);
    expect(correct(quiz(l, 'IN06-q5'))).toBe('약 4.10 kΩ');
    expect(f(ntc(50, 10000, -3435) / 1000, 1)).toBe('24.4');
    expect(opt('IN06-q5', 0).text).toBe('약 24.4 kΩ');
  });

  it('q2·q4: 138.5 Ω (오답 100.385 · 38.5 · 1.385) · 0.77 ÷ 0.385 = 2.0 (오답 1.0 · 0.3 · 4.0)', () => {
    expect(correct(quiz(l, 'IN06-q2'))).toBe('138.5 Ω');
    expect(f(100 + 0.00385 * 100, 3)).toBe('100.385');
    expect(f(0.00385 * 100 * 100, 1)).toBe('38.5');
    expect(f(1 + 0.00385 * 100, 3)).toBe('1.385');
    expect(f(0.77 / 0.385, 1)).toBe('2.0');
    expect(f(0.385 / 0.385, 1)).toBe('1.0');
    expect(f(0.77 * 0.385, 1)).toBe('0.3');
    expect(f(2 * 0.77 / 0.385, 1)).toBe('4.0');
    expect(correct(quiz(l, 'IN06-q4'))).toBe('약 2.0 °C 높게');
  });

  it('자기 가열: 1 mA·100 Ω 0.1 mW → 0.02 °C, 5 mA 2.5 mW → 0.5 °C · 등급 100 °C A ±0.35 · B ±0.8 · 50 °C B ±0.55', () => {
    expect(f(1e-3 ** 2 * 100 * 1e3, 1)).toBe('0.1');
    expect(f(0.1 * 0.2, 2)).toBe('0.02');
    expect(f(5e-3 ** 2 * 100 * 1e3, 1)).toBe('2.5');
    expect(f(2.5 * 0.2, 1)).toBe('0.5');
    expect(f(0.15 + 0.002 * 100, 2)).toBe('0.35');
    expect(f(0.3 + 0.005 * 100, 1)).toBe('0.8');
    expect(f(0.3 + 0.005 * 50, 2)).toBe('0.55');
    const c = text(card(l, '자기 가열'));
    for (const s of ['0.1 mW', '0.02 °C', '2.5 mW → **0.5 °C**', '**±0.35 °C**', '**±0.8 °C**']) has(c, s);
    has(opt('IN06-q8', 2).why, '±0.55 °C');
  });

  it('적외선 q7: 100 °C, ε 0.80/0.95 → 357.5 K ≈ 84 °C · 오답 116 (거꾸로) · 41 (네제곱근 빠짐)', () => {
    const T = 373.15;
    expect(f((0.8 / 0.95) ** 0.25, 3)).toBe('0.958');
    expect(f(T * (0.8 / 0.95) ** 0.25, 1)).toBe('357.5');
    expect(Math.round(T * (0.8 / 0.95) ** 0.25 - 273.15)).toBe(84);
    expect(Math.round(T * (0.95 / 0.8) ** 0.25 - 273.15)).toBe(116);
    expect(Math.round(T * (0.8 / 0.95) - 273.15)).toBe(41);
    expect(f(0.8 / 0.95, 3)).toBe('0.842');
    has(text(card(l, '적외선 온도계')), '373.15 × 0.958 ≈ 357.5 K = 약 **84 °C**');
    expect(correct(quiz(l, 'IN06-q7'))).toBe('약 84 °C');
    expect([1, 2].map((i) => opt('IN06-q7', i).text)).toEqual(['약 116 °C', '약 41 °C']);
  });
});
