// FL01 유체란 — 밀도·비중·점성: 본문·풀이·문항의 숫자를 다시 계산해 대조한다.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL01');
const R = 8.314462618, P0 = 101325, M_AIR = 0.02896;
const rhoAir = (T: number) => (P0 * M_AIR) / (R * T);
// 서덜랜드 식(공기): μ₀ = 1.716e-5 Pa·s @ 273.15 K, S = 110.4 K
const muAir = (T: number) => 1.716e-5 * (T / 273.15) ** 1.5 * (273.15 + 110.4) / (T + 110.4);
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i].text;

describe('FL01 숫자 검산', () => {
  it('공기 밀도 20 °C 1.204(≈1.20), 0 °C 1.29 · 물/공기 ≈ 830배', () => {
    expect(rhoAir(293.15).toFixed(3)).toBe('1.204');
    expect(rhoAir(273.15).toFixed(2)).toBe('1.29');
    expect(Math.round(998.2 / rhoAir(293.15) / 10) * 10).toBe(830);
    expect(all).toContain('**1.204 kg/m³**');
    expect(all).toContain('약 1.29');
    expect(all).toContain('약 830분의 1');
  });

  it('물 0→100 °C 밀도 변화 약 4 %', () => {
    expect(Math.round(((999.8 - 958.4) / 999.8) * 100)).toBe(4);
    expect(all).toContain('999.8 → 958 kg/m³');
  });

  it('공기 점성 20 °C 1.81e-5, 100 °C 2.17e-5 (약 20 % 증가)', () => {
    expect(muAir(293.15).toFixed(7)).toBe('0.0000181');
    expect(muAir(373.15).toFixed(7)).toBe('0.0000217');
    expect(Math.round((muAir(373.15) / muAir(293.15) - 1) * 100)).toBe(20);
    expect(all).toContain('1.81×10⁻⁵');
    expect(all).toContain('2.17×10⁻⁵');
  });

  it('물 점성 0 °C 1.79 / 20 °C 1.00 → 약 1.8배, 0~60 °C 약 4배, 60 °C를 1로 두면 약 2배', () => {
    expect((1.79 / 1.0).toFixed(1)).toBe('1.8');
    expect(Math.round(1.79 / 0.47)).toBe(4);
    expect(Math.round(1 / 0.467)).toBe(2);
    expect(all).toContain('약 **1.8배**');
  });

  it('동점성: 물 1.00e-6, 공기 1.50e-5(≈15 cSt), μ비 약 55배, ν비 약 15배', () => {
    const nuW = 1.002e-3 / 998.2, nuA = 1.81e-5 / 1.204;
    expect((nuW * 1e6).toFixed(2)).toBe('1.00');
    expect((nuA * 1e5).toFixed(2)).toBe('1.50');
    expect(Math.round(1.002e-3 / 1.81e-5)).toBe(55);
    expect(Math.round(nuA / nuW)).toBe(15);
    const c = text(card(L, '동점성 계수와 단위'));
    for (const s of ['**1.00×10⁻⁶ m²/s**', '**1.50×10⁻⁵ m²/s**', '약 55배', '약 **15배**']) expect(c).toContain(s);
  });

  it('체적 탄성 계수: ρc² = 2.19 GPa, 10 MPa → 0.45 %, 공기 대비 약 2만 배, q7', () => {
    expect((998.2 * 1482 ** 2 / 1e9).toFixed(2)).toBe('2.19');
    expect(((10 / 2200) * 100).toFixed(2)).toBe('0.45');
    expect(Math.round(2.2e9 / P0 / 1000)).toBe(22); // 약 2만 배(21,712)
    expect(Math.sqrt(2.2e9 / 998.2)).toBeGreaterThan(1400);
    expect(Math.sqrt(2.2e9 / 998.2)).toBeLessThan(1500);
    expect(correct(quiz(L, 'FL01-q7'))).toContain('0.45 %');
    expect((2.2 / 10 * 100).toFixed(0)).toBe('22');
    expect(opt('FL01-q7', 2)).toContain('22 %');
  });

  it('마하 0.3 ≈ 100 m/s 남짓, 밀도 변화 약 4~5 %', () => {
    const c = Math.sqrt(1.4 * R / M_AIR * 293.15);
    expect(Math.round(0.3 * c)).toBe(103);
    const d = 1 - 1 / (1 + 0.2 * 0.09) ** 2.5;
    expect(d).toBeGreaterThan(0.04); expect(d).toBeLessThan(0.05);
    expect(all).toContain('약 4~5 %');
  });

  it('풀이 ① τ = 50 Pa, F = 10 N (mm 미변환 → 0.01 N)', () => {
    const tau = 0.1 * 0.5 / 0.001;
    expect(tau).toBeCloseTo(50, 9);
    expect(tau * 0.2).toBeCloseTo(10, 9);
    expect((0.1 * 0.5 / 1) * 0.2).toBeCloseTo(0.01, 9);
    const c = text(card(L, '풀이 ①'));
    for (const s of ['500 1/s', '= 50 Pa', '= 10 N', '0.01 N']) expect(all).toContain(s);
    expect(c).toContain('약 10 N');
  });

  it('풀이 ② ρ 1,250, ν = 4e-6 m²/s = 4 cSt', () => {
    expect(1.25 * 1000).toBe(1250);
    expect((0.005 / 1250) * 1e6).toBeCloseTo(4, 9);
    expect(5 / 1.25).toBe(4);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['1,250 kg/m³', '4×10⁻⁶ m²/s', '4 cSt']) expect(c).toContain(s);
  });

  it('q2 밀도 1,260 · 오답 794 / 31.5 / 1.26', () => {
    expect(6.3 / 0.005).toBeCloseTo(1260, 9);
    expect(correct(quiz(L, 'FL01-q2'))).toContain('1,260 kg/m³');
    expect(shows(opt('FL01-q2', 0), (5 / 6.3) * 1000, 0)).toBe(true);
    expect(shows(opt('FL01-q2', 2), 6.3 * 5, 1)).toBe(true);
    expect(opt('FL01-q2', 3)).toContain('1.26 kg/m³');
  });

  it('q5 τ = 400 Pa · 오답 0.4 / 0.064 / 4,000', () => {
    expect(0.08 * 2 / 0.0004).toBeCloseTo(400, 9);
    expect(correct(quiz(L, 'FL01-q5'))).toBe('400 Pa');
    expect(0.08 * 2 / 0.4).toBeCloseTo(0.4, 9);
    expect(0.08 * 2 * 0.4).toBeCloseTo(0.064, 9);
    expect(0.08 * 2 / 0.00004).toBeCloseTo(4000, 6);
    expect(opt('FL01-q5', 0)).toBe('0.4 Pa');
    expect(opt('FL01-q5', 1)).toBe('0.064 Pa');
    expect(opt('FL01-q5', 3)).toBe('4,000 Pa');
  });

  it('물성 오차: 1,000 vs 20 °C 998.2 → 0.2 %, 60 °C 983.2 → 1.7 %', () => {
    expect(((1000 - 998.2) / 998.2 * 100).toFixed(1)).toBe('0.2');
    expect(((1000 - 983.2) / 983.2 * 100).toFixed(1)).toBe('1.7');
    expect(all).toContain('**0.2 %**');
    expect(all).toContain('약 1.7 %');
  });
});
