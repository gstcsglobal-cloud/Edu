// FL20 분무 노즐·이젝터·벤추리 스크러버: 겉넓이 6V/d·분무 폭·√ΔP·노즐 유량 식·벤추리 압력 손실·D₃₂를 다시 계산해 본문·풀이·문항·«왜?»와 대조.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL20');
const mmAq = 9.80665;
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');

describe('FL20 숫자 검산', () => {
  it('겉넓이 6V/d: 1 L → 1 mm 6 m², 100 µm 60 m²', () => {
    expect(f(6 * 0.001 / 0.001, 0)).toBe('6');
    expect(f(6 * 0.001 / 0.0001, 0)).toBe('60');
    // 공 하나: πd² ÷ (πd³/6) = 6/d
    const d = 1e-4;
    expect((Math.PI * d * d) / (Math.PI * d ** 3 / 6)).toBeCloseTo(6 / d, 6);
    const c = text(card(L, '샤워기와 분무기'));
    for (const s of ['6 × 0.001 ÷ 0.001 = **6 m²**', '6 × 0.001 ÷ 0.0001 = **60 m²**']) expect(c).toContain(s);
  });

  it('분무 폭: 90°·300 mm → 600 mm, 60° → 346.4 mm', () => {
    expect(Math.round(2 * 300 * Math.tan(Math.PI / 4))).toBe(600);
    expect(f(Math.tan(Math.PI / 6), 4)).toBe('0.5774');
    expect(f(2 * 300 * 0.5774, 1)).toBe('346.4');
    const c = text(card(L, '분무 노즐의 모양'));
    for (const s of ['2 × 300 × tan 45° = **600 mm**', '2 × 300 × 0.5774 = **346.4 mm**']) expect(c).toContain(s);
  });

  it('√ΔP: 0.2 → 0.3 MPa → 12.2 L/min, √2 ≈ 1.41, 물 20 m/s 동압 200 kPa', () => {
    expect(f(Math.sqrt(1.5), 4)).toBe('1.2247');
    expect(f(10 * Math.sqrt(0.3 / 0.2), 1)).toBe('12.2');
    expect(f(Math.SQRT2, 2)).toBe('1.41');
    expect(0.5 * 1000 * 20 ** 2).toBe(200_000);
    expect(text(card(L, '노즐 유량은 차압의 제곱근'))).toContain('Q₂ = 10 × √(0.3 ÷ 0.2) = 10 × √1.5 = 10 × 1.2247 = **12.2 L/min**');
    expect(text(card(L, '이젝터 — 빠른 흐름'))).toContain('½ × 1,000 × 20² = **200,000 Pa = 200 kPa**');
  });

  it('현장 K: 10/√2 = 7.07, 8/√2 = 5.66 → 0.8배; 4개 중 1개 막힘 0.75배', () => {
    expect(f(10 / Math.SQRT2, 2)).toBe('7.07');
    expect(f(8 / Math.SQRT2, 2)).toBe('5.66');
    expect(8 / 10).toBe(0.8);
    expect(3 / 4).toBe(0.75);
    const c = text(card(L, '퀜치 노즐 차압은 같은데'));
    for (const s of ['K = 10 ÷ √2 = **7.07**', 'K = 8 ÷ √2 = **5.66**', '평소의 **0.8배**']) expect(c).toContain(s);
  });

  it('노즐 유량 식: 3 mm·0.7·0.2 MPa → 20 m/s, 7.069e-6 m², 5.94 L/min; 비중 1.2 → 0.913배', () => {
    const v = Math.sqrt(2 * 200_000 / 1000);
    expect(v).toBe(20);
    const A = Math.PI * 0.003 ** 2 / 4;
    expect(f(A * 1e6, 3)).toBe('7.069');
    const q = 0.7 * 7.069e-6 * 20;
    expect(f(q * 1e5, 3)).toBe('9.897');
    expect(f(q * 60_000, 2)).toBe('5.94');
    expect(f(Math.sqrt(1 / 1.2), 3)).toBe('0.913');
    const c = text(card(L, '노즐 유량 식'));
    for (const s of ['√(2 × 200,000 ÷ 1,000) = √400 = 20 m/s', 'A = π × 0.003² ÷ 4 = 7.069 × 10⁻⁶ m²', 'Q = 0.7 × 7.069 × 10⁻⁶ × 20 = 9.897 × 10⁻⁵ m³/s = **5.94 L/min**', '√(1 ÷ 1.2) = 0.913배']) expect(c).toContain(s);
  });

  it('풀이 ①: 12.5 L/min → 0.3125 MPa, 수동력 1.953배 = 1.25³', () => {
    expect(50 / 4).toBe(12.5);
    expect(0.2 * (12.5 / 10) ** 2).toBeCloseTo(0.3125, 12);
    expect(f((0.3125 / 0.2) * (50 / 40), 3)).toBe('1.953');
    expect(f(1.25 ** 3, 3)).toBe('1.953');
    const c = text(card(L, '풀이 ① — 퀜치 물을'));
    for (const s of ['0.2 × (12.5 ÷ 10)² = 0.2 × 1.5625 = 0.3125 MPa', '1.5625 × 1.25 = 1.953배', '1.25³ = 1.953']) expect(c).toContain(s);
  });

  it('풀이 ②: 0.007143 m², 95.4 mm, 4,900 Pa ≈ 500 mmH2O, 4.08 kW, 30 L/min', () => {
    const A = 0.5 / 70;
    expect(f(A, 6)).toBe('0.007143');
    expect(f(Math.sqrt(4 * A / Math.PI) * 1000, 1)).toBe('95.4');
    const dp = 1000 * 70 ** 2 * 0.001;
    expect(dp).toBeCloseTo(4900, 9);
    expect(Math.round(4900 / mmAq)).toBe(500);
    expect(0.5 * 4900).toBe(2450);
    expect(Math.round(2450 / 0.6)).toBe(4083);
    expect(f(2450 / 0.6 / 1000, 2)).toBe('4.08');
    const c = text(card(L, '풀이 ② — 벤추리'));
    for (const s of ['A = 0.5 ÷ 70 = 0.007143 m²', '= 0.0954 m ≈ 95.4 mm', 'ΔP ≈ 1,000 × 70² × 0.001 = 4,900 Pa = 4,900 ÷ 9.80665 ≈ 500 mmH2O', '2,450 ÷ 0.6 = 4,083 W ≈ 4.08 kW', '1.0 L/m³ × 30 m³/min = 30 L/min']) expect(c).toContain(s);
    expect(all).toContain('1,000배(4,900,000 Pa)');
  });

  it('D₃₂: 2.05e8 ÷ 2.9e6 = 70.7 µm, 개수 평균 51.5 µm, 큰 방울 부피 39 %', () => {
    const d3 = 1000 * 50 ** 3 + 10 * 200 ** 3;
    const d2 = 1000 * 50 ** 2 + 10 * 200 ** 2;
    expect(d3).toBe(2.05e8);
    expect(d2).toBe(2.9e6);
    expect(f(d3 / d2, 1)).toBe('70.7');
    expect(f(52_000 / 1010, 1)).toBe('51.5');
    expect((1000 * 50 + 10 * 200)).toBe(52_000);
    expect(Math.round(8e7 / 2.05e8 * 100)).toBe(39);
    expect(Math.round(10 / 1010 * 100)).toBe(1);
    const c = text(card(L, '자우터 평균 지름'));
    for (const s of ['1.25 × 10⁸ + 8 × 10⁷ = 2.05 × 10⁸', '2.5 × 10⁶ + 4 × 10⁵ = 2.9 × 10⁶', '**약 70.7 µm**', '52,000 ÷ 1,010 = 약 51.5 µm', '**약 39 %**']) expect(c).toContain(s);
  });

  it('문항 보기 산술(q2·q5·q6)', () => {
    expect(correct(quiz(L, 'FL20-q2'))).toBe(`${10 * Math.sqrt(0.8 / 0.2)} L/min`);
    expect(opt('FL20-q2', 0).text).toBe(`${10 * 0.8 / 0.2} L/min`);
    expect(opt('FL20-q2', 2).text).toBe(`${10 * (0.8 / 0.2) ** 2} L/min`);
    expect(f(0.2 * 1.5 ** 2, 2)).toBe('0.45');
    expect(correct(quiz(L, 'FL20-q5'))).toBe('0.45 MPa');
    expect(opt('FL20-q5', 0).text).toBe(`${f(0.2 * 1.5, 1)} MPa`);
    expect(opt('FL20-q5', 2).text).toBe(`약 ${f(0.2 * Math.sqrt(1.5), 3)} MPa`);
    expect(opt('FL20-q5', 3).text).toBe(`${f(0.2 * 1.5 ** 3, 3)} MPa`);
    const dp = 1000 * 60 ** 2 * 0.0015;
    expect(f(dp, 0)).toBe('5400');
    expect(correct(quiz(L, 'FL20-q6'))).toBe('5,400 Pa');
    expect(Math.round(5400 / mmAq)).toBe(551);
    expect(opt('FL20-q6', 0).text).toBe(`${f(1000 * 60 * 0.0015, 0)} Pa`);
    expect(opt('FL20-q6', 1).text).toBe(`${(dp / 2).toLocaleString('en-US', { maximumFractionDigits: 0 })} Pa`);
    expect(opt('FL20-q6', 3).text).toBe(`${(1000 * 60 ** 2 * 1.5).toLocaleString('en-US')} Pa`);
  });
});
