import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';

const l = load('SF04');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF04 에 «${s}» 없음`).toBe(true);
const G0 = 9.80665; // 표준 중력 가속도(SI) — 1 kgf
const area = (d: number) => Math.PI * d * d / 4;

describe('SF04 LOTO — 숫자 검산', () => {
  it('수식 카드: 0.5 MPa × 50 mm → A 0.001963 m², 982 N, 약 100 kgf · 1 cm² 당 50 N(5.1 kgf)', () => {
    const t = text(card(l, 'F = P × A'));
    const A = area(0.05);
    expect(A.toFixed(6)).toBe('0.001963');
    expect((5e5 * A).toFixed(0)).toBe('982');
    expect(Math.round(5e5 * A / G0)).toBe(100);
    expect(t).toContain('0.001963 m²'); expect(t).toContain('**982 N**'); expect(t).toContain('**100 kgf**');
    expect(5e5 * 1e-4).toBe(50); expect((50 / G0).toFixed(1)).toBe('5.1');
    has('**1 cm²마다 50 N(약 5.1 kgf)**');
    expect(Math.round(5.1 * 20)).toBe(102); // «약 20 cm² → 약 100 kgf»
  });

  it('풀이 ①: 63 mm, 0.6 MPa → 0.003117 m², 1,870 N, 191 kgf', () => {
    const t = text(card(l, '풀이 ①'));
    const A = area(0.063);
    expect(A.toFixed(6)).toBe('0.003117');
    const F = 6e5 * A;
    expect(Math.round(F)).toBe(1870);
    expect(Math.round(F / G0)).toBe(191);
    expect(t).toContain('0.003117 m²'); expect(shows(t, 1870, 0)).toBe(true); expect(t).toContain('191 kgf');
  });

  it('현장 «왜?»: 물기둥 2 m → 1,000 × 9.81 × 2 = 19,620 Pa ≈ 19.6 kPa', () => {
    expect(1000 * 9.81 * 2).toBeCloseTo(19620, 6);
    has('**19,620 Pa ≈ 19.6 kPa**');
  });

  it('풀이 ②: ½ × 0.0022 × 560² = 345 J · τ = 103.4 s · t(60 V) = 231 s ≈ 3.8분', () => {
    const t = text(card(l, '풀이 ②'));
    const C = 2200e-6, V0 = 560, R = 47e3;
    const E = 0.5 * C * V0 ** 2;
    expect(E).toBeCloseTo(344.96, 2); expect(Math.round(E)).toBe(345);
    const tau = R * C;
    expect(tau.toFixed(1)).toBe('103.4');
    expect(Math.log(V0 / 60).toFixed(3)).toBe('2.234');
    const t60 = tau * Math.log(V0 / 60);
    expect(Math.round(t60)).toBe(231);
    expect((t60 / 60).toFixed(1)).toBe('3.8');
    for (const s of ['= 345 J', '= 103.4 s', '103.4 × 2.234 = 231 s ≈ 3.8분']) expect(t).toContain(s);
    expect(Math.exp(-1).toFixed(2)).toBe('0.37'); expect(t).toContain('약 37 %');
  });

  it('q4: 0.5 MPa × 20 cm² = 1,000 N(약 102 kgf) · 오답 10 / 100 / 10,000', () => {
    const q = quiz(l, 'SF04-q4');
    const F = 5e5 * 20e-4;
    expect(F).toBeCloseTo(1000, 9); expect(Math.round(F / G0)).toBe(102);
    expect(correct(q)).toBe('1,000 N(약 102 kgf)');
    expect(0.5 * 20).toBe(10); expect(q.options[0].text).toBe('10 N');
    expect(5e5 * 0.0002).toBeCloseTo(100, 9); expect(q.options[1].text).toBe('100 N');
    expect(5e5 * 0.02).toBeCloseTo(10000, 9); expect(q.options[3].text).toBe('10,000 N');
  });

  it('q6: ½ × 0.001 × 400² = 80 J · 오답 160(½ 없음) · 0.2(제곱 없음) · 80,000(µF 미환산)', () => {
    const q = quiz(l, 'SF04-q6');
    expect(0.5 * 0.001 * 400 ** 2).toBeCloseTo(80, 9);
    expect(correct(q)).toBe('80 J');
    expect(0.001 * 400 ** 2).toBeCloseTo(160, 9); expect(q.options[1].text).toBe('160 J');
    expect(0.5 * 0.001 * 400).toBeCloseTo(0.2, 12); expect(q.options[2].text).toBe('0.2 J');
    expect(0.5 * 1 * 400 ** 2).toBe(80000); expect(q.options[3].text).toBe('80,000 J');
  });

  it('IEC 60204-1: 5초 안에 60 V', () => { has('**5초 안에 60 V 이하**'); });
});
