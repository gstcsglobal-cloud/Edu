// MD07 전단과 비틀림 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD07');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const G = 80_000; // MPa
const Tpump = (9549 * 2.2) / 1740; // N·m

describe('MD07 숫자 검산', () => {
  it('9,549 = 60,000 ÷ 2π', () => {
    expect(Math.round(60000 / (2 * Math.PI))).toBe(9549);
  });

  it('핀 Ø10·10 kN: 78.54 mm² · 단일 127.3 · 이중 63.66 MPa', () => {
    const t = text(card(L, '직접 전단'));
    const A = (Math.PI * 100) / 4;
    expect(t).toContain(`A = π × 10² ÷ 4 = ${n(A, 2)} mm²`);
    expect(t).toContain(`τ = 10,000 ÷ ${n(A, 2)} = **${n(10000 / A, 1)} MPa**`);
    expect(t).toContain(`τ = 10,000 ÷ (2 × ${n(A, 2)}) = **${n(10000 / (2 * A), 2)} MPa**`);
  });

  it('현장 2.2 kW·1,740 rpm: ω 182.2 · T 12.07 N·m · Z_p 1,570.8 · τ 7.68 MPa', () => {
    const t = text(card(L, '2.2 kW 펌프'));
    const w = (2 * Math.PI * 1740) / 60;
    expect(t).toContain(`ω = 2π × 1,740 ÷ 60 = ${n(w, 1)} rad/s`);
    expect(t).toContain(`T = 2,200 ÷ ${n(w, 1)} = **${n(2200 / w, 2)} N·m**`);
    expect(n(Tpump, 2)).toBe(n(2200 / w, 2));
    const Zp = (Math.PI * 20 ** 3) / 16;
    expect(t).toContain(`Z_p = π × 20³ ÷ 16 = ${n(Zp, 1)} mm³, τ = 12,070 ÷ ${n(Zp, 1)} ≈ **${n(12070 / Zp, 2)} MPa**`);
  });

  it('비틀림각: J 15,708 · 0.00480 rad · 0.275°', () => {
    const t = text(card(L, '비틀림각 φ'));
    const J = (Math.PI * 20 ** 4) / 32;
    expect(t).toContain(`J = π × 20⁴ ÷ 32 = ${n(J, 0)} mm⁴`);
    const phi = (12070 * 500) / (G * Math.round(J));
    expect(t).toContain(`φ = 12,070 × 500 ÷ (80,000 × ${n(J, 0)}) = ${phi.toFixed(5)} rad = ${phi.toFixed(5)} × 57.3 ≈ **${(phi * 57.3).toFixed(3)}°**`);
    expect(((phi * 180) / Math.PI).toFixed(3)).toBe((phi * 57.3).toFixed(3));
  });

  it('풀이 ① 지름 설계: 193,120 ÷ 125.66 = 1,536.8 → 11.54 mm', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`T = 9,549 × 2.2 ÷ 1,740 = ${n(Tpump, 2)} N·m = 12,070 N·mm`);
    const num = 16 * 12070, den = Math.PI * 40;
    expect(t).toContain(`16 × 12,070 ÷ (π × 40) = ${n(num, 0)} ÷ ${n(den, 2)} = ${n(num / den, 1)} mm³`);
    expect(t).toContain(`d ≥ ∛${n(num / den, 1)} = ${n(Math.cbrt(num / den), 2)} mm`);
  });

  it('풀이 ② 클레비스 핀: 166.7 mm² → 14.57 mm', () => {
    const t = text(card(L, '풀이 ②'));
    const A = 20000 / (2 * 60);
    expect(t).toContain(`A ≥ 20,000 ÷ (2 × 60) = ${n(A, 1)} mm²`);
    expect(t).toContain(`√(4 × 166.7 ÷ π) = ${n(Math.sqrt((4 * A) / Math.PI), 2)} mm`);
  });

  it('중공축 40/30: 1 − k⁴ = 0.684 · 35.24 mm · 549.8 vs 975.4 mm² · 약 56 %', () => {
    const t = text(card(L, '중공축·키 홈'));
    const k4 = 1 - 0.75 ** 4;
    expect(t).toContain(`1 − k⁴ = ${k4.toFixed(3)}배`);
    const ds = 40 * Math.cbrt(k4);
    expect(t).toContain(`40 × ∛${k4.toFixed(3)} = **${ds.toFixed(2)} mm**`);
    const Ah = (Math.PI / 4) * (1600 - 900), As = (Math.PI / 4) * 35.24 ** 2;
    expect(t).toContain(`π ÷ 4 × (40² − 30²) = ${n(Ah, 1)} mm²`);
    expect(t).toContain(`π ÷ 4 × 35.24² = ${n(As, 1)} mm²`);
    expect(Math.round((Ah / As) * 100)).toBe(56);
    expect(t).toContain('**무게 약 56 %**');
  });

  it('문항 계산', () => {
    const q1 = quiz(L, 'MD07-q1');
    expect(correct(q1)).toBe(`${n((9549 * 5.5) / 1450, 1)} N·m`);
    expect(q1.options[0].text).toBe(`${(5.5 / ((2 * Math.PI * 1450) / 60)).toFixed(4)} N·m`);
    expect(q1.options[1].text).toBe(`${(5500 / 1450).toFixed(2)} N·m`);
    const A = (Math.PI * 100) / 4;
    const q3 = quiz(L, 'MD07-q3');
    expect(correct(q3)).toBe(`${n(10000 / (2 * A), 1)} MPa`);
    expect(q3.options[0].text).toBe(`${n(10000 / A, 1)} MPa`);
    expect(q3.options[2].text).toBe(`${n(10000 / (4 * A), 1)} MPa`);
    const q4 = quiz(L, 'MD07-q4');
    expect(correct(q4)).toBe(`${n((16 * 100000) / (Math.PI * 25 ** 3), 1)} MPa`);
    expect(q4.options[0].text).toBe(`${Math.round((16 * 100000) / (Math.PI * 25 ** 2))} MPa`);
    expect(q4.options[2].text).toBe(`${n((32 * 100000) / (Math.PI * 25 ** 3), 1)} MPa`);
    expect(q4.options[3].why).toContain(`= 1,600,000 ÷ ${n(Math.PI * 25 ** 3, 0)} = 32.6 MPa`);
    const q7 = quiz(L, 'MD07-q7');
    expect(q7.options[2].text).toBe(`약 ${Math.round((1 - 0.75 ** 4) * 100)} %`);
    expect(q7.options[0].why).toContain(`비 ${((Math.PI / 4) * 700 / ((Math.PI / 4) * 35.24 ** 2)).toFixed(3)}`);
  });
});
