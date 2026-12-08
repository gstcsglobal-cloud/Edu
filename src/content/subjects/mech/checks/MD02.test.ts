// MD02 지지·반력·마찰 — 예제·문항 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';

const L = load('MD02');
const g = 9.80665;
const opt = (id: string, i: number) => quiz(L, id).options[i].text;

const n = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

describe('MD02 숫자 검산', () => {
  it('펌프 베이스 150 kg: N 1,471 N · μs 0.4 → 588 N · μk 0.3 → 441 N', () => {
    const t = text(card(L, 'F ≤ μN'));
    const N = 150 * g;
    expect(shows(t, N, 0)).toBe(true);
    expect(shows(t, 0.4 * N, 0)).toBe(true);
    expect(shows(t, 0.3 * N, 0)).toBe(true);
    expect(Math.round((0.4 * N) / g)).toBe(60); // «약 60 kg 물체의 무게»
  });

  it('수직항력 예: 50 kg → 약 490 N', () => {
    expect(Math.round(50 * g)).toBe(490);
    expect(text(card(L, '반력 — 받침이'))).toContain('**490 N**');
  });

  it('풀이 ① 반력: R_B = (500×1 + 400×2)/4 = 325 N, R_A = 575 N (B 기준 검산 2,300)', () => {
    const t = text(card(L, '풀이 ①'));
    const RB = (500 * 1 + 100 * 4 * 2) / 4;
    const RA = 500 + 400 - RB;
    expect(RB).toBe(325);
    expect(RA).toBe(575);
    expect(500 * 3 + 400 * 2).toBe(RA * 4);
    for (const s of ['1,300 N·m', '325 N', '575 N', '2,300']) expect(t).toContain(s);
  });

  it('풀이 ② 브래킷(3-4-5): BC 1,666.7 N 압축 · AC 1,333.3 N 인장', () => {
    const t = text(card(L, '풀이 ②'));
    expect(Math.hypot(0.8, 0.6)).toBeCloseTo(1.0, 12);
    const bc = 1000 / 0.6;
    const ac = bc * 0.8;
    expect(shows(t, bc, 1)).toBe(true);
    expect(shows(t, ac, 1)).toBe(true);
    expect(card(L, '풀이 ②').answer).toContain(`${Math.round(bc).toLocaleString('en-US')} N(압축)`);
  });

  it('계산 줄(정확한 글자)', () => {
    const t1 = text(card(L, '풀이 ①'));
    expect(t1).toContain(`R_B = 1,300 ÷ 4 = ${1300 / 4} N`);
    expect(t1).toContain(`R_A = (500 + 400) − 325 = ${900 - 325} N`);
    const t2 = text(card(L, '풀이 ②'));
    expect(t2).toContain(`F_BC = ${n(1000 / 0.6, 1)} N`);
    expect(t2).toContain(`F_AC = F_BC × (0.8 ÷ 1.0) = ${n((1000 / 0.6) * 0.8, 1)} N`);
    const f = text(card(L, 'F ≤ μN'));
    expect(f).toContain(`N = 150 × 9.80665 = ${n(150 * g, 0)} N`);
    expect(f).toContain(`0.4 × ${n(150 * g, 0)} = **${Math.round(0.4 * 150 * g)} N**`);
    expect(f).toContain(`0.3 × ${n(150 * g, 0)} = **${Math.round(0.3 * 150 * g)} N**`);
  });

  it('벨트 마찰: e^(0.3π) = 2.57 · 257 N · e^(1.2π) = 43.4', () => {
    const t = text(card(L, '벨트 마찰'));
    expect(shows(t, Math.exp(0.3 * Math.PI), 2)).toBe(true);
    expect(t).toContain(`약 ${Math.round(100 * Math.exp(0.3 * Math.PI))} N`);
    expect(shows(t, Math.exp(1.2 * Math.PI), 1)).toBe(true);
  });

  it('앵커 마찰 합 10 × 0.3 × 500 = 1,500 N', () => {
    expect(10 * 0.3 * 500).toBe(1500);
    expect(text(card(L, '앵커를 민다'))).toContain('**1,500 N**');
  });

  it('문항 숫자', () => {
    // q2: 0.5 × 100 × g = 490.3 · 오답 980.7 · 1,961
    expect(correct(quiz(L, 'MD02-q2'))).toContain((0.5 * 100 * g).toFixed(1));
    expect(opt('MD02-q2', 1)).toContain((100 * g).toFixed(1));
    expect(opt('MD02-q2', 2)).toContain(Math.round((100 * g) / 0.5).toLocaleString('en-US'));
    // q4: R_B = 900 × 1/3 = 300, R_A = 600
    expect((900 * 1) / 3).toBe(300);
    expect(correct(quiz(L, 'MD02-q4'))).toBe('R_A = 600 N, R_B = 300 N');
    // q5: 200 × e^(0.25π) = 438.7 · 오답 200(1 + 0.25π) = 357 · 200/2.193 = 91
    const e = Math.exp(0.25 * Math.PI);
    expect(e.toFixed(3)).toBe('2.193');
    expect(quiz(L, 'MD02-q5').question).toContain('2.193');
    expect(correct(quiz(L, 'MD02-q5'))).toBe(`약 ${Math.round(200 * e)} N`);
    expect(quiz(L, 'MD02-q5').options[0].why).toContain((200 * e).toFixed(1));
    expect(opt('MD02-q5', 1)).toBe(`약 ${Math.round(200 * (1 + 0.25 * Math.PI))} N`);
    expect(opt('MD02-q5', 3)).toBe(`약 ${Math.round(200 / e)} N`);
  });
});
