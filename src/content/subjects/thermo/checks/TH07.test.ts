// TH07 제2법칙·카르노 — 카르노 효율·COP · 칠러 응축 열 · 발명 검증 · 공기 표준 사이클 · 폐열 상한 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('TH07');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const K = (c: number) => c + 273.15;
const eta = (TL: number, TH: number) => 1 - TL / TH;
const pct = (x: number) => (x * 100).toFixed(1);

describe('TH07 숫자 검산', () => {
  it('카르노 1,000 °C / 25 °C = 76.6 % · °C 오답 97.5 %', () => {
    expect(pct(eta(K(25), K(1000)))).toBe('76.6');
    expect(pct(1 - 25 / 1000)).toBe('97.5');
    const f = text(card(L, '카르노 효율 — 넘을 수 없는'));
    expect(f).toContain('1 − 298.15/1,273.15 ≈ **0.766 → 76.6 %**');
    expect(f).toContain('1 − 25/1,000 = 97.5 %');
  });

  it('칠러: COP 4 · 응축 12.5 kW · 카르노 9.27 · 43 %', () => {
    expect(10 / 2.5).toBe(4);
    expect(10 + 2.5).toBe(12.5);
    const cop = K(5) / (K(35) - K(5));
    expect(cop.toFixed(2)).toBe('9.27');
    expect(Math.round((4 / cop) * 100)).toBe(43);
    const f = text(card(L, '칠러는 열을'));
    for (const s of ['10 ÷ 2.5 = 4', '10 + 2.5 = **12.5 kW**', '278.15 ÷ (308.15 − 278.15) ≈ **9.27**', '약 43 %']) expect(f).toContain(s);
  });

  it('풀이 ①: 450/20 °C → 0.405 · 59.5 % · 일 59.5 · 버림 40.5 · °C 오답 95.6 %', () => {
    expect((K(20) / K(450)).toFixed(3)).toBe('0.405');
    const e = eta(K(20), K(450));
    expect(pct(e)).toBe('59.5');
    expect((100 - 100 * e).toFixed(1)).toBe('40.5');
    expect(pct(1 - 20 / 450)).toBe('95.6');
    const ex = text(card(L, '풀이 ①'));
    for (const s of ['1 − 293.15 ÷ 723.15 ≈ 1 − 0.405 ≈ 0.595 → 59.5 %', '0.595 × 100 kW ≈ 59.5 kW', '≈ 40.5 kW', '1 − 20 ÷ 450 ≈ 95.6 %']) expect(ex).toContain(s);
  });

  it('풀이 ②: −20/30 °C → COP_R 5.06 · COP_HP 6.06 · 0.99 kW · 5.99 kW', () => {
    const cr = K(-20) / 50, ch = K(30) / 50;
    expect(cr.toFixed(2)).toBe('5.06');
    expect(ch.toFixed(2)).toBe('6.06');
    expect(ch - cr).toBeCloseTo(1, 10);
    expect((5 / cr).toFixed(2)).toBe('0.99');
    expect((5 + 5 / cr).toFixed(2)).toBe('5.99');
    const ex = text(card(L, '풀이 ②'));
    for (const s of ['253.15 ÷ 50 ≈ 5.06', '303.15 ÷ 50 ≈ 6.06', '5 ÷ 5.063 ≈ 0.99 kW', '5 + 0.99 ≈ 5.99 kW']) expect(ex).toContain(s);
  });

  it('공기 표준: 오토 r=8 56.5 % · 디젤 r=18 ρ=2 63.2 % · 브레이턴 r_p=10 48.2 %', () => {
    const k = 1.4;
    expect(pct(1 - 8 ** -(k - 1))).toBe('56.5');
    const diesel = 1 - (1 / 18 ** (k - 1)) * ((2 ** k - 1) / (k * (2 - 1)));
    expect(pct(diesel)).toBe('63.2');
    expect(pct(1 - 10 ** -((k - 1) / k))).toBe('48.2');
    const c = text(card(L, '동력 사이클 요약'));
    for (const s of ['1 − 8^(−0.4) ≈ **56.5 %**', '약 **63.2 %**', '1 − 10^(−0.286) ≈ **48.2 %**']) expect(c).toContain(s);
  });

  it('Curzon–Ahlborn 51.6 % · 60 °C 폐열 상한 10.5 %', () => {
    expect(pct(1 - Math.sqrt(K(25) / K(1000)))).toBe('51.6');
    expect(pct(eta(K(25), K(60)))).toBe('10.5');
    const c = text(card(L, '실제 효율이 카르노보다'));
    expect(c).toContain('1 − √(298.15/1,273.15) ≈ **51.6 %**');
    expect(c).toContain('1 − 298.15/333.15 ≈ **10.5 %**');
    expect(all).toContain('3 + 1 = 4');
  });

  it('퀴즈 산술', () => {
    expect(correct(quiz(L, 'TH07-q2'))).toBe('약 76.6 %');
    expect(pct(K(25) / K(1000))).toBe('23.4');
    expect(opt('TH07-q2', 1)).toBe('약 23.4 %');
    expect(correct(quiz(L, 'TH07-q3'))).toBe('12.5 kW');
    expect(10 - 2.5).toBe(7.5);
    expect(correct(quiz(L, 'TH07-q5'))).toBe('약 9.27');
    expect((K(35) / 30).toFixed(2)).toBe('10.27');
    expect((5 / 30).toFixed(2)).toBe('0.17');
    expect(eta(K(5), K(35)).toFixed(3)).toBe('0.097');
    expect(opt('TH07-q5', 1)).toBe('약 10.27');
    expect(opt('TH07-q5', 3)).toBe('약 0.097');
    expect(eta(300, 600)).toBe(0.5);
    expect(correct(quiz(L, 'TH07-q6'))).toContain('50 %');
    expect(correct(quiz(L, 'TH07-q7'))).toBe('약 60.2 %');
    expect(pct(1 - 10 ** -0.4)).toBe('60.2');
    expect(pct(10 ** -0.4)).toBe('39.8');
    expect(pct(1 - 1 / 10)).toBe('90.0');
    expect(opt('TH07-q7', 0)).toBe('약 90.0 %');
    expect(pct(eta(K(25), K(40)))).toBe('4.8');
    expect(correct(quiz(L, 'TH07-q8'))).toContain('약 4.8 %');
  });
});
