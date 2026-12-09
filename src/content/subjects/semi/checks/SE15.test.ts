// SE15 숫자 검산 — 함수율–부피 V₂/V₁ = (100 − w₁)/(100 − w₂), 표면 부하율 Q/A, CaF2 10.27 kg/일의 슬러지·케이크
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE15');
const ratio = (w1: number, w2: number) => (100 - w1) / (100 - w2);
const why = (id: string, i: number) => quiz(L, id).options[i].why;

describe('SE15 슬러지·탈수', () => {
  it('공식: 98 → 80 % = 2 ÷ 20 = 1/10 · 98 → 60 % = 2 ÷ 40 = 1/20 · 98 의 18 % ≈ 17.6', () => {
    expect(ratio(98, 80)).toBeCloseTo(0.1, 12);
    expect(ratio(98, 60)).toBeCloseTo(0.05, 12);
    expect((98 * 0.18).toFixed(1)).toBe('17.6');
    const b = card(L, '고체 몫»의 비').body;
    expect(b).toContain('(100 − 98) ÷ (100 − 80) = 2 ÷ 20 = **1/10**');
    expect(b).toContain('98 % → 60 %: 2 ÷ 40 = **1/20**');
    expect(card(L, '고체 몫»의 비').formula).toBe('V₂ ÷ V₁ = (100 − w₁) ÷ (100 − w₂)');
    expect(JSON.stringify(card(L, '고체 몫»의 비').whys)).toContain('98 의 18 %(약 17.6)');
  });

  it('풀이 ①: 10 m³ 98 % → 80 % 1.0 m³(물 9.0) · → 60 % 0.5 m³(물 9.5) · 고체 0.2 t 확인', () => {
    expect(10 * ratio(98, 80)).toBeCloseTo(1.0, 12);
    expect(10 * ratio(98, 60)).toBeCloseTo(0.5, 12);
    expect(10 * 0.02).toBeCloseTo(0.2, 12);
    expect(1.0 * 0.2).toBeCloseTo(0.2, 12);
    expect(0.5 * 0.4).toBeCloseTo(0.2, 12);
    const t = text(card(L, '풀이 ①'));
    for (const s of ['10 × 2 ÷ 20 = 1.0 m³ → 빠진 물 10 − 1.0 = 9.0 m³', '10 × 2 ÷ 40 = 0.5 m³ → 빠진 물 10 − 0.5 = 9.5 m³', '1.0 t 중 고체 20 % = 0.2 t ✓', '0.5 t 중 고체 40 % = 0.2 t ✓'])
      expect(t).toContain(s);
  });

  it('풀이 ②: CaF2 10.27 kg/일(SE14) → 슬러지 513.5 kg → 케이크 25.7 kg → 30일 771 kg', () => {
    expect(JSON.stringify(load('SE14'))).toContain('CaF2 = 5.0 × 78.074 ÷ 37.996 ≈ 10.27 kg/일');
    expect((10.27 / 0.02).toFixed(1)).toBe('513.5');
    expect((10.27 / 0.4).toFixed(1)).toBe('25.7');
    expect((513.5 / 25.7).toFixed(0)).toBe('20');
    expect(ratio(98, 60)).toBeCloseTo(1 / 20, 12);
    expect((25.7 * 30).toFixed(0)).toBe('771');
    const t = text(card(L, '풀이 ②'));
    for (const s of ['10.27 ÷ 0.02 = 513.5 kg/일', '10.27 ÷ 0.40 ≈ 25.7 kg/일', '513.5 ÷ 25.7 ≈ 20 = (100 − 60) ÷ (100 − 98)', '25.7 × 30 ≈ 771 kg (약 0.77 t)'])
      expect(t).toContain(s);
  });

  it('표면 부하율: 120 ÷ 10 = 12 m/일 = 0.5 m/h · 0.2 ÷ 0.5 = 0.4 · q5 240 ÷ 20 = 12 (오답 4,800 · 0.083)', () => {
    expect(120 / 10).toBe(12);
    expect(12 / 24).toBe(0.5);
    expect(0.2 / 0.5).toBeCloseTo(0.4, 12);
    const b = card(L, '표면 부하율').body;
    expect(b).toContain('120 ÷ 10 = 12 m/일 = 0.5 m/h');
    expect(b).toContain('0.2 ÷ 0.5 = 0.4, 약 40 %');
    expect(240 / 20).toBe(12);
    expect(240 * 20).toBe(4800);
    expect((20 / 240).toFixed(3)).toBe('0.083');
    expect(correct(quiz(L, 'SE15-q5'))).toBe('12 m/일');
    expect(why('SE15-q5', 0)).toContain('240 ÷ 20 = 12');
  });

  it('q2: 99 → 90 % = 1/10 (오답 90 ÷ 99 ≈ 0.91) · q4: 20 m³ 98 → 75 % = 1.6 m³ (오답 15.3 · 0.53)', () => {
    expect(ratio(99, 90)).toBeCloseTo(0.1, 12);
    expect((90 / 99).toFixed(2)).toBe('0.91');
    expect(correct(quiz(L, 'SE15-q2'))).toBe('1/10');
    expect(20 * ratio(98, 75)).toBeCloseTo(1.6, 12);
    expect(((20 * 75) / 98).toFixed(1)).toBe('15.3');
    expect(((20 * 2) / 75).toFixed(2)).toBe('0.53');
    expect(correct(quiz(L, 'SE15-q4'))).toBe('약 1.6 m³');
    expect(why('SE15-q4', 2)).toContain('20 × (100 − 98) ÷ (100 − 75) = 20 × 2 ÷ 25 = 1.6 m³');
  });

  it('하젠: 머무는 시간 AH/Q 동안 H 를 떨어질 속도 = Q/A (H 가 지워진다)', () => {
    const Q = 120, A = 10;
    for (const H of [2, 3, 5]) expect(H / ((A * H) / Q)).toBeCloseTo(Q / A, 12);
    expect(JSON.stringify(card(L, '표면 부하율').whys)).toContain('H ÷ (A × H ÷ Q) = Q ÷ A');
  });

  it('탄산염 거품 반응 원자 보존: CaCO3 + 2 H⁺ → Ca²⁺ + H2O + CO2 · 포화 압력 3.170 kPa 는 TH09 값', () => {
    type F = Record<string, number>;
    const sum = (xs: [number, F][]) => xs.reduce((a, [k, f]) => { for (const e in f) a[e] = (a[e] ?? 0) + k * f[e]; return a; }, {} as F);
    expect(sum([[1, { Ca: 1, C: 1, O: 3 }], [2, { H: 1 }]])).toEqual(sum([[1, { Ca: 1 }], [1, { H: 2, O: 1 }], [1, { C: 1, O: 2 }]]));
    expect(JSON.stringify(card(L, '성분이 원인을 말한다').whys)).toContain('CaCO3 + 2 H⁺ → Ca²⁺ + H2O + CO2');
    expect(JSON.stringify(card(L, '순환 탱크 바닥 슬러지').whys)).toContain('25 °C 3.170 kPa');
    const th = JSON.stringify(load('TH09')) + JSON.stringify(load('TH11'));
    expect(th.includes('3.170') || th.includes('3.17 kPa')).toBe(true);
  });
});
