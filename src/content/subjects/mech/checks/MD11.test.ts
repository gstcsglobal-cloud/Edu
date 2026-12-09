// MD11 압력 용기와 얇은 관 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Card, Why } from '../../../schema';

const whyText = (ws: Why[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyText(w.more)]);
const full = (c: Card) => [text(c), ...whyText(c.whys)].join('\n');

const L = load('MD11');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const hoop = (P: number, D: number, t: number) => (P * D) / (2 * t);
const axial = (P: number, D: number, t: number) => (P * D) / (4 * t);

describe('MD11 숫자 검산', () => {
  it('후프 = 축 × 2 (세로 반 자름 = 가로 자름 × 2)', () => {
    // 세로: P·D·ℓ = 2·σ·t·ℓ, 가로: P·πD²/4 = σ·πD·t
    const P = 1.3, D = 77, t = 2.5;
    expect(hoop(P, D, t)).toBeCloseTo((P * D) / (2 * t), 12);
    expect((P * Math.PI * D ** 2) / 4 / (Math.PI * D * t)).toBeCloseTo(axial(P, D, t), 12);
    expect(hoop(P, D, t) / axial(P, D, t)).toBe(2);
  });

  it('스테인리스 관 Ø50·2 mm·0.7 MPa: 8.75 / 4.375 MPa, 205 ÷ 8.75 ≈ 23', () => {
    const t = text(card(L, '얇은 관은 생각보다'));
    expect(t).toContain(`σ_h = 0.7 × 50 ÷ (2 × 2) = **${hoop(0.7, 50, 2)} MPa**`);
    expect(t).toContain(`σ_a = 0.7 × 50 ÷ (4 × 2) = **${axial(0.7, 50, 2)} MPa**`);
    expect(Math.round(205 / hoop(0.7, 50, 2))).toBe(23);
    expect(t).toContain('약 23분의 1');
  });

  it('풀이 ① 필요 두께 5.88 + 1 = 6.88 → 7 mm, 500 ÷ 7 ≈ 71', () => {
    const t = text(card(L, '풀이 ①'));
    const ts = (1.0 * 1000) / (2 * 100 * 0.85);
    expect(t).toContain(`1.0 × 1,000 ÷ (2 × 100 × 0.85) = ${n(ts, 2)} mm`);
    expect(t).toContain(`${n(ts, 2)} + 1 = ${n(ts + 1, 2)} mm`);
    expect(Math.ceil(ts + 1)).toBe(7);
    expect(t).toContain(`500 ÷ 7 ≈ ${Math.round(500 / 7)} ≥ 10`);
  });

  it('부식 여유 예: 6 + 1 = 7 mm', () => {
    expect(full(card(L, '얇은 벽 가정과 필요 두께'))).toContain('강도에 6 mm 필요 + 사용 기간 동안 1 mm 깎일 것 → 7 mm');
  });

  it('풀이 ② Ø600·6 mm·0.8 MPa: 40 / 20 / 구형 20, 300 ÷ 6 = 50', () => {
    const t = text(card(L, '풀이 ②'));
    expect(t).toContain(`300 ÷ 6 = ${300 / 6} ≥ 10`);
    expect(t).toContain(`σ_h = 0.8 × 600 ÷ (2 × 6) = ${n(hoop(0.8, 600, 6), 0)} MPa`);
    expect(t).toContain(`σ_a = 0.8 × 600 ÷ (4 × 6) = ${n(axial(0.8, 600, 6), 0)} MPa`);
    expect(t).toContain(`σ = 0.8 × 600 ÷ (4 × 6) = ${n(axial(0.8, 600, 6), 0)} MPa (모든 방향)`);
  });

  it('라메 a 20·b 30·100 MPa: 안쪽 260 · 바깥 160 · 얇은 벽 200 (약 23 % 작게)', () => {
    const t = text(card(L, '라메 식'));
    const a = 20, b = 30, P = 100;
    const inner = (P * (b ** 2 + a ** 2)) / (b ** 2 - a ** 2);
    const outer = (2 * P * a ** 2) / (b ** 2 - a ** 2);
    // 일반식 r = a, r = b 에서 같은 값
    const lame = (r: number) => ((P * a ** 2) / (b ** 2 - a ** 2)) * (1 + b ** 2 / r ** 2);
    expect(lame(a)).toBeCloseTo(inner, 9);
    expect(lame(b)).toBeCloseTo(outer, 9);
    expect(t).toContain(`σ_h = 100 × (30² + 20²) ÷ (30² − 20²) = **${inner} MPa**`);
    expect(t).toContain(`σ_h = 2 × 100 × 20² ÷ (30² − 20²) = **${outer} MPa**`);
    expect(t).toContain(`100 × 40 ÷ (2 × 10) = ${hoop(100, 40, 10)} MPa`);
    expect(Math.round(100 * (1 - 200 / 260))).toBe(23);
    expect(t).toContain('약 23 % **작게**');
  });

  it('PN = 20σs ÷ (SDR − 1): 평균 지름 후프 응력에서 유도, MT08 예 16 bar', () => {
    // σ = P(Do − t)/(2t) = P(SDR − 1)/2
    const Do = 110, SDR = 11, t = Do / SDR, P = 1.6; // MPa
    expect((P * (Do - t)) / (2 * t)).toBeCloseTo((P * (SDR - 1)) / 2, 12);
    const ss = 8.0;
    expect(((2 * ss) / (SDR - 1)) * 10).toBeCloseTo((20 * ss) / (SDR - 1), 12);
    expect(text(card(L, '플라스틱 관의 압력 등급'))).toContain(`20 × 8.0 ÷ (11 − 1) = ${(20 * 8) / 10} bar`);
  });

  it('문항 계산', () => {
    const q2 = quiz(L, 'MD11-q2');
    expect(correct(q2)).toBe(`${hoop(2, 100, 5)} MPa`);
    expect(q2.options.map((o) => o.text)).toEqual([`${axial(2, 100, 5)} MPa`, `${hoop(2, 100, 5)} MPa`, `${(2 * 100) / 5} MPa`, `${hoop(20, 100, 5)} MPa`]);
    const q5 = quiz(L, 'MD11-q5');
    const ts = (1.5 * 800) / (2 * 120 * 1.0);
    expect(correct(q5)).toBe(`${ts + 1} mm`);
    expect(q5.options[q5.answer].why).toContain(`1.5 × 800 ÷ (2 × 120 × 1.0) = ${ts} mm, + 1 = ${ts + 1} mm`);
    const t5 = q5.options.map((o) => o.text);
    expect(t5).toContain(`${ts} mm`);
    expect(t5).toContain(`${(1.5 * 800) / (4 * 120) + 1} mm`);
    expect(t5).toContain(`${(1.5 * 800) / 120 + 1} mm`);
    const q7 = quiz(L, 'MD11-q7');
    expect(correct(q7)).toBe(`${(100 * (900 + 400)) / 500} MPa`);
    expect(q7.options[q7.answer].why).toContain('100 × 1,300 ÷ 500 = 260 MPa');
    expect(q7.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${hoop(100, 40, 10)} MPa`, `${(2 * 100 * 400) / 500} MPa`, '100 MPa']));
    expect(correct(quiz(L, 'MD11-q4'))).toBe('변하지 않는다');
    expect(hoop(1, 200, 10)).toBe(hoop(1, 100, 5));
  });
});
