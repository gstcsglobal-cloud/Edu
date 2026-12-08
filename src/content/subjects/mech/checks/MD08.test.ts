// MD08 보의 굽힘 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Card, Why } from '../../../schema';

const whyText = (ws: Why[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyText(w.more)]);
const full = (c: Card) => [text(c), ...whyText(c.whys)].join('\n');

const L = load('MD08');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

describe('MD08 숫자 검산', () => {
  it('평강 50 × 10 단순보 1 m·1 kN: M 250 N·m · 세우면 60.0 · 눕히면 300.0 MPa (MD03 Z)', () => {
    const t = text(card(L, '굽힘 응력 σ = M ÷ Z'));
    const M = (1000 * 1) / 4;
    expect(t).toContain(`M = 1,000 × 1 ÷ 4 = ${M} N·m = ${n(M * 1000, 0)} N·mm`);
    const zUp = (10 * 50 ** 2) / 6, zFlat = (50 * 10 ** 2) / 6;
    expect(t).toContain(`Z = ${n(zUp, 1)} mm³ → σ = 250,000 ÷ ${n(zUp, 1)} = **${n(250000 / 4166.7, 1)} MPa**`);
    expect(t).toContain(`Z = ${n(zFlat, 1)} mm³ → σ = 250,000 ÷ ${n(zFlat, 1)} = **${n(250000 / 833.3, 1)} MPa**`);
    expect(250000 / 833.3).toBeGreaterThan(275);
  });

  it('배관 받침: w 300 N/m, 3 m → 337.5, 6 m → 1,350 N·m (4배)', () => {
    const t = text(card(L, '배관 받침 간격'));
    expect(t).toContain(`M = 300 × 3² ÷ 8 = **${(300 * 9) / 8} N·m**`);
    expect(t).toContain(`M = 300 × 6² ÷ 8 = **${n((300 * 36) / 8, 0)} N·m**`);
    expect((300 * 36) / 8 / ((300 * 9) / 8)).toBe(4);
    expect(2 ** 4).toBe(16);
  });

  it('풀이 ① 치우친 하중: R_B 2 · R_A 4 · M 4 kN·m · Pab/L 4 · 한가운데 4.5', () => {
    const t = text(card(L, '풀이 ①'));
    const P = 6, a = 1, b = 2, Lb = 3;
    const RB = (P * a) / Lb, RA = P - RB;
    expect(t).toContain(`R_B × 3 = 6 × 1 → R_B = ${RB} kN`);
    expect(t).toContain(`R_A = 6 − 2 = ${RA} kN`);
    expect(t).toContain(`M_max = R_A × 1 = 4 × 1 = ${RA * a} kN·m`);
    expect(t).toContain(`R_B × 2 = 2 × 2 = ${RB * b} kN·m`);
    expect(t).toContain(`Pab ÷ L = 6 × 1 × 2 ÷ 3 = ${(P * a * b) / Lb} kN·m`);
    expect(t).toContain(`PL ÷ 4 = 6 × 3 ÷ 4 = ${(P * Lb) / 4} kN·m`);
  });

  it('풀이 ② 외팔 브래킷: M 1,000 N·m · Z 23,740 → 42.1 · Z 15,800 → 63.3 MPa · Z 비 1.5', () => {
    const c = card(L, '풀이 ②');
    const t = text(c);
    const M = 2000 * 0.5;
    expect(t).toContain(`M_max = PL = 2,000 N × 0.5 m = ${n(M, 0)} N·m = ${n(M * 1000, 0)} N·mm`);
    const z1 = 118.7e4 / 50, z2 = 39.5e4 / 25;
    expect(t).toContain(`Z = 1,187,000 ÷ 50 = ${n(z1, 0)} mm³ → σ = 1,000,000 ÷ ${n(z1, 0)} = ${n(1e6 / z1, 1)} MPa`);
    expect(t).toContain(`Z = 395,000 ÷ 25 = ${n(z2, 0)} mm³ → σ = 1,000,000 ÷ ${n(z2, 0)} = ${n(1e6 / z2, 1)} MPa`);
    expect(full(c)).toContain(`23,740 ÷ 15,800 ≈ ${(z1 / z2).toFixed(1)}`);
    expect(Math.round(118.7 / 39.5)).toBe(3);
  });

  it('보 전단 응력: 1.5 × 500 ÷ 500 = 1.5 MPa vs 60.0 MPa (40분의 1)', () => {
    const t = text(card(L, '보 속의 전단 응력'));
    expect(t).toContain(`τ_max = 1.5 × 500 ÷ 500 = **${(1.5 * 500) / 500} MPa**`);
    expect(Math.round(60 / 1.5)).toBe(40);
    expect(t).toContain('40분의 1');
    // V = P/2 = 500 N, A = 50 × 10 = 500 mm²
    expect(1000 / 2).toBe(500);
    expect(50 * 10).toBe(500);
  });

  it('형상 계수: 직사각형 (bh²/4) ÷ (bh²/6) = 1.5', () => {
    expect((1 / 4) / (1 / 6)).toBeCloseTo(1.5, 12);
  });

  it('문항 계산', () => {
    const q2 = quiz(L, 'MD08-q2');
    expect(correct(q2)).toBe(`${(8 * 2) / 4} kN·m`);
    expect(q2.options.map((o) => o.text)).toEqual([`${8 * 2} kN·m`, `${(8 * 2) / 2} kN·m`, `${(8 * 2) / 4} kN·m`, `${(8 * 2) / 8} kN·m`]);
    const q4 = quiz(L, 'MD08-q4');
    expect(correct(q4)).toBe(`${2 * 0.5} kN·m`);
    expect(q4.options[0].text).toBe(`${(2 * 0.5) / 4} kN·m`);
    expect(q4.options[2].text).toBe(`${2 / 0.5} kN·m`);
    const q5 = quiz(L, 'MD08-q5');
    expect(correct(q5)).toBe(`${Math.round(250000 / 833.3)} MPa`);
    expect(q5.options[0].text).toBe(`${n(250 / 833.3, 1)} MPa`);
    expect(q5.options[1].text).toBe(`${Math.round(250000 / 4166.7)} MPa`);
    const q6 = quiz(L, 'MD08-q6');
    expect(correct(q6)).toBe(`${(6 * 1 * 2) / 3} kN·m`);
    expect(q6.options[0].text).toBe(`${(6 * 3) / 4} kN·m`);
    expect(q6.options[q6.answer].why).toContain('R_A = 6 × 2 ÷ 3 = 4 kN, M_max = 4 × 1 = 4 kN·m');
    expect(correct(quiz(L, 'MD08-q7'))).toBe(`${(6 / 3) ** 2}배`);
  });
});
