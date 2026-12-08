// TH06 이상 기체의 과정 — 단열 압축 온도 · 등온/단열/폴리트로픽 압축 일 · 실린더 급개방 · 등엔트로피 효율 · 2단 압축 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('TH06');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const R = 0.287, CP = 1.005, K = 1.4, X = (K - 1) / K;
const T1 = 293.15;
const Tad = (T: number, r: number, e = X) => T * r ** e;

describe('TH06 숫자 검산', () => {
  it('단열 1→7 bar: 7^0.286 = 1.744 · 511.1 K · 238 °C · 부피 0.249', () => {
    expect((7 ** X).toFixed(3)).toBe('1.744');
    expect(Tad(T1, 7).toFixed(1)).toBe('511.1');
    expect(Math.round(Tad(T1, 7) - 273.15)).toBe(238);
    expect((7 ** (-1 / K)).toFixed(3)).toBe('0.249');
    expect(X.toFixed(3)).toBe('0.286');
    const f = text(card(L, '단열 압축 온도'));
    expect(f).toContain('293.15 × 7^0.286 ≈ 293.15 × 1.744 ≈ **511.1 K ≈ 238 °C**');
    expect(all).toContain('7^(−1/1.4) ≈ 0.249');
  });

  it('실린더 급개방: 1 → 150 bar → 1,227 K(954 °C) · 압력비 4.2배', () => {
    const T = Tad(T1, 150);
    expect(Math.round(T)).toBe(1227);
    expect(Math.round(T - 273.15)).toBe(954);
    expect((150 ** X).toFixed(1)).toBe('4.2');
    expect(text(card(L, '실린더 밸브'))).toContain('293.15 × 150^(0.4/1.4) ≈ **1,227 K(약 954 °C)**');
    expect(quiz(L, 'TH06-q8').options[1].why).toContain('약 4.2배(약 1,227 K)');
  });

  it('풀이 ①: 등온 84.13 × 1.946 = 163.7 · 단열 1.005 × 218.0 = 219.1 · 1.34배 (TH02 219·164 와 같은 값)', () => {
    expect((R * T1).toFixed(2)).toBe('84.13');
    expect(Math.log(7).toFixed(3)).toBe('1.946');
    const wT = R * T1 * Math.log(7);
    expect(wT.toFixed(1)).toBe('163.7');
    const dT = Tad(T1, 7) - T1;
    expect(dT.toFixed(1)).toBe('218.0');
    const wS = CP * dT;
    expect(wS.toFixed(1)).toBe('219.1');
    expect((wS / wT).toFixed(2)).toBe('1.34');
    expect(Math.round(wS - wT)).toBe(55);
    const ex = text(card(L, '풀이 ①'));
    for (const s of ['84.13 × 1.946 ≈ 163.7 kJ/kg', '1.005 × 218.0 ≈ 219.1 kJ/kg', '219.1 ÷ 163.7 ≈ 1.34', '293.15 × 7^(0.4/1.4) ≈ 511.1 K']) expect(ex).toContain(s);
  });

  it('풀이 ②: n = 1.3 → 1.567 · 459.3 K · 186 °C · w 206.7 · q −39.7', () => {
    const n = 1.3, e = (n - 1) / n;
    expect((7 ** e).toFixed(3)).toBe('1.567');
    const T2 = Tad(T1, 7, e);
    expect(T2.toFixed(1)).toBe('459.3');
    expect(Math.round(T2 - 273.15)).toBe(186);
    const dT = T2 - T1;
    expect(dT.toFixed(2)).toBe('166.17');
    const w = (n / (n - 1)) * R * dT;
    expect(w.toFixed(1)).toBe('206.7');
    expect((CP * dT).toFixed(1)).toBe('167.0');
    expect((CP * dT - w).toFixed(1)).toBe('-39.7');
    // 밀폐계 식 q = c_v (n − k)/(n − 1) ΔT 도 같은 부호(내보냄)
    expect(0.718 * ((n - K) / (n - 1)) * dT).toBeLessThan(0);
    const ex = text(card(L, '풀이 ②'));
    for (const s of ['293.15 × 1.567 ≈ 459.3 K ≈ 186 °C', '(1.3 ÷ 0.3) × 0.287 × 166.17 ≈ 206.7 kJ/kg', '1.005 × 166.17 − 206.7 ≈ 167.0 − 206.7 ≈ −39.7 kJ/kg']) expect(ex).toContain(s);
  });

  it('등엔트로피 효율 0.8: 272.5 K 상승 · 565.6 K · 292 °C · 273.9 kJ/kg', () => {
    const dTs = Tad(T1, 7) - T1;
    const dTa = dTs / 0.8;
    expect(dTa.toFixed(1)).toBe('272.5');
    expect((T1 + dTa).toFixed(1)).toBe('565.6');
    expect(Math.round(T1 + dTa - 273.15)).toBe(292);
    expect((CP * dTa).toFixed(1)).toBe('273.9');
    const c = text(card(L, '등엔트로피 효율'));
    for (const s of ['218.0 ÷ 0.80 ≈ 272.5 K', '565.6 K ≈ **292 °C**', '1.005 × 272.5 ≈ **273.9 kJ/kg**']) expect(c).toContain(s);
  });

  it('2단 압축: √7 = 2.646 · 387.1 K(114 °C) · 94.4 × 2 = 188.8 · 13.8 % 절약', () => {
    const rm = Math.sqrt(7);
    expect(rm.toFixed(3)).toBe('2.646');
    const T2 = Tad(T1, rm);
    expect(T2.toFixed(1)).toBe('387.1');
    expect(Math.round(T2 - 273.15)).toBe(114);
    expect((T2 - T1).toFixed(2)).toBe('93.95');
    const w1 = CP * (T2 - T1);
    expect(w1.toFixed(1)).toBe('94.4');
    expect((2 * w1).toFixed(1)).toBe('188.8');
    const wS = CP * (Tad(T1, 7) - T1);
    expect((((wS - 2 * w1) / wS) * 100).toFixed(1)).toBe('13.8');
    const c = text(card(L, '다단 압축'));
    for (const s of ['≈ **2.646 bar**', '293.15 × 2.646^(0.4/1.4) ≈ 387.1 K ≈ **114 °C**', '1.005 × 93.95 ≈ 94.4 kJ/kg', '≈ **188.8 kJ/kg**', '**13.8 %**']) expect(c).toContain(s);
  });

  it('q4: 300.15 × 4^0.286 = 446 K · 오답 1/k 지수 808 K · °C 계산 313 K', () => {
    expect((4 ** X).toFixed(3)).toBe('1.486');
    expect(Math.round(Tad(300.15, 4))).toBe(446);
    expect(Math.round(Tad(300.15, 4) - 273.15)).toBe(173);
    expect(Math.round(Tad(300.15, 4, 1 / K))).toBe(808);
    expect(Math.round(27 * 4 ** X + 273.15)).toBe(313);
    expect(correct(quiz(L, 'TH06-q4'))).toBe('약 446 K');
    expect(opt('TH06-q4', 0)).toBe('약 808 K');
    expect(opt('TH06-q4', 2)).toBe('약 313 K');
  });

  it('q5: 등온 164 · 오답 219(단열) · 505(ln 빠짐) · 71(log10)', () => {
    expect(Math.round(R * T1 * Math.log(7))).toBe(164);
    expect(Math.round(CP * (Tad(T1, 7) - T1))).toBe(219);
    expect(Math.round(R * T1 * 6)).toBe(505);
    expect(Math.round(R * T1 * Math.log10(7))).toBe(71);
    expect(correct(quiz(L, 'TH06-q5'))).toBe('약 164 kJ');
    expect(opt('TH06-q5', 2)).toBe('약 505 kJ');
    expect(opt('TH06-q5', 3)).toBe('약 71 kJ');
  });

  it('q7: 효율 0.8 → 292 °C · 오답 곱함 194 °C · 섭씨 ÷0.8 298 °C', () => {
    const dTs = Tad(T1, 7) - T1;
    expect(Math.round(T1 + dTs / 0.8 - 273.15)).toBe(292);
    expect(Math.round(T1 + dTs * 0.8 - 273.15)).toBe(194);
    expect(Math.round(238 / 0.8)).toBe(298);
    expect(correct(quiz(L, 'TH06-q7'))).toBe('약 292 °C');
    expect(opt('TH06-q7', 0)).toBe('약 194 °C');
    expect(opt('TH06-q7', 1)).toBe('약 298 °C');
    expect(correct(quiz(L, 'TH06-q8'))).toContain('천천히 열어');
  });
});
