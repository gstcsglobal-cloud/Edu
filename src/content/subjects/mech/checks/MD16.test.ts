// MD16 키·핀·커플링·축 정렬 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD16');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const sg = (v: number, d: number) => (v < 0 ? '−' : '+') + n(Math.abs(v), d); // 본문은 유니코드 빼기 기호
const keyF = (T: number, dm: number) => (2 * T) / dm; // N
// 모터 축 높이(커플링 자리 y0, 기울기 s, 커플링에서 거리 x)
const y = (y0: number, s: number, x: number) => y0 + s * x;
const growth = (alpha: number, H: number, dT: number) => alpha * H * dT;

describe('MD16 숫자 검산', () => {
  it('림 TIR 0.40 → 평행 0.20 mm', () => {
    expect(text(card(L, '정렬 어긋남 두 가지'))).toContain(`TIR 0.40 mm → ${n(0.4 / 2, 2)} mm`);
    expect(card(L, '정렬 어긋남 두 가지').whys![0].a).toContain(`0.20 + 0.20 = ${n(0.2 + 0.2, 2)} mm`);
  });

  it('풀이 ①: F 10,000 N · τ 20.83 · σc 62.5 · 길이 20.8 / 25.0 mm', () => {
    const t = text(card(L, '풀이 ①'));
    const F = keyF(200, 0.04);
    expect(t).toContain(`F = 2T ÷ d = 2 × 200 ÷ 0.040 = ${n(F, 0)} N`);
    expect(t).toContain(`τ = 10,000 ÷ (12 × 40) = ${n(F / (12 * 40), 2)} MPa`);
    expect(t).toContain(`σ_c = 10,000 ÷ (4 × 40) = ${n(F / ((8 / 2) * 40), 1)} MPa`);
    expect(t).toContain(`L = 10,000 ÷ (12 × 40) = ${n(F / (12 * 40), 1)} mm (허용 40 MPa)`);
    expect(t).toContain(`L = 10,000 ÷ (4 × 100) = ${n(F / (4 * 100), 1)} mm (허용 100 MPa)`);
    expect(F / (4 * 100)).toBeGreaterThan(F / (12 * 40)); // 면압이 지배
  });

  it('풀이 ②: 평행 −0.20 · 기울기 0.0005 · 앞발 −0.10 · 뒷발 +0.05', () => {
    const t = text(card(L, '풀이 ②'));
    const s = 0.1 / 200;
    expect(t).toContain(`0.40 ÷ 2 = ${n(0.4 / 2, 2)} mm`);
    expect(t).toContain(`0.10 ÷ 200 = ${s} (= ${n(s * 100, 2)} mm/100 mm)`);
    expect(t).toContain(`−0.20 + 0.0005 × 200 = ${sg(y(-0.2, s, 200), 2).replace('+', '')} mm`);
    expect(t).toContain(`−0.20 + 0.0005 × 500 = ${sg(y(-0.2, s, 500), 2)} mm`);
  });

  it('열 성장: 0.12 · 0.06 · 차이 0.06 mm', () => {
    const t = text(card(L, '열 성장'));
    const p = growth(12e-6, 250, 40), m = growth(12e-6, 250, 20);
    expect(t).toContain(`12 × 10⁻⁶ × 250 × 40 = **${n(p, 2)} mm**`);
    expect(t).toContain(`12 × 10⁻⁶ × 250 × 20 = **${n(m, 2)} mm**`);
    expect(t).toContain(`차이 ${n(p - m, 2)} mm`);
  });

  it('문항 계산', () => {
    const q4 = quiz(L, 'MD16-q4');
    const F4 = keyF(50, 0.025);
    expect(correct(q4)).toBe(`${n(F4 / (8 * 30), 1)} MPa`);
    expect(q4.options[q4.answer].why).toContain(`F = 2 × 50 ÷ 0.025 = ${n(F4, 0)} N`);
    expect(q4.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `${n(50 / 0.025 / (8 * 30), 2)} MPa`, `${n((2 * 50) / 0.0125 / (8 * 30), 1)} MPa`, `${n(F4 / ((7 / 2) * 30), 1)} MPa`]));
    const q5 = quiz(L, 'MD16-q5');
    expect(correct(q5)).toBe(`${n(0.3 / 2, 2)} mm`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining(['0.30 mm', `${n(0.3 * 2, 2)} mm`, `${n(0.3 / 4, 3)} mm`]));
    const q6 = quiz(L, 'MD16-q6');
    const s6 = 0.04 / 100;
    expect(correct(q6)).toBe(`뒷발에서 심 ${n(y(-0.1, s6, 450), 2)} mm 빼기`);
    expect(q6.options[q6.answer].why).toContain(`−0.10 + 0.0004 × 450 = ${sg(y(-0.1, s6, 450), 2)} mm`);
    expect(q6.options[q6.answer].why).toContain(`−0.10 + ${n(s6 * 150, 2)} = ${sg(y(-0.1, s6, 150), 2).replace('+', '')} mm`);
    expect(q6.options.map((o) => o.text)).toEqual(expect.arrayContaining([`뒷발에서 심 ${n(s6 * 450, 2)} mm 빼기`]));
    const q7 = quiz(L, 'MD16-q7');
    expect(correct(q7)).toBe(`${n(growth(12e-6, 300, 50), 2)} mm`);
    expect(q7.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `${n(growth(12e-6, 300, 50) / 10, 3)} mm`, `${n(growth(12e-5, 300, 50), 1)} mm`]));
  });
});
