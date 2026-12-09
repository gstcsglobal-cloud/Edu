// MT14 산성 가스 부식 — 응축수 pH(TH10 덕트 값)·농축 pH 를 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText } from './_mt';

const { L, has } = lessonText('MT14');
const pH = (h: number) => -Math.log10(h);
const VM = 22.414; // L/mol, 0 °C·1 atm
const COND = 0.0186; // L/min — TH10 현장 카드 응축수(0.646 kg/min × 0.0288)

describe('MT14 숫자 검산', () => {
  it('TH10 응축수 0.0186 kg/min 을 그대로 쓴다', () => {
    expect((0.5 * 1.292).toFixed(3)).toBe('0.646');
    expect((0.646 * 0.0288).toFixed(4)).toBe('0.0186');
  });

  it('pH 3·2 기본 · q3 정답 2', () => {
    expect(pH(0.001)).toBeCloseTo(3, 10);
    expect(pH(0.01)).toBeCloseTo(2, 10);
    has('0.001 mol/L → pH 3');
    has('0.01 mol/L → pH 2');
    const q = quiz(L, 'MT14-q3');
    expect(correct(q)).toBe('2');
    expect(pH(0.1)).toBeCloseTo(1, 10);
    expect(14 - 2).toBe(12);
  });

  it('풀이 ①: 22.31 mol/min → 2.231 × 10⁻⁵ → 1.20 × 10⁻³ mol/L → pH 2.92 · 함정 pH 1.57', () => {
    const n = 500 / VM;
    expect(n.toFixed(2)).toBe('22.31');
    const hcl = n * 1e-6;
    expect((hcl * 1e5).toFixed(3)).toBe('2.231');
    const c = hcl / COND;
    expect((c * 1e3).toFixed(2)).toBe('1.20');
    expect(pH(c).toFixed(2)).toBe('2.92');
    const bad = (500 * 1e-6) / COND;
    expect((bad * 1e2).toFixed(2)).toBe('2.69');
    expect(pH(bad).toFixed(2)).toBe('1.57');
    expect((bad / c).toFixed(1)).toBe('22.4');
    expect((COND * 1000 / 18.015).toFixed(2)).toBe('1.03'); // 18.6 g ≈ 1 mol
    const tx = text(card(L, '남은 HCl 1 ppm'));
    for (const s of ['500 ÷ 22.414 = 22.31 mol/min', '22.31 × 1 × 10⁻⁶ = 2.231 × 10⁻⁵ mol/min', '2.231 × 10⁻⁵ ÷ 0.0186 = 1.20 × 10⁻³ mol/L', 'pH = −log(1.20 × 10⁻³) = 2.92', '500 × 10⁻⁶ ÷ 0.0186 = 2.69 × 10⁻² mol/L → pH 1.57', '22.4배']) expect(tx).toContain(s);
  });

  it('풀이 ②: 20배 농축 2.0 × 10⁻² → pH 1.70 · log 20 = 1.30', () => {
    expect(pH(1.0e-3 * 20).toFixed(2)).toBe('1.70');
    expect(Math.log10(20).toFixed(2)).toBe('1.30');
    const tx = text(card(L, '젖었다 마르면'));
    for (const s of ['1.0 × 10⁻³ × 20 = 2.0 × 10⁻² mol/L', 'pH = −log(2.0 × 10⁻²) = 1.70', '3.00 − 1.30 = 1.70']) expect(tx).toContain(s);
  });

  it('q5: 25배 농축 → 5.0 × 10⁻³ → pH 2.30 · 오답 0.15 / 5.10 / 2.70', () => {
    expect(pH(2.0e-4).toFixed(2)).toBe('3.70');
    const h = 2.0e-4 * 25;
    expect((h * 1e3).toFixed(1)).toBe('5.0');
    expect(pH(h).toFixed(2)).toBe('2.30');
    expect(Math.log10(25).toFixed(2)).toBe('1.40');
    expect((3.7 / 25).toFixed(2)).toBe('0.15');
    expect((3.7 + Math.log10(25)).toFixed(2)).toBe('5.10');
    expect((3.7 - 1).toFixed(2)).toBe('2.70');
    const q = quiz(L, 'MT14-q5');
    expect(correct(q)).toBe('약 2.30');
    expect(q.options[1].why).toContain('2.0 × 10⁻⁴ × 25 = 5.0 × 10⁻³ → pH = 2.30');
  });

  it('pH 3 은 중성(pH 7)의 만 배 H⁺ · 전기음성도 3.98', () => {
    expect(10 ** (7 - 3)).toBe(10000);
    has('H⁺ 가 중성의 만 배');
    has('[[전기음성도]] 3.98');
  });
});
