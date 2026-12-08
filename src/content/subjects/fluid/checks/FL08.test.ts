// FL08 관 마찰 손실: 본문·풀이·문항·«왜?» 숫자 재계산(콜브룩 반복 포함).
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL08');
const g = 9.81;
const area = (d: number) => Math.PI * d * d / 4;
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i];
const f = (v: number, d: number) => v.toFixed(d);
const hf = (ff: number, Lm: number, D: number, v: number) => ff * (Lm / D) * v * v / (2 * g);
function colebrook(eD: number, Re: number): number {
  let x = 0.02;
  for (let i = 0; i < 60; i++) x = (-2 * Math.log10(eD / 3.7 + 2.51 / (Re * Math.sqrt(x)))) ** -2;
  return x;
}

describe('FL08 숫자 검산', () => {
  it('기초 예: 50 mm·1.70 m/s·20 m·f 0.02 → 1.18 m, 11,560 Pa', () => {
    expect(20 / 0.05).toBeCloseTo(400, 9);
    expect(f(hf(0.02, 20, 0.05, 1.7), 2)).toBe('1.18');
    expect(Math.round(0.02 * 400 * 1000 * 1.7 ** 2 / 2)).toBe(11560);
    const c = text(card(L, '다르시–바이스바흐 식'));
    for (const s of ['h_f = 0.02 × 400 × 1.70² ÷ (2 × 9.81) = 8 × 2.89 ÷ 19.62 = **1.18 m**', 'ΔP = 0.02 × 400 × 1,000 × 2.89 ÷ 2 = **11,560 Pa ≈ 11.6 kPa**']) expect(c).toContain(s);
  });

  it('지름 효과: 난류 2⁵ = 32, 층류 2⁴ = 16, 스케일 (25/23)⁵ ≈ 1.52', () => {
    expect(2 ** 5).toBe(32);
    expect(2 ** 4).toBe(16);
    expect(f((25 / 23) ** 5, 2)).toBe('1.52');
    expect(all).toContain('(25/23)⁵ = **약 1.52배**');
    expect(Math.round(2 / 25 * 100)).toBe(8);
  });

  it('풀이 ①: v 2.546, 속도 수두 0.3305, h_f 13.22 m, ΔP 129,688 Pa', () => {
    const v = 0.02 / area(0.1);
    expect(f(v, 3)).toBe('2.546');
    expect(f(v, 4)).toBe('2.5465');
    expect(f(2.5465 ** 2 / (2 * g), 4)).toBe('0.3305');
    expect(f(0.02 * 2000 * 0.3305, 2)).toBe('13.22');
    expect(Math.round(1000 * g * 13.22)).toBe(129688);
    const c = text(card(L, '풀이 ①'));
    for (const s of ['v = 0.02 ÷ 0.007854 = 2.5465 m/s', '2.5465² ÷ (2 × 9.81) = 0.3305 m', 'h_f = 0.02 × 2,000 × 0.3305 = 13.22 m', '1,000 × 9.81 × 13.22 = 129,688 Pa ≈ 130 kPa']) expect(c).toContain(s);
  });

  it('콜브룩: Re 2.5×10⁵, ε/D 0.00045 → f 0.0182, 하알란드 0.0180, h_f 12.0 m(약 9 % 작다), 완전 난류 0.0163', () => {
    const v = 0.02 / area(0.1);
    const Re = v * 0.1 / 1e-6;
    expect((Re / 1e5).toFixed(1)).toBe('2.5');
    const eD = 0.045 / 100;
    const fc = colebrook(eD, Re);
    expect(f(fc, 4)).toBe('0.0182');
    const fh = (-1.8 * Math.log10((eD / 3.7) ** 1.11 + 6.9 / Re)) ** -2;
    expect(f(fh, 4)).toBe('0.0180');
    expect(f(0.0182 * 2000 * 0.3305, 1)).toBe('12.0');
    expect(Math.round((1 - 12.0 / 13.22) * 100)).toBe(9);
    expect(f((-2 * Math.log10(eD / 3.7)) ** -2, 4)).toBe('0.0163');
    const c = text(card(L, '콜브룩 식과 그 한계'));
    for (const s of ['콜브룩 f ≈ **0.0182**, 하알란드 f ≈ 0.0180', 'h_f = 0.0182 × 2,000 × 0.3305 ≈ **12.0 m**', '약 9 % 작다', 'f ≈ 0.0163']) expect(c).toContain(s);
    expect(all).toContain('f ≈ 0.018이에요');
  });

  it('풀이 ②: Re 500, f 0.128, h_f 1.305 m, ΔP ≈ 11,520 Pa = 하겐–푸아죄유 11,520', () => {
    expect(1 * 0.05 / 1e-4).toBeCloseTo(500, 9);
    expect(64 / 500).toBe(0.128);
    expect(f(1 / (2 * g), 5)).toBe('0.05097');
    expect(f(hf(0.128, 10, 0.05, 1), 3)).toBe('1.305');
    expect(Math.round(900 * g * 1.305 / 10) * 10).toBe(11520);
    const mu = 900 * 1e-4;
    expect(f(mu, 2)).toBe('0.09');
    expect(Math.round(32 * mu * 10 * 1 / 0.05 ** 2)).toBe(11520);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['0.128 × 200 × 0.05097 = 1.305 m', '900 × 9.81 × 1.305 ≈ 11,520 Pa', 'ΔP = 32 × 0.09 × 10 × 1 ÷ 0.05² = 11,520 Pa ✔']) expect(c).toContain(s);
  });

  it('q3: 2.04 m · 오답 40 / 1.02 / 4.08', () => {
    expect(f(hf(0.02, 50, 0.1, 2), 2)).toBe('2.04');
    expect(correct(quiz(L, 'FL08-q3'))).toBe('약 2.04 m');
    expect(opt('FL08-q3', 0).text).toBe(`약 ${0.02 * 500 * 4} m`);
    expect(opt('FL08-q3', 1).text).toBe(`약 ${f(0.02 * 500 * 2 / (2 * g), 2)} m`);
    expect(opt('FL08-q3', 2).text).toBe(`약 ${f(0.02 * 500 * 4 / g, 2)} m`);
    expect(opt('FL08-q3', 3).why).toContain('10 × 0.2039 = 2.04 m');
  });

  it('q5: 64/1,600 = 0.04 · 패닝 0.01 · 거꾸로 25', () => {
    expect(64 / 1600).toBe(0.04);
    expect(correct(quiz(L, 'FL08-q5'))).toBe('0.04');
    expect(opt('FL08-q5', 1).text).toBe(`${16 / 1600}`);
    expect(opt('FL08-q5', 2).text).toBe(`${1600 / 64}`);
  });

  it('q6: v 1.5279, h_f 1.78 m · 오답 0.11 / 17.5 / 1.17', () => {
    const v = 0.003 / area(0.05);
    expect(f(v, 4)).toBe('1.5279');
    expect(f(hf(0.025, 30, 0.05, v), 2)).toBe('1.78');
    expect(f(0.025 * 600 * 1.5279 ** 2 / 19.62, 2)).toBe('1.78');
    expect(correct(quiz(L, 'FL08-q6'))).toBe('약 1.78 m');
    expect(opt('FL08-q6', 1).why).toContain('h_f = 0.025 × 600 × 1.5279² ÷ 19.62 = 1.78 m');
    const vBad = 0.003 / (Math.PI * 0.05 ** 2);
    expect(opt('FL08-q6', 0).text).toBe(`약 ${f(0.025 * 600 * vBad ** 2 / (2 * g), 2)} m`);
    expect(opt('FL08-q6', 2).text).toBe(`약 ${f(0.025 * 600 * v ** 2 / 2, 1)} m`);
    expect(opt('FL08-q6', 3).text).toBe(`약 ${f(0.025 * 600 * v / (2 * g), 2)} m`);
  });
});
