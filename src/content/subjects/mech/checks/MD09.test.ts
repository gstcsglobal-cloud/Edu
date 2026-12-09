// MD09 보의 처짐 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Card, Why } from '../../../schema';

const whyText = (ws: Why[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyText(w.more)]);
const full = (c: Card) => [text(c), ...whyText(c.whys)].join('\n');

const L = load('MD09');
const E = 200_000; // MPa, 강
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const cant = (P: number, l: number, I: number) => (P * l ** 3) / (3 * E * I);
const simpP = (P: number, l: number, I: number) => (P * l ** 3) / (48 * E * I);
const simpW = (w: number, l: number, I: number) => (5 * w * l ** 4) / (384 * E * I);
const Iup = (10 * 50 ** 3) / 12, Iflat = (50 * 10 ** 3) / 12;

describe('MD09 숫자 검산', () => {
  it('배수: L 2배 → 8배(집중)·16배(등분포), 외팔/단순 48 ÷ 3 = 16', () => {
    expect(2 ** 3).toBe(8);
    expect(2 ** 4).toBe(16);
    expect(48 / 3).toBe(16);
    expect(text(card(L, '외워 둘 네 가지 최대 처짐'))).toContain('**16배** 처짐(48 ÷ 3 = 16)');
    // 반쪽 외팔보 = 단순보: (P/2)(L/2)³/(3EI) = PL³/(48EI)
    expect(0.5 * 0.5 ** 3 / 3).toBeCloseTo(1 / 48, 12);
    expect(full(card(L, '책상 끝에 내민 자'))).toContain('2 × 2 × 2 = 8');
  });

  it('평강 50 × 10 단순보 1 m·1 kN: 세우면 1.00 mm, 눕히면 25.0 mm, I 비 25', () => {
    const c = card(L, '평강을 눕히면');
    const t = text(c);
    expect(t).toContain(`I = 10 × 50³ ÷ 12 = ${n(Iup, 1)} mm⁴`);
    expect(t).toContain(`δ = 1,000 × 1,000³ ÷ (48 × 200,000 × ${n(Iup, 1)}) = **${n(simpP(1000, 1000, Iup), 2)} mm**`);
    expect(t).toContain(`I = 50 × 10³ ÷ 12 = ${n(Iflat, 1)} mm⁴`);
    expect(t).toContain(`δ = 1,000 × 1,000³ ÷ (48 × 200,000 × ${n(Iflat, 1)}) = **${n(simpP(1000, 1000, Iflat), 1)} mm**`);
    expect(Iup / Iflat).toBeCloseTo(25, 9);
    expect(full(c)).toContain(`(10 × 50³) ÷ (50 × 10³) = 5² = **25**`);
    expect(125 / 5).toBe(25);
  });

  it('PVC 약 67분의 1 (200 ÷ 3), 알루미늄 2.86배 (200 ÷ 70)', () => {
    expect(Math.round(200 / 3)).toBe(67);
    expect(text(card(L, '플라스틱 배관이 여름에'))).toContain('약 67분의 1');
    expect(text(card(L, '강도보다 처짐이 먼저'))).toContain(`200 ÷ 70 = ${n(200 / 70, 2)}배`);
  });

  it('풀이 ① 외팔 브래킷: 0.351 · 1.055 mm · 처짐각 0.00105 rad(약 0.06°)', () => {
    const t = text(card(L, '풀이 ①'));
    const up = cant(2000, 500, 1_187_000), flat = cant(2000, 500, 395_000);
    expect(t).toContain(`2,000 × 500³ ÷ (3 × 200,000 × 1,187,000) = ${n(up, 3)} mm`);
    expect(t).toContain(`2,000 × 500³ ÷ (3 × 200,000 × 395,000) = ${n(flat, 3)} mm`);
    expect(Math.round(flat / up)).toBe(3);
    const th = (2000 * 500 ** 2) / (2 * E * 1_187_000);
    expect(t).toContain(`2,000 × 500² ÷ (2 × 200,000 × 1,187,000) = ${th.toFixed(5)} rad (약 ${((th * 180) / Math.PI).toFixed(2)}°)`);
  });

  it('풀이 ② 중첩: 0.439 + 0.702 = 1.141 mm < 2 mm', () => {
    const t = text(card(L, '풀이 ②'));
    const dw = simpW(0.5, 2000, 1_187_000), dp = simpP(1000, 2000, 1_187_000);
    expect(t).toContain(`5 × 0.5 × 2,000⁴ ÷ (384 × 200,000 × 1,187,000) = ${n(dw, 3)} mm`);
    expect(t).toContain(`1,000 × 2,000³ ÷ (48 × 200,000 × 1,187,000) = ${n(dp, 3)} mm`);
    expect(t).toContain(`δ = ${n(dw, 3)} + ${n(dp, 3)} = ${n(dw + dp, 3)} mm`);
    expect(n(+n(dw, 3) + +n(dp, 3), 3)).toBe(n(dw + dp, 3)); // 반올림한 값끼리 더해도 같다
    expect(t).toContain(`2,000 ÷ 1,000 = ${2000 / 1000} mm`);
    expect(dw + dp).toBeLessThan(2);
  });

  it('양단 고정 192 = 48 × 4, 높이 2배 → 1/8', () => {
    expect(192 / 48).toBe(4);
    expect(text(card(L, '부정정 보'))).toContain('PL³ ÷ (192EI) — 단순보(48)의 **4분의 1**');
    expect(1 / 2 ** 3).toBe(0.125);
  });

  it('문항 계산', () => {
    const I = 104_166.7;
    const q3 = quiz(L, 'MD09-q3');
    expect(correct(q3)).toBe(`${n(cant(100, 1000, I), 1)} mm`);
    const t3 = q3.options.map((o) => o.text);
    expect(t3).toContain(`${n(simpP(100, 1000, I), 1)} mm`);
    expect(t3).toContain(`${n((100 * 1000 ** 3) / (8 * E * I), 1)} mm`);
    expect(t3).toContain(`${n((100 * 1000 ** 3) / (E * I), 1)} mm`);
    const q5 = quiz(L, 'MD09-q5');
    expect(correct(q5)).toBe(`${n(simpW(1, 1000, I), 3)} mm`);
    const t5 = q5.options.map((o) => o.text);
    expect(t5).toContain(`${n((1 * 1000 ** 4) / (384 * E * I), 3)} mm`);
    expect(t5).toContain(`${n(simpP(1000, 1000, I), 1)} mm`);
    expect(t5).toContain(`${n((1 * 1000 ** 4) / (8 * E * I), 1)} mm`);
    expect(correct(quiz(L, 'MD09-q7'))).toBe(`약 ${n(200 / 70, 2)}배`);
    expect(quiz(L, 'MD09-q7').options.map((o) => o.text)).toContain(`약 ${n(70 / 200, 2)}배`);
    expect(quiz(L, 'MD09-q7').options.map((o) => o.text)).toContain(`약 ${n((200 / 70) ** 2, 1)}배`);
    expect(correct(quiz(L, 'MD09-q1'))).toBe('8배');
    expect(correct(quiz(L, 'MD09-q4'))).toBe('16배');
  });
});
