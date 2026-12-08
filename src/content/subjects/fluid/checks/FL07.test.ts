// FL07 레이놀즈 수: 본문·풀이·문항·«왜?» 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL07');
const area = (d: number) => Math.PI * d * d / 4;
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i];
const f = (v: number, d: number) => v.toFixed(d);

describe('FL07 숫자 검산', () => {
  it('물 50 mm·1.70 m/s → 85,000 · 공기 150 mm·10 m/s → 100,000 · ν·μ 비 15배·55배', () => {
    expect(Math.round(1.7 * 0.05 / 1.0e-6)).toBe(85000);
    expect(all).toContain('Re = 1.70 × 0.05 ÷ (1.00×10⁻⁶) = **85,000**');
    expect(Math.round(10 * 0.15 / 1.5e-5)).toBe(100000);
    expect(all).toContain('Re = 10 × 0.15 ÷ (1.50×10⁻⁵) = **100,000**');
    expect(Math.round(1.5e-5 / 1.0e-6)).toBe(15);
    expect(Math.round(1.002e-3 / 1.81e-5)).toBe(55);
  });

  it('q2: 5.0×10⁴ 난류 · 오답 5.0×10⁷(mm) / 50(μ)', () => {
    expect(Math.round(2 * 0.025 / 1e-6)).toBe(50000);
    expect(Math.round(2 * 25 / 1e-6)).toBe(5e7);
    expect(Math.round(2 * 0.025 / 1e-3)).toBe(50);
    expect(correct(quiz(L, 'FL07-q2'))).toBe('약 5.0×10⁴, 난류');
    expect(opt('FL07-q2', 2).why).toContain('Re = 2 × 0.025 ÷ (1.0×10⁻⁶) = 50,000');
  });

  it('수력 직경: 300×200 → 0.24 m · q5 오답 250 / 120 / 60', () => {
    const a = 0.3, b = 0.2, A = a * b, P = 2 * (a + b);
    expect(f(4 * A / P, 2)).toBe('0.24');
    expect(all).toContain('300 × 200 mm → 2 × 0.3 × 0.2 ÷ 0.5 = **0.24 m(240 mm)**');
    expect(correct(quiz(L, 'FL07-q5'))).toBe('240 mm');
    expect(opt('FL07-q5', 0).text).toBe(`${(300 + 200) / 2} mm`);
    expect(opt('FL07-q5', 2).text).toBe(`${Math.round(2 * A / P * 1000)} mm`);
    expect(opt('FL07-q5', 3).text).toBe(`${Math.round(A / P * 1000)} mm`);
  });

  it('풀이 ①: ν 1.0×10⁻⁴, D 0.1 → 2.3 m/s → 0.01806 m³/s(18.1 L/s) · 물이면 0.023 m/s', () => {
    const v = 2300 * 1e-4 / 0.1;
    expect(f(v, 1)).toBe('2.3');
    expect(f(area(0.1), 6)).toBe('0.007854');
    expect(f(area(0.1) * v, 5)).toBe('0.01806');
    const c = text(card(L, '풀이 ①'));
    for (const s of ['v = 2,300 × 1.0×10⁻⁴ ÷ 0.1 = 2.3 m/s', 'Q = A × v = 0.007854 × 2.3 = 0.01806 m³/s ≈ 18.1 L/s']) expect(c).toContain(s);
    expect(f(2300 * 1e-6 / 0.1, 3)).toBe('0.023');
    expect(all).toContain('0.023 m/s만 넘어도');
  });

  it('q6: 4.5 L/s · 오답 18.1(÷4 빠짐) / 7.9(Re 4,000)', () => {
    const v = 2300 * 5e-5 / 0.05;
    expect(f(v, 1)).toBe('2.3');
    expect(f(v * area(0.05) * 1000, 1)).toBe('4.5');
    expect(correct(quiz(L, 'FL07-q6'))).toBe('약 4.5 L/s');
    expect(opt('FL07-q6', 0).text).toBe(`약 ${f(v * Math.PI * 0.05 ** 2 * 1000, 1)} L/s`);
    expect(opt('FL07-q6', 1).text).toBe(`약 ${f(4000 * 5e-5 / 0.05 * area(0.05) * 1000, 1)} L/s`);
    expect(opt('FL07-q6', 2).why).toContain('Q = 2.3 × 0.001963 = 0.00452 m³/s');
  });

  it('풀이 ② N2 1/4" 튜브: ID 4.572 mm, 2.083×10⁻³ kg/s, Re ≈ 3.3×10⁴, 0.5 MPa(g) 약 18 m/s', () => {
    const D = (0.25 - 2 * 0.035) * 25.4;
    expect(f(D, 3)).toBe('4.572');
    const mol = 100 / 22.414;
    expect(f(mol, 3)).toBe('4.461');
    expect(f(mol * 28.014, 1)).toBe('125.0');
    const m = mol * 28.014 / 1000 / 60;
    expect(f(m * 1000, 3)).toBe('2.083');
    const Re = 4 * m / (Math.PI * D / 1000 * 1.76e-5);
    expect((Re / 1e4).toFixed(1)).toBe('3.3');
    const ratio = (101.325 + 500) / 101.325;
    const vAct = 100 / 1000 / 60 / ratio * (293.15 / 273.15) / area(D / 1000);
    expect(Math.round(vAct)).toBe(18);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['0.18 × 25.4 = 4.572 mm', '100 ÷ 22.414 = 4.461 mol/min → × 28.014 = 125.0 g/min = 2.083×10⁻³ kg/s',
      'Re = 4 × 2.083×10⁻³ ÷ (π × 0.004572 × 1.76×10⁻⁵) ≈ 3.3×10⁴', '실제 유속은 약 18 m/s']) expect(c).toContain(s);
  });

  it('입자: 10 μm·2,000 kg/m³ → 0.0060 m/s, Re_p ≈ 0.004', () => {
    const v = 2000 * 9.81 * (1e-5) ** 2 / (18 * 1.81e-5);
    expect(f(v, 4)).toBe('0.0060');
    expect(f(1.204 * 0.006 * 1e-5 / 1.81e-5, 3)).toBe('0.004');
    const c = text(card(L, '입자·액적'));
    expect(c).toContain('2,000 × 9.81 × (1×10⁻⁵)² ÷ (18 × 1.81×10⁻⁵) ≈ **0.0060 m/s**');
    expect(c).toContain('1.204 × 0.0060 × 1×10⁻⁵ ÷ 1.81×10⁻⁵ ≈ **0.004**');
  });

  it('입구 길이: 층류 Re 2,000 → 0.05 × 2,000 = 100D', () => {
    expect(0.05 * 2000).toBe(100);
    expect(all).toContain('Re 2,000이면 약 100D');
  });
});
