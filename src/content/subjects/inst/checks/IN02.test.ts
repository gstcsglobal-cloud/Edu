import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { has, f } from './_inst';

const l = load('IN02');
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
const pctSpan = (ind: number, ref: number, lo: number, hi: number) => ((ind - ref) / (hi - lo)) * 100;

describe('IN02 교정과 추적성 — 숫자 검산', () => {
  it('식 카드: 0~100 kPa, 50.0 → 50.6 = +0.6 % 스팬 · −50~+50 Pa 스팬 100', () => {
    expect(f(pctSpan(50.6, 50.0, 0, 100), 1)).toBe('0.6');
    expect(50 - -50).toBe(100);
    const c = text(card(l, '스팬의 몇 %'));
    for (const s of ['+0.6 kPa', '**+0.6 %**', '**100 Pa**']) has(c, s);
  });

  it('q2: 40.0 → 40.8 (0~100) = +0.8 % · 오답 +2.0 %(읽음값) · −0.8 %(부호)', () => {
    expect(f(pctSpan(40.8, 40.0, 0, 100), 1)).toBe('0.8');
    expect(correct(quiz(l, 'IN02-q2'))).toBe('+0.8 %');
    expect(f(((40.8 - 40.0) / 40.0) * 100, 1)).toBe('2.0');
    expect(opt('IN02-q2', 1)).toBe('+2.0 %');
    expect(f(pctSpan(40.0, 40.8, 0, 100), 1)).toBe('-0.8');
    expect(opt('IN02-q2', 2)).toBe('−0.8 %');
  });

  it('q4: −50~+50 Pa, 20 → 21.5 = 1.5 % · 오답 3.0(÷50) · 7.5(÷20) · 0.75(÷200)', () => {
    expect(f(pctSpan(21.5, 20, -50, 50), 1)).toBe('1.5');
    expect(correct(quiz(l, 'IN02-q4'))).toBe('1.5 %');
    expect(f((1.5 / 50) * 100, 1)).toBe('3.0'); expect(opt('IN02-q4', 1)).toBe('3.0 %');
    expect(f((1.5 / 20) * 100, 1)).toBe('7.5'); expect(opt('IN02-q4', 2)).toBe('7.5 %');
    expect(f((1.5 / 200) * 100, 2)).toBe('0.75'); expect(opt('IN02-q4', 3)).toBe('0.75 %');
  });

  it('풀이 ①: 0~200 kPa 허용 ±1.0 kPa, 오차 0.3·0.9·1.5·2.1·2.7 → 0.15·0.45·0.75·1.05·1.35 %, 기울기 1.012', () => {
    const ref = [0, 50, 100, 150, 200], ind = [0.3, 50.9, 101.5, 152.1, 202.7];
    const tol = 200 * 0.005;
    expect(f(tol, 1)).toBe('1.0');
    const err = ind.map((v, i) => v - ref[i]);
    expect(err.map((e) => f(e, 1))).toEqual(['0.3', '0.9', '1.5', '2.1', '2.7']);
    const pct = err.map((e) => (e / 200) * 100);
    expect(pct.map((p) => f(p, 2))).toEqual(['0.15', '0.45', '0.75', '1.05', '1.35']);
    expect(pct.map((p) => Math.abs(p) <= 0.5)).toEqual([true, true, false, false, false]);
    // 직선: 오차 = 0.3 + 0.012 × 기준 (50 kPa 마다 0.6)
    err.forEach((e, i) => expect(f(e, 6)).toBe(f(0.3 + 0.012 * ref[i], 6)));
    expect(f((202.7 - 0.3) / 200, 3)).toBe('1.012');
    const c = text(card(l, '풀이 ①'));
    for (const s of ['±1.0 kPa', '+0.3 · +0.9 · +1.5 · +2.1 · +2.7 kPa', '0.15 · 0.45 · 0.75 · 1.05 · 1.35 %', '0.6 kPa 씩', '= 1.012', '스팬 +1.2 %']) has(c, s);
  });

  it('풀이 ②·q7: 드리프트 (0.15+0.14+0.16)/3 = 0.15 %/년 → 0.5/0.15 ≈ 3.3 년 · 0.6 %/년 → 0.83 년 ≈ 10 개월', () => {
    expect(f((0.15 + 0.14 + 0.16) / 3, 2)).toBe('0.15');
    expect(f(0.5 / 0.15, 1)).toBe('3.3');
    expect(f(0.5 / 0.6, 2)).toBe('0.83');
    expect(f((0.5 / 0.6) * 12, 0)).toBe('10');
    const c = text(card(l, '풀이 ②'));
    for (const s of ['= 0.15 % 스팬/년', '0.5 ÷ 0.15 ≈ 3.3 년', '0.5 ÷ 0.6 ≈ 0.83 년 = 약 10 개월']) has(c, s);
    expect(correct(quiz(l, 'IN02-q7'))).toBe('약 10 개월보다 짧게');
    expect(f(0.6 / 0.5, 1)).toBe('1.2'); expect(opt('IN02-q7', 2)).toBe('약 1.2 년');
    expect(opt('IN02-q7', 3)).toBe('약 3.3 년');
  });

  it('교정 가스 정의: 메탄 2.5 vol% = 50 %LEL(5.0) · 약 56.8 %LEL(4.4)', () => {
    expect(f((2.5 / 5.0) * 100, 0)).toBe('50');
    expect(f((2.5 / 4.4) * 100, 1)).toBe('56.8');
    const c = text(card(l, '고장을 숨기는'));
    has(c, '**50 %LEL**'); has(c, '**약 56.8 %LEL**');
  });
});
