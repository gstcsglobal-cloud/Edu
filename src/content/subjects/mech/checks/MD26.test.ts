// MD26 기계 제작법 개요 — 절삭 속도·회전수, 가공 시간·제거율, 절삭 동력, 테일러 공구 수명, 이론 거칠기 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD26');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const vc = (D: number, N: number) => (Math.PI * D * N) / 1000; // m/min
const rpm = (v: number, D: number) => (1000 * v) / (Math.PI * D);
const taylor = (v: number, n_: number, C: number) => (C / v) ** (1 / n_);

describe('MD26 숫자 검산', () => {
  it('핵심 식: 50 mm·800 rpm → 125.7 m/min · 100 m/min·40 mm → 796 rpm', () => {
    const t = text(card(L, '절삭 속도 v'));
    expect(t).toContain(`π × 50 × 800 ÷ 1,000 = **${n(vc(50, 800), 1)} m/min**(약 ${n(vc(50, 800), 0)})`);
    expect(t).toContain(`1,000 × 100 ÷ (π × 40) = **약 ${n(rpm(100, 40), 0)} rpm**`);
  });

  it('풀이 ①: 1,061 rpm · v 141.4 · 36 s · 3.5 cm³/min · R_max 1.56 µm · Ra 0.40', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`1,000 × 150 ÷ (π × 45) = ${n(rpm(150, 45), 0)} rpm`);
    expect(t).toContain(`π × 45 × 1,000 ÷ 1,000 = ${n(vc(45, 1000), 1)} m/min`);
    expect(t).toContain(`60 ÷ (0.1 × 1,000) = ${n(60 / (0.1 * 1000), 1)} min = ${60 / (0.1 * 1000) * 60} s`);
    expect(t).toContain(`141.4 × 0.1 × 0.25 = ${n(141.4 * 0.1 * 0.25, 1)} cm³/min`);
    const rmax = 0.1 ** 2 / (8 * 0.8);
    expect(t).toContain(`0.1² ÷ (8 × 0.8) = ${n(rmax, 7)} mm = ${n(rmax * 1000, 2)} µm, Ra ≈ 0.2566 × 1.56 = ${n(0.2566 * 1.56, 2)} µm`);
    // 지름 0.5 mm 감소 = 깊이 0.25 mm
    expect((45.5 - 45.0) / 2).toBe(0.25);
  });

  it('풀이 ②: 3.0 kW · 모터 3.75 kW · 테일러 16 → 39.1 min · 2.44배 · 1.25배', () => {
    const t = text(card(L, '풀이 ②'));
    expect(t).toContain(`1,200 × 150 ÷ 60 = ${n((1200 * 150) / 60, 0)} W = ${n((1200 * 150) / 60 / 1000, 1)} kW`);
    expect(t).toContain(`3,000 ÷ 0.8 = ${n(3000 / 0.8, 0)} W = ${n(3000 / 0.8 / 1000, 2)} kW`);
    expect(t).toContain(`(300 ÷ 150)^(1/0.25) = 2⁴ = ${taylor(150, 0.25, 300)} min`);
    expect(t).toContain(`2.5⁴ = ${n(taylor(120, 0.25, 300), 1)} min`);
    expect(t).toContain(`39.1 ÷ 16 = ${n(39.1 / 16, 2)}배`);
    expect(t).toContain(`시간이 ${150 / 120}배`);
  });

  it('정리 카드의 숫자도 같은 글자', () => {
    const t = text(card(L, '정리 — 이 레슨'));
    expect(t).toContain(`→ ${n(vc(50, 800), 1)} m/min`);
    expect(t).toContain(`약 ${n(rpm(100, 40), 0)} rpm`);
    expect(t).toContain(`→ ${n(taylor(150, 0.25, 300), 0)} min, 120 m/min → ${n(taylor(120, 0.25, 300), 1)} min`);
  });

  it('문항 계산', () => {
    const q2 = quiz(L, 'MD26-q2');
    expect(correct(q2)).toBe(`약 ${n(vc(80, 600), 0)} m/min`);
    expect(q2.options[q2.answer].why).toContain(`${n(vc(80, 600), 1)} m/min`);
    expect(q2.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n((80 * 600) / 1000, 0)} m/min`, `약 ${n(vc(80, 600) / 60, 1)} m/min`, `약 ${n(2 * vc(80, 600), 0)} m/min`]));
    const q4 = quiz(L, 'MD26-q4');
    expect(correct(q4)).toBe(`약 ${n(rpm(120, 30), 0)} rpm`);
    expect(q4.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n(120 / 30, 0)} rpm`, `약 ${n(rpm(120, 30) / 1000, 2)} rpm`, `약 ${n(Math.PI * 30 * 120, 0)} rpm`]));
    const q5 = quiz(L, 'MD26-q5');
    expect(correct(q5)).toBe(`약 ${n(taylor(150, 0.2, 300), 0)} min`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n(300 / 150, 0)} min`, `약 ${n(300 / 150 / 0.2, 0)} min`, `약 ${n((300 / 150) ** 0.2, 2)} min`]));
  });
});
