// MT16 방식과 재료 선정 — 부식 여유·희생 양극 수명(패러데이)·LCC(단순 합·현재 가치)를 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText, fc, NA } from './_mt';

const { L, has } = lessonText('MT16');
const F = 1.602176634e-19 * NA;
const YEAR_S = 365 * 24 * 3600;
const Zn = 65.38, Al = 26.982; // IUPAC 2021

describe('MT16 숫자 검산', () => {
  it('부식 여유 0.1 × 20 = 2.0 · 4.0 + 2.0 = 6.0 · q2 2.25 와 오답', () => {
    expect((0.1 * 20).toFixed(1)).toBe('2.0');
    has('0.1 × 20 = **2.0 mm**');
    has('4.0 + 2.0 = **6.0 mm 이상**');
    expect((0.15 * 15).toFixed(2)).toBe('2.25');
    expect((0.15 / 15).toFixed(2)).toBe('0.01');
    expect((0.15 + 15).toFixed(2)).toBe('15.15');
    expect((0.15 * 150).toFixed(1)).toBe('22.5');
    expect(correct(quiz(L, 'MT16-q2'))).toBe('2.25 mm');
  });

  it('풀이 ①: 1 A·1년 아연 10,685 g · 534 g/년 · 4,250 g · 7.96년 · 전자 1개면 약 4년', () => {
    expect(fc(F, 0)).toBe('96,485');
    const m = (YEAR_S * Zn) / (2 * 96485);
    expect(fc(m)).toBe('10,685');
    expect(fc((YEAR_S * Zn) / (2 * F))).toBe('10,685');
    const perYear = m * 0.05;
    expect(perYear.toFixed(0)).toBe('534');
    expect((5.0 * 0.85 * 1000).toFixed(0)).toBe('4250');
    expect((4250 / 534).toFixed(2)).toBe('7.96');
    expect((4250 / perYear).toFixed(2)).toBe('7.96');
    expect((4250 / (2 * perYear)).toFixed(1)).toBe('4.0');
    expect((m / 1000).toFixed(1)).toBe('10.7');
    const tx = text(card(L, '아연 희생 양극은 몇 년'));
    for (const s of ['1 × 31,536,000 = 31,536,000 C', '31,536,000 × 65.38 ÷ (2 × 96,485) = 10,685 g ≈ 10.7 kg', '10,685 × 0.050 = 534 g/년', '5.0 kg × 0.85 = 4.25 kg = 4,250 g', '4,250 ÷ 534 = 7.96 → 약 8년', '철은 9.13 g, 아연은 10.7 g']) expect(tx).toContain(s);
  });

  it('알루미늄 1 A·1년 약 2.94 kg', () => {
    expect(((YEAR_S * Al) / (3 * 96485) / 1000).toFixed(2)).toBe('2.94');
    has('약 2.94 kg 으로 아연(10.7 kg)');
  });

  it('q5: 0.214 kg/년 · 2.55 kg · 11.9 → 약 12년 · 오답 14.0 / 6.0 / 0.01', () => {
    const r = 10.7 * 0.02;
    expect(r.toFixed(3)).toBe('0.214');
    expect((3.0 * 0.85).toFixed(2)).toBe('2.55');
    expect((2.55 / r).toFixed(1)).toBe('11.9');
    expect((3.0 / r).toFixed(1)).toBe('14.0');
    expect((2.55 / (2 * r)).toFixed(1)).toBe('6.0');
    expect((2.55 / (10.7 * 20)).toFixed(2)).toBe('0.01');
    const q = quiz(L, 'MT16-q5');
    expect(correct(q)).toBe('약 12년');
    expect(q.options[3].why).toContain('2.55 ÷ 0.214 = 11.9');
  });

  it('풀이 ②: A 56 + 18 = 74 · B 46 · 차이 28 · 38 %', () => {
    const A = 14 * 4 + 6 * 3, B = 36 + 1 * 10;
    expect([A, B, A - B]).toEqual([74, 46, 28]);
    expect((28 / 74).toFixed(3)).toBe('0.378');
    const tx = text(card(L, '10년 수명 주기 비용'));
    for (const s of ['14 × 4 = 56', '교체 3번 × 6 = 18', '56 + 18 = 74', '36 + 10 = 46', '28 ÷ 74 = 0.378']) expect(tx).toContain(s);
  });

  it('현재 가치: 10 ÷ 1.05⁵ = 7.84 · r 5 % 로 A 약 61 / B 약 44', () => {
    expect((1.05 ** 5).toFixed(3)).toBe('1.276');
    expect((10 / 1.05 ** 5).toFixed(2)).toBe('7.84');
    const pv = (c: number, n: number) => c / 1.05 ** n;
    const A = 14 + [2.5, 5, 7.5].reduce((a, n) => a + pv(20, n), 0);
    let B = 36;
    for (let n = 1; n <= 10; n++) B += pv(1, n);
    expect(Math.round(A)).toBe(61);
    expect(Math.round(B)).toBe(44);
    has('10 ÷ 1.05⁵ = 10 ÷ 1.276 = 7.84');
    has('A 약 61, B 약 44');
  });

  it('MT12 와 같은 글자: 전위 · 철–아연 0.32 V · 강 12 × 10⁻⁶ /K(MD06)', () => {
    for (const s of ['마그네슘 −2.37, 아연 −0.76, 알루미늄 −1.66 V', '철–아연 0.32 V', '약 12 × 10⁻⁶ /K']) has(s);
  });
});
