// SE19 숫자 검산 — 0 °C(22.414) vs 20 °C(24.055) 몰부피 · 50/60 Hz 상사 법칙 · GWP 판(AR5 vs AR6)
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE19');
const HF = 1.008 + 18.998; // 20.006 g/mol (IUPAC 2021)
const VM = { c0: 22.414, c20: 24.055, c25: 24.465 }; // L/mol, 1 atm
const mgm3 = (ppm: number, M: number, vm: number) => (ppm * M) / vm;
const why = (id: string, i: number) => quiz(L, id).options[i].why;

describe('SE19 해외 팹에서 일하기', () => {
  it('몰부피가 이상기체 R·T 와 맞다 (CODATA R, 1 atm)', () => {
    const R = 8.314462618, P = 101325;
    expect(((R * 273.15) / P * 1000).toFixed(3)).toBe('22.414');
    expect(((R * 293.15) / P * 1000).toFixed(3)).toBe('24.055');
    expect(((R * 298.15) / P * 1000).toFixed(3)).toBe('24.465');
    expect((VM.c20 / VM.c0).toFixed(3)).toBe('1.073');
  });

  it('표준 카드·풀이 ②: HF 1.8 ppm → 0 °C 1.607(≈1.61) · 20 °C 1.497(≈1.50) · 여유 0.003', () => {
    expect(mgm3(1.8, HF, VM.c0).toFixed(3)).toBe('1.607');
    expect(mgm3(1.8, HF, VM.c20).toFixed(3)).toBe('1.497');
    expect(mgm3(1.8, HF, VM.c0).toFixed(2)).toBe('1.61');
    expect(mgm3(1.8, HF, VM.c20).toFixed(2)).toBe('1.50');
    expect(mgm3(1.8, HF, VM.c20)).toBeLessThanOrEqual(1.5);
    expect(mgm3(1.8, HF, VM.c0)).toBeGreaterThan(1.5);
    expect((1.5 - 1.497).toFixed(3)).toBe('0.003');
    const b = card(L, '같은 «표준»이 아니다').body;
    expect(b).toContain('1.8 × 20.006 ÷ 22.414 ≈ **1.61 mg/m³**');
    expect(b).toContain('1.8 × 20.006 ÷ 24.055 ≈ **1.50 mg/m³**');
    const t = text(card(L, '풀이 ②'));
    for (const s of ['1.8 × 20.006 ÷ 24.055 ≈ 1.497 mg/m³', '1.8 × 20.006 ÷ 22.414 ≈ 1.607 mg/Nm³', '24.055 ÷ 22.414 ≈ 1.073'])
      expect(t).toContain(s);
  });

  it('50/60 Hz: 0.833 · 0.694 · 0.579 · 1.2 · 1.44 · 1.728 · 정압 약 31 % 감소 · 동력 약 73 % 증가', () => {
    const r = 50 / 60;
    expect(r.toFixed(3)).toBe('0.833');
    expect((r ** 2).toFixed(3)).toBe('0.694');
    expect((r ** 3).toFixed(3)).toBe('0.579');
    expect((1.2 ** 2).toFixed(2)).toBe('1.44');
    expect((1.2 ** 3).toFixed(3)).toBe('1.728');
    expect(Math.round((1 - r ** 2) * 100)).toBe(31);
    expect(Math.round((1.2 ** 3 - 1) * 100)).toBe(73);
    const b = card(L, '50 Hz 와 60 Hz').body;
    for (const s of ['유량 0.833 · 압력 0.694 · 동력 0.579', '유량 1.2 · 압력 1.44 · 동력 **1.728**', '약 31 %', '약 73 %']) expect(b).toContain(s);
    // EL09 와 같은 비율
    const el = JSON.stringify(load('EL09'));
    expect(el).toContain('(5/6)² ≈ 0.694');
    expect(el).toContain('(5/6)³ ≈ 0.579');
  });

  it('풀이 ①: 10 → 8.33 m³/min · 2.0 → 1.39 kPa · 1.5 → 0.87 kW · 1.2³ = 1.728', () => {
    const r = 5 / 6;
    expect((10 * r).toFixed(2)).toBe('8.33');
    expect((2.0 * r ** 2).toFixed(2)).toBe('1.39');
    expect((1.5 * r ** 3).toFixed(2)).toBe('0.87');
    const t = text(card(L, '풀이 ①'));
    for (const s of ['10 × 0.833 ≈ 8.33 m³/min', '2.0 × (5/6)² = 2.0 × 0.694 ≈ 1.39 kPa', '1.5 × (5/6)³ = 1.5 × 0.579 ≈ 0.87 kW', '1.2³ = 1.728배'])
      expect(t).toContain(s);
  });

  it('q2: 100 → 83.3 (오답 69.4·120·57.9) · q4: 3.0 ppm → 2.50 (오답 2.68·3.61·3.0) · q5: 1.728', () => {
    const r = 5 / 6;
    expect((100 * r).toFixed(1)).toBe('83.3');
    expect((100 * r ** 2).toFixed(1)).toBe('69.4');
    expect((100 * 1.2).toFixed(0)).toBe('120');
    expect((100 * r ** 3).toFixed(1)).toBe('57.9');
    expect(correct(quiz(L, 'SE19-q2'))).toBe('약 83.3 m³/h');
    expect(mgm3(3.0, HF, VM.c20).toFixed(2)).toBe('2.50');
    expect(mgm3(3.0, HF, VM.c0).toFixed(2)).toBe('2.68');
    expect(((3.0 * VM.c20) / HF).toFixed(2)).toBe('3.61');
    expect(correct(quiz(L, 'SE19-q4'))).toBe('약 2.50 mg/m³');
    expect(why('SE19-q4', 2)).toContain('3.0 × 20.006 ÷ 24.055 ≈ 2.50 mg/m³');
    expect(correct(quiz(L, 'SE19-q5'))).toBe('약 1.73배');
  });

  it('GWP 판: CF4 100 kg → 663 vs 738 t (약 11 %) · q7: 50 kg → 331.5 → 369 t (+37.5)', () => {
    expect((100 * 6630) / 1000).toBe(663);
    expect((100 * 7380) / 1000).toBe(738);
    expect(Math.round((7380 / 6630 - 1) * 100)).toBe(11);
    expect((50 * 6630) / 1000).toBe(331.5);
    expect((50 * 7380) / 1000).toBe(369);
    expect(369 - 331.5).toBe(37.5);
    expect(correct(quiz(L, 'SE19-q7'))).toBe('331.5 t → 369 t CO2-eq (약 37.5 t 증가)');
    expect(card(L, '같은 장비, 다른 사이트').body).toContain('IPCC AR5 6,630, AR6 7,380 — 같은 CF4 100 kg 이 663 t 과 738 t CO2-eq 로 약 11 %');
    expect(JSON.stringify(load('L28'))).toContain('CF4 **7,380**');
  });
});
