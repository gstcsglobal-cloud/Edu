import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { has, f } from './_inst';

const l = load('IN10');
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
const vol = (pctLel: number, lel: number) => (pctLel / 100) * lel;
const o2corr = (ca: number, os: number, oa: number) => (ca * (21 - os)) / (21 - oa); // chem L31 국내 법령식

describe('IN10 가스 분석기·감지기 — 숫자 검산', () => {
  it('%LEL: 20 %LEL = 1.0 vol%(5.0) · 0.88 vol%(4.4) — q1 오답 0.88·0.20', () => {
    expect(f(vol(20, 5.0), 1)).toBe('1.0');
    expect(f(vol(20, 4.4), 2)).toBe('0.88');
    has(text(card(l, '응답 계수')), '20 %LEL = 1.0 vol%(5.0 기준) 또는 0.88 vol%(4.4 기준)');
    expect(correct(quiz(l, 'IN10-q1'))).toBe('1.0 vol%');
    expect(opt('IN10-q1', 0)).toBe('0.88 vol%');
  });

  it('응답 계수 R 0.60: 18 → 30 · 경보 20 → 33.3 · 설정 12 · 오답 10.8', () => {
    expect(f(18 / 0.6, 0)).toBe('30');
    expect(f(20 / 0.6, 1)).toBe('33.3');
    expect(f(20 * 0.6, 0)).toBe('12');
    expect(f(18 * 0.6, 1)).toBe('10.8');
    has(text(card(l, '응답 계수')), '실제 = 18 ÷ 0.60 = **30 %LEL**');
    const c = text(card(l, '풀이 ①'));
    for (const s of ['18 ÷ 0.60 = 30 %LEL', '20 ÷ 0.60 = 33.3 %LEL', '20 × 0.60 = 12 %LEL', '18 × 0.60 = 10.8']) has(c, s);
    expect(correct(quiz(l, 'IN10-q5'))).toBe('30 %LEL');
    expect(opt('IN10-q5', 0)).toBe('약 10.8 %LEL');
  });

  it('O2 보정 오차 전파: 83.3 → 88.2 ppm, 1.059 · 5.9 % · q7 오답 78.9(11.5 %)', () => {
    expect(f(o2corr(50, 6, 12.0), 1)).toBe('83.3');
    expect(f(o2corr(50, 6, 12.5), 1)).toBe('88.2');
    expect(f(o2corr(50, 6, 12.5) / o2corr(50, 6, 12.0), 3)).toBe('1.059');
    expect(f((0.5 / 8.5) * 100, 1)).toBe('5.9');
    expect(f(o2corr(50, 6, 11.5), 1)).toBe('78.9');
    const c = text(card(l, '풀이 ②'));
    for (const s of ['50 × 15 ÷ 9 = 83.3 ppm', '50 × 15 ÷ 8.5 = 88.2 ppm', '88.2 ÷ 83.3 = 1.059', '0.5 ÷ 8.5 ≈ 5.9 %']) has(c, s);
    expect(correct(quiz(l, 'IN10-q7'))).toBe('약 88.2 ppm');
    expect([0, 2].map((i) => opt('IN10-q7', i))).toEqual(['약 78.9 ppm', '약 83.3 ppm']);
    has(text(card(l, '정리')), '약 5.9 % 오차(12 % 에서)');
  });

  it('산소 결핍 18 % (chem L01 용어와 같은 글자)', () => {
    has(text(card(l, '독성 가스와 산소')), '[[산소 결핍]](18 % 미만)');
  });
});
