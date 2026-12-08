import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN03');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
/** 4–20 mA → 값 */
const val = (mA: number, lo: number, hi: number) => ((mA - 4) / 16) * (hi - lo) + lo;
/** 값 → mA */
const mA = (v: number, lo: number, hi: number) => 4 + (16 * (v - lo)) / (hi - lo);

describe('IN03 신호 4–20 mA — 숫자 검산', () => {
  it('환산 카드: 0~100 kPa 12 mA = 50 kPa, 75 kPa = 16 mA, 8·12·16 mA = 25·50·75 %', () => {
    expect(val(12, 0, 100)).toBe(50);
    expect(mA(75, 0, 100)).toBe(16);
    expect([4, 8, 12, 16, 20].map((i) => val(i, 0, 100))).toEqual([0, 25, 50, 75, 100]);
    const c = text(card(l, '4–20 mA 환산'));
    for (const s of ['**50 kPa**', '**16 mA**', '8 mA = 25 %', '12 mA = 50 %', '16 mA = 75 %']) has(c, s);
    has(why, '12 ÷ 20 = 60 %');
    expect((12 / 20) * 100).toBe(60);
  });

  it('250 Ω: 4 mA → 1 V, 20 mA → 5 V', () => {
    expect(f(0.004 * 250, 1)).toBe('1.0');
    expect(f(0.02 * 250, 1)).toBe('5.0');
    has(text(card(l, '전류 신호 vs 전압 신호')), '4 mA × 250 Ω = 1 V, 20 mA × 250 Ω = 5 V');
  });

  it('현장: 0 mA = −25 % (0~100 kPa → −25 kPa), −25 kPa → 0 mA', () => {
    expect(val(0, 0, 100)).toBe(-25);
    expect(mA(-25, 0, 100)).toBe(0);
    const c = text(card(l, '−25 % 로 곤두박질'));
    for (const s of ['**−25 kPa**', '**0 mA**', '**−25 %**', '**3.6 mA 이하**']) has(c, s);
  });

  it('q2: 0~200 °C 12 mA = 100 · 오답 120(12/20) · 80((12−4)/20) · 150(12/16)', () => {
    expect(val(12, 0, 200)).toBe(100);
    expect(correct(quiz(l, 'IN03-q2'))).toBe('100 °C');
    expect((12 / 20) * 200).toBe(120); expect(opt('IN03-q2', 0)).toBe('120 °C');
    expect(((12 - 4) / 20) * 200).toBe(80); expect(opt('IN03-q2', 1)).toBe('80 °C');
    expect((12 / 16) * 200).toBe(150); expect(opt('IN03-q2', 3)).toBe('150 °C');
  });

  it('풀이 ①: −1,000~0 Pa, 13.6 mA = −400 Pa · −250 Pa = 16.0 mA', () => {
    expect(f((13.6 - 4) / 16, 1)).toBe('0.6');
    expect(f(val(13.6, -1000, 0), 0)).toBe('-400');
    expect(f(mA(-250, -1000, 0), 1)).toBe('16.0');
    const c = text(card(l, '풀이 ①'));
    for (const s of ['9.6 ÷ 16 = 0.6', '= −400 Pa', '750 ÷ 1,000 = 0.75', '= 16.0 mA']) has(c, s);
  });

  it('q4: 8 mA → −750 Pa · 오답 −250(뒤집음) · −600(8/20) · −500(12 mA)', () => {
    expect(val(8, -1000, 0)).toBe(-750);
    expect(correct(quiz(l, 'IN03-q4'))).toBe('−750 Pa');
    expect(0.25 * -1000).toBe(-250); expect(opt('IN03-q4', 1)).toBe('−250 Pa');
    expect(-1000 + (8 / 20) * 1000).toBe(-600); expect(opt('IN03-q4', 2)).toBe('−600 Pa');
    expect(val(12, -1000, 0)).toBe(-500); expect(opt('IN03-q4', 3)).toBe('−500 Pa');
  });

  it('최대 루프 부하 (24 − 12)/0.020 = 600 Ω · q5 오답 1,200 · 0.6 · 1,800', () => {
    expect(f((24 - 12) / 0.02, 0)).toBe('600');
    has(text(card(l, '루프 부하 —')), '(24 − 12) ÷ 0.020 = **600 Ω**');
    expect(correct(quiz(l, 'IN03-q5'))).toBe('600 Ω');
    expect(f(24 / 0.02, 0)).toBe('1200'); expect(opt('IN03-q5', 0)).toBe('1,200 Ω');
    expect(f(12 / 20, 1)).toBe('0.6'); expect(opt('IN03-q5', 1)).toBe('0.6 Ω');
    expect(f((24 + 12) / 0.02, 0)).toBe('1800'); expect(opt('IN03-q5', 3)).toBe('1,800 Ω');
  });

  it('풀이 ②: 540 Ω → 20 mA 10.8 V/13.2 V, 21 mA 11.34/12.66 V · 790 Ω → 8.2 V, 최대 15.19 mA = 69.9 %', () => {
    const R1 = 250 + 40 + 250, R2 = R1 + 250;
    expect(R1).toBe(540); expect(R2).toBe(790);
    expect(f(0.02 * R1, 1)).toBe('10.8'); expect(f(24 - 0.02 * R1, 1)).toBe('13.2');
    expect(f(0.021 * R1, 2)).toBe('11.34'); expect(f(24 - 0.021 * R1, 2)).toBe('12.66');
    expect(f(0.02 * R2, 1)).toBe('15.8'); expect(f(24 - 0.02 * R2, 1)).toBe('8.2');
    const Imax = (24 - 12) / R2;
    expect(f(Imax, 5)).toBe('0.01519');
    expect(f(Imax * 1000, 2)).toBe('15.19');
    expect(f(((Imax * 1000 - 4) / 16) * 100, 1)).toBe('69.9');
    const c = text(card(l, '풀이 ②'));
    for (const s of ['= 540 Ω', '10.8 V', '13.2 V', '11.34 V', '12.66 V', '790 Ω', '15.8 V', '8.2 V', '0.01519 A = 15.19 mA', '69.9 %']) has(c, s);
  });

  it('NE43: 3.8 mA = −1.25 %, 20.5 mA ≈ 103.1 %, 3.6 mA = −2.5 %', () => {
    expect(f(val(3.8, 0, 100), 2)).toBe('-1.25');
    expect(f(val(20.5, 0, 100), 1)).toBe('103.1');
    expect(f(val(3.6, 0, 100), 1)).toBe('-2.5');
    const c = text(card(l, 'NAMUR NE43'));
    for (const s of ['3.8 ~ 20.5 mA', '3.8 mA = −1.25 %', '20.5 mA = 약 103.1 %', '**3.6 mA 이하**', '**21 mA 이상**', '«−2.5 %»']) has(c, s);
    // q7 오답: 21.5 mA 를 값으로 읽으면 약 109 %
    expect(f(val(21.5, 0, 100), 0)).toBe('109');
    has(opt('IN03-q7', 0), '약 109 %');
  });

  it('HART: 1,200 Hz = 1, 2,200 Hz = 0, 1,200 비트/초, ±0.5 mA', () => {
    const c = text(card(l, 'HART·접지 루프'));
    for (const s of ['±0.5 mA', '1,200 Hz(= 1)', '2,200 Hz(= 0)', '초당 1,200 비트']) has(c, s);
  });
});
