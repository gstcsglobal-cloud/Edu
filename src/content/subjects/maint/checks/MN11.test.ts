import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN11');
const all = allText(l);
const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
const pois = (m: number, k: number) => Math.exp(-m) * m ** k / fact(k);
const cdf = (m: number, k: number) => { let s = 0; for (let i = 0; i <= k; i++) s += pois(m, i); return s; };

describe('MN11 예비품·자재 관리 — 숫자 검산', () => {
  it('재주문점 기초: 3 × 4 + 4 = 16 · q2 5 × 3 + 6 = 21 (오답 15 / 11 / 90)', () => {
    expect(3 * 4 + 4).toBe(16); has(all, '3 × 4 + 4 = **16개**');
    expect(5 * 3 + 6).toBe(21); expect(5 * 3).toBe(15); expect(5 + 6).toBe(11); expect(5 * 3 * 6).toBe(90);
    expect(correct(quiz(l, 'MN11-q2'))).toBe('21개');
  });

  it('UV 센서: 24 ÷ 52 = 0.46/주, m = 24 × 6 ÷ 52 = 2.77', () => {
    expect(fmt(24 / 52, 2)).toBe('0.46'); expect(fmt(24 * 6 / 52, 2)).toBe('2.77');
    has(all, '24 ÷ 52 ≈ **0.46개/주**'); has(all, '24 × 6 ÷ 52 ≈ **2.77개**');
  });

  it('풀이 ①: √2.77 = 1.66 · 1.65 × 1.66 = 2.75 · 5.52 → 6 · 포아송 누적표 · 6개 97.68 % · 3개 69.9 %', () => {
    const m = 24 * 6 / 52;
    expect(fmt(Math.sqrt(2.77), 3)).toBe('1.664'); expect(fmt(Math.sqrt(m), 2)).toBe('1.66');
    expect(fmt(1.65 * 1.664, 2)).toBe('2.75');
    expect(fmt(1.65 * Math.sqrt(m), 2)).toBe('2.75');
    expect(fmt(m + 1.65 * Math.sqrt(m), 2)).toBe('5.51'); // 정확값 5.515
    expect(fmt(2.77 + 2.75, 2)).toBe('5.52');
    expect(Math.ceil(m + 1.65 * Math.sqrt(m))).toBe(6);
    const c = [0, 1, 2, 3, 4, 5, 6].map((k) => fmt(cdf(m, k), 4));
    expect(c).toEqual(['0.0627', '0.2364', '0.4768', '0.6988', '0.8524', '0.9375', '0.9768']);
    expect(cdf(m, 5) < 0.95 && cdf(m, 6) >= 0.95).toBe(true);
    const ex = text(card(l, '풀이 ①'));
    for (const s of ['√2.77 = 1.664', '1.65 × 1.664 = 2.75개', '2.77 + 2.75 = 5.52', '0개까지 0.0627 · 1개 0.2364 · 2개 0.4768 · 3개 0.6988 · 4개 0.8524 · 5개 0.9375 · 6개 0.9768', '**6개**면 97.68 %', '69.9 %']) has(ex, s);
  });

  it('풀이 ②: ABC 누적 비율 · 합계 3,550 · EOQ √64 = 8 · 연 3회', () => {
    const v = [4 * 300, 3 * 250, 24 * 30, 10 * 40, 40 * 5, 30 * 4, 200 * 0.5, 300 * 0.2];
    expect(v).toEqual([1200, 750, 720, 400, 200, 120, 100, 60]);
    const tot = v.reduce((a, b) => a + b);
    expect(tot).toBe(3550);
    let acc = 0; const cum = v.map((x) => { acc += x; return fmt(acc / tot * 100, 1); });
    expect(cum).toEqual(['33.8', '54.9', '75.2', '86.5', '92.1', '95.5', '98.3', '100.0']);
    expect(30 * 0.25).toBe(7.5);
    expect(2 * 24 * 10 / 7.5).toBe(64); expect(Math.sqrt(64)).toBe(8); expect(24 / 8).toBe(3);
    const ex = text(card(l, '풀이 ②'));
    for (const s of ['= **3,550만 원**', '1,200 → 33.8 % · 1,950 → 54.9 % · 2,670 → **75.2 %** · 3,070 → 86.5 % · 3,270 → 92.1 % · 3,390 → 95.5 % · 3,490 → 98.3 %', '√(2 × 24 × 10 ÷ 7.5) = √64 = **8개**', '24 ÷ 8 = 3번']) has(ex, s);
  });

  it('리드 타임 흔들림: 2.769 + 1.917 → σ 2.165 → SS 3.57 → ROP 6.34 → 7', () => {
    const d = 24 / 52;
    expect(fmt(d, 4)).toBe('0.4615');
    expect(fmt(6 * d, 3)).toBe('2.769');
    expect(fmt(d ** 2, 4)).toBe('0.2130');
    expect(fmt(d ** 2 * 9, 3)).toBe('1.917');
    const sig = Math.sqrt(6 * d + d * d * 9);
    expect(fmt(6 * d + d * d * 9, 3)).toBe('4.686');
    expect(fmt(sig, 3)).toBe('2.165');
    expect(fmt(1.65 * sig, 2)).toBe('3.57');
    expect(fmt(6 * d + 1.65 * sig, 2)).toBe('6.34');
    expect(Math.ceil(6 * d + 1.65 * sig)).toBe(7);
    for (const s of ['6 × 0.4615 = 2.769', '0.4615² × 3² = 0.2130 × 9 = 1.917', '√(2.769 + 1.917) = √4.686 = 2.165', '1.65 × 2.165 = 3.57개', '2.77 + 3.57 = 6.34 → **7개**']) has(all, s);
  });

  it('중요 예비품: 300 × 0.25 = 75 · 3,000 ÷ 10 = 300 · 3,000 ÷ 30 = 100 · 공용 3.3 vs 2.33', () => {
    expect(300 * 0.25).toBe(75); expect(3000 / 10).toBe(300); expect(3000 / 30).toBe(100);
    expect(fmt(1.65 * 1 * 2, 1)).toBe('3.3'); expect(fmt(1.65 * Math.sqrt(2), 2)).toBe('2.33');
    for (const s of ['**75만 원/년**', '3,000 ÷ 10 = **300만 원/년**', '1.65 × 1 × 2 = 3.3개', '1.65 × √2 ≈ 2.33개']) has(all, s);
  });

  it('q4: √1,000 ≈ 31.6 → 32 · 오답 √500 22.4 / 1,000 / 100', () => {
    expect(fmt(Math.sqrt(2 * 200 * 5 / 2), 1)).toBe('31.6');
    expect(fmt(Math.sqrt(200 * 5 / 2), 1)).toBe('22.4');
    expect(200 / 2).toBe(100);
    expect(correct(quiz(l, 'MN11-q4'))).toBe('약 32개');
  });

  it('q5: m = 2, 재고 3 → 85.7 % · 오답 67.7 / 18.0 · 넘칠 확률 약 14 %', () => {
    expect(fmt(Math.exp(-2), 4)).toBe('0.1353');
    expect(fmt(cdf(2, 3) * 100, 1)).toBe('85.7');
    expect(fmt(cdf(2, 2) * 100, 1)).toBe('67.7');
    expect(fmt(pois(2, 3) * 100, 1)).toBe('18.0');
    expect(Math.round((1 - cdf(2, 3)) * 100)).toBe(14);
    expect(correct(quiz(l, 'MN11-q5'))).toBe('약 85.7 %');
  });
});
