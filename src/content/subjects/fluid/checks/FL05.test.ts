// FL05 베르누이 방정식: 본문·풀이·문항·«왜?» 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL05');
const g = 9.81;
const area = (d: number) => Math.PI * d * d / 4;
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i];
const f = (v: number, d: number) => v.toFixed(d);

describe('FL05 숫자 검산', () => {
  it('수평관 2 → 8 m/s 압력 차 29,946 Pa', () => {
    expect(0.5 * 998.2 * (8 ** 2 - 2 ** 2)).toBeCloseTo(29946, 6);
    expect(all).toContain('½ × 998.2 × (8² − 2²) = ½ × 998.2 × 60 = **29,946 Pa ≈ 29.9 kPa**');
  });

  it('동압: 공기 10 m/s 60.2 Pa(6.1 mmAq, 공기 기둥 5.1 m) · 물 1 m/s 499 Pa · 대기압의 0.06 %', () => {
    expect(f(0.5 * 1.204 * 100, 1)).toBe('60.2');
    expect(all).toContain('½ × 1.204 × 10² = **60.2 Pa**(약 6.1 mmAq)');
    expect(f(60.2 / 9.80665, 1)).toBe('6.1');
    expect(all).toContain('60.2 ÷ 9.80665 ≈ **6.1 mm**');
    expect(f(60.2 / (1.204 * g), 1)).toBe('5.1');
    expect(all).toContain('60.2 ÷ (1.204 × 9.81) ≈ 5.1 m');
    expect(Math.round(0.5 * 998.2)).toBe(499);
    expect(all).toContain('½ × 998.2 × 1² = **499 Pa**');
    expect(f(60.2 / 101325 * 100, 2)).toBe('0.06');
  });

  it('q2: 60 Pa · 오답 6.0 / 120 / 50 kPa · 830배', () => {
    expect(correct(quiz(L, 'FL05-q2'))).toBe('약 60 Pa');
    expect(f(0.5 * 1.204 * 10, 2)).toBe('6.02');
    expect(opt('FL05-q2', 0).why).toContain('½ × 1.204 × 10 = 6.02');
    expect(f(1.204 * 100, 1)).toBe('120.4');
    expect(opt('FL05-q2', 2).why).toContain('1.204 × 10² = 120.4');
    expect(f(0.5 * 998.2 * 100 / 1000, 1)).toBe('49.9');
    expect(opt('FL05-q2', 3).text).toBe('약 50 kPa');
    expect(Math.round(998.2 / 1.204)).toBe(829);
  });

  it('토리첼리: 2 m → 6.26 m/s · q3 5 m → 9.90 · 오답 98.1 / 7.0 / 3.2', () => {
    expect(f(Math.sqrt(2 * g * 2), 2)).toBe('6.26');
    expect(all).toContain('v = √(2 × 9.81 × 2) = **6.26 m/s**');
    expect(f(Math.sqrt(2 * g * 5), 2)).toBe('9.90');
    expect(correct(quiz(L, 'FL05-q3'))).toBe('약 9.9 m/s');
    expect(opt('FL05-q3', 3).why).toContain('√(2 × 9.81 × 5) = √98.1 = 9.90 m/s');
    expect(f(2 * g * 5, 1)).toBe('98.1');
    expect(f(Math.sqrt(g * 5), 1)).toBe('7.0');
    expect(opt('FL05-q3', 1).why).toContain('√(gh) = √49.05');
    expect(f(Math.sqrt(2 * 5), 1)).toBe('3.2');
  });

  it('피토관: 24 Pa, 20 °C → 6.31 m/s · 200 °C 밀도 0.7459 → 8.02 m/s · 약 21 % 작게', () => {
    expect(f(2 * 24 / 1.204, 2)).toBe('39.87');
    expect(f(Math.sqrt(2 * 24 / 1.204), 2)).toBe('6.31');
    expect(all).toContain('v = √(2 × 24 ÷ 1.204) = √39.87 = **6.31 m/s**');
    const rho = 1.292 * 273.15 / 473.15;
    expect(f(rho, 4)).toBe('0.7459');
    expect(f(28.96 / 22.414, 3)).toBe('1.292');
    expect(all).toContain('ρ = 1.292 × 273.15 ÷ 473.15 = **0.7459 kg/m³**');
    expect(f(Math.sqrt(2 * 24 / 0.7459), 2)).toBe('8.02');
    expect(all).toContain('v = √(2 × 24 ÷ 0.7459) = **8.02 m/s**');
    expect(Math.round((1 - 6.31 / 8.02) * 100)).toBe(21);
    expect(all).toContain('**약 21 % 작게**');
    expect(opt('FL05-q7', 0).why).toContain('6.31 → 8.02 m/s');
  });

  it('풀이 ① 벤추리: ΔP 14,832.7 Pa → v₂ 5.63 m/s → Q 0.01105 m³/s(11.0 L/s, 663 L/min) · β 없이 5.45', () => {
    const dP = (13.6 - 1) * 1000 * g * 0.12;
    expect(f(dP, 1)).toBe('14832.7');
    const beta4 = 0.5 ** 4;
    expect(beta4).toBe(0.0625);
    const inner = 2 * dP / (1000 * (1 - beta4));
    expect(f(inner, 2)).toBe('31.64');
    const v2 = Math.sqrt(inner);
    expect(f(v2, 2)).toBe('5.63');
    expect(f(area(0.05), 6)).toBe('0.001963');
    const Q = 5.63 * 0.001963;
    expect(f(Q, 5)).toBe('0.01105');
    expect(Math.round(Q * 1000)).toBe(11);
    expect(Math.round(v2 * area(0.05) * 60000)).toBe(663);
    expect(f(5.63 / 4, 2)).toBe('1.41');
    expect(f(2 * dP / 1000, 2)).toBe('29.67');
    expect(f(Math.sqrt(2 * dP / 1000), 2)).toBe('5.45');
    expect(Math.round((1 - 5.45 / 5.63) * 100)).toBe(3);
    const c = text(card(L, '풀이 ①'));
    for (const s of [
      'ΔP = (13.6 − 1) × 1,000 × 9.81 × 0.12 = 14,832.7 Pa',
      'v₂ = √(2ΔP ÷ (ρ(1 − β⁴))) = √(2 × 14,832.7 ÷ (1,000 × 0.9375)) = √31.64 = 5.63 m/s',
      'A₂ = π × 0.05² ÷ 4 = 0.001963 m²',
      'Q = 5.63 × 0.001963 = 0.01105 m³/s ≈ 11 L/s (약 663 L/min)',
      'v₁ = 5.63 ÷ 4 = 1.41 m/s',
      '√29.67 = 5.45 m/s로 약 3 % 작게',
    ]) expect(c).toContain(s);
  });

  it('풀이 ② 펌프 양정: 5.10 + 3 + 2 = 10.10 m → 99,081 Pa · 20 m/s → 20.4 m', () => {
    expect(f(100 / (2 * g), 2)).toBe('5.10');
    const H = 100 / (2 * g) + 3 + 2;
    expect(f(H, 2)).toBe('10.10');
    expect(Math.round(1000 * g * 10.1)).toBe(99081);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['10² ÷ (2 × 9.81) = 100 ÷ 19.62 = 5.10 m', 'H펌프 = 5.10 + 3 + 2 = 10.10 m', 'ΔP = ρgH = 1,000 × 9.81 × 10.10 = 99,081 Pa ≈ 99 kPa']) expect(c).toContain(s);
    expect(f(400 / (2 * g), 1)).toBe('20.4');
    expect(all).toContain('20 m/s면 약 20.4 m');
  });

  it('q5: 184 kPa · 오답 216 / 192 / 168', () => {
    expect(200000 - 0.5 * 1000 * (36 - 4)).toBe(184000);
    expect(correct(quiz(L, 'FL05-q5'))).toBe('184 kPa');
    expect(opt('FL05-q5', 0).text).toBe(`${(200000 + 16000) / 1000} kPa`);
    expect(opt('FL05-q5', 1).text).toBe(`${(200000 - 0.5 * 1000 * (6 - 2) ** 2) / 1000} kPa`);
    expect(opt('FL05-q5', 3).text).toBe(`${(200000 - 1000 * 32) / 1000} kPa`);
  });

  it('q6: 9.76 m · 오답 6.5 / 8.26 / 13.0', () => {
    const vh = 64 / (2 * g);
    expect(f(vh, 2)).toBe('3.26');
    expect(f(5 + vh + 1.5, 2)).toBe('9.76');
    expect(correct(quiz(L, 'FL05-q6'))).toBe('약 9.76 m');
    expect(opt('FL05-q6', 1).text).toBe(`약 ${5 + 1.5} m`);
    expect(opt('FL05-q6', 2).text).toBe(`약 ${f(5 + vh, 2)} m`);
    expect(opt('FL05-q6', 3).text).toBe(`약 ${f(5 + 64 / g + 1.5, 1)} m`);
  });

  it('왜?: 손실 10 m → 98 J/kg → 약 0.02 °C', () => {
    expect(Math.round(g * 10)).toBe(98);
    expect(f(g * 10 / 4200, 2)).toBe('0.02');
    expect(all).toContain('물 1 kg당 약 98 J');
  });
});
