// MD21 실링 — O링 홈·가스켓 볼트 힘·메커니컬 실 면압 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('MD21');
const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const squeeze = (d2: number, h: number) => ((d2 - h) / d2) * 100;
const circ = (d: number) => (Math.PI / 4) * d * d;
const fill = (d2: number, h: number, b: number) => (circ(d2) / (h * b)) * 100;

describe('MD21 숫자 검산', () => {
  it('공식 카드: 22.1 % · 9.787 · 13.20 · 74.1 %', () => {
    const t = text(card(L, '핵심 식'));
    expect(t).toContain(`(3.53 − 2.75) ÷ 3.53 = 0.78 ÷ 3.53 = **${n(squeeze(3.53, 2.75), 1)} %**`);
    expect(t).toContain(`π/4 × 3.53² = **${n(circ(3.53), 3)} mm²**, 홈 넓이 = 2.75 × 4.80 = **${n(2.75 * 4.8, 2)} mm²**`);
    expect(t).toContain(`9.787 ÷ 13.20 = **${n(fill(3.53, 2.75, 4.8), 1)} %**`);
    // 분모를 홈 깊이로 잘못 잡은 값(왜? 답)
    expect(card(L, '핵심 식').whys![1].a).toContain(`0.78 ÷ 2.75 = ${n((0.78 / 2.75) * 100, 1)} %`);
  });

  it('AS568 3.53 mm = 0.139 inch', () => {
    expect(card(L, '홈의 세 숫자').whys![0].a).toContain(`0.139 inch(× 25.4 = ${n(0.139 * 25.4, 2)})`);
  });

  it('풀이 ①: 늘림 3.41 % · 22.1 % · 74.1 %', () => {
    const t = text(card(L, '풀이 ①'));
    expect(t).toContain(`(45.5 − 44.0) ÷ 44.0 = 1.5 ÷ 44.0 = ${n((1.5 / 44) * 100, 2)} %`);
    expect(t).toContain(`0.78 ÷ 3.53 = ${n(squeeze(3.53, 2.75), 1)} %`);
    expect(t).toContain(`9.787 ÷ 13.20 = ${n(fill(3.53, 2.75, 4.8), 1)} %`);
  });

  it('풀이 ②: 4,476.8 mm² · 89,535 N · 22,384 N · 265.5 MPa · 53.7 N·m', () => {
    const t = text(card(L, '풀이 ②'));
    const A = (Math.PI / 4) * (110 ** 2 - 80 ** 2);
    const F = 20 * A, Fb = F / 4;
    expect(t).toContain(`π/4 × 5,700 = ${n(A, 1)} mm²`);
    expect(t).toContain(`20 N/mm² × 4,476.8 mm² = ${n(Math.round(F), 0)} N ≈ ${n(F / 1000, 1)} kN`);
    expect(t).toContain(`89,535 ÷ 4 = ${n(Math.round(Fb), 0)} N ≈ ${n(Fb / 1000, 1)} kN`);
    expect(t).toContain(`22,384 ÷ 84.3 = ${n(Fb / 84.3, 1)} MPa`);
    expect(t).toContain(`항복(640 MPa, MD15)의 약 ${Math.round(((Fb / 84.3) / 640) * 100)} %`);
    expect(t).toContain(`0.2 × 0.012 m × 22,384 N = ${n(0.2 * 0.012 * Fb, 1)} N·m`);
  });

  it('메커니컬 실: 0.225 MPa · 6.07 m/s · PV 1.37', () => {
    const t = text(card(L, '두 면 사이 얇은 액막'));
    const pf = 0.15 + 0.3 * (0.75 - 0.5);
    const v = (Math.PI * 0.04 * 2900) / 60;
    expect(t).toContain(`0.15 + 0.3 × (0.75 − 0.5) = **${n(pf, 3)} MPa**`);
    expect(t).toContain(`π × 0.040 × 2,900 ÷ 60 = **${n(v, 2)} m/s**`);
    expect(t).toContain(`PV = 0.225 × 6.07 = **${n(pf * v, 2)} MPa·m/s**`);
  });

  it('광 밴드 = 587.6 nm ÷ 2 ≈ 0.294 µm', () => {
    expect(text(card(L, '광 밴드로'))).toContain(`**약 ${n(587.6 / 2 / 1000, 3)} µm**`);
  });

  it('문항 계산', () => {
    const q2 = quiz(L, 'MD21-q2');
    expect(correct(q2)).toBe(`약 ${n(squeeze(2.62, 2.0), 1)} %`);
    expect(q2.options.map((o) => o.text)).toEqual(expect.arrayContaining([`약 ${n((0.62 / 2) * 100, 1)} %`, `약 ${n((2 / 2.62) * 100, 1)} %`]));
    const q5 = quiz(L, 'MD21-q5');
    expect(correct(q5)).toBe(`약 ${n(fill(5.33, 4.3, 7.1), 1)} %`);
    expect(q5.options.map((o) => o.text)).toEqual(expect.arrayContaining([
      `약 ${n(((5.33 ** 2) / (4.3 * 7.1)) * 100, 1)} %`, `약 ${n(fill(4.3, 4.3, 7.1), 1)} %`, `약 ${n(squeeze(5.33, 4.3), 1)} %`]));
    expect(q5.options[q5.answer].why).toContain(`π/4 × 5.33² = ${n(circ(5.33), 2)} mm², 홈 4.30 × 7.10 = ${n(4.3 * 7.1, 2)} mm²`);
    const q6 = quiz(L, 'MD21-q6');
    expect(correct(q6)).toBe(`${n((30 * 5000) / 8 / 1000, 2)} kN`);
    expect(q6.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${(30 * 5000) / 1000} kN`, `${n((30 * 5000 * 8) / 1000, 0)} kN`, `${n((30 * 5000) / 32 / 1000, 2)} kN`]));
    const q7 = quiz(L, 'MD21-q7');
    expect(correct(q7)).toBe(`${n(0.2 + 0.4 * (0.8 - 0.5), 2)} MPa`);
    expect(q7.options.map((o) => o.text)).toEqual(expect.arrayContaining([`${n(0.2 + 0.4 * 0.8, 2)} MPa`, `${n(0.4 * 0.3, 2)} MPa`]));
  });
});
