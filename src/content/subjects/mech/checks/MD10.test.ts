// MD10 좌굴 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Card, Why } from '../../../schema';

const whyText = (ws: Why[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyText(w.more)]);
const full = (c: Card) => [text(c), ...whyText(c.whys)].join('\n');

const L = load('MD10');
const E = 200_000; // MPa, 강
const SY = 275; // MPa, 계산용 항복 강도
const PI2 = Math.PI ** 2;
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const I20 = (Math.PI * 20 ** 4) / 64, A20 = (Math.PI * 20 ** 2) / 4;
const euler = (I: number, KL: number) => (PI2 * E * I) / KL ** 2;
const johnson = (lam: number) => SY - (SY ** 2 / (4 * PI2 * E)) * lam ** 2;

describe('MD10 숫자 검산', () => {
  it('끝단 배수: K 2 → 1/4, K 0.5 → 4배, 고정–자유 대 고정–고정 16배, 평강 I 비 25', () => {
    expect(1 / 2 ** 2).toBe(0.25);
    expect(1 / 0.5 ** 2).toBe(4);
    expect((2 / 0.5) ** 2).toBe(16);
    expect((10 * 50 ** 3) / (50 * 10 ** 3)).toBe(25);
    expect(2 ** 4).toBe(16); // 지름 2배 → I 16배
  });

  it('경계 세장비 π√(E/σy) = 84.7 · 존슨 λc = 119.8', () => {
    const lam = Math.PI * Math.sqrt(E / SY);
    expect(text(card(L, '세장비 —'))).toContain(`π × √(200,000 ÷ 275) = **${n(lam, 1)}**`);
    const lc = Math.PI * Math.sqrt((2 * E) / SY);
    expect(text(card(L, '비탄성 좌굴'))).toContain(`π × √(2 × 200,000 ÷ 275) = **${n(lc, 1)}**`);
    expect(johnson(lc)).toBeCloseTo(SY / 2, 9); // 접속점 = σy/2
  });

  it('풀이 ① Ø20·1 m: I 7,854 · A 314.16 · 15,503 N · λ 200 · 49.3 MPa · 3,876 N', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`I = π × 20⁴ ÷ 64 = ${n(I20, 0)} mm⁴, A = π × 20² ÷ 4 = ${n(A20, 2)} mm²`);
    const P = euler(I20, 1000);
    expect(t).toContain(`P_cr = π² × 200,000 × 7,854 ÷ 1,000² = ${n(Math.round((PI2 * E * 7854) / 1e6), 0)} N (약 ${n(P / 1000, 1)} kN)`);
    expect(Math.round(P)).toBe(Math.round((PI2 * E * 7854) / 1e6));
    expect(t).toContain(`k = 20 ÷ 4 = 5 mm, λ = 1,000 ÷ 5 = ${1000 / 5}`);
    expect(Math.sqrt(I20 / A20)).toBeCloseTo(5, 9);
    expect(t).toContain(`σ_cr = π² × 200,000 ÷ 200² = ${n((PI2 * E) / 200 ** 2, 1)} MPa`);
    expect(P / A20).toBeCloseTo((PI2 * E) / 200 ** 2, 9);
    expect(t).toContain(`275 MPa의 약 ${Math.round((100 * (PI2 * E)) / 200 ** 2 / SY)} %에서 꺾인다`);
    expect(t).toContain(`P_cr = ${n(Math.round(P), 0)} ÷ 4 = ${n(Math.round(P / 4), 0)} N (약 ${n(P / 4000, 2)} kN)`);
  });

  it('풀이 ② λ 40: 1,233.7 MPa · 86,394 N · 387.6 kN', () => {
    const t = text(card(L, '풀이 ②'));
    expect(t).toContain(`λ = 200 ÷ 5 = ${200 / 5}`);
    const s = (PI2 * E) / 40 ** 2;
    expect(t).toContain(`σ_cr = π² × 200,000 ÷ 40² = ${n(s, 1)} MPa`);
    expect(t).toContain(`P = 275 × 314.16 = ${n(Math.round(SY * 314.16), 0)} N (약 ${n((SY * A20) / 1000, 1)} kN)`);
    expect(t).toContain(`${n(s, 1)} × 314.16 ≈ ${n((s * 314.16) / 1000, 1)} kN`);
    expect((s * A20) / (SY * A20)).toBeGreaterThan(4); // «4배 넘게»
  });

  it('존슨 λ 100: 오일러 197.4 · 존슨 179.2 MPa', () => {
    const t = text(card(L, '비탄성 좌굴'));
    expect(t).toContain(`π² × 200,000 ÷ 100² = ${n((PI2 * E) / 1e4, 1)} MPa`);
    expect(t).toContain(`275 − (275² ÷ (4π² × 200,000)) × 100² = **${n(johnson(100), 1)} MPa**`);
  });

  it('외압 좌굴 PVC: 7.1 kPa · 두께 절반 1/8 → 0.89 kPa', () => {
    const t = text(card(L, '외압 좌굴 —'));
    const p = ((2 * 3000) / (1 - 0.4 ** 2)) * (3 / 300) ** 3;
    expect(t).toContain(`p_cr = 2 × 3,000 ÷ (1 − 0.4²) × (3 ÷ 300)³ = ${p.toFixed(5)} MPa = **${n(p * 1000, 1)} kPa**`);
    expect(t).toContain(`약 ${n((p * 1000) / 8, 2)} kPa`);
    const p2 = ((2 * 3000) / (1 - 0.4 ** 2)) * (1.5 / 300) ** 3;
    expect(p2).toBeCloseTo(p / 8, 12);
    // 1 kPa × 1 m² = 1,000 N
    expect(full(card(L, '플라스틱 덕트가 찌그러졌다'))).toContain('1 m² 면적에 1,000 N');
    expect(1 / (1 - 0.3 ** 2)).toBeCloseTo(1.1, 1);
  });

  it('원형 봉 k = d/4 (I/A = d²/16)', () => {
    const d = 37;
    expect(((Math.PI * d ** 4) / 64) / ((Math.PI * d ** 2) / 4)).toBeCloseTo(d ** 2 / 16, 9);
    expect(full(card(L, '세장비 —'))).toContain('지름 20 mm 봉이면 k = 5 mm');
  });

  it('문항 계산', () => {
    const P = (PI2 * E * 7854) / 1e6;
    const q5 = quiz(L, 'MD10-q5');
    expect(correct(q5)).toBe(`약 ${n(P / 4000, 2)} kN`);
    expect(q5.options[q5.answer].why).toContain(`π² × 200,000 × 7,854 ÷ (2 × 1,000)² = ${n(Math.round(P / 4), 0)} N`);
    const t5 = q5.options.map((o) => o.text);
    expect(t5).toContain(`약 ${n(P / 1000, 1)} kN`);
    expect(t5).toContain(`약 ${n(P / 2000, 2)} kN`);
    expect(t5).toContain(`약 ${n((P * 4) / 1000, 1)} kN`);
    const q6 = quiz(L, 'MD10-q6');
    expect(correct(q6)).toBe(`${2000 / (40 / 4)}`);
    expect(q6.options.map((o) => o.text)).toEqual(['50', '100', '200', '400']);
    expect([2000 / 40, 2000 / 20, (2 * 2000) / 10]).toEqual([50, 100, 400]);
    expect(quiz(L, 'MD10-q7').question).toContain(`${n((PI2 * E) / 40 ** 2, 1)} MPa`);
    expect(correct(quiz(L, 'MD10-q1'))).toBe('4분의 1이 된다');
  });
});
