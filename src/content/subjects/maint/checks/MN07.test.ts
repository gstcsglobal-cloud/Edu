import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN07');
const all = allText(l);
const unbal = (a: number[]) => { const m = a.reduce((s, x) => s + x) / a.length; return Math.max(...a.map((x) => Math.abs(x - m))) / m * 100; };
const neta = (dt: number) => (dt > 15 ? '즉시' : dt >= 4 ? '일정' : dt >= 1 ? '조사' : '정상');

describe('MN07 열화상·초음파·전류 — 숫자 검산', () => {
  it('P = I²R: 50 A × 0.1 mΩ = 0.25 W, 1 mΩ = 2.5 W (10배)', () => {
    expect(50 ** 2 * 0.0001).toBeCloseTo(0.25, 12);
    expect(50 ** 2 * 0.001).toBeCloseTo(2.5, 12);
    has(all, '50² × 0.0001 = **0.25 W**'); has(all, '50² × 0.001 = **2.5 W**');
  });

  it('현장: 71 − 54 = 17 °C → 15 °C 초과(즉시), 전류 24.1/24.0/23.9 고름', () => {
    expect(71 - 54).toBe(17); expect(neta(17)).toBe('즉시');
    expect(fmt(unbal([24.1, 24.0, 23.9]), 2)).toBe('0.42');
    has(all, '71 − 54 = **17 °C**');
  });

  it('풀이 ①·q4: 21/20/19 A → 5 % · 오답 10 %(범위) · 4.8 %(÷21)', () => {
    expect(unbal([21, 20, 19])).toBeCloseTo(5, 10);
    expect((21 - 19) / 20 * 100).toBe(10);
    expect(fmt(1 / 21 * 100, 1)).toBe('4.8');
    const ex = text(card(l, '풀이 ①'));
    has(ex, '(21 + 20 + 19) ÷ 3 = **20 A**'); has(ex, '1 ÷ 20 × 100 = **5 %**'); has(ex, '2 ÷ 20 = 10 %');
    expect(correct(quiz(l, 'MN07-q4'))).toBe('5 %');
  });

  it('풀이 ②: 5 °C @40 % → 5 × 2.5² = 31.25 °C (즉시 구간), q5 4 °C @50 % → 16 °C · 오답 8 / 4 / 2', () => {
    expect(1 / 0.4).toBe(2.5);
    expect(5 * 2.5 ** 2).toBe(31.25); expect(neta(31.25)).toBe('즉시'); expect(neta(5)).toBe('일정');
    has(text(card(l, '풀이 ②')), '5 × 2.5² = 5 × 6.25 = **31.25 °C**');
    expect(4 * (1 / 0.5) ** 2).toBe(16); expect(4 * (1 / 0.5)).toBe(8);
    expect(correct(quiz(l, 'MN07-q5'))).toBe('약 16 °C');
    expect(neta(16)).toBe('즉시');
    expect(neta(20)).toBe('즉시');
    expect(correct(quiz(l, 'MN07-q6'))).toContain('즉시 수리');
  });

  it('MCSA: 60 Hz 4극 Nₛ 1,800, 1,750 rpm → s 0.0278, 2sf 3.33 → 56.67 / 63.33 Hz', () => {
    const Ns = 120 * 60 / 4;
    expect(Ns).toBe(1800);
    const s = (Ns - 1750) / Ns;
    expect(fmt(s, 4)).toBe('0.0278');
    expect(fmt(2 * s * 60, 2)).toBe('3.33');
    expect(fmt(60 * (1 - 2 * s), 2)).toBe('56.67'); expect(fmt(60 * (1 + 2 * s), 2)).toBe('63.33');
    has(all, '120 × 60 ÷ 4 = **1,800 rpm**'); has(all, 's = 50 ÷ 1,800 ≈ **0.0278**'); has(all, '**56.67 Hz와 63.33 Hz**');
  });

  it('q7: 1,764 rpm → s 0.02 → 57.6 / 62.4 Hz · 오답 58.8/61.2(±s) · 55.2/64.8(±4s) · 29.4', () => {
    const s = (1800 - 1764) / 1800;
    expect(s).toBeCloseTo(0.02, 12);
    expect(fmt(60 * (1 - 2 * s), 1)).toBe('57.6'); expect(fmt(60 * (1 + 2 * s), 1)).toBe('62.4');
    expect(fmt(60 * (1 - s), 1)).toBe('58.8'); expect(fmt(60 * (1 + 4 * s), 1)).toBe('64.8');
    expect(fmt(1764 / 60, 1)).toBe('29.4');
    expect(correct(quiz(l, 'MN07-q7'))).toBe('57.6 Hz와 62.4 Hz');
  });

  it('P–F 6개월 → 경로 주기 3개월 이하', () => { expect(6 / 2).toBe(3); has(all, 'P–F가 약 6개월이면 3개월 이하'); });
});
