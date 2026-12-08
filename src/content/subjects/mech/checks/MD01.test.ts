// MD01 힘·모멘트·평형 — 예제·문항 숫자를 다시 계산해 레슨 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';

const L = load('MD01');
const g = 9.80665;
const ex1 = text(card(L, '풀이 ①'));
const ex2 = text(card(L, '풀이 ②'));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;

const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

describe('MD01 숫자 검산', () => {
  it('400 kg 모듈 무게 3,922.66 N · 줄 힘 A 2,615.11 N / B 1,307.55 N · kgf 266.7 / 133.3', () => {
    const W = 400 * g;
    expect(shows(ex1, W, 2)).toBe(true);
    const FB = (W * 0.4) / 1.2;
    const FA = W - FB;
    expect(shows(ex1, FB, 2)).toBe(true);
    expect(shows(ex1, FA, 2)).toBe(true);
    expect(FA * 1.2).toBeCloseTo(W * 0.8, 6); // B점 기준 확인
    expect(shows(ex1, FA / g, 1) && shows(ex1, FB / g, 1)).toBe(true);
    expect(FA / FB).toBeCloseTo(2, 9);
    expect(card(L, '풀이 ①').answer).toContain('2,615 N');
    expect(card(L, '풀이 ①').answer).toContain('1,308 N');
    expect(shows(text(card(L, '힘과 하중')), W, 0)).toBe(true); // 3,923 N
  });

  it('풀이 ①·② 줄마다의 계산 줄(정확한 글자)', () => {
    const W = 400 * g, FB = (W * 0.4) / 1.2, FA = W - FB;
    expect(ex1).toContain(`= ${n(W, 2)} N (약 ${(W / 1000).toFixed(2)} kN)`);
    expect(ex1).toContain(`F_B = ${n(W, 2)} × 0.4 ÷ 1.2 = ${n(FB, 2)} N`);
    expect(ex1).toContain(`F_A = W − F_B = ${n(W, 2)} − ${n(FB, 2)} = ${n(FA, 2)} N`);
    expect(ex1).toContain(`F_A ≈ ${n(FA / g, 1)} kgf, F_B ≈ ${n(FB / g, 1)} kgf`);
    for (const deg of [30, 45, 60]) {
      const T = W / 2 / Math.cos((deg * Math.PI) / 180);
      expect(ex2).toContain(`θ = ${deg}°: T = ${n(W / 2, 2)} ÷ cos ${deg}° = ${n(T, 1)} N`);
    }
  });

  it('줄 각도별 장력 T = (W/2)/cos θ: 30° 2,264.7 · 45° 2,773.7 · 60° 3,922.7 N', () => {
    const half = (400 * g) / 2;
    expect(shows(ex2, half, 2)).toBe(true);
    for (const [deg, cos] of [[30, 0.866], [45, 0.707], [60, 0.5]] as const) {
      expect(Math.cos((deg * Math.PI) / 180)).toBeCloseTo(cos, 3);
      // 본문은 반올림한 cos 로 나눈 값을 적는다 — 참값과 0.05 % 안에서 같아야 한다
      const exact = half / Math.cos((deg * Math.PI) / 180);
      expect(Math.abs(half / cos - exact) / exact).toBeLessThan(5e-4);
      expect(shows(ex2, exact, 1)).toBe(true);
    }
  });

  it('시소·모멘트 기초: 30×2 = 40×d → 1.5 m · 50 N×0.4 m = 20, ×0.3 m = 15 N·m', () => {
    expect((30 * 2) / 40).toBe(1.5);
    expect(text(card(L, 'M = F × d'))).toContain('d = 1.5 m');
    const f = text(card(L, '토크 렌치는'));
    expect(f).toContain('**20 N·m**');
    expect(f).toContain('**15 N·m**');
    expect(1 - 15 / 20).toBe(0.25);
  });

  it('분포 하중 200 N/m × 3 m = 600 N @ 1.5 m', () => {
    expect(200 * 3).toBe(600);
    expect(text(card(L, '짝힘과 분포 하중'))).toContain('**600 N이 1.5 m 지점**');
  });

  it('연장 어댑터 보정 50 × 0.4/0.5 = 40 N·m', () => {
    expect((50 * 0.4) / (0.4 + 0.1)).toBeCloseTo(40, 9);
    expect(text(card(L, '연장 어댑터'))).toContain('**40 N·m**');
  });

  it('문항 정답·오답 숫자', () => {
    // q1: 100 × 0.25 = 25 · 오답 100/0.25 = 400 · 100 + 0.25 · 100 × 25 cm
    expect(correct(quiz(L, 'MD01-q1'))).toBe(`${100 * 0.25} N·m`);
    expect(opt('MD01-q1', 0)).toBe(`${100 / 0.25} N·m`);
    expect(opt('MD01-q1', 3)).toBe('2,500 N·m');
    // q2: 30×2/40 = 1.5 · 오답 40×2/30 = 2.67 · 30/40 = 0.75
    expect(correct(quiz(L, 'MD01-q2'))).toBe('1.5 m');
    expect(opt('MD01-q2', 0)).toBe(`${((40 * 2) / 30).toFixed(2)} m`);
    expect(opt('MD01-q2', 3)).toBe(`${30 / 40} m`);
    // q4: 50 × 0.3 = 15 · 오답 20×0.4/0.3 = 26.7
    expect(correct(quiz(L, 'MD01-q4'))).toBe(`${50 * 0.3} N·m`);
    expect(opt('MD01-q4', 2)).toBe(`${((20 * 0.4) / 0.3).toFixed(1)} N·m`);
    // q5: 600 N @ 1.5 m · 오답 200/3 = 66.7
    expect(correct(quiz(L, 'MD01-q5'))).toContain('600 N');
    expect(opt('MD01-q5', 3)).toContain(`${(200 / 3).toFixed(1)} N`);
    // q6: F_B = 6 × 0.5/1.5 = 2 → F_A = 4 kN
    const FB = (6 * 0.5) / 1.5;
    expect(FB).toBeCloseTo(2, 9);
    expect(correct(quiz(L, 'MD01-q6'))).toBe(`${Math.round(6 - FB)} kN`);
    // q7: (W/2)/cos60 = W
    expect(0.5 / Math.cos(Math.PI / 3)).toBeCloseTo(1, 9);
    expect(correct(quiz(L, 'MD01-q7'))).toBe('W');
  });
});
