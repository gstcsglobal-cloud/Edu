// FL11 경계층·항력·입자 운동: 항력·스토크스·경계층·스토크스 수·래플 식 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL11');
const g = 9.81;
const mu = 1.81e-5;
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i];
const f = (v: number, d: number) => v.toFixed(d);
const stokes = (rp: number, d: number) => rp * g * d * d / (18 * mu);
const lapple = (W: number, Ne: number, vi: number, rp: number) => Math.sqrt(9 * mu * W / (2 * Math.PI * Ne * vi * rp));

describe('FL11 숫자 검산', () => {
  it('항력 예: 0.006 m², 60 Pa, 0.432 N', () => {
    expect(f(0.02 * 0.3, 3)).toBe('0.006');
    expect(0.5 * 1.2 * 10 ** 2).toBeCloseTo(60, 9);
    expect(f(1.2 * 0.006 * 60, 3)).toBe('0.432');
    const c = text(card(L, '항력 식'));
    for (const s of ['A = 0.02 × 0.3 = 0.006 m², 동압 = ½ × 1.2 × 10² = 60 Pa', 'F_D = 1.2 × 0.006 × 60 = **0.432 N**']) expect(c).toContain(s);
  });

  it('스토크스: 10 μm 0.0060, 1 μm 0.00006 m/s, 1 m ≈ 16,700 s ≈ 4.6 h, 18 = 3 × 6', () => {
    expect(f(stokes(2000, 1e-5), 4)).toBe('0.0060');
    expect(f(stokes(2000, 1e-6), 5)).toBe('0.00006');
    expect(Math.round(1 / 0.00006 / 100) * 100).toBe(16700);
    expect(f(1 / 0.00006 / 3600, 1)).toBe('4.6');
    expect(1 / stokes(2000, 1e-6) / 3600).toBeGreaterThan(4); // 1 m에 4시간 넘게
    expect(3 * 6).toBe(18);
    const c = text(card(L, '스토크스 법칙'));
    for (const s of ['**약 0.0060 m/s**', '**약 0.00006 m/s**(1초에 0.06 mm)']) expect(c).toContain(s);
    expect(all).toContain('1 m ÷ 0.00006 m/s ≈ 16,700초 ≈ 4.6시간');
  });

  it('경계층: Re_x 66,667, √ 258.2, δ 9.7 mm', () => {
    const Rex = 2 * 0.5 / 1.5e-5;
    expect(Math.round(Rex)).toBe(66667);
    expect(f(Math.sqrt(Rex), 1)).toBe('258.2');
    expect(f(5.0 * 0.5 / Math.sqrt(Rex) * 1000, 1)).toBe('9.7');
    const c = text(card(L, '경계층 두께와 천이'));
    for (const s of ['Re_x = 2 × 0.5 ÷ (1.5×10⁻⁵) = 66,667', 'δ = 5.0 × 0.5 ÷ √66,667 = 2.5 ÷ 258.2 = **약 9.7 mm**']) expect(c).toContain(s);
  });

  it('풀이 ①: 5 μm·2,200 → 1.656 mm/s, Re_p 5.5×10⁻⁴, 181 s, 1,810 m', () => {
    expect(f(2200 * g * (5e-6) ** 2 * 1e7, 4)).toBe('5.3955');
    expect(f(18 * mu * 1e4, 3)).toBe('3.258');
    const v = stokes(2200, 5e-6);
    expect(f(v * 1e3, 3)).toBe('1.656');
    expect(f(v * 1e3, 2)).toBe('1.66');
    expect(f(1.2 * 1.656e-3 * 5e-6 / mu * 1e4, 1)).toBe('5.5');
    expect(Math.round(0.3 / 1.656e-3)).toBe(181);
    expect(10 * 181).toBe(1810);
    const c = text(card(L, '풀이 ①'));
    for (const s of ['= 5.3955×10⁻⁷ ÷ 3.258×10⁻⁴ = 1.656×10⁻³ m/s ≈ 1.66 mm/s', '1.20 × 1.656×10⁻³ × 5×10⁻⁶ ÷ 1.81×10⁻⁵ = 5.5×10⁻⁴', '0.3 ÷ 1.656×10⁻³ = 181 s', '10 × 181 = 1,810 m']) expect(c).toContain(s);
  });

  it('풀이 ②: 100 μm 물방울 0.301 m/s, Re_p 2.0', () => {
    const v = stokes(1000, 1e-4);
    expect(f(v, 3)).toBe('0.301');
    expect(f(1000 * g * 1e-8 * 1e5, 2)).toBe('9.81');
    expect(f(1.2 * 0.301 * 1e-4 / mu, 1)).toBe('2.0');
    const c = text(card(L, '풀이 ②'));
    for (const s of ['= 9.81×10⁻⁵ ÷ 3.258×10⁻⁴ = 0.301 m/s', 'Re_p = 1.20 × 0.301 × 1×10⁻⁴ ÷ 1.81×10⁻⁵ = 2.0']) expect(c).toContain(s);
  });

  it('스토크스 수: 5 μm → 0.68, 0.5 μm → 0.0068', () => {
    const stk = (d: number) => 2200 * d * d * 2 / (18 * mu * 5e-4);
    expect(f(stk(5e-6), 2)).toBe('0.68');
    expect(f(stk(5e-7), 4)).toBe('0.0068');
    const c = text(card(L, '세 가지 길'));
    for (const s of ['Stk = 2,200 × (5×10⁻⁶)² × 2 ÷ (18 × 1.81×10⁻⁵ × 5×10⁻⁴) = **약 0.68**', '**약 0.0068**']) expect(c).toContain(s);
  });

  it('래플: 분자 1.629×10⁻⁵, 분모 1,036,726, 1.571×10⁻¹¹, d₅₀ 4.0 μm · 속도 2배 → 2.8 μm', () => {
    expect(f(9 * mu * 0.1 * 1e5, 3)).toBe('1.629');
    expect(Math.round(2 * Math.PI * 5 * 15 * 2200)).toBe(1036726);
    expect(f(9 * mu * 0.1 / (2 * Math.PI * 5 * 15 * 2200) * 1e11, 3)).toBe('1.571');
    expect(f(lapple(0.1, 5, 15, 2200) * 1e6, 1)).toBe('4.0');
    expect(f(lapple(0.1, 5, 30, 2200) * 1e6, 1)).toBe('2.8');
    expect(f(1 / Math.SQRT2, 2)).toBe('0.71');
    const c = text(card(L, '사이클론과 절단 직경'));
    for (const s of ['9 × 1.81×10⁻⁵ × 0.1 = 1.629×10⁻⁵', '2π × 5 × 15 × 2,200 = 1,036,726', 'd₅₀ = √(1.571×10⁻¹¹) = **약 4.0 μm**']) expect(c).toContain(s);
    expect(all).toContain('약 4.0 → 2.8 μm');
  });

  it('q5: 0.024 · 오답 0.0060 / 0.43 / 0.048', () => {
    expect(correct(quiz(L, 'FL11-q5'))).toBe(`약 ${f(stokes(2000, 2e-5), 3)} m/s`);
    expect(f(2000 * g * 4e-10 * 1e6, 3)).toBe('7.848');
    expect(opt('FL11-q5', 0).text).toBe(`약 ${f(stokes(2000, 1e-5), 4)} m/s`);
    expect(opt('FL11-q5', 2).text).toBe(`약 ${f(2000 * g * 4e-10 / mu, 2)} m/s`);
    expect(opt('FL11-q5', 3).text).toBe(`약 ${f(2000 * g * 4e-10 / (9 * mu), 3)} m/s`);
  });

  it('q6: 1.73 N · 오답 3.46 / 0.086 / 0.43', () => {
    expect(0.5 * 1.2 * 400).toBeCloseTo(240, 9);
    expect(f(1.2 * 0.006 * 240, 3)).toBe('1.728');
    expect(correct(quiz(L, 'FL11-q6'))).toBe(`약 ${f(1.2 * 0.006 * 240, 2)} N`);
    expect(opt('FL11-q6', 0).text).toBe(`약 ${f(1.2 * 0.006 * 1.2 * 400, 2)} N`);
    expect(opt('FL11-q6', 1).text).toBe(`약 ${f(1.2 * 0.006 * 0.5 * 1.2 * 20, 3)} N`);
    expect(opt('FL11-q6', 2).text).toBe(`약 ${f(1.2 * 0.006 * 60, 2)} N`);
  });

  it('q7: 4.0 μm · 오답 9.9(2π 없음) / 8.9(N_e 없음) / 0.0040', () => {
    expect(correct(quiz(L, 'FL11-q7'))).toBe(`약 ${f(lapple(0.1, 5, 15, 2200) * 1e6, 1)} μm`);
    expect(opt('FL11-q7', 0).text).toBe(`약 ${f(Math.sqrt(9 * mu * 0.1 / (5 * 15 * 2200)) * 1e6, 1)} μm`);
    expect(opt('FL11-q7', 1).text).toBe(`약 ${f(lapple(0.1, 1, 15, 2200) * 1e6, 1)} μm`);
    expect(opt('FL11-q7', 3).text).toBe(`약 ${f(lapple(0.1, 5, 15, 2200) * 1e9 / 1e6, 4)} μm`);
  });
});
