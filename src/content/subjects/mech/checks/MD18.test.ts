// MD18 베어링 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD18');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const bore = (code: number) => (code >= 4 ? code * 5 : [10, 12, 15, 17][code]);
const L10h = (C: number, P: number, rpm: number, p = 3) => ((C / P) ** p * 1e6) / (60 * rpm);

describe('MD18 숫자 검산', () => {
  it('호칭 번호: 05 → 25 mm, 00–03', () => {
    const t = text(card(L, '호칭 번호 읽기'));
    expect(t).toContain(`05 × 5 = **${bore(5)} mm**`);
    expect(t).toContain(`00 = ${bore(0)} mm, 01 = ${bore(1)} mm, 02 = ${bore(2)} mm, 03 = ${bore(3)} mm`);
  });

  it('하중 2배 → 1/8', () => {
    expect(text(card(L, '수명 식'))).toContain(`(1/2)³ = **1/${1 / 0.5 ** 3}**`);
  });

  it('동등가 하중 3,180 N', () => {
    expect(text(card(L, '동등가 하중'))).toContain(`P = 0.56 × 3,000 + 1.5 × 1,000 = **${n(0.56 * 3000 + 1.5 * 1000, 0)} N**`);
  });

  it('풀이 ①: 10⁹ 회전 · 9,259 h · 1,157 h · 롤러 2,154', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`(10)³ = ${n(10 ** 3, 0)}`);
    expect(t).toContain(`L₁₀h = 10⁹ ÷ (60 × 1,800) = ${n(L10h(14, 1.4, 1800), 0)} h (연속 운전이면 약 ${n(L10h(14, 1.4, 1800) / 8760, 2)}년)`);
    expect(t).toContain(`(5)³ = ${5 ** 3} → L₁₀h = 125 × 10⁶ ÷ (60 × 1,800) = ${n(L10h(14, 2.8, 1800), 0)} h`);
    expect(t).toContain(`9,259 ÷ 8 ≈ ${n(L10h(14, 1.4, 1800) / 8, 0)} h`);
    expect(t).toContain(`(10)^(10/3) = ${n(10 ** (10 / 3), 0)}`);
  });

  it('풀이 ②: 6308 40 mm · Δd 0.0384 mm', () => {
    const t = text(card(L, '풀이 ②'));
    expect(t).toContain(`08 × 5 = ${bore(8)} mm`);
    const dd = 12e-6 * 40 * 80;
    expect(t).toContain(`12 × 10⁻⁶ × 40 × 80 = ${n(dd, 4)} mm ≈ ${n(dd * 1000, 0)} µm`);
    expect(dd).toBeGreaterThan(0.02);
  });

  it('베어링 하중 10 % ↓ → 1.37배', () => {
    expect(text(card(L, '계산 수명보다 일찍'))).toContain(`베어링 하중을 10 % 줄이면 수명은 1 ÷ 0.9³ ≈ ${n(1 / 0.9 ** 3, 2)}배`);
  });

  it('문항 계산', () => {
    const q1 = quiz(L, 'MD18-q1');
    expect(correct(q1)).toBe(`${bore(8)} mm`);
    const q4 = quiz(L, 'MD18-q4');
    expect(correct(q4)).toBe(`약 ${n(L10h(20, 4, 1500), 0)} h`);
    expect(q4.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n(L10h(20, 4, 1500, 10 / 3), 0)} h`, `약 ${n((5 * 1e6) / (60 * 1500), 0)} h`, `약 ${n((125 * 1e6) / 1500, 0)} h`]));
    const q5 = quiz(L, 'MD18-q5');
    expect(correct(q5)).toBe(`약 ${Math.round(100 / 1.5 ** 3)} %`);
    expect(q5.options[q5.answer].why).toContain(`1 ÷ ${n(1.5 ** 3, 3)} ≈ ${n(1 / 1.5 ** 3, 3)}`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${Math.round(100 / 1.5)} %`, `약 ${Math.round(100 / 1.5 ** 2)} %`, `약 ${Math.round(100 / 1.5 ** (10 / 3))} %`]));
  });
});
