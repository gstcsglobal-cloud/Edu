// MD15 나사와 볼트 체결 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD15');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const As = 58.0; // M10 유효 단면적 mm² (MD04, ISO 898-1)
const T = (K: number, d: number, F: number) => K * d * F;
const F = (Tq: number, K: number, d: number) => Tq / (K * d);

describe('MD15 숫자 검산', () => {
  it('강도 구분: 8.8 → 800·640, 10.9 → 1,000·900, 12.9 → 1,200·1,080', () => {
    const t = text(card(L, '나사 표기와 강도 구분'));
    expect(t).toContain(`항복 800 × 0.8 = **${800 * 0.8} MPa**`);
    expect(t).toContain(`10.9 → ${n(10 * 100, 0)} MPa · ${n(1000 * 0.9, 0)} MPa, 12.9 → ${n(12 * 100, 0)} MPa · ${n(1200 * 0.9, 0)} MPa`);
  });

  it('T = K·d·F: M10·20 kN·0.2 → 40 N·m, 344.8 MPa(54 %)', () => {
    const t = text(card(L, '토크–축력 식'));
    expect(t).toContain(`T = 0.2 × 0.010 × 20,000 = **${n(T(0.2, 0.01, 20000), 0)} N·m**`);
    expect(t).toContain(`20,000 ÷ 58.0 = **${n(20000 / As, 1)} MPa**`);
    expect(t).toContain(`약 ${Math.round((100 * 20000) / As / 640)} %`);
    const w = card(L, '토크–축력 식').whys![0].a;
    expect(w).toContain(`0.2 × 10(mm) × 20,000 = ${n(0.2 * 10 * 20000, 0)}`);
  });

  it('토크 마찰 분배 50 + 40 + 10 = 100 %, 마찰 약 90 %', () => {
    const t = text(card(L, '토크는 대부분 마찰'));
    expect(50 + 40 + 10).toBe(100);
    expect(t).toContain(`**약 ${50 + 40} %가 마찰**`);
  });

  it('풀이 ①: 건조 20 kN·344.8 MPa → 윤활 40 kN·689.7 MPa > 640', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`F = 40 ÷ (0.2 × 0.010) = ${n(F(40, 0.2, 0.01), 0)} N → σ = 20,000 ÷ 58.0 = ${n(20000 / As, 1)} MPa`);
    expect(t).toContain(`F = 40 ÷ (0.10 × 0.010) = ${n(F(40, 0.1, 0.01), 0)} N`);
    expect(t).toContain(`σ = 40,000 ÷ 58.0 = ${n(40000 / As, 1)} MPa`);
    expect(40000 / As).toBeGreaterThan(640);
  });

  it('풀이 ②: C 0.25 · 22 · 14 · 26.7 kN · σa 17.2 / 69.0 MPa', () => {
    const t = text(card(L, '풀이 ②'));
    const kb = 232, km = 3 * kb, C = kb / (kb + km);
    expect(t).toContain(`k_m = 3 × 232 = ${km} kN/mm → C = 232 ÷ (232 + 696) = ${C}`);
    expect(t).toContain(`20 + 0.25 × 8 = ${20 + C * 8} kN`);
    expect(t).toContain(`20 − 0.75 × 8 = ${20 - (1 - C) * 8} kN`);
    expect(t).toContain(`P_sep = 20 ÷ (1 − 0.25) = ${n(20 / (1 - C), 1)} kN`);
    expect(t).toContain(`0.25 × 8 = ${C * 8} kN → 진폭 ${(C * 8) / 2} kN → σ_a = 1,000 ÷ 58.0 = ${n(1000 / As, 1)} MPa`);
    expect(t).toContain(`진폭 ${8 / 2} kN → σ_a = 4,000 ÷ 58.0 = ${n(4000 / As, 1)} MPa (${(8 / 2) / ((C * 8) / 2)}배)`);
  });

  it('문항 계산', () => {
    const q3 = quiz(L, 'MD15-q3');
    expect(correct(q3)).toBe(`${n(T(0.2, 0.012, 30000), 0)} N·m`);
    expect(q3.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `${n(T(0.2, 12, 30000), 0)} N·m`, `${n(0.012 * 30000, 0)} N·m`, `${n(T(0.2, 0.012, 3000), 1)} N·m`]));
    const q5 = quiz(L, 'MD15-q5');
    expect(correct(q5)).toBe(`${n(F(40, 0.15, 0.01) / 1000, 1)} kN`);
    expect(q5.options[q5.answer].why).toContain(`F = 40 ÷ (0.15 × 0.010) = ${n(Math.round(F(40, 0.15, 0.01)), 0)} N`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `${n(F(40, 0.2, 0.01) / 1000, 1)} kN`, `${n((20 * 0.15) / 0.2, 1)} kN`, `${n(F(40, 0.15, 0.1) / 1000, 2)} kN`]));
    const q6 = quiz(L, 'MD15-q6');
    expect(correct(q6)).toBe(`${25 + 0.2 * 10} kN`);
    expect(q6.options[q6.answer].why).toContain(`25 − 0.8 × 10 = ${25 - 0.8 * 10} kN`);
    expect(q6.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${25 + 10} kN`, '25 kN', `${25 + 0.8 * 10} kN`]));
  });
});
