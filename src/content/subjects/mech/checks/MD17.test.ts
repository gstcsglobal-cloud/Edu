// MD17 축 설계와 위험 속도 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD17');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const G_MM = 9806.65; // mm/s²
const nc = (delta: number) => (30 / Math.PI) * Math.sqrt(G_MM / delta); // rpm, δ mm
const Te = (M: number, T: number) => Math.hypot(M, T);
const Me = (M: number, T: number) => (M + Te(M, T)) / 2;
const dunk = (...Ns: number[]) => 1 / Math.sqrt(Ns.reduce((s, x) => s + 1 / x ** 2, 0));

describe('MD17 숫자 검산', () => {
  it('어림식 상수 946 · δ 0.10 → 2,990 rpm · δ 0.40 → 1,495 rpm', () => {
    expect(Math.round((30 / Math.PI) * Math.sqrt(G_MM))).toBe(946);
    const t = text(card(L, '처짐 하나로'));
    expect(t).toContain(`δ = 0.10 mm → N_c = 946 ÷ √0.10 ≈ **${n(Math.round(nc(0.1) / 10) * 10, 0)} rpm**`);
    expect(t).toContain(`위험 속도의 약 ${Math.round((1750 / nc(0.1)) * 100)} %`);
    expect(t).toContain(`(약 ${n(Math.round(nc(0.4)), 0)} rpm)`);
    expect(card(L, '처짐 하나로').whys![1].a).toContain(`(30/π) × √9,806.65 ≈ ${n(30 / Math.PI, 3)} × ${n(Math.sqrt(G_MM), 2)} ≈ 946`);
  });

  it('현장: 40 Hz → 1,167 rpm → 19.4 Hz', () => {
    const t = text(card(L, '블로워를 인버터로'));
    const N = (1750 * 40) / 60;
    expect(t).toContain(`1,750 × 40 ÷ 60 ≈ **${n(N, 0)} rpm**`);
    expect(t).toContain(`약 ${n(N / 60, 1)} Hz`);
  });

  it('풀이 ①: T_e 500 · M_e 400 · 39.93 / 40.80 mm · 강성 58.45 mm', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`T_e = √(300² + 400²) = ${Te(300, 400)} N·m`);
    expect(t).toContain(`M_e = (300 + 500) ÷ 2 = ${Me(300, 400)} N·m`);
    const c1 = (16 * 500000) / (Math.PI * 40), c2 = (32 * 400000) / (Math.PI * 60);
    expect(t).toContain(`= ∛${n(c1, 0)} = ${n(Math.cbrt(c1), 2)} mm`);
    expect(t).toContain(`= ∛${n(c2, 0)} = ${n(Math.cbrt(c2), 2)} mm`);
    const J41 = (Math.PI * 41 ** 4) / 32;
    expect(t).toContain(`J = π × 41⁴ ÷ 32 = ${n(J41, 0)} mm⁴`);
    const phi = (400000 * 1000) / (80000 * J41);
    expect(t).toContain(`= ${n(phi, 5)} rad = ${n((phi * 180) / Math.PI, 2)}°`);
    const phiPerMm = (0.25 * Math.PI) / 180 / 1000;
    expect(n(phiPerMm * 1000, 6)).toBe('0.004363');
    const J = 400000 / (80000 * phiPerMm);
    expect(t).toContain(`필요 J = 400,000 ÷ (80,000 × 0.000004363) = ${n(J, 0)} mm⁴`);
    expect(t).toContain(`d = ∜(32 × 1,145,916 ÷ π) = ${n(((32 * J) / Math.PI) ** 0.25, 2)} mm`);
  });

  it('풀이 ②: 던커레이 2,400 rpm · 73 % · 2,100 rpm 88 %', () => {
    const t = text(card(L, '풀이 ②'));
    expect(t).toContain(`= ${n(dunk(4000, 3000), 0)} rpm`);
    expect(t).toContain(`1,750 ÷ 2,400 = ${n(1750 / 2400, 3)} → 약 ${Math.round((1750 / 2400) * 100)} %`);
    expect(t).toContain(`1,750 × 1.2 = ${n(1750 * 1.2, 0)} rpm → 2,100 ÷ 2,400 = ${n(2100 / 2400, 3)} → 약 ${Math.round((2100 / 2400) * 100)} %`);
    expect(dunk(4000, 3000)).toBeLessThan(3000); // 작은 쪽보다 낮다
  });

  it('지름 10 % → 1.33배', () => {
    expect(card(L, '강도 설계').whys![1].a).toContain(`1.1³ ≈ ${n(1.1 ** 3, 2)}배`);
  });

  it('문항 계산', () => {
    const q4 = quiz(L, 'MD17-q4');
    expect(correct(q4)).toBe(`${Me(400, 300)} N·m`);
    expect(q4.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${Te(400, 300)} N·m`, `${(400 + 300) / 2} N·m`, `${400 + 300} N·m`]));
    const q5 = quiz(L, 'MD17-q5');
    expect(correct(q5)).toBe(`${n(dunk(8000, 6000), 0)} rpm`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n(1 / (1 / 6000 + 1 / 8000), 0)} rpm`, `${n((6000 + 8000) / 2, 0)} rpm`, `${n(6000 + 8000, 0)} rpm`]));
    const q6 = quiz(L, 'MD17-q6');
    expect(correct(q6)).toBe(`약 ${n(Math.round(nc(0.25) / 10) * 10, 0)} rpm`);
    expect(q6.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n(300 / Math.sqrt(0.25), 0)} rpm`, `약 ${n(Math.round(946 / 0.25 / 10) * 10, 0)} rpm`, `약 ${n(Math.round(946 * 0.5), 0)} rpm`]));
    const q7 = quiz(L, 'MD17-q7');
    expect(correct(q7)).toBe(`약 ${n((3000 * 1.2) / 1.5 ** 2, 0)} rpm`);
    expect(q7.options[q7.answer].why).toContain(`3,000 × 1.2 ÷ ${1.5 ** 2} = ${n((3000 * 1.2) / 2.25, 0)} rpm`);
    expect(q7.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n((3000 * 1.2) / 1.5, 0)} rpm`, `약 ${n((3000 * 1.44) / 2.25, 0)} rpm`, `약 ${n(3000 / 2.25, 0)} rpm`]));
  });
});
