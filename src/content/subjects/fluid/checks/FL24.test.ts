// FL24 공기압·유압 기초: 실린더 힘(밀기·당기기·저압), 공기 소비량, 유압 힘·속도·동력, 문항 보기 산술을 다시 계산해 대조.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL24');
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');

const circ = (d: number) => (Math.PI * d * d) / 4; // mm² 또는 m²
const A40 = circ(40), Arod = circ(40) - circ(16);

describe('FL24 숫자 검산', () => {
  it('φ40·0.5 MPa → 1,256.6 mm²·628 N(≈ 64 kgf), 로드 φ16 → 1,055.6 mm²·528 N, 0.35 MPa → 440 N', () => {
    expect(f(A40, 1)).toBe('1256.6');
    expect(f(0.5 * A40, 0)).toBe('628');
    expect(f((0.5 * A40) / 9.80665, 0)).toBe('64');
    expect(f(Arod, 1)).toBe('1055.6');
    expect(f(0.5 * Arod, 0)).toBe('528');
    expect(f(0.35 * A40, 0)).toBe('440');
    const c = text(card(L, '실린더 힘 F = P × A'));
    for (const s of ['A = π × 20² = **1,256.6 mm²**', 'F = 0.5 × 1,256.6 = **628 N**', 'π ÷ 4 × (40² − 16²) = **1,055.6 mm²** → F = 0.5 × 1,055.6 = **528 N**', '0.35 × 1,256.6 = **440 N**']) expect(c).toContain(s);
    expect(text(card(L, 'CDA 압력이 떨어지자'))).toContain('628 N → **440 N**');
  });

  it('풀이 ①: 0.1257 L·0.1056 L, 압축비 5.94, 1.37 L/왕복, 13.7 L/min', () => {
    const v1 = (A40 * 100) / 1e6, v2 = (Arod * 100) / 1e6;
    expect(Math.round(A40 * 100)).toBe(125_664);
    expect(f(v1, 4)).toBe('0.1257');
    expect(f(v2, 4)).toBe('0.1056');
    const r = (0.5 + 0.1013) / 0.1013;
    expect(f(r, 2)).toBe('5.94');
    expect(f((0.1257 + 0.1056) * 5.94, 2)).toBe('1.37');
    expect(f((v1 + v2) * r * 10, 1)).toBe('13.7');
    const c = text(card(L, '풀이 ① — 복동 실린더'));
    for (const s of ['1,256.6 mm² × 100 mm = 125,664 mm³ = 0.1257 L', '1,055.6 mm² × 100 mm = 0.1056 L', '(0.1257 + 0.1056) × 5.94 = 1.37 L', '1.37 × 10 = 13.7 L/min']) expect(c).toContain(s);
  });

  it('유압: φ50·7 MPa → 13,744 N, 10 L/min → 0.085 m/s, 1,167 W; 공압 0.5 MPa의 14배', () => {
    const A = circ(0.05);
    expect(f(A * 1e3, 4)).toBe('1.9635');
    expect(f(7e6 * A, 0)).toBe('13744');
    const Q = 10 / 60_000;
    expect(f(Q * 1e4, 3)).toBe('1.667');
    expect(f(Q / A, 3)).toBe('0.085');
    expect(f(7e6 * Q, 0)).toBe('1167');
    expect(7 / 0.5).toBe(14);
    const c = text(card(L, '유압 기초'));
    for (const s of ['A = π × 0.025² = 1.9635 × 10⁻³ m²', 'F = 7 × 10⁶ × 1.9635 × 10⁻³ = **13,744 N ≈ 13.7 kN**', 'v = 1.667 × 10⁻⁴ ÷ 1.9635 × 10⁻³ = **0.085 m/s(85 mm/s)**', '동력 = 7 × 10⁶ × 1.667 × 10⁻⁴ = **1,167 W ≈ 1.17 kW**', '0.5 MPa의 14배']) expect(c).toContain(s);
    expect(all).toContain('약 1.17 kW 히터');
  });

  it('문항 q1·q2·q6 보기 산술', () => {
    const A50 = circ(50);
    expect(correct(quiz(L, 'FL24-q1'))).toBe(`약 ${f(0.4 * A50, 0)} N`);
    expect(opt('FL24-q1', 0).text).toBe(`약 ${(0.4 * Math.PI * 50 ** 2).toLocaleString('en-US', { maximumFractionDigits: 0 })} N`);
    expect(opt('FL24-q1', 2).text).toBe(`약 ${0.4 * 50} N`);
    expect(opt('FL24-q1', 3).text).toBe(`약 ${f((0.4 * A50) / 100, 2)} N`);
    expect(quiz(L, 'FL24-q1').options[1].why).toContain('A = π × 25² = 1,963.5 mm², F = 0.4 × 1,963.5 = 785 N');
    expect(correct(quiz(L, 'FL24-q2'))).toBe(`${((100 / 10) * 200).toLocaleString('en-US')} N`);
    expect(opt('FL24-q2', 0).text).toBe(`${(100 * 10) / 200} N`);
    expect(opt('FL24-q2', 3).text).toBe(`${(100 * 200).toLocaleString('en-US')} N`);
    // 오답 20,000 N = 작은 쪽 넓이(10 cm²)로 나누지 않고 힘 × 큰 쪽 넓이를 곱한 값
    expect(opt('FL24-q2', 3).why).toContain('100 × 200을 했어요. 압력은 100 ÷ 10 = 10 N/cm²이고, 10 × 200 = 2,000 N');
    const A63 = circ(0.063), Q = 20 / 60_000;
    expect(f(A63 * 1e3, 3)).toBe('3.117');
    expect(correct(quiz(L, 'FL24-q6'))).toBe(`약 ${f(Q / A63, 3)} m/s`);
    expect(opt('FL24-q6', 0).text).toBe(`약 ${f(Q / (Math.PI * 0.063 ** 2), 3)} m/s`);
    expect(opt('FL24-q6', 1).text).toBe(`약 ${f(20 / 1000 / A63, 1)} m/s`);
    expect(opt('FL24-q6', 3).text).toBe(`약 ${f(Q / A63 / 60, 4)} m/s`);
  });
});
