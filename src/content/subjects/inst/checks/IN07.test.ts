import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN07');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i];
const orifice = (d: number, C: number, dp: number, rho: number) => C * (Math.PI / 4) * d * d * Math.sqrt((2 * dp) / rho); // m³/s

describe('IN07 차압식·면적식 유량 — 숫자 검산', () => {
  it('Q ∝ √ΔP: 4배 → 2배 · 12 mA → 70.7 % · 유량 50 % → 8 mA · q2 오답 75 %(12÷16)', () => {
    expect(Math.sqrt(4)).toBe(2);
    expect(f(Math.sqrt((12 - 4) / 16) * 100, 1)).toBe('70.7');
    expect(4 + 16 * 0.5 ** 2).toBe(8);
    expect(correct(quiz(l, 'IN07-q1'))).toBe('2배');
    expect(correct(quiz(l, 'IN07-q2'))).toBe('약 70.7 %');
    expect((12 / 16) * 100).toBe(75);
    has(why, '√0.5 = 70.7 %');
    has(why, '차압 25 % = 8 mA');
  });

  it('풀이 ①·q4: β 0.5, A 1.2566×10⁻³, 6.331 m/s, 17.76 m³/h · 5 kPa 8.88 · 10 m³/h 6.34 kPa · 오답 4.4 · 0.56 · 28.6', () => {
    expect(40 / 80).toBe(0.5);
    expect(f((Math.PI / 4) * 0.04 ** 2 * 1e3, 4)).toBe('1.2566');
    expect(f(2 * 20000 / 998, 2)).toBe('40.08');
    expect(f(Math.sqrt(2 * 20000 / 998), 3)).toBe('6.331');
    const q = orifice(0.04, 0.62, 20000, 998);
    expect(f(q * 1e3, 3)).toBe('4.932');
    expect(f(q * 3600, 2)).toBe('17.76');
    expect(f(orifice(0.04, 0.62, 5000, 998) * 3600, 2)).toBe('8.88');
    expect(f(20 * (10 / 17.76) ** 2, 2)).toBe('6.34');
    const c = text(card(l, '풀이 ①'));
    for (const s of ['β = 40 ÷ 80 = 0.5', '= 1.2566×10⁻³ m²', '√(2 × 20,000 ÷ 998) = √40.08 = 6.331 m/s', '= 4.932×10⁻³ m³/s × 3,600 = 17.76 m³/h', '8.88 m³/h', '20 kPa × (10 ÷ 17.76)² = 6.34 kPa']) has(c, s);
    expect(correct(quiz(l, 'IN07-q4'))).toBe('약 17.8 m³/h');
    expect(f(orifice(0.02, 0.62, 20000, 998) * 3600, 1)).toBe('4.4');
    expect(f(orifice(0.04, 0.62, 20, 998) * 3600, 2)).toBe('0.56');
    expect(f(orifice(0.04, 1, 20000, 998) * 3600, 1)).toBe('28.6');
    expect([0, 1, 3].map((i) => opt('IN07-q4', i).text)).toEqual(['약 4.4 m³/h', '약 0.56 m³/h', '약 28.6 m³/h']);
  });

  it('풀이 ②·q5: ±0.025 kPa → 유량 100 % ±0.05 %, 50 % ±0.2 %, 10 % ±5 % (위·아래 모두 약 5)', () => {
    const rel = (fl: number, s: number) => (Math.sqrt((25 * fl * fl + s * 0.025) / 25) - fl) / fl * 100;
    expect(f(rel(1, 1), 2)).toBe('0.05');
    expect(f(rel(0.5, 1), 1)).toBe('0.2');
    expect(Math.round(rel(0.1, 1))).toBe(5);
    expect(Math.round(-rel(0.1, -1))).toBe(5);
    const c = text(card(l, '풀이 ②'));
    for (const s of ['(12 − 4) ÷ 16 = 50 % 차압 → 유량 √0.50 = 70.7 %', '4 + 16 × 0.25 = 8 mA', '0.025 ÷ 25 = 0.1 %', '약 ±0.05 %', '약 ±0.2 %', '약 ±5 %']) has(c, s);
    expect(correct(quiz(l, 'IN07-q5'))).toBe('약 ±5 %');
    expect((0.1 / 10) * 100).toBe(1);
  });

  it('로타미터: √(301.325/101.325) = 1.72 → 약 86 SL/min, 42 % 적게 · CDA/N2 밀도 약 3 %, 유량 약 1.7 %', () => {
    const k = Math.sqrt((101.325 + 200) / 101.325);
    expect(f(k, 2)).toBe('1.72');
    expect(Math.round(50 * k)).toBe(86);
    expect(Math.round((1 - 50 / (50 * k)) * 100)).toBe(42);
    has(text(card(l, '로타미터를 옮겨')), '√(301.325 ÷ 101.325) = 1.72 → 표준 유량 ≈ 50 × 1.72 = **약 86 SL/min**');
    has(text(card(l, '로타미터를 옮겨')), '**약 42 % 적게**');
    expect(Math.round((28.96 / 28.014 - 1) * 100)).toBe(3);
    expect(f((Math.sqrt(28.96 / 28.014) - 1) * 100, 1)).toBe('1.7');
    has(why, '약 3 % 예요'); has(why, '약 1.7 %');
    has(opt('IN07-q3', 0).why, '≈ 1.72배');
  });

  it('영구 손실 q7: β 0.5, C 0.6 → 0.980, 73 % (오답 15 · 27)', () => {
    const b = 0.5, C = 0.6;
    const x = Math.sqrt(1 - b ** 4 * (1 - C * C));
    expect(f(x, 3)).toBe('0.980');
    const r = (x - C * b * b) / (x + C * b * b);
    expect(Math.round(r * 100)).toBe(73);
    expect(f(C * b * b, 2)).toBe('0.15');
    expect(Math.round((1 - r) * 100)).toBe(27);
    has(text(card(l, '턴다운')), '약 **73 %**');
    expect(correct(quiz(l, 'IN07-q7'))).toBe('약 73 %');
    expect(Math.sqrt(100)).toBe(10); has(text(card(l, '턴다운')), '**10 : 1**');
  });
});

describe('IN07 기체 밀도 보정', () => {
  it('압력 10 % 높음 → √1.1 = 1.049, 약 4.9 % 적게', () => {
    expect(f(Math.sqrt(1.1), 3)).toBe('1.049');
    expect(f((Math.sqrt(1.1) - 1) * 100, 1)).toBe('4.9');
    has(text(card(l, '밀도 보정과 팽창 계수')), '√1.1 ≈ 1.049 배 → 실제가 계기 읽음보다 약 **4.9 % 많아요**');
  });
});
