// FL09 부차 손실과 시스템 곡선: 본문·풀이·문항·«왜?» 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL09');
const g = 9.81;
const area = (d: number) => Math.PI * d * d / 4;
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i];
const f = (v: number, d: number) => v.toFixed(d);

describe('FL09 숫자 검산', () => {
  it('부차 손실 예: 글로브 K 10·2 m/s → 20,000 Pa·2.04 m, 볼 밸브 100 Pa, 200배', () => {
    expect(10 * 1000 * 2 ** 2 / 2).toBe(20000);
    expect(f(10 * 4 / (2 * g), 2)).toBe('2.04');
    expect(0.05 * 1000 * 2 ** 2 / 2).toBeCloseTo(100, 9);
    expect(10 / 0.05).toBeCloseTo(200, 9);
    const c = text(card(L, '부차 손실 식'));
    for (const s of ['ΔP = 10 × 1,000 × 2² ÷ 2 = **20,000 Pa = 20 kPa**', '10 × 4 ÷ 19.62 = 2.04 m', 'ΔP = 0.05 × 1,000 × 2² ÷ 2 = **100 Pa**']) expect(c).toContain(s);
    expect(all).toContain('**200배**');
  });

  it('시스템 곡선 예: 5 + 8×0.5² = 7, 5 + 8×1.5² = 23, 2.25배', () => {
    expect(5 + 8 * 0.5 ** 2).toBe(7);
    expect(5 + 8 * 1.5 ** 2).toBe(23);
    expect(1.5 ** 2).toBe(2.25);
    const c = text(card(L, '시스템 곡선 — 펌프가'));
    for (const s of ['5 + 8 × (0.5)² = **7 m**', '5 + 8 × (1.5)² = **23 m**', '2.25배']) expect(c).toContain(s);
  });

  it('데미스터 K 2배 → 같은 유량 150 → 300 Pa', () => {
    expect(150 * 2).toBe(300);
    expect(text(card(L, '데미스터가 막히면'))).toContain('150 Pa였는데 막힘으로 K가 2배가 되면, **같은 유량**에서는 300 Pa');
  });

  it('등가 길이: 10 × 0.05 ÷ 0.02 = 25 m', () => {
    expect(10 * 0.05 / 0.02).toBeCloseTo(25, 9);
    expect(text(card(L, '등가 길이와'))).toContain('L_e = 10 × 0.05 ÷ 0.02 = **25 m**');
  });

  it('급확대: 50→100 mm, 2 m/s → K 0.5625, 0.1147 m (두 길이 같다)', () => {
    const r = (50 / 100) ** 2;
    expect(r).toBe(0.25);
    expect((1 - r) ** 2).toBe(0.5625);
    expect(f(0.5625 * 4 / (2 * g), 4)).toBe('0.1147');
    expect(f((2 - 2 * r) ** 2 / (2 * g), 4)).toBe('0.1147');
    const c = text(card(L, '갑자기 넓어질 때'));
    for (const s of ['K = (1 − 0.25)² = 0.5625', 'h = 0.5625 × 2² ÷ 19.62 = **0.1147 m**', 'v₂ = 2 × 0.25 = 0.5 m/s → (2 − 0.5)² ÷ 19.62 = 0.1147 m ✔']) expect(c).toContain(s);
  });

  it('풀이 ①: v 1.5279, 속도 수두 0.1190, ΣK 4.9, 손실 2.01, H 10.01, k 0.2233, 4 L/s → 11.57, 부품 몫 29 %', () => {
    const A = area(0.05);
    expect(f(A, 7)).toBe('0.0019635');
    const v = 0.003 / A;
    expect(f(v, 4)).toBe('1.5279');
    const vh = 1.5279 ** 2 / (2 * g);
    expect(f(vh, 4)).toBe('0.1190');
    expect(0.02 * (30 / 0.05)).toBeCloseTo(12, 9);
    const sumK = 0.5 + 4 * 0.3 + 0.2 + 2.0 + 1.0;
    expect(sumK).toBeCloseTo(4.9, 9);
    expect(f(16.9 * 0.119, 2)).toBe('2.01');
    expect(f(16.9 * vh, 2)).toBe('2.01');
    expect(f(8 + 2.01, 2)).toBe('10.01');
    expect(f(2.01 / 9, 4)).toBe('0.2233');
    expect(f(8 + 0.2233 * 16, 2)).toBe('11.57');
    expect(Math.round(4.9 / 16.9 * 100)).toBe(29);
    const c = text(card(L, '풀이 ①'));
    for (const s of [
      'v = 0.003 ÷ 0.0019635 = 1.5279 m/s', '1.5279² ÷ 19.62 = 0.1190 m', 'f L/D = 0.02 × (30 ÷ 0.05) = 0.02 × 600 = 12',
      'ΣK = 0.5 + 4 × 0.3 + 0.2 + 2.0 + 1.0 = 4.9', '(12 + 4.9) × 0.1190 = 16.9 × 0.1190 = 2.01 m', 'H = 8 + 2.01 = 10.01 m',
      'k = 2.01 ÷ 3² = 0.2233 m/(L/s)²', 'H = 8 + 0.2233 × 16 = 11.57 m',
    ]) expect(c).toContain(s);
    expect(all).toContain('4.9 ÷ 16.9 ≈ 29 %');
  });

  it('풀이 ②: 교점 4.0 L/s·12 m → 막힘 후 3.46 L/s·14 m, 약 13 % 감소', () => {
    const q1 = Math.sqrt(12 / 0.75);
    expect(q1).toBe(4);
    expect(8 + 0.25 * 16).toBe(12);
    expect(20 - 0.5 * 16).toBe(12);
    const q2 = Math.sqrt(12 / 1.0);
    expect(f(q2, 2)).toBe('3.46');
    expect(20 - 0.5 * 12).toBe(14);
    expect(Math.round((1 - q2 / 4) * 100)).toBe(13);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['0.75Q² = 12 → Q² = 16 → Q = 4.0 L/s', 'H = 8 + 0.25 × 16 = 12 m', '1.0Q² = 12 → Q = √12 = 3.46 L/s', 'H = 20 − 0.5 × 12 = 14 m', '약 13 % 감소']) expect(c).toContain(s);
  });

  it('Kv: 10 × √0.25 = 5 m³/h, Kv ≈ 0.865 Cv (1/1.156)', () => {
    expect(10 * Math.sqrt(0.25)).toBe(5);
    expect(f(1 / 1.156, 3)).toBe('0.865');
    expect(text(card(L, '밸브 권한'))).toContain('Q = 10 × √0.25 = **5 m³/h**');
  });

  it('정규화: 330 × (10/8)² = 515.6 ≈ 516 Pa, 1.72배·72 %, 10 % 숫자 상승', () => {
    expect((10 / 8) ** 2).toBe(1.5625);
    expect(Math.round(330 * 1.5625)).toBe(516);
    expect(f(330 * 1.5625 / 300, 2)).toBe('1.72');
    expect(Math.round((330 / 300 - 1) * 100)).toBe(10);
    expect(text(card(L, '같은 유량»으로'))).toContain('330 × (10 ÷ 8)² = 330 × 1.5625 = **약 516 Pa** → 설계의 약 **1.72배**');
  });

  it('q2: 20 kPa · 오답 10 / 40 / 2.04', () => {
    expect(correct(quiz(L, 'FL09-q2'))).toBe(`${10 * 1000 * 4 / 2 / 1000} kPa`);
    expect(opt('FL09-q2', 0).text).toBe(`${10 * 1000 * 2 / 2 / 1000} kPa`);
    expect(opt('FL09-q2', 1).text).toBe(`${10 * 1000 * 4 / 1000} kPa`);
    expect(opt('FL09-q2', 3).text).toBe(`${f(10 * 4 / (2 * g), 2)} kPa`);
  });

  it('q5: L_e 10 m · 오답 1,000 / 100 / 0.004', () => {
    expect(correct(quiz(L, 'FL09-q5'))).toBe(`${Math.round(2.0 * 0.1 / 0.02)} m`);
    expect(Math.round(2.0 / (0.02 * 0.1))).toBe(1000);
    expect(Math.round(2.0 / 0.02)).toBe(100);
    expect(f(2.0 * 0.02 * 0.1, 3)).toBe('0.004');
    expect(opt('FL09-q5', 1).text).toBe('1,000 m');
  });

  it('q6: 0.258 · 오답 0.344 / 0.115 / 0.459', () => {
    const vh = 9 / (2 * g);
    expect(f(vh, 4)).toBe('0.4587');
    expect(correct(quiz(L, 'FL09-q6'))).toBe(`약 ${f(0.5625 * vh, 3)} m`);
    expect(f((3 - 0.75) ** 2 / (2 * g), 3)).toBe('0.258');
    expect(opt('FL09-q6', 0).text).toBe(`약 ${f(0.75 * vh, 3)} m`);
    expect(opt('FL09-q6', 2).text).toBe(`약 ${f(0.25 * vh, 3)} m`);
    expect(opt('FL09-q6', 3).text).toBe(`약 ${f(vh, 3)} m`);
  });

  it('q7: 6 + 4 × 2.25 = 15 · 오답 12 / 22.5 / 10', () => {
    expect(correct(quiz(L, 'FL09-q7'))).toBe(`${6 + 4 * (30 / 20) ** 2} m`);
    expect(opt('FL09-q7', 0).text).toBe(`${6 + 4 * 1.5} m`);
    expect(opt('FL09-q7', 1).text).toBe(`${(6 + 4) * 2.25} m`);
    expect(opt('FL09-q7', 2).text).toBe(`${6 + 4} m`);
  });

  it('q8: 300 × (1/0.8)² ≈ 469 Pa, 약 56 % · 오답 25 %', () => {
    expect(Math.round(300 / 0.8 ** 2)).toBe(469);
    expect(Math.round((1 / 0.8 ** 2 - 1) * 100)).toBe(56);
    expect(Math.round((1 / 0.8 - 1) * 100)).toBe(25);
    expect(correct(quiz(L, 'FL09-q8'))).toContain('300 × (1/0.8)² ≈ 469 Pa로 저항이 약 56 % 늘었다');
    expect(opt('FL09-q8', 1).why).toContain('1/0.8² = 1.5625');
  });
});
