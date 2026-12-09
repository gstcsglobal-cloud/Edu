import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN18');
const sum = l.cards.find((c) => c.kind === 'summary')!.body;
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
const GAL = 3.785411784; // L (US gal)
const PSI_BAR = 0.0689476; // bar/psi

describe('IN18 최종 제어 요소 — 숫자 검산', () => {
  it('Cv 10 · 16 psi · SG 1.0 → 40 gpm ≈ 151 L/min · Kv 8.65 × √1.103 = 9.09 m³/h(= 151 L/min)', () => {
    expect(10 * Math.sqrt(16 / 1.0)).toBe(40);
    expect(f(40 * GAL, 0)).toBe('151');
    expect(f(0.865 * 10, 2)).toBe('8.65');
    expect(f(16 * PSI_BAR, 3)).toBe('1.103');
    expect(f(8.65 * Math.sqrt(16 * PSI_BAR), 2)).toBe('9.09');
    expect(f((8.65 * Math.sqrt(16 * PSI_BAR) * 1000) / 60, 0)).toBe('151');
    const c = text(card(l, '밸브의 크기'));
    for (const s of ['Q = 10 × √(16 ÷ 1.0) = 10 × 4 = **40 gpm**', '40 gpm × 3.785 L/gal = **약 151 L/min**', '8.65 × √1.103 = **9.09 m³/h**']) has(c, s);
  });

  it('풀이 ①: 120 L/min = 7.2 m³/h · Kv = 7.2 ÷ 0.707 = 10.2 · Cv = 10.18 ÷ 0.865 = 11.8', () => {
    expect((120 * 60) / 1000).toBe(7.2);
    const kv = 7.2 / Math.sqrt(0.5);
    expect(f(Math.sqrt(0.5), 3)).toBe('0.707');
    expect(f(kv, 1)).toBe('10.2');
    expect(f(kv, 2)).toBe('10.18');
    expect(f(kv / 0.865, 1)).toBe('11.8');
    const c = text(card(l, '풀이 ①'));
    for (const s of ['120 L/min × 60 ÷ 1,000 = 7.2 m³/h', 'Kv = Q ÷ √(ΔP ÷ SG) = 7.2 ÷ √(0.5 ÷ 1.0) = 7.2 ÷ 0.707 = 10.2', 'Cv = Kv ÷ 0.865 = 10.18 ÷ 0.865 = 11.8']) has(c, s);
  });

  it('등비율 R 50: 0.141 · 0.457 · 0.676 · +10 % 행정 1.48배 · x = 0 → 1/50 = 2 %', () => {
    expect(f(50 ** -0.5, 3)).toBe('0.141');
    expect(f(50 ** -0.2, 3)).toBe('0.457');
    expect(f(50 ** -0.1, 3)).toBe('0.676');
    expect(f(50 ** 0.1, 2)).toBe('1.48');
    expect(1 / 50).toBe(0.02);
    const c = text(card(l, '제어 밸브 특성'));
    for (const s of ['x 50 % → 50^(−0.5) = **0.141**', 'x 80 % → **0.457**', 'x 90 % → **0.676**', '50^0.1 = **약 1.48배**']) has(c, s);
    has(whyText(l), 'R^(−1) = 1/50 = 2 %');
  });

  it('풀이 ②: 64 %·1.6 % / 16 %·6.2 % / 63 ÷ 16 = 3.9 / 등비율 x = 1 − 0.230 = 0.770', () => {
    const kv = 7.2 / Math.sqrt(0.5);
    expect(f(10.18 / 16, 3)).toBe('0.636');
    expect(f(0.16 / 10.18 * 100, 1)).toBe('1.6');
    expect(f(10.18 / 63, 3)).toBe('0.162');
    expect(f(0.63 / 10.18 * 100, 1)).toBe('6.2');
    expect(f(63 / 16, 1)).toBe('3.9');
    expect(f(kv / 25, 3)).toBe('0.407');
    expect(f(Math.log(0.407) / Math.log(50), 3)).toBe('-0.230');
    expect(f(1 + Math.log(kv / 25) / Math.log(50), 3)).toBe('0.770');
    const c = text(card(l, '풀이 ②'));
    for (const s of ['x = 10.18 ÷ 16 = 0.636 → 약 64 % · 행정 1 % = 0.16 Kv → 0.16 ÷ 10.18 = 1.6 %',
      'x = 10.18 ÷ 63 = 0.162 → 약 16 % · 행정 1 % = 0.63 Kv → 0.63 ÷ 10.18 = 6.2 %',
      '63 ÷ 16 = 3.9배', 'x = 1 + ln 0.407 ÷ ln 50 = 1 − 0.230 = 0.770 → 약 77 %']) has(c, s);
    has(sum, '16 % 열림·행정 1 % 에 6.2 %');
  });

  it('퀴즈: q2 40 gpm(오답 160·2.5·10) · q4 10.2(오답 14.4·5.1·3.6) · q5 14 %(오답 2 %·71 %)', () => {
    expect(10 * 16).toBe(160);
    expect(10 / 4).toBe(2.5);
    expect(correct(quiz(l, 'IN18-q2'))).toBe('40 gpm');
    expect(f(7.2 / 0.5, 1)).toBe('14.4');
    expect(f(7.2 * Math.sqrt(0.5), 1)).toBe('5.1');
    expect(7.2 * 0.5).toBe(3.6);
    expect(correct(quiz(l, 'IN18-q4'))).toBe('10.2');
    expect([0, 2, 3].map((i) => opt('IN18-q4', i))).toEqual(['14.4', '5.1', '3.6']);
    expect(f(1 / Math.sqrt(50) * 100, 0)).toBe('14');
    expect(f(Math.sqrt(0.5) * 100, 0)).toBe('71');
    expect(correct(quiz(l, 'IN18-q5'))).toBe('14 %');
    expect(correct(quiz(l, 'IN18-q1')).startsWith('FC')).toBe(true);
  });

  it('누설 등급 Class IV = 정격 용량의 0.01 %', () => {
    has(text(card(l, '조절은 조절 밸브')), '**Class IV = 정격 용량의 0.01 %**');
  });
});
