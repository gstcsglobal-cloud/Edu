// MD06 열응력과 열팽창 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Card, Why } from '../../../schema';

const whyText = (ws: Why[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyText(w.more)]);
const full = (c: Card) => [text(c), ...whyText(c.whys)].join('\n');

const L = load('MD06');
const E = 200_000; // MPa, 강
const aS = 12e-6, aSUS = 17e-6, aPVC = 70e-6; // /K
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

describe('MD06 숫자 검산', () => {
  it('10 m·30 K 늘음: 강 3.6 · SUS304 5.1 · PVC 21 mm (약 6배)', () => {
    const t = text(card(L, 'δ = α × L × ΔT'));
    expect(t).toContain(`12 × 10⁻⁶ × 10,000 × 30 = **${n(aS * 10000 * 30, 1)} mm**`);
    expect(t).toContain(`17 × 10⁻⁶ × 10,000 × 30 = **${n(aSUS * 10000 * 30, 1)} mm**`);
    expect(t).toContain(`70 × 10⁻⁶ × 10,000 × 30 = **${n(aPVC * 10000 * 30, 0)} mm**`);
    expect(Math.round(aPVC / aS)).toBe(6);
    // 왜? 답의 0.01 × 70 × 30 = 21
    expect(full(card(L, 'δ = α × L × ΔT'))).toContain(`0.01 × 70 × 30 = ${Math.round(0.01 * 70 * 30)}`);
  });

  it('완전 구속: 강 100 K → 240 MPa · 50 K·500 mm² → 120 MPa·60 kN · PVC 30 K → 6.3 MPa', () => {
    const c = card(L, '막혀 있으면');
    expect(text(c)).toContain(`σ = 200,000 MPa × 12 × 10⁻⁶ × 100 = **${E * aS * 100} MPa**`);
    const f = full(c);
    expect(f).toContain(`σ = 200,000 × 12 × 10⁻⁶ × 50 = ${E * aS * 50} MPa, 힘 F = 120 × 500 = **60,000 N(60 kN)**`);
    expect(Math.round(E * aS * 50 * 500)).toBe(60000);
    expect(f).toContain(`σ = 3,000 × 70 × 10⁻⁶ × 30 = **${n(3000 * aPVC * 30, 1)} MPa**`);
  });

  it('온도 한계·SUS304: 275 ÷ 2.4 = 114.6 K · 193,000 × 17e-6 × 100 = 328.1 MPa > 205', () => {
    const t = text(card(L, '부분 구속과 온도 한계'));
    expect(E * aS).toBeCloseTo(2.4, 12);
    expect(t).toContain(`275 ÷ (200,000 × 12 × 10⁻⁶) = 275 ÷ 2.4 = **${n(275 / (E * aS), 1)} K**`);
    const s = 193000 * aSUS * 100;
    expect(t).toContain(`σ = 193,000 × 17 × 10⁻⁶ × 100 = **${n(s, 1)} MPa**`);
    expect(s).toBeGreaterThan(205);
  });

  it('풀이 ① 틈 0.3 mm: 0.6 → 0.3 mm → 3e-4 → 60 MPa(완전 구속 120의 절반)', () => {
    const t = text(card(L, '풀이 ①'));
    const free = aS * 1000 * 50;
    expect(t).toContain(`12 × 10⁻⁶ × 1,000 mm × 50 K = ${n(free, 1)} mm`);
    const blocked = free - 0.3;
    expect(t).toContain(`0.6 − 0.3 = ${n(blocked, 1)} mm`);
    expect(t).toContain(`σ = 200,000 MPa × 3 × 10⁻⁴ = ${Math.round((E * blocked) / 1000)} MPa`);
    expect(t).toContain(`200,000 × 12 × 10⁻⁶ × 50 = ${E * aS * 50} MPa`);
    expect((E * blocked) / 1000 / (E * aS * 50)).toBeCloseTo(0.5, 12);
  });

  it('풀이 ② 이종 재료 볼트: 0.020 mm · k 290,000 N/mm · ≤ 5,800 N · 10 → 15.8 kN', () => {
    const t = text(card(L, '풀이 ②'));
    const d = (aSUS - aS) * 40 * 100;
    expect(t).toContain(`(17 − 12) × 10⁻⁶ × 40 mm × 100 K = ${d.toFixed(3)} mm`);
    const k = (58.0 * E) / 40;
    expect(t).toContain(`58.0 × 200,000 ÷ 40 = ${n(k, 0)} N/mm`);
    expect(t).toContain(`${d.toFixed(3)} × 290,000 = ${n(d * k, 0)} N`);
    expect(t).toContain(`(${n(10 + (d * k) / 1000, 1)} kN)`);
    expect(((10 + (d * k) / 1000) / 10).toFixed(1)).toBe('1.6');
  });

  it('문항 계산', () => {
    expect(correct(quiz(L, 'MD06-q2'))).toBe(`${n(aPVC * 10000 * 30, 0)} mm`);
    expect(quiz(L, 'MD06-q2').options[0].text).toBe(`${n(aPVC * 1000 * 30, 1)} mm`);
    expect(quiz(L, 'MD06-q2').options[3].text).toBe(`${(aPVC * 10 * 30).toFixed(3)} mm`);
    const q4 = quiz(L, 'MD06-q4');
    expect(correct(q4)).toBe(`${E * aS * 50} MPa`);
    expect(q4.options[0].text).toBe(`${n(200 * aS * 50, 2)} MPa`);
    expect(q4.options[2].text).toBe(`${n(E * 12e-5 * 50, 0)} MPa`);
    expect(q4.options[3].text).toBe(`${n(aS * 1000 * 50, 1)} mm`);
    const q5 = quiz(L, 'MD06-q5');
    const free = aS * 2000 * 40;
    expect(n(free, 2)).toBe('0.96');
    expect(correct(q5)).toBe(`${Math.round((E * (free - 0.5)) / 2000)} MPa`);
    expect(q5.options[0].text).toBe(`${Math.round(E * aS * 40)} MPa`);
    expect(q5.options[2].text).toBe(`${Math.round((E * 0.5) / 2000)} MPa`);
    expect(q5.options[q5.answer].why).toContain('σ = 200,000 × 0.46 ÷ 2,000 = 46 MPa');
    const q7 = quiz(L, 'MD06-q7');
    expect(correct(q7)).toBe(`${((aSUS - aS) * 40 * 100).toFixed(3)} mm`);
    expect(q7.options[0].text).toBe(`${(aSUS * 40 * 100).toFixed(3)} mm`);
    expect(q7.options[2].text).toBe(`${(aS * 40 * 100).toFixed(3)} mm`);
    expect(q7.options[3].text).toBe(`${((aSUS - aS) * 40 * 100 / 10).toFixed(4)} mm`);
    expect(quiz(L, 'MD06-q6').question).toContain(`약 ${Math.round(193000 * aSUS * 100)} MPa`);
  });
});
