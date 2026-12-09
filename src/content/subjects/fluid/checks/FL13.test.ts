// FL13 펌프의 종류: 본문·풀이·문항·«왜?» 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL13');
const g = 9.81;
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const ns = (n: number, q: number, h: number) => n * Math.sqrt(q) / h ** 0.75;

describe('FL13 숫자 검산', () => {
  it('정량 펌프: 2.5 mL × 60 = 150 mL/min = 9.0 L/h, 50 % → 4.5 L/h', () => {
    expect(2.5 * 60).toBe(150);
    expect(150 * 60 / 1000).toBe(9);
    expect(9 * 0.5).toBe(4.5);
    const c = text(card(L, '정량 펌프 주입량'));
    for (const s of ['최대 주입량 = 2.5 × 60 = **150 mL/min**', '시간당 = 150 × 60 ÷ 1,000 = **9.0 L/h**', '스트로크 50 %로 하면 4.5 L/h']) expect(c).toContain(s);
  });

  it('풀이 ①: 6.0 ÷ 9.0 = 0.667 → 약 67 %, 확인 6.0 L/h', () => {
    expect(f(6 / 9, 3)).toBe('0.667');
    expect(f(2.5 * 0.667 * 60 * 60 / 1000, 1)).toBe('6.0');
    const c = text(card(L, '풀이 ①'));
    for (const s of ['2.5 mL × 60 = 150 mL/min', '150 mL/min × 60 ÷ 1,000 = 9.0 L/h', '6.0 ÷ 9.0 = 0.667', '66.7 % → 약 67 %', '2.5 × 0.667 × 60 × 60 ÷ 1,000 = 6.0 L/h']) expect(c).toContain(s);
  });

  it('비속도 예: 3,500 rpm·0.2 m³/min·25 m → 140 (√0.2 = 0.4472, 25^(3/4) = 11.18)', () => {
    expect(f(Math.sqrt(0.2), 4)).toBe('0.4472');
    expect(f(25 ** 0.75, 2)).toBe('11.18');
    expect(f(ns(3500, 0.2, 25), 1)).toBe('140.0');
    const c = text(card(L, '비속도 — 펌프 모양'));
    for (const s of ['√0.2 = 0.4472, 25^(3/4) = 11.18', 'Ns = 3,500 × 0.4472 ÷ 11.18 = **140**']) expect(c).toContain(s);
  });

  it('오일러 상한: u₂ = 27.49 m/s, 27.49² ÷ 9.81 = 77.0 m', () => {
    const u2 = Math.PI * 0.15 * 3500 / 60;
    expect(f(u2, 2)).toBe('27.49');
    expect(f(u2 ** 2 / g, 1)).toBe('77.0');
    const c = text(card(L, '오일러 펌프 방정식'));
    for (const s of ['u₂ = π × 0.15 × 3,500 ÷ 60 = 27.49 m/s', 'H = 27.49² ÷ 9.81 = **77.0 m**']) expect(c).toContain(s);
  });

  it('비중 1.5 약액 → 압력·동력 약 1.5배 (양정 같음)', () => {
    expect(all).toContain('토출 압력과 필요한 동력이 **약 1.5배**');
  });

  it('q3: 3 × 40 = 120 mL/min → 7.2 L/h · 오답 0.12 / 7,200 / 2', () => {
    expect(correct(quiz(L, 'FL13-q3'))).toBe(`${f(3 * 40 * 60 / 1000, 1)} L/h`);
    expect(opt('FL13-q3', 1).text).toBe(`${3 * 40 / 1000} L/h`);
    expect(opt('FL13-q3', 2).text).toBe(`${(3 * 40 * 60).toLocaleString('en-US')} L/h`);
    expect(opt('FL13-q3', 3).text).toBe(`${3 * 40 / 60} L/h`);
    expect(opt('FL13-q3', 0).why).toContain('3 × 40 = 120 mL/min → 120 × 60 ÷ 1,000 = 7.2 L/h');
  });

  it('q5: Ns 450 · 오답 225(H 그대로) / 900(√ 빠짐) / 약 89(4/3)', () => {
    expect(ns(1800, 4, 16)).toBeCloseTo(450, 9);
    expect(correct(quiz(L, 'FL13-q5'))).toBe('450');
    expect(opt('FL13-q5', 0).text).toBe(String(1800 * 2 / 16));
    expect(opt('FL13-q5', 1).text).toBe(String(1800 * 4 / 16 ** 0.75));
    expect(opt('FL13-q5', 2).text).toBe(`약 ${Math.round(1800 * 2 / 16 ** (4 / 3))}`);
    expect(f(16 ** (4 / 3), 1)).toBe('40.3');
  });

  it('q7: 20 × 15 ÷ 9.81 = 30.6 m · 오답 40.8 / 15.3 / 300', () => {
    expect(correct(quiz(L, 'FL13-q7'))).toBe(`약 ${f(20 * 15 / g, 1)} m`);
    expect(opt('FL13-q7', 0).text).toBe(`약 ${f(20 * 20 / g, 1)} m`);
    expect(opt('FL13-q7', 1).text).toBe(`약 ${f(20 * 15 / (2 * g), 1)} m`);
    expect(opt('FL13-q7', 3).text).toBe(`${20 * 15} m`);
  });
});
