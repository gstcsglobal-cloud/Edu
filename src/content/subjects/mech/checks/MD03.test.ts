// MD03 도심·단면 2차 모멘트 — 단면 성질 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';

const L = load('MD03');
const rectI = (b: number, h: number) => (b * h ** 3) / 12;
const rectZ = (b: number, h: number) => (b * h ** 2) / 6;
const circI = (d: number) => (Math.PI * d ** 4) / 64;
const circZ = (d: number) => (Math.PI * d ** 3) / 32;
const opt = (id: string, i: number) => quiz(L, id).options[i].text;

const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

describe('MD03 숫자 검산', () => {
  it('무게 중심 (200×0.3 + 100×0.9 + 100×1.5)/400 = 0.75 m', () => {
    expect((200 * 0.3 + 100 * 0.9 + 100 * 1.5) / 400).toBeCloseTo(0.75, 12);
    expect(text(card(L, '무게 중심과 도심'))).toContain('300 ÷ 400 = **0.75 m**');
  });

  it('평강 50×10: I 4,166.7 / 104,166.7 (25배) · Z 833.3 / 4,166.7 (5배)', () => {
    const t = text(card(L, '휘기에 버티는'));
    expect(shows(t, rectI(50, 10), 1)).toBe(true);
    expect(shows(t, rectI(10, 50), 1)).toBe(true);
    expect(rectI(10, 50) / rectI(50, 10)).toBeCloseTo(25, 9);
    const z = text(card(L, '단면 계수 Z'));
    expect(shows(z, rectZ(50, 10), 1)).toBe(true);
    expect(shows(z, rectZ(10, 50), 1)).toBe(true);
    expect(rectZ(10, 50) / rectZ(50, 10)).toBeCloseTo(5, 9);
  });

  it('각관 100×50×3.2: 세움 118.7 cm⁴ · 눕힘 39.5 cm⁴ · 약 3배', () => {
    const t = text(card(L, '각관을 눕히면'));
    const up = (50 * 100 ** 3 - 43.6 * 93.6 ** 3) / 12 / 1e4;
    const flat = (100 * 50 ** 3 - 93.6 * 43.6 ** 3) / 12 / 1e4;
    expect(shows(t, up, 1)).toBe(true);
    expect(shows(t, flat, 1)).toBe(true);
    expect(Math.round(up / flat)).toBe(3);
  });

  it('풀이 ① T형: ȳ 67.78 · I 3,142,222 · Z 46,361 / 97,517', () => {
    const t = text(card(L, '풀이 ①'));
    const A1 = 100 * 20, y1 = 90, A2 = 20 * 80, y2 = 40;
    const yb = (A1 * y1 + A2 * y2) / (A1 + A2);
    expect(shows(t, yb, 2)).toBe(true);
    const fl = rectI(100, 20) + A1 * (y1 - yb) ** 2;
    const wb = rectI(20, 80) + A2 * (yb - y2) ** 2;
    for (const v of [fl, wb]) expect(shows(t, v, 0)).toBe(true);
    expect(shows(t, A1 * (y1 - yb) ** 2, 0) && shows(t, A2 * (yb - y2) ** 2, 0)).toBe(true);
    const I = fl + wb;
    expect(shows(t, I, 0)).toBe(true);
    expect(shows(t, I / yb, 0)).toBe(true);
    expect(shows(t, I / (100 - yb), 0)).toBe(true);
    expect(shows(t, 100 - yb, 2)).toBe(true);
  });

  it('T형 계산 줄(정확한 글자)', () => {
    const t = text(card(L, '풀이 ①'));
    const yb = 244000 / 3600;
    const fl = rectI(100, 20) + 2000 * (90 - yb) ** 2, wb = rectI(20, 80) + 1600 * (yb - 40) ** 2, I = fl + wb;
    expect(t).toContain(`244,000 ÷ 3,600 = ${n(yb, 2)} mm (바닥에서`);
    expect(t).toContain(`A·d² = 2,000 × (90 − ${n(yb, 2)})² = ${n(2000 * (90 - yb) ** 2, 0)} → ${n(fl, 0)} mm⁴`);
    expect(t).toContain(`A·d² = 1,600 × (${n(yb, 2)} − 40)² = ${n(1600 * (yb - 40) ** 2, 0)} → ${n(wb, 0)} mm⁴`);
    expect(t).toContain(`I = ${n(fl, 0)} + ${n(wb, 0)} = ${n(I, 0)} mm⁴`);
    expect(t).toContain(`Z_아래 = ${n(I, 0)} ÷ ${n(yb, 2)} = ${n(I / yb, 0)} mm³`);
    expect(t).toContain(`위 끝까지 ${n(100 - yb, 2)} mm → Z_위 = ${n(I / (100 - yb), 0)} mm³`);
    const s = text(card(L, '휘기에 버티는'));
    expect(s).toContain(`I = 50 × 10³ ÷ 12 = **${n(rectI(50, 10), 1)} mm⁴**`);
    expect(s).toContain(`I = 10 × 50³ ÷ 12 = **${n(rectI(10, 50), 1)} mm⁴**`);
  });

  it('원형 축 d 20 → 40: I 7,854 → 125,664 (16배) · Z 785.4 → 6,283.2 (8배) · J 15,708', () => {
    const t = text(card(L, '풀이 ②'));
    expect(shows(t, circI(20), 0) && shows(t, circI(40), 0)).toBe(true);
    expect(shows(t, circZ(20), 1) && shows(t, circZ(40), 1)).toBe(true);
    expect(circI(40) / circI(20)).toBeCloseTo(16, 9);
    expect(text(card(L, '극단면'))).toContain(Math.round(2 * circI(20)).toLocaleString('en-US') + ' mm⁴');
  });

  it('중공축 k 0.5: 75 % / 93.75 % · k 0.8: 36 % / 59.04 %', () => {
    const t = text(card(L, '중공축'));
    for (const k of [0.5, 0.8]) {
      expect(t).toContain(`**${+((1 - k ** 2) * 100).toFixed(2)} %**`);
      expect(t).toContain(`**${+((1 - k ** 4) * 100).toFixed(2)} %**`);
    }
  });

  it('문항 숫자', () => {
    expect(correct(quiz(L, 'MD03-q1'))).toBe(`${Math.round(rectI(10, 50) / rectI(50, 10))}배`);
    expect(correct(quiz(L, 'MD03-q4'))).toBe(`${rectZ(30, 60).toLocaleString('en-US')} mm³`);
    expect(opt('MD03-q4', 0)).toBe(`${rectI(30, 60).toLocaleString('en-US')} mm³`);
    expect(opt('MD03-q4', 1)).toBe(`${rectZ(60, 30).toLocaleString('en-US')} mm³`);
    expect(opt('MD03-q4', 3)).toBe(`${((30 * 60 ** 2) / 3).toLocaleString('en-US')} mm³`);
    const Ic = rectI(100, 20);
    expect(Math.round(Ic)).toBe(66667);
    const I = Ic + 2000 * 50 ** 2;
    expect((I / 1e6).toFixed(2)).toBe('5.07');
    expect(correct(quiz(L, 'MD03-q5'))).toContain('5.07 × 10⁶');
    expect(quiz(L, 'MD03-q5').options[0].why).toContain(Math.round(I).toLocaleString('en-US'));
    expect(((Ic + 2000 * 50) / 1e5).toFixed(2)).toBe('1.67');
    expect(opt('MD03-q5', 3)).toContain('1.67 × 10⁵');
    expect(correct(quiz(L, 'MD03-q6'))).toBe(`${2 ** 4}배`);
  });
});
