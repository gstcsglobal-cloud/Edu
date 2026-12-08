// MD05 인장 시험과 응력–변형률 곡선 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Card, Why } from '../../../schema';

const whyText = (ws: Why[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyText(w.more)]);
const full = (c: Card) => [text(c), ...whyText(c.whys)].join('\n');

const L = load('MD05');
const E = 200_000; // MPa
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

describe('MD05 숫자 검산', () => {
  it('풀이 ① 인장 시험 정리: 78.54 mm² · 275.0 · 440.5 MPa · 23.0 % · 64.0 % · 137.5 MPa', () => {
    const t = text(card(L, '풀이 ①'));
    const A0 = (Math.PI * 10 ** 2) / 4;
    const sy = 21600 / A0, su = 34600 / A0;
    expect(t).toContain(`A₀ = π × 10² ÷ 4 = ${n(A0, 2)} mm²`);
    expect(t).toContain(`0.2 % 내력 = 21,600 N ÷ ${n(A0, 2)} mm² = ${n(sy, 1)} MPa`);
    expect(t).toContain(`인장 강도 = 34,600 N ÷ ${n(A0, 2)} mm² = ${n(su, 1)} MPa`);
    expect(t).toContain(`연신율 = (61.5 − 50) ÷ 50 × 100 = ${n(((61.5 - 50) / 50) * 100, 1)} %`);
    const ra = (1 - (6.0 / 10) ** 2) * 100;
    expect(t).toContain(`(1 − (6.0 ÷ 10)²) × 100 = (1 − ${n((6 / 10) ** 2, 2)}) × 100 = ${n(ra, 1)} %`);
    expect(t).toContain(`허용 응력 = ${n(sy, 1)} ÷ 2 = ${n(sy / 2, 1)} MPa`);
    // 전문 카드: 끊어진 자리 진변형률 ln(1/0.36) = 1.02
    const tt = text(card(L, '진응력·진변형률'));
    expect(tt).toContain(`ln(1 ÷ 0.36) = **${n(Math.log(1 / 0.36), 2)}**`);
  });

  it('허용 응력 카드: 275 ÷ 2 = 137.5 MPa · 137.5 × 78.54 ≈ 10,800 N(10.8 kN)', () => {
    const t = text(card(L, '허용 응력 = 기준 강도'));
    const A0 = (Math.PI * 10 ** 2) / 4;
    expect(t).toContain('σ_a = 275 ÷ 2 = **137.5 MPa**');
    const F = 137.5 * A0;
    expect(Math.round(F / 100) * 100).toBe(10800);
    expect(t).toContain(`137.5 × ${n(A0, 2)} ≈ 10,800 N`);
    expect(t).toContain(`약 ${n(F / 1000, 1)} kN`);
  });

  it('풀이 ② 과토크 볼트: 700/200,000 = 0.0035 → 0.0025 → 0.125 mm(정상 0.043 mm의 약 3배)', () => {
    const t = text(card(L, '풀이 ②'));
    const el = 700 / E;
    const pl = 0.006 - el;
    expect(t).toContain(`700 ÷ 200,000 = ${el.toFixed(4)} (${n(el * 100, 2)} %)`);
    expect(t).toContain(`0.0060 − ${el.toFixed(4)} = ${pl.toFixed(4)} (${n(pl * 100, 2)} %)`);
    expect(t).toContain(`${pl.toFixed(4)} × 50 mm = ${(pl * 50).toFixed(3)} mm`);
    // MD04 풀이 ② 정상 체결 늘음 0.0431 mm 대비 약 3배
    const normal = ((10000 / 58.0) / E) * 50;
    expect(Math.round((pl * 50) / normal)).toBe(3);
    expect(t).toContain(`약 ${normal.toFixed(3)} mm`);
    expect(700).toBeGreaterThan(640); // 공칭 항복 640 MPa 초과
    expect(700).toBeLessThan(800); // 공칭 인장 강도 800 MPa 미만
  });

  it('진응력 예: 440 × 1.20 = 528 MPa · ln 1.20 = 0.182', () => {
    const t = text(card(L, '진응력·진변형률'));
    expect(t).toContain(`σ_t = 440 × 1.20 = **${440 * 1.2} MPa**`);
    expect(t).toContain(`ε_t = ln 1.20 = **${Math.log(1.2).toFixed(3)}**`);
  });

  it('문항 계산', () => {
    expect(correct(quiz(L, 'MD05-q2'))).toBe(`${240 / 3} MPa`);
    expect(quiz(L, 'MD05-q2').options.map((o) => o.text)).toEqual(['720 MPa', '80 MPa', '237 MPa', '0.0125 MPa']);
    expect(240 * 3).toBe(720);
    expect((3 / 240).toFixed(4)).toBe('0.0125');
    expect(correct(quiz(L, 'MD05-q4'))).toBe(`${((62 - 50) / 50) * 100} %`);
    expect(((12 / 62) * 100).toFixed(1)).toBe('19.4');
    expect(correct(quiz(L, 'MD05-q5'))).toBe(`${Math.round((1 - 0.7 ** 2) * 100)} %`);
    expect(Math.round(0.7 ** 2 * 100)).toBe(49);
    const q6 = quiz(L, 'MD05-q6');
    expect(correct(q6)).toBe(`${((0.006 - 300 / E) * 100).toFixed(2)} %`);
    expect(q6.options[q6.answer].why).toContain('300 ÷ 200,000 = 0.0015, 남는 몫 0.0060 − 0.0015 = 0.0045 = 0.45 %');
    expect(q6.options[1].text).toBe(`${((300 / E) * 100).toFixed(2)} %`);
    const q7 = quiz(L, 'MD05-q7');
    expect(correct(q7)).toBe(`${400 * 1.25} MPa`);
    expect(q7.options[0].text).toBe(`${400 / 1.25} MPa`);
    expect(q7.options[3].text).toBe(`${400 * 0.25} MPa`);
  });

  it('비유·왜? 글이 같은 상수를 쓴다(볼트 8.8 공칭 항복 640 MPa · 0.2 %)', () => {
    expect(full(card(L, '0.2 % 내력 — '))).toContain('640 MPa');
    expect(full(card(L, '0.2 % 내력 — '))).toContain('0.2 %(0.002)');
  });
});
