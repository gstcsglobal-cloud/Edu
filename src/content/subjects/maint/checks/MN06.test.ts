import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN06');
const all = allText(l);

describe('MN06 윤활 관리 — 숫자 검산', () => {
  it('ISO VG ±10 %: VG 46 → 41.4 ~ 50.6, q4 오답 ±20 % 36.8~55.2 · ±5 % 43.7~48.3', () => {
    expect(fmt(46 * 0.9, 1)).toBe('41.4'); expect(fmt(46 * 1.1, 1)).toBe('50.6');
    has(all, '46 × 0.9 = **41.4** ~ 46 × 1.1 = **50.6** mm²/s');
    expect(fmt(46 * 0.8, 1)).toBe('36.8'); expect(fmt(46 * 1.2, 1)).toBe('55.2');
    expect(fmt(46 * 0.95, 1)).toBe('43.7'); expect(fmt(46 * 1.05, 1)).toBe('48.3');
    const q = quiz(l, 'MN06-q4');
    expect(correct(q)).toBe('41.4 ~ 50.6 mm²/s');
    has(q.options[0].text, '36.8 ~ 55.2'); has(q.options[1].text, '43.7 ~ 48.3');
  });

  it('VG 이웃 등급 ±10 % 범위가 겹치지 않는다(32·46·68·100·150)', () => {
    const vg = [32, 46, 68, 100, 150];
    for (let i = 0; i + 1 < vg.length; i++) expect(vg[i] * 1.1).toBeLessThan(vg[i + 1] * 0.9);
  });

  it('풀이 ①: G = 0.005 × 100 × 25 = 12.5 g → 1.25 g/번 → 10번', () => {
    expect(0.005 * 100 * 25).toBeCloseTo(12.5, 10);
    expect(12.5 / 1.25).toBe(10);
    const ex = text(card(l, '풀이 ①'));
    has(ex, '0.005 × 100 × 25 = **12.5 g**'); has(ex, '12.5 g ÷ 1.25 g/번 = **10번**');
  });

  it('q5: 0.005 × 80 × 18 = 7.2 g · 오답 0.72 / 14.4 / 72', () => {
    expect(fmt(0.005 * 80 * 18, 1)).toBe('7.2');
    expect(fmt(0.01 * 80 * 18, 1)).toBe('14.4');
    expect(fmt(0.05 * 80 * 18, 0)).toBe('72');
    expect(correct(quiz(l, 'MN06-q5'))).toBe('7.2 g');
  });

  it('풀이 ②: 10 °C 규칙 — 70→85 °C 10,000 × 0.35355 ≈ 3,536 h, 60 °C → 20,000 h, Ea ≈ 70 kJ/mol', () => {
    const k = 2 ** -1.5;
    expect(fmt(k, 5)).toBe('0.35355');
    expect(Math.round(10000 * k)).toBe(3536);
    expect(10000 * 2 ** 1).toBe(20000);
    const R = 8.314462618;
    const dInv = 1 / 343.15 - 1 / 353.15;
    expect(fmt(dInv, 8)).toBe('0.00008252');
    expect(Math.round((Math.log(2) * R) / dInv / 1000)).toBe(70);
    const ex = text(card(l, '풀이 ②'));
    has(ex, '10,000 × 0.35355 ≈ **3,536 h**'); has(ex, '2^(+1) = 2 → **20,000 h**'); has(ex, '0.6931 × 8.314 ÷ 0.00008252 ≈ **70 kJ/mol**');
  });

  it('현장 55 → 75 °C(20 °C) ≈ 1/4 수명', () => {
    expect(2 ** -((75 - 55) / 10)).toBe(0.25);
    has(all, '20 °C 높으면 대략 1/4');
  });

  it('q6: 8,000 h, 60→80 °C → 2,000 h · 오답 1,000 / 4,000', () => {
    expect(8000 * 2 ** -2).toBe(2000); expect(8000 * 2 ** -3).toBe(1000); expect(8000 * 2 ** -1).toBe(4000);
    expect(correct(quiz(l, 'MN06-q6'))).toBe('약 2,000 h');
  });

  it('ISO 4406: 3칸 → 2³ = 8 (경계 2,500 / 320 ≈ 7.8), 13번 40~80, 18번 1,300~2,500', () => {
    expect(2 ** 3).toBe(8);
    expect(fmt(2500 / 320, 1)).toBe('7.8');
    has(all, '13번 = 1 mL에 40 초과~80개, 18번 = 1,300 초과~2,500개');
    has(all, '**3 내리면 입자가 약 1/8**(2³)');
    expect(correct(quiz(l, 'MN06-q7'))).toBe('약 1/8로 줄었다');
  });

  it('NLGI 2 주입도 265~295', () => { has(all, '265~295'); });
});
