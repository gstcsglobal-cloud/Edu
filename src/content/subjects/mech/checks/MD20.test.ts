// MD20 벨트·체인 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD20');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const rad = (deg: number) => (deg * Math.PI) / 180;
const beltV = (Dm: number, rpm: number) => (Math.PI * Dm * rpm) / 60;
const t1 = (Te: number, r: number) => (Te * r) / (r - 1);
const chainV = (z: number, p: number, rpm: number) => (z * p * rpm) / 60000;
const poly = (z: number) => 1 - Math.cos(rad(180 / z));

describe('MD20 숫자 검산', () => {
  const v = beltV(0.1, 1750);

  it('공식 카드: 1,166.7 · 1,143 · 9.163 · 600 N', () => {
    const t = text(card(L, '속도비와 전달 동력'));
    expect(t).toContain(`N₂ = 1,750 × 100 ÷ 150 = **${n((1750 * 100) / 150, 1)} rpm**`);
    expect(t).toContain(`2 %면 약 ${n(Math.round(((1750 * 100) / 150) * 0.98), 0)} rpm`);
    expect(t).toContain(`π × 0.100 × 1,750 ÷ 60 = **${n(v, 3)} m/s**`);
    expect(t).toContain(`T_e = 5,500 ÷ 9.163 ≈ **${n(Math.round(5500 / v), 0)} N**`);
    expect(card(L, '속도비와 전달 동력').whys![1].a).toContain(`약 ${n(1.1 ** 3, 2)}배`);
  });

  it('처짐법: 500 ÷ 64 ≈ 7.8 mm · 100 mm당 1.6 mm', () => {
    const t = text(card(L, '장력 맞추기'));
    expect(t).toContain(`500 ÷ 64 ≈ **${n(500 / 64, 1)} mm**`);
    expect(t).toContain(`100 mm당 약 ${n(100 / 64, 1)} mm`);
  });

  it('V 벨트 쐐기: sin 20° = 0.342 → 2.92 μ', () => {
    const t = text(card(L, '장력의 식'));
    expect(t).toContain(`sin 20° = ${n(Math.sin(rad(20)), 3)} → μ′ ≈ ${n(1 / Math.sin(rad(20)), 2)} μ`);
  });

  it('풀이 ①', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`1,166.7 × 0.98 = ${n(((1750 * 100) / 150) * 0.98, 1)} rpm`);
    expect(t).toContain(`= ${n(v, 3)} m/s`);
    expect(t).toContain(`5,500 ÷ 9.163 = ${n(5500 / v, 1)} N`);
  });

  it('풀이 ②: 평 벨트 983.1 / 383.1 / 683.1 / 1,366 · V 벨트 640.7 / 40.7 / 681', () => {
    const t = text(card(L, '풀이 ②'));
    const r = Math.exp(0.3 * Math.PI);
    expect(t).toContain(`e^(0.3π) = ${n(r, 3)}`);
    const T1 = t1(600, r), T2 = T1 - 600;
    expect(t).toContain(`600 × 2.566 ÷ 1.566 = ${n(T1, 1)} N, T₂ = 983.1 − 600 = ${n(T2, 1)} N`);
    expect(t).toContain(`(983.1 + 383.1) ÷ 2 = ${n((T1 + T2) / 2, 1)} N, 축 하중 ≈ T₁ + T₂ = ${n(T1 + T2, 0)} N`);
    const mu = 0.3 / Math.sin(rad(20));
    const r2 = Math.exp(mu * Math.PI);
    expect(t).toContain(`0.3 ÷ 0.342 = ${n(mu, 3)} → e^(0.877π) = ${n(r2, 2)}`);
    const V1 = t1(600, r2), V2 = V1 - 600;
    expect(t).toContain(`T₁ = 600 × 15.73 ÷ 14.73 = ${n(V1, 1)} N, T₂ = ${n(V2, 1)} N → 축 하중 ≈ ${n(V1 + V2, 0)} N`);
    expect(T1 / T2).toBeCloseTo(r, 6);
  });

  it('체인: #40 12.70 · 0.9525 m/s · 100 rpm · #50 15.875 · #60 19.05', () => {
    const t = text(card(L, '롤러 체인'));
    expect(n((4 / 8) * 25.4, 2)).toBe('12.70');
    expect(t).toContain(`#50 = ${n((5 / 8) * 25.4, 3)} mm, #60 = ${n((6 / 8) * 25.4, 2)} mm`);
    expect(t).toContain(`15 × 12.7 × 300 ÷ 60,000 = **${n(chainV(15, 12.7, 300), 4)} m/s**`);
    expect(t).toContain(`300 × 15 ÷ 45 = **${(300 * 15) / 45} rpm**`);
  });

  it('다각형 효과 2.2 % · 0.79 % · 벨트 주파수 5.09 Hz', () => {
    const t = text(card(L, '다각형 효과'));
    expect(t).toContain(`1 − cos 12° = **${n(poly(15) * 100, 1)} %**`);
    expect(t).toContain(`1 − cos 7.2° = **${n(poly(25) * 100, 2)} %**`);
    expect(t).toContain(`9.163 ÷ 1.8 = **${n(v / 1.8, 2)} Hz**`);
    expect(t).toContain(`1,750 ÷ 60 = ${n(1750 / 60, 2)} Hz`);
  });

  it('문항 계산', () => {
    const q1 = quiz(L, 'MD20-q1');
    expect(correct(q1)).toBe(`${(1450 * 120) / 240} rpm`);
    expect(q1.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${n((1450 * 240) / 120, 0)} rpm`, `${(1450 * 120 ** 2) / 240 ** 2} rpm`]));
    const q4 = quiz(L, 'MD20-q4');
    expect(correct(q4)).toBe(`${n(((800 - 300) * 10) / 1000, 1)} kW`);
    expect(q4.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${n(((800 + 300) * 10) / 1000, 1)} kW`, `${n((800 * 10) / 1000, 1)} kW`, `${n((300 * 10) / 1000, 1)} kW`]));
    const q5 = quiz(L, 'MD20-q5');
    expect(correct(q5)).toBe(`약 ${n(t1(500, 2.5), 1)} N`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${n(500 * 2.5, 0)} N`, `약 ${n(t1(500, 2.5) - 500, 1)} N`]));
    const q6 = quiz(L, 'MD20-q6');
    expect(correct(q6)).toBe(`약 ${n(chainV(20, 12.7, 450), 2)} m/s`);
    expect(q6.options[q6.answer].why).toContain(`≈ ${n(chainV(20, 12.7, 450), 3)} m/s`);
    expect(q6.options.map((o) => o.text)).toEqual(expect.arrayContaining([`약 ${n((20 * 12.7 * 450) / 1000, 1)} m/s`, `약 ${n(chainV(1, 12.7, 450), 3)} m/s`]));
    const q7 = quiz(L, 'MD20-q7');
    expect(correct(q7)).toBe(`약 ${n(poly(12) * 100, 1)} %`);
    expect(q7.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n((1 - Math.cos(rad(360 / 12))) * 100, 1)} %`, `약 ${n(100 / 12, 1)} %`, `약 ${n((1 - Math.cos(rad(90 / 12))) * 100, 2)} %`]));
  });
});
