// TH02 열과 일 — 경계일·전기 일·축일·압축 일 숫자 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';

const L = load('TH02');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const R_AIR = 0.287, CP_AIR = 1.005, K = 1.4;

describe('TH02 숫자 검산', () => {
  it('등압 경계일 200 kPa × 0.2 m³ = 40 kJ', () => {
    expect(200 * (0.3 - 0.1)).toBeCloseTo(40, 10);
    expect(text(card(L, '경계일 — 압력이 일정할 때'))).toContain('40 kJ');
  });

  it('풀이 ①: 경로 A 20 · B 60 · 직선 C 40 kJ', () => {
    const ex = text(card(L, '풀이 ①'));
    expect(100 * 0.2).toBeCloseTo(20, 10);
    expect(300 * 0.2).toBeCloseTo(60, 10);
    expect(((100 + 300) / 2) * 0.2).toBeCloseTo(40, 10);
    for (const s of ['20 kJ', '60 kJ', '40 kJ']) expect(ex).toContain(s);
  });

  it('풀이 ②: 3 kW × 600 s = 1,800 kJ = 0.5 kWh · 50 N·m × 183.26 rad/s ≈ 9,163 W', () => {
    const ex = text(card(L, '풀이 ②'));
    expect(3 * 600).toBe(1800);
    expect(1800 / 3600).toBe(0.5);
    const w = (2 * Math.PI * 1750) / 60;
    expect(w.toFixed(2)).toBe('183.26');
    expect(Math.round(50 * w)).toBe(9163);
    expect((50 * 2 * Math.PI).toFixed(2)).toBe('314.16');
    expect((1750 / 60).toFixed(3)).toBe('29.167');
    for (const s of ['1,800 kJ', '0.5 kWh', '183.26 rad/s', '9,163', '9.16 kW', '314.16', '29.167']) expect(ex).toContain(s);
  });

  it('압축기 7.5 kW × 24 h = 180 kWh = 648 MJ ≈ 메탄 18 Nm³(35.8 MJ/Nm³)', () => {
    expect(7.5 * 24).toBe(180);
    expect(180 * 3.6).toBeCloseTo(648, 10);
    expect(Math.round(648 / 35.8)).toBe(18);
    for (const s of ['180 kWh', '648 MJ', '18 Nm³']) expect(all).toContain(s);
  });

  it('공기 20 °C 1→7 bar: 단열 T₂ ≈ 511 K(238 °C) · 단열+냉각 219 · 등온 164 kJ/kg · 1.34배', () => {
    const T1 = 293.15;
    const T2 = T1 * 7 ** ((K - 1) / K);
    expect(Math.round(T2 - 273.15)).toBe(238);
    const wAd = CP_AIR * (T2 - T1);
    const wIso = R_AIR * T1 * Math.log(7);
    expect(Math.round(wAd)).toBe(219);
    expect(Math.round(wIso)).toBe(164);
    expect((wAd / wIso).toFixed(2)).toBe('1.34');
    for (const s of ['238 °C', '219 kJ/kg', '164 kJ/kg', '1.34배']) expect(all).toContain(s);
  });

  it('q3: 150 × 0.3 = 45 kJ · 오답 75 · 30 · 45,000', () => {
    expect(150 * (0.5 - 0.2)).toBeCloseTo(45, 10);
    expect(correct(quiz(L, 'TH02-q3'))).toBe('45 kJ');
    expect(opt('TH02-q3', 1)).toBe(`${150 * 0.5} kJ`);
    expect(opt('TH02-q3', 2)).toBe(`${(150 * 0.2).toFixed(0)} kJ`);
    expect(150000 * 0.3).toBeCloseTo(45000, 6);
    expect(opt('TH02-q3', 3)).toBe('45,000 kJ');
  });

  it('q4: 2 kW × 1,800 s = 3,600 kJ · 오답 60 · 216,000 · 1,000', () => {
    expect(2 * 1800).toBe(3600);
    expect(correct(quiz(L, 'TH02-q4'))).toBe('3,600 kJ');
    expect(2 * 30).toBe(60);
    expect(2 * 30 * 3600).toBe(216000);
    expect(opt('TH02-q4', 1)).toBe('216,000 kJ');
    expect(opt('TH02-q4', 0)).toBe('60 kJ');
  });

  it('q6: A 200×0.3 = 60, B 100×0.3 = 30 → 차이 30 · 오답 직선 45 · 합 90', () => {
    const a = 200 * 0.3, b = 100 * 0.3;
    expect(a - b).toBeCloseTo(30, 10);
    expect(correct(quiz(L, 'TH02-q6'))).toBe('30 kJ');
    expect(150 * 0.3).toBeCloseTo(45, 10);
    expect(opt('TH02-q6', 2)).toBe('45 kJ');
    expect(a + b).toBeCloseTo(90, 10);
    expect(opt('TH02-q6', 3)).toBe('90 kJ');
  });

  it('q7: 받은 일 15 kJ → 공학 규약 W = −15 kJ', () => {
    expect(correct(quiz(L, 'TH02-q7'))).toBe('−15 kJ');
  });

  it('shows 도우미 점검(음성 대조): 없는 숫자는 false', () => {
    expect(shows(all, 9164, 0)).toBe(false);
  });
});
