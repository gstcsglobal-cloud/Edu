import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN03');
const all = allText(l);
const R = (t: number, b: number, eta: number) => Math.exp(-((t / eta) ** b));

describe('MN03 욕조 곡선과 와이블 — 숫자 검산', () => {
  it('F(η) = 1 − e^(−1) = 63.2 % (β 무관), R(η) = 36.8 %', () => {
    for (const b of [0.5, 1, 2, 3.5]) expect(fmt((1 - R(100, b, 100)) * 100, 1)).toBe('63.2');
    expect(fmt(R(1, 1, 1) * 100, 1)).toBe('36.8');
    has(all, '≈ **63.2 %**');
    expect(correct(quiz(l, 'MN03-q5'))).toBe('약 63.2 %');
  });

  it('풀이 ①: 메디안 랭크·ln 값·β ≈ 2.15·η ≈ 5,200 h (회귀), 두 끝점 2.146', () => {
    const t = [2000, 3500, 4500, 5500, 7000];
    const n = t.length;
    const F = t.map((_, i) => (i + 1 - 0.3) / (n + 0.4));
    const x = t.map(Math.log);
    const y = F.map((f) => Math.log(-Math.log(1 - f)));
    const ex = text(card(l, '풀이 ①'));
    expect(F.map((f) => fmt(f, 4))).toEqual(['0.1296', '0.3148', '0.5000', '0.6852', '0.8704']);
    expect(x.map((v) => fmt(v, 4))).toEqual(['7.6009', '8.1605', '8.4118', '8.6125', '8.8537']);
    expect(y.map((v) => fmt(v, 4))).toEqual(['-1.9745', '-0.9727', '-0.3665', '0.1448', '0.7145']);
    has(ex, '0.1296 · 0.3148 · 0.5000 · 0.6852 · 0.8704');
    has(ex, '7.6009 · 8.1605 · 8.4118 · 8.6125 · 8.8537');
    has(ex, '−1.9745 · −0.9727 · −0.3665 · 0.1448 · 0.7145');
    // 두 끝점 — 글은 4자리로 반올림한 값끼리 뺀다(정확값 2.6889)
    const r4 = (v: number) => Number(fmt(v, 4));
    expect(fmt(r4(y[4]) - r4(y[0]), 4)).toBe('2.6890');
    expect(fmt(y[4] - y[0], 3)).toBe('2.689');
    expect(fmt(x[4] - x[0], 4)).toBe('1.2528');
    expect(fmt((y[4] - y[0]) / (x[4] - x[0]), 2)).toBe('2.15');
    has(ex, '2.6890 ÷ 1.2528 ≈ 2.15');
    // 최소제곱(y on x)
    const mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n;
    const beta = x.reduce((s, xi, i) => s + (xi - mx) * (y[i] - my), 0) / x.reduce((s, xi) => s + (xi - mx) ** 2, 0);
    expect(fmt(beta, 2)).toBe('2.15');
    expect(fmt(beta, 3)).toBe('2.154');
    expect(fmt(mx, 4)).toBe('8.3279');
    expect(fmt(my, 4)).toBe('-0.4909');
    const lnEta = mx - my / beta;
    expect(fmt(lnEta, 3)).toBe('8.556');
    expect(Math.round(Math.exp(lnEta) / 100) * 100).toBe(5200);
    has(ex, '8.3279 − (−0.4909) ÷ 2.154 ≈ 8.556'); has(ex, '**5,200 h**');
  });

  it('풀이 ② β = 2, η = 10,000 h: R(5,000) 77.9 %, B10 3,246 h, 고장률 0.0001 → 0.0002 /h', () => {
    expect(fmt(R(5000, 2, 10000), 3)).toBe('0.779');
    const k = -Math.log(0.9);
    expect(fmt(k, 5)).toBe('0.10536');
    expect(fmt(Math.sqrt(k), 4)).toBe('0.3246');
    expect(Math.round(10000 * Math.sqrt(k))).toBe(3246);
    const h = (t: number) => (2 / 10000) * (t / 10000) ** (2 - 1);
    expect(h(5000)).toBeCloseTo(0.0001, 12);
    expect(h(10000)).toBeCloseTo(0.0002, 12);
    const ex = text(card(l, '풀이 ②'));
    for (const s of ['**0.779**', '0.10536', '0.3246', '**3,246 h**', '**0.0001 /h**', '**0.0002 /h**']) has(ex, s);
  });

  it('q4: 77.9 % · 오답 exp(−0.5) 60.7 / F 22.1 / 75.0', () => {
    expect(fmt(R(5000, 2, 10000) * 100, 1)).toBe('77.9');
    expect(fmt(Math.exp(-0.5) * 100, 1)).toBe('60.7');
    expect(fmt((1 - R(5000, 2, 10000)) * 100, 1)).toBe('22.1');
    expect(fmt((1 - 0.25) * 100, 1)).toBe('75.0');
    const q = quiz(l, 'MN03-q4');
    expect(q.options.map((o) => o.text)).toEqual(['약 60.7 %', '약 22.1 %', '약 77.9 %', '75.0 %']);
    expect(correct(q)).toBe('약 77.9 %');
  });

  it('q6: B10 3,246 h · 오답 1,054(√ 누락) / 1,000 / 6,321', () => {
    expect(Math.round(10000 * -Math.log(0.9))).toBe(1054);
    expect(Math.round(10000 * (1 - Math.exp(-1)))).toBe(6321);
    const q = quiz(l, 'MN03-q6');
    expect(q.options.map((o) => o.text)).toEqual(['약 1,054 h', '약 3,246 h', '1,000 h', '약 6,321 h']);
    expect(correct(q)).toBe('약 3,246 h');
  });

  it('Nowlan·Heap 6 패턴 4+2+5+7+14+68 = 100, 나이 관련 11 % / 나머지 89 %', () => {
    const p = [4, 2, 5, 7, 14, 68];
    expect(p.reduce((a, b) => a + b)).toBe(100);
    expect(4 + 2 + 5).toBe(11);
    expect(100 - 11).toBe(89);
    has(all, '약 11 %**(4 + 2 + 5 %)'); has(all, '약 89 %');
  });
});
