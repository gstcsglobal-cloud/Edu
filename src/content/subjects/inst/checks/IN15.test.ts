import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN15');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
/** 표준형 PID 의 세 몫 */
const pid = (Kc: number, Ti: number, Td: number, e: number, ie: number, de: number) => ({ P: Kc * e, I: (Kc * ie) / Ti, D: Kc * Td * de });

describe('IN15 PID — 숫자 검산', () => {
  it('비례대 PB = 100 ÷ Kc: 2 → 50, 2.5 → 40, 0.5 → 200 (q2 오답 250·2.5·60)', () => {
    expect(100 / 2).toBe(50); expect(100 / 2.5).toBe(40); expect(100 / 0.5).toBe(200);
    has(text(card(l, '비례대')), 'Kc 2 → PB 50 % · Kc 2.5 → PB 40 % · Kc 0.5 → PB 200 %');
    expect(correct(quiz(l, 'IN15-q2'))).toBe('40 %');
    expect(100 * 2.5).toBe(250); expect(100 - 40).toBe(60);
  });

  it('한 순간: P 6.0 + I 4.5 + D −1.5 = 9.0 % (식 카드·풀이 ② 같은 값)', () => {
    const r = pid(1.5, 20, 2, 4, 60, -0.5);
    expect([r.P, r.I, r.D]).toEqual([6, 4.5, -1.5]);
    expect(r.P + r.I + r.D).toBe(9);
    expect(1.5 * (4 + 60 / 20 + 2 * -0.5)).toBe(9);
    for (const c of [text(card(l, 'PID 한 줄')), text(card(l, '풀이 ②'))]) {
      has(c, '1.5 × 4 = 6.0 %'); has(c, '1.5 × 60 ÷ 20 = 4.5 %'); has(c, '1.5 × 2 × (−0.5) = −1.5 %');
    }
    has(text(card(l, '풀이 ②')), 'u = 6.0 + 4.5 − 1.5 = 9.0 %');
  });

  it('풀이 ① 잔류 편차: 10 ÷ 2 = 5 % = 0.10 kPa · 10 ÷ 4 = 2.5 % = 0.05 kPa · 10 ÷ (1 + 4 × 2) = 1.1 % · q4 12 ÷ 3 = 4', () => {
    expect((60 - 50) / 2).toBe(5);
    expect(f(0.05 * 2.0, 2)).toBe('0.10');
    expect(f(0.025 * 2.0, 2)).toBe('0.05');
    expect(f(10 / (1 + 4 * 2), 1)).toBe('1.1');
    const c = text(card(l, '풀이 ①'));
    for (const s of ['60 − 50 = 10 % → 편차 = 10 ÷ 2 = 5 %', '5 % × 2.0 kPa = 0.10 kPa', '10 ÷ 4 = 2.5 % → 2.5 % × 2.0 = 0.05 kPa', '10 ÷ (1 + 4 × 2) = 1.1 %']) has(c, s);
    expect((62 - 50) / 3).toBe(4);
    expect(correct(quiz(l, 'IN15-q4'))).toBe('4 %');
    expect([0, 1].map((i) => opt('IN15-q4', i))).toEqual(['12 %', '36 %']);
    expect(12 * 3).toBe(36);
  });

  it('풀이 ② 적분 시간: P 10 % · I 30 s 에 10 %, 60 s 에 20 %', () => {
    expect(2 * 5).toBe(10);
    expect((2 * 5 * 30) / 30).toBe(10);
    expect((2 * 5 * 60) / 30).toBe(20);
    const c = text(card(l, '풀이 ②'));
    has(c, 'I(30 s) = 2 × 5 × 30 ÷ 30 = 10 % · I(60 s) = 2 × 5 × 60 ÷ 30 = 20 %');
  });

  it('q5: Kc 2, Ti 40, Td 4 → 6 + 4 − 2 = 8 (오답 12 = D 부호, 10 = D 빠짐, 6 = P 만)', () => {
    const r = pid(2, 40, 4, 3, 80, -0.25);
    expect([r.P, r.I, r.D]).toEqual([6, 4, -2]);
    expect(r.P + r.I + r.D).toBe(8);
    expect(r.P + r.I - r.D).toBe(12);
    expect(r.P + r.I).toBe(10);
    expect(correct(quiz(l, 'IN15-q5'))).toBe('8 %');
    expect([1, 2, 3].map((i) => opt('IN15-q5', i))).toEqual(['12 %', '10 %', '6 %']);
  });

  it('와인드업: 1 × 10 × 300 ÷ 60 = 50 % · 푸는 빠르기 5 ÷ 60 = 0.083 %/s · 50 ÷ (5/60) = 600 s', () => {
    expect((1 * 10 * 300) / 60).toBe(50);
    expect(f((1 * 5) / 60, 3)).toBe('0.083');
    expect(f(50 / (5 / 60), 0)).toBe('600');
    const c = text(card(l, '와인드업'));
    has(c, '1 × 10 × 300 ÷ 60 = **50 %**'); has(c, '1 × 5 ÷ 60 = 0.083 %/s'); has(c, '**600 s(10 min)**');
  });

  it('미분 킥 10 ÷ 0.1 = 100 %/s → 1.5 × 2 × 100 = 300 % · 속도형 2 × [(3 − 4) + 3/20] = −1.7 %', () => {
    expect(10 / 0.1).toBe(100);
    expect(1.5 * 2 * 100).toBe(300);
    const dU = 2 * ((3 - 4) + (1 / 20) * 3);
    expect(f(dU, 1)).toBe('-1.7');
    expect(f((3 - 4) + (1 / 20) * 3, 2)).toBe('-0.85');
    const c = text(card(l, '미분 킥'));
    has(c, 'de/dt = 10 ÷ 0.1 = 100 %/s'); has(c, 'D = 1.5 × 2 × 100 = **300 %**');
    has(c, 'Δu = 2 × [(3 − 4) + (1 ÷ 20) × 3] = 2 × (−0.85) = **−1.7 %**');
  });

  it('왜?: 잡음 0.1 % / 0.1 s = 1 %/s 는 0.01 %/s 의 100 배 · 4 % × 15 s = 60 %·s', () => {
    expect(0.1 / 0.1).toBe(1);
    expect(1 / 0.01).toBe(100);
    expect(4 * 15).toBe(60);
    has(why, '0.1 % 가 0.1 s 만에 오르내리면 1 %/s');
    has(why, '4 % 편차가 15 s 계속되면 60 %·s');
  });
});
