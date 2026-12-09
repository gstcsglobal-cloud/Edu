// MD19 기어 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD19');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const rad = (deg: number) => (deg * Math.PI) / 180;
const zmin = (deg: number) => 2 / Math.sin(rad(deg)) ** 2;

describe('MD19 숫자 검산', () => {
  it('용어 카드: m 2 · z 20 → 40 · 44 mm', () => {
    const t = text(card(L, '잇수·피치원·모듈'));
    expect(t).toContain(`d = 2 × 20 = **${2 * 20} mm**, 바깥 지름 2 × 22 = **${2 * 22} mm**`);
  });

  it('기어비 카드: i 3 · 583.3 rpm · 2.94배 · 5,250', () => {
    const t = text(card(L, '기어비 — i'));
    expect(t).toContain(`i = 60 ÷ 20 = **${60 / 20}**`);
    expect(t).toContain(`N₂ = 1,750 ÷ 3 = **${n(1750 / 3, 1)} rpm**`);
    expect(t).toContain(`${n(3 * 0.98, 2)}배`);
    expect(t).toContain(`1,750 × 3 = ${n(1750 * 3, 0)} rpm`);
  });

  it('웜 발열 160 W · 헬리컬 축 방향 27 %', () => {
    expect(text(card(L, '웜 감속기가 뜨겁다'))).toContain(`0.40 × (1 − 0.60) = **${n(0.4 * 0.4, 2)} kW = ${n(0.4 * 0.4 * 1000, 0)} W**`);
    expect(card(L, '기어 식구').whys![1].a).toContain(`약 ${Math.round(Math.tan(rad(15)) * 100)} %`);
  });

  it('언더컷: 2 ÷ sin²20° ≈ 17.1', () => {
    expect(text(card(L, '이의 모양'))).toContain(`2 ÷ sin²20° ≈ **${n(zmin(20), 1)} → 17개**`);
  });

  it('풀이 ①: 40·120·80·44·6.283·3·583.3', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`d₁ = m × z₁ = 2 × 20 = ${2 * 20} mm, d₂ = 2 × 60 = ${2 * 60} mm`);
    expect(t).toContain(`a = (40 + 120) ÷ 2 = ${(40 + 120) / 2} mm`);
    expect(t).toContain(`2 × 22 = ${44} mm`);
    expect(t).toContain(`π × 2 = ${n(Math.PI * 2, 3)} mm`);
    expect(t).toContain(`1,750 ÷ 3 = ${n(1750 / 3, 1)} rpm`);
  });

  it('풀이 ②: 1,000 N · 78.1 MPa · 3.770 m/s · 600 Hz', () => {
    const t = text(card(L, '풀이 ②'));
    const Ft = (2 * 20) / 0.04;
    expect(t).toContain(`F_t = 2T ÷ d₁ = 2 × 20 ÷ 0.040 = ${n(Ft, 0)} N`);
    expect(t).toContain(`σ = 1,000 ÷ (20 × 2 × 0.32) = ${n(Ft / (20 * 2 * 0.32), 1)} MPa`);
    const v = (Math.PI * 0.04 * 1800) / 60;
    expect(t).toContain(`= ${n(v, 3)} m/s`);
    expect(t).toContain(`1,000 × 3.770 = ${n(Ft * v, 0)} W`);
    expect(t).toContain(`20 × 188.5 ≈ ${n(20 * ((2 * Math.PI * 1800) / 60), 0)} W`);
    expect(t).toContain(`20 × 30 = ${20 * (1800 / 60)} Hz (기어 쪽도 60 × 10 Hz = ${60 * (1800 / 3 / 60)} Hz)`);
  });

  it('옆 띠 판단: 기어 10 Hz · 피니언 30 Hz', () => {
    const t = text(card(L, '진동으로 기어 보기'));
    expect(t).toContain(`${1800 / 60} Hz 간격이면 피니언 쪽`);
    expect(t).toContain(`600 rpm = ${600 / 60} Hz`);
  });

  it('문항 계산', () => {
    expect(correct(quiz(L, 'MD19-q1'))).toBe(`${n((1800 * 15) / 45, 0)} rpm`);
    expect(quiz(L, 'MD19-q1').options.map((o) => o.text)).toEqual(expect.arrayContaining([`${n(1800 * 3, 0)} rpm`, `${n(1800 / 9, 0)} rpm`]));
    expect(correct(quiz(L, 'MD19-q4'))).toBe(`${3 * 30} mm`);
    expect(quiz(L, 'MD19-q4').options.map((o) => o.text)).toEqual(expect.arrayContaining([`${30 / 3} mm`, `${3 * 32} mm`, `${3 + 30} mm`]));
    expect(correct(quiz(L, 'MD19-q5'))).toBe(`${(2 * (25 + 75)) / 2} mm`);
    expect(quiz(L, 'MD19-q5').options.map((o) => o.text)).toEqual(expect.arrayContaining([`${2 * 100} mm`, `${100 / 2} mm`, `${(2 * (27 + 77)) / 2} mm`]));
    const q6 = quiz(L, 'MD19-q6');
    expect(correct(q6)).toBe(`${24 * (1500 / 60)} Hz`);
    expect(q6.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${1500 / 60} Hz`, `${1500 / 24} Hz`, `${n(1500 * 24, 0)} Hz`]));
    const q7 = quiz(L, 'MD19-q7');
    expect(correct(q7)).toBe(`${Math.floor(zmin(20))}개`);
    expect(q7.options[q7.answer].why).toContain(`2 ÷ ${n(Math.sin(rad(20)) ** 2, 3)} ≈ ${n(zmin(20), 1)}`);
    expect(q7.options.map((o) => o.text)).toEqual(expect.arrayContaining([`약 ${Math.round(2 / Math.sin(rad(20)))}개`, `${Math.round(zmin(14.5))}개`]));
  });
});
