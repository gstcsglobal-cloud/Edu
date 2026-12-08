// TH08 엔트로피·엑서지 — Q/T · 열전달 엔트로피 생성 · 이상기체 Δs · 교축 · 흐름 엑서지(퀜치) 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('TH08');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const CP = 1.005, CV = 0.718, R = 0.287, T0 = 298.15;
const ds = (T1: number, T2: number, P1: number, P2: number) => CP * Math.log(T2 / T1) - R * Math.log(P2 / P1);
const psi = (T: number) => CP * (T - T0 - T0 * Math.log(T / T0));

describe('TH08 숫자 검산', () => {
  it('증발 2,257 ÷ 373.15 = 6.05 kJ/K', () => {
    expect((2257 / 373.15).toFixed(2)).toBe('6.05');
    expect(all).toContain('2,257 ÷ 373.15 ≈ **6.05 kJ/K**');
  });

  it('1 kJ 1,000 K → 300 K: +0.00233 kJ/K · 301→300 K 0.000011', () => {
    expect((1 / 300 - 1 / 1000).toFixed(5)).toBe('0.00233');
    expect((1 / 300 - 1 / 301).toFixed(6)).toBe('0.000011');
    const c = text(card(L, '엔트로피 장부'));
    expect(c).toContain('≈ **+0.00233 kJ/K (+2.33 J/K)**');
    expect(all).toContain('1/300 − 1/301 ≈ 0.000011');
  });

  it('정압 20→120 °C: ln 0.2935 · 0.295 · TH06 단열 Δs ≈ 0 (0.5588 − 0.5585)', () => {
    expect(Math.log(393.15 / 293.15).toFixed(4)).toBe('0.2935');
    expect(ds(293.15, 393.15, 1, 1).toFixed(3)).toBe('0.295');
    expect(text(card(L, '이상기체의 엔트로피 변화'))).toContain('1.005 × 0.2935 ≈ **0.295 kJ/(kg·K)**');
    const T2 = 293.15 * 7 ** (0.4 / 1.4);
    expect((CP * Math.log(T2 / 293.15)).toFixed(4)).toBe('0.5588');
    expect((R * Math.log(7)).toFixed(4)).toBe('0.5585');
    expect(Math.abs(ds(293.15, T2, 1, 7))).toBeLessThan(0.0005);
    expect(all).toContain('0.5588 − 0.5585 ≈ 0');
  });

  it('풀이 ①: 0.2950 − 0.4619 = −0.167', () => {
    expect((CP * Math.log(393.15 / 293.15)).toFixed(4)).toBe('0.2950');
    expect(Math.log(5).toFixed(4)).toBe('1.6094');
    expect((R * Math.log(5)).toFixed(4)).toBe('0.4619');
    expect(ds(293.15, 393.15, 1, 5).toFixed(3)).toBe('-0.167');
    const ex = text(card(L, '풀이 ①'));
    for (const s of ['1.005 × 0.2935 ≈ 0.2950', '0.287 × 1.6094 ≈ 0.4619', '0.2950 − 0.4619 ≈ −0.167']) expect(ex).toContain(s);
  });

  it('풀이 ②: 교축 7→1 bar 0.5585 · 293.15 × 0.5585 = 163.7 (= TH06 등온 압축 일)', () => {
    const s = R * Math.log(7);
    expect(s.toFixed(4)).toBe('0.5585');
    expect((293.15 * s).toFixed(1)).toBe('163.7');
    expect((R * 293.15 * Math.log(7)).toFixed(1)).toBe('163.7');
    const ex = text(card(L, '풀이 ②'));
    for (const s2 of ['0.287 × 1.946 ≈ 0.5585', '293.15 × 0.5585 ≈ 163.7 kJ/kg']) expect(ex).toContain(s2);
  });

  it('엑서지: 1,000 °C 979.9 · 432.8 · 544.9(56 %) · 60 °C 35.2 · 1.92(5 %) · 파괴 99 % 넘음', () => {
    const T = 1273.15;
    expect((CP * 975).toFixed(1)).toBe('979.9');
    expect((T0 * Math.log(T / T0)).toFixed(1)).toBe('432.8');
    expect(psi(T).toFixed(1)).toBe('544.9');
    expect(Math.round((psi(T) / (CP * 975)) * 100)).toBe(56);
    expect((CP * 35).toFixed(1)).toBe('35.2');
    expect(psi(333.15).toFixed(2)).toBe('1.92');
    expect(Math.round((psi(333.15) / (CP * 35)) * 100)).toBe(5);
    expect((psi(T) - psi(333.15)) / psi(T)).toBeGreaterThan(0.99);
    const c = text(card(L, '엑서지 파괴'));
    for (const s of ['1.005 × 975 ≈ **979.9 kJ/kg**', '1.005 × [975 − 432.8] ≈ **544.9 kJ/kg**', '열의 약 56 %', '1.005 × 35 ≈ 35.2 kJ/kg', '≈ **1.92 kJ/kg**', '열의 약 5 %', '**99 % 넘게 파괴**']) expect(c).toContain(s);
    expect(all).toContain('2,326 K');
  });

  it('퀴즈 산술', () => {
    expect(correct(quiz(L, 'TH08-q1'))).toBe('약 6.05 kJ/K');
    expect((2257 / 100).toFixed(1)).toBe('22.6');
    expect(Math.round((2257 * 373.15) / 1000)).toBe(842);
    expect(opt('TH08-q1', 2)).toBe('약 842,000 kJ/K');
    const r = 600.15 / 300.15;
    expect(Math.log(r).toFixed(3)).toBe('0.693');
    expect((CP * Math.log(r)).toFixed(3)).toBe('0.696');
    expect((CP * Math.log10(r)).toFixed(3)).toBe('0.302');
    expect((CP * Math.log(327 / 27)).toFixed(2)).toBe('2.51');
    expect((CV * Math.log(r)).toFixed(3)).toBe('0.498');
    expect(correct(quiz(L, 'TH08-q4'))).toBe('약 0.696 kJ/(kg·K)');
    expect(opt('TH08-q4', 0)).toBe('약 0.302 kJ/(kg·K)');
    expect(opt('TH08-q4', 1)).toBe('약 2.51 kJ/(kg·K)');
    expect(opt('TH08-q4', 2)).toBe('약 0.498 kJ/(kg·K)');
    expect((R * Math.log(5)).toFixed(3)).toBe('0.462');
    expect((R * 4).toFixed(3)).toBe('1.148');
    expect(correct(quiz(L, 'TH08-q5'))).toBe('약 +0.462 kJ/(kg·K)');
    expect(opt('TH08-q5', 3)).toBe('약 +1.148 kJ/(kg·K)');
    expect(Math.round(psi(1273.15))).toBe(545);
    expect(Math.round(CP * 975)).toBe(980);
    expect(Math.round(CP * T0 * Math.log(1273.15 / T0))).toBe(435);
    expect((975 - T0 * Math.log(1273.15 / T0)).toFixed(1)).toBe('542.2');
    expect(correct(quiz(L, 'TH08-q7'))).toBe('약 545 kJ');
    expect(opt('TH08-q7', 2)).toBe('약 435 kJ');
    expect(correct(quiz(L, 'TH08-q8'))).toContain('의도된 선택');
  });
});
