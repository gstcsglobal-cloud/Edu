// MD22 용접과 접합 — 목 두께·필릿 전단 응력·허용 응력·입열량 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD22');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const throat = (z: number) => z * Math.cos(Math.PI / 4);
const heat = (eta: number, V: number, I: number, v: number) => (eta * V * I * 60) / (1000 * v);
const KSI = 6.894757; // MPa

describe('MD22 숫자 검산', () => {
  it('목 두께 0.707 × 6 = 4.24 · 전단 23.6 MPa', () => {
    expect(n(Math.cos(Math.PI / 4), 3)).toBe('0.707');
    expect(text(card(L, '이음 형식과 목 두께'))).toContain(`a = 0.707 × 6 = **${n(0.707 * 6, 2)} mm**`);
    expect(text(card(L, '필릿 용접의 전단 응력'))).toContain(`τ = 10,000 ÷ (4.24 × 100) = **${n(10000 / (4.24 * 100), 1)} MPa**`);
  });

  it('풀이 ①: 4.243 · 678.8 · 44.2 · 144.8 · 3.28 · 함정 31.3', () => {
    const t = text(card(L, '풀이 ①'));
    const a = throat(6), A = 2 * a * 80, tau = 30000 / A;
    const allow = 0.3 * 70 * KSI;
    expect(t).toContain(`6 × 0.7071 = ${n(a, 3)} mm`);
    expect(t).toContain(`2줄 × 4.243 mm × 80 mm = ${n(A, 1)} mm²`);
    expect(t).toContain(`30,000 N ÷ 678.8 mm² = ${n(tau, 1)} MPa`);
    expect(t).toContain(`70 ksi × 6.8948 = ${n(70 * KSI, 1)} MPa`);
    expect(t).toContain(`0.30 × 482.6 = ${n(allow, 1)} MPa`);
    expect(t).toContain(`144.8 ÷ 44.2 = ${n(allow / tau, 2)}배`);
    expect(t).toContain(`6 × 160 = 960 mm² → ${n(30000 / 960, 1)} MPa`);
    expect(t).toContain(`70 ksi ≈ ${Math.round(70 * KSI)} MPa`);
  });

  it('풀이 ②: 0.864 → 0.518 · 0.576 → 0.346 · 0.67배', () => {
    const t = text(card(L, '풀이 ②'));
    expect(t).toContain(`86,400 ÷ 100,000 = ${n(heat(1, 12, 120, 100), 3)} kJ/mm`);
    expect(t).toContain(`0.6 × 0.864 = ${n(heat(0.6, 12, 120, 100), 3)} kJ/mm`);
    expect(t).toContain(`= ${n(heat(1, 12, 120, 150), 3)} kJ/mm → × 0.6 = ${n(heat(0.6, 12, 120, 150), 3)} kJ/mm`);
    expect(t).toContain(`1 ÷ 1.5 = 약 ${n(1 / 1.5, 2)}배`);
  });

  it('문항 계산', () => {
    const q2 = quiz(L, 'MD22-q2');
    expect(correct(q2)).toBe(`약 ${n(throat(8), 2)} mm`);
    expect(q2.options.map((o) => o.text)).toEqual(expect.arrayContaining([`약 ${n(8 * Math.SQRT2, 1)} mm`, `약 ${n(8 / 2, 1)} mm`]));
    const q5 = quiz(L, 'MD22-q5');
    expect(correct(q5)).toBe(`${20000 / (2 * 5 * 100)} MPa`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `${20000 / (5 * 100)} MPa`, `${n(20000 / (2 * 5 * Math.SQRT2 * 100), 1)} MPa`, `${n(20000 / (2 * throat(5) * 100), 1)} MPa`]));
    // 오답 해설: 5 ÷ 0.707 = 7.07 mm 로 키운 넓이 2 × 7.07 × 100 = 1,414 mm²
    const w5 = q5.options.find((o) => o.text.startsWith('14.1'))!.why;
    expect(w5).toContain(`${n(5 / Math.cos(Math.PI / 4), 2)} mm 로 키웠어요(20,000 ÷ ${n(2 * 7.07 * 100, 0)})`);
    const q7 = quiz(L, 'MD22-q7');
    expect(correct(q7)).toBe(`${n(heat(0.8, 24, 200, 300), 3)} kJ/mm`);
    expect(q7.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `${n(heat(1, 24, 200, 300), 2)} kJ/mm`, `${n((24 * 200) / (1000 * 300), 3)} kJ/mm`, `${n(heat(1, 24, 200, 300) / 0.8, 1)} kJ/mm`]));
  });
});
