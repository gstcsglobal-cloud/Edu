// FL14 펌프 성능 곡선과 운전점: 본문·풀이·문항·«왜?» 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL14');
const g = 9.81, rho = 1000;
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const pw = (qM3s: number, h: number) => rho * g * qM3s * h;

describe('FL14 숫자 검산', () => {
  it('수동력·축동력 예: 200 L/min·25 m → 817.5 W, ÷ 0.55 → 1,486 W', () => {
    const q = 200 / 60000;
    expect(f(q, 6)).toBe('0.003333');
    expect(f(pw(q, 25), 1)).toBe('817.5');
    expect(Math.round(817.5 / 0.55)).toBe(1486);
    const c = text(card(L, '수동력과 축동력'));
    for (const s of ['Q = 200 ÷ 60,000 = 0.003333 m³/s', 'P_수 = 1,000 × 9.81 × 0.003333 × 25 = **817.5 W ≈ 0.82 kW**', 'P_축 = 817.5 ÷ 0.55 = **1,486 W ≈ 1.49 kW**']) expect(c).toContain(s);
  });

  it('풀이 ①: 교점 20 m³/h·24 m, 수동력 1,308 W, 축동력 2,012 W', () => {
    const Q = Math.sqrt(20 / 0.05);
    expect(Q).toBe(20);
    expect(12 + 0.03 * 400).toBe(24);
    expect(32 - 0.02 * 400).toBe(24);
    expect(f(20 / 3600, 6)).toBe('0.005556');
    expect(Math.round(pw(20 / 3600, 24))).toBe(1308);
    expect(Math.round(1308 / 0.65)).toBe(2012);
    const c = text(card(L, '풀이 ① — 운전점과 축동력'));
    for (const s of ['0.05Q² = 20 → Q² = 400 → Q = 20 m³/h', 'H = 12 + 0.03 × 400 = 24 m', '32 − 0.02 × 400 = 24 m ✔', '20 ÷ 3,600 = 0.005556 m³/s', '1,000 × 9.81 × 0.005556 × 24 = 1,308 W', '1,308 ÷ 0.65 = 2,012 W ≈ 2.01 kW']) expect(c).toContain(s);
  });

  it('풀이 ②: 병렬 0.035Q² = 20 → 23.9 m³/h, 29.14 m, 1.195배', () => {
    const Q2 = 20 / 0.035;
    expect(f(Q2, 1)).toBe('571.4');
    const Q = Math.sqrt(Q2);
    expect(f(Q, 1)).toBe('23.9');
    expect(f(Q / 2, 2)).toBe('11.95');
    expect(f(12 + 0.03 * Q2, 2)).toBe('29.14');
    expect(f(32 - 0.005 * Q2, 2)).toBe('29.14');
    expect(f(Q / 20, 3)).toBe('1.195');
    const c = text(card(L, '풀이 ② — 같은 펌프 두 대'));
    for (const s of ['H = 32 − 0.02 × (Q/2)² = 32 − 0.005Q²', '0.035Q² = 20 → Q² = 571.4', 'Q = √571.4 = 23.9 m³/h (한 대당 11.95 m³/h)', 'H = 12 + 0.03 × 571.4 = 29.14 m', '23.9 ÷ 20 = 1.195배 → 약 1.2배']) expect(c).toContain(s);
  });

  it('체절 온도 상승: 800 ÷ (2 × 4,180) = 0.0957 K/s → 약 5.7 K/분', () => {
    const r = 800 / (2 * 4180);
    expect(f(r, 4)).toBe('0.0957');
    expect(f(r * 60, 1)).toBe('5.7');
    expect(text(card(L, 'BEP에서 멀어질 때'))).toContain('온도 상승 = 800 ÷ (2 × 4,180) = 0.0957 K/s → **약 5.7 K/분**');
    expect(all).toContain('어림 5.7 K/분');
  });

  it('q3: 수동력 1.96 kW · 오답 2.80(÷η) / 1.37(×η) / 0.20(g 빠짐)', () => {
    const P = pw(0.01, 20);
    expect(correct(quiz(L, 'FL14-q3'))).toBe(`약 ${f(P / 1000, 2)} kW`);
    expect(opt('FL14-q3', 0).text).toBe(`약 ${f(P / 0.7 / 1000, 2)} kW`);
    expect(opt('FL14-q3', 1).text).toBe(`약 ${f(P * 0.7 / 1000, 2)} kW`);
    expect(opt('FL14-q3', 2).text).toBe(`약 ${f(rho * 0.01 * 20 / 1000, 2)} kW`);
    expect(opt('FL14-q3', 3).why).toContain('1,000 × 9.81 × 0.01 × 20 = 1,962 W');
  });

  it('q5: 10 m³/h·30 m · 오답 11.5·26.7(실양정 빠짐) / 100(√ 빠짐) / 17.3·10', () => {
    expect(Math.sqrt(30 / 0.3)).toBe(10);
    expect(10 + 0.2 * 100).toBe(30);
    expect(correct(quiz(L, 'FL14-q5'))).toBe('Q = 10 m³/h, H = 30 m');
    const q2 = 40 / 0.3;
    expect(opt('FL14-q5', 1).text).toBe(`Q ≈ ${f(Math.sqrt(q2), 1)} m³/h, H ≈ ${f(0.2 * q2, 1)} m`);
    expect(opt('FL14-q5', 3).text).toBe(`Q ≈ ${f(Math.sqrt(30 / 0.1), 1)} m³/h, H = ${40 - 30} m`);
  });

  it('q7: 축동력 2.45 kW · 오답 1.47 / 0.88 / 147', () => {
    const P = pw(30 / 3600, 18);
    expect(f(P, 1)).toBe('1471.5');
    expect(correct(quiz(L, 'FL14-q7'))).toBe(`약 ${f(P / 0.6 / 1000, 2)} kW`);
    expect(opt('FL14-q7', 0).text).toBe(`약 ${f(P / 1000, 2)} kW`);
    expect(opt('FL14-q7', 2).text).toBe(`약 ${f(P * 0.6 / 1000, 2)} kW`);
    expect(opt('FL14-q7', 3).text).toBe(`약 ${Math.round(pw(30 / 60, 18) / 0.6 / 1000)} kW`);
    expect(opt('FL14-q7', 1).why).toContain('수동력 1,471.5 W → ÷ 0.6 = 2,452.5 W');
  });
});

describe('FL14 체절 시간 어림', () => {
  it('(100 − 30) ÷ 5.74 ≈ 12분', () => {
    expect(Math.round((100 - 30) / (800 / (2 * 4180) * 60))).toBe(12);
    expect(text(card(L, 'BEP에서 멀어질 때'))).toContain('(100 − 30) ÷ 5.74 ≈ 12분');
  });
});
