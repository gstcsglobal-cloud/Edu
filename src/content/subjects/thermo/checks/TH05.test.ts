// TH05 이상 기체와 비열 — R = R̄/M · 마이어 관계 · 비열비 · SLM 가열 · 평균 비열 · 배기 혼합 물성 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { cp, sensibleH, R as RBAR } from '../../../../engine';

const L = load('TH05');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const CP_AIR = 1.005, CV_AIR = 0.718, R_AIR = 0.287;
const M = { air: 28.96, N2: 28.014, CO2: 44.009, H2O: 18.015, H2: 2.016 };

describe('TH05 숫자 검산', () => {
  it('R = R̄/M: 공기 0.287 · N2 0.297 · H2 4.124 · v(20 °C) 0.830', () => {
    expect((RBAR / M.air).toFixed(3)).toBe('0.287');
    expect((RBAR / M.N2).toFixed(3)).toBe('0.297');
    expect((RBAR / M.H2).toFixed(3)).toBe('4.124');
    expect(((R_AIR * 293.15) / 101.325).toFixed(3)).toBe('0.830');
    expect(all).toContain('0.287 × 293.15 ÷ 101.325 ≈ **0.830 m³/kg**');
    expect(all).toContain('8.314 ÷ 2.016 ≈ **4.124 kJ/(kg·K)**');
  });

  it('마이어·비열비: 1.005 − 0.718 = 0.287 · k 1.40 · c_v = R/(k−1) 0.718 · c_p 1.005 · 음속 343', () => {
    expect(CP_AIR - CV_AIR).toBeCloseTo(0.287, 10);
    expect((CP_AIR / CV_AIR).toFixed(2)).toBe('1.40');
    expect((R_AIR / 0.4 + 1e-9).toFixed(3)).toBe('0.718'); // 0.7175 반올림
    expect(((1.4 * R_AIR) / 0.4 + 1e-9).toFixed(3)).toBe('1.005'); // 1.0045 반올림
    expect(Math.round(Math.sqrt(1.4 * 287 * 293.15))).toBe(343);
    const f = text(card(L, 'c_p − c_v = R'));
    for (const s of ['1.005 − 0.718 = **0.287 kJ/(kg·K)**', '1.005 ÷ 0.718 ≈ **1.40**', '0.287 ÷ 0.4 ≈ 0.718', '1.4 × 0.287 ÷ 0.4 ≈ 1.005']) expect(f).toContain(s);
    expect(all).toContain('343 m/s');
  });

  it('k 모양별: Ar 5/3 · N2 7/5(엔진 29.12) · CO2 1.29(엔진 37.14)', () => {
    const k = (c: number) => c / (c - RBAR);
    expect(cp('Ar', 298.15).toFixed(2)).toBe('20.79');
    expect(cp('N2', 298.15).toFixed(2)).toBe('29.12');
    expect(cp('CO2', 298.15).toFixed(2)).toBe('37.14');
    expect(cp('O2', 298.15).toFixed(2)).toBe('29.38');
    expect(k(20.79).toFixed(2)).toBe('1.67');
    expect(k(29.12).toFixed(2)).toBe('1.40');
    expect(k(37.14).toFixed(2)).toBe('1.29');
    const c = text(card(L, '기체마다 다른 k'));
    for (const s of ['k ≈ **1.67**', 'k ≈ **1.40**', 'k ≈ **1.29**']) expect(c).toContain(s);
  });

  it('현장: 공기 몰 열용량 1.005 × 28.96 = 29.10 · 100 SLM 0.07436 mol/s → N2 216.5 W · CDA 216.4 W · Ar 71 % · kg당 3.5 %', () => {
    const cpAirMol = CP_AIR * M.air;
    expect(cpAirMol.toFixed(2)).toBe('29.10');
    const n = 100 / 60 / 22.414;
    expect(n.toFixed(5)).toBe('0.07436');
    expect((n * 29.12 * 100).toFixed(1)).toBe('216.5');
    expect((n * cpAirMol * 100).toFixed(1)).toBe('216.4');
    expect(Math.round((20.79 / 29.12) * 100)).toBe(71);
    expect(((1.04 / CP_AIR - 1) * 100).toFixed(1)).toBe('3.5');
    const f = text(card(L, 'CDA와 N2'));
    for (const s of ['1.005 × 28.96 ≈ **29.10 J/(mol·K)**', '100 ÷ 60 ÷ 22.414 = 0.07436 mol/s', '0.07436 × 29.12 × 100 ≈ **216.5 W**', '0.07436 × 29.10 × 100 ≈ **216.4 W**', '20.79 ÷ 29.12 ≈ 71 %', '약 3.5 %']) expect(f).toContain(s);
  });

  it('정압 가열 분배: 0.718/1.005 = 71 % · 0.287/1.005 = 29 %', () => {
    expect(Math.round((CV_AIR / CP_AIR) * 100)).toBe(71);
    expect(Math.round((R_AIR / CP_AIR) * 100)).toBe(29);
    const c = text(card(L, '1/k 의 뜻'));
    expect(c).toContain('0.718 ÷ 1.005 ≈ **71 %**');
    expect(c).toContain('0.287 ÷ 1.005 ≈ **29 %**');
  });

  it('풀이 ①: Q 201 · ΔU 143.6 · W 57.4 = mRΔT', () => {
    expect(2 * CP_AIR * 100).toBeCloseTo(201, 10);
    expect(2 * CV_AIR * 100).toBeCloseTo(143.6, 10);
    expect(201 - 143.6).toBeCloseTo(57.4, 10);
    expect(2 * R_AIR * 100).toBeCloseTo(57.4, 10);
    expect(Math.round((143.6 / 201) * 100)).toBe(71);
    expect(Math.round((57.4 / 201) * 100)).toBe(29);
    const ex = text(card(L, '풀이 ①'));
    for (const s of ['2 × 1.005 × 100 = 201 kJ', '2 × 0.718 × 100 = 143.6 kJ', '201 − 143.6 = 57.4 kJ', '2 × 0.287 × 100 = 57.4 kJ']) expect(ex).toContain(s);
  });

  it('풀이 ②: R 0.189 · M 44.0 · k 1.29', () => {
    const R = 0.846 - 0.657;
    expect(R).toBeCloseTo(0.189, 10);
    expect((8.314 / 0.189).toFixed(1)).toBe('44.0');
    expect((0.846 / 0.657).toFixed(2)).toBe('1.29');
    const ex = text(card(L, '풀이 ②'));
    for (const s of ['0.846 − 0.657 = 0.189', '8.314 ÷ 0.189 ≈ 44.0', '0.846 ÷ 0.657 ≈ 1.29']) expect(ex).toContain(s);
  });

  it('전문: N2 c_p(T) 29.12·32.68·36.01 · 현열 286.0 vs 288.8 (1 %) · 1,014 vs 1,091 (7.1 %) · 평균 1.119 · k(1000 K) 1.34', () => {
    expect(cp('N2', 1000).toFixed(2)).toBe('32.68');
    expect(cp('N2', 2000).toFixed(2)).toBe('36.01');
    const s573 = sensibleH('N2', 573.15) / M.N2, s1273 = sensibleH('N2', 1273.15) / M.N2;
    expect(s573.toFixed(1)).toBe('288.8');
    expect((1.04 * 275).toFixed(1)).toBe('286.0');
    expect(Math.round(((s573 - 286) / s573) * 100)).toBe(1);
    expect(Math.round(s1273)).toBe(1091);
    expect(Math.round(1.04 * 975)).toBe(1014);
    expect((((s1273 - 1014) / s1273) * 100).toFixed(1)).toBe('7.1');
    expect((s1273 / 975).toFixed(3)).toBe('1.119');
    expect((32.68 - 8.314).toFixed(2)).toBe('24.37');
    expect((32.68 / (32.68 - 8.314)).toFixed(2)).toBe('1.34');
    const c = text(card(L, '상수 비열의 오차'));
    for (const s of ['**288.8 kJ/kg**', '**1,091 kJ/kg**', '**7.1 %**', '1,091 ÷ 975 ≈ **1.119 kJ/(kg·K)**', '**k ≈ 1.34**', '286.0 kJ/kg', '1,014 kJ/kg']) expect(c).toContain(s);
  });

  it('배기 혼합: M 27.63 · R 0.301 · 30.73 J/mol·K · c_p 1.112 · k 1.37 (L13 Σcp 323.4)', () => {
    const n = 1 + 2 + 7.524;
    const Mmix = (M.CO2 + 2 * M.H2O + 7.524 * M.N2) / n;
    expect(Mmix.toFixed(2)).toBe('27.63');
    expect((RBAR / Mmix).toFixed(3)).toBe('0.301');
    const sumCp = 37.14 + 2 * 33.59 + 7.524 * 29.12;
    expect(sumCp.toFixed(1)).toBe('323.4');
    const cpm = sumCp / n;
    expect(cpm.toFixed(2)).toBe('30.73');
    expect((cpm / Mmix).toFixed(3)).toBe('1.112');
    expect((cpm / (cpm - RBAR)).toFixed(2)).toBe('1.37');
    const c = text(card(L, '혼합 기체'));
    for (const s of ['≈ **27.63 g/mol**', '≈ **0.301 kJ/(kg·K)**', '323.4 ÷ 10.524 ≈ **30.73 J/(mol·K)**', '30.73 ÷ 27.63 ≈ **1.112 kJ/(kg·K)**', '**1.37**']) expect(c).toContain(s);
  });

  it('퀴즈 정답·오답 산술', () => {
    expect(correct(quiz(L, 'TH05-q1'))).toBe('약 0.287 kJ/(kg·K)');
    expect(Math.round(8.314 * 28.96)).toBe(241);
    expect(opt('TH05-q1', 2)).toBe('약 241 kJ/(kg·K)');
    expect(correct(quiz(L, 'TH05-q3'))).toBe('약 1.40');
    expect((CV_AIR / CP_AIR).toFixed(3)).toBe('0.714');
    expect(opt('TH05-q3', 0)).toBe('약 0.714');
    expect(correct(quiz(L, 'TH05-q5'))).toBe('약 44 g/mol');
    expect((8.314 / 0.846).toFixed(1)).toBe('9.8');
    expect((8.314 / 0.657).toFixed(1)).toBe('12.7');
    expect(opt('TH05-q5', 0)).toBe('약 9.8 g/mol');
    expect(opt('TH05-q5', 1)).toBe('약 12.7 g/mol');
    expect(correct(quiz(L, 'TH05-q6'))).toBe('약 1.04 kJ/(kg·K)');
    expect(((1.4 * 0.297) / 0.4).toFixed(2)).toBe('1.04');
    expect((0.297 / 0.4 + 1e-9).toFixed(3)).toBe('0.743'); // 0.7425 → TH03 의 N2 c_v 0.743 과 같은 글자
    expect((1.4 * 0.297).toFixed(3)).toBe('0.416');
    expect(opt('TH05-q6', 2)).toBe('약 0.416 kJ/(kg·K)');
    expect(correct(quiz(L, 'TH05-q7'))).toBe('약 14.4 kJ');
    expect((R_AIR * 50).toFixed(2)).toBe('14.35');
    expect((CP_AIR * 50).toFixed(2)).toBe('50.25');
    expect((CV_AIR * 50).toFixed(1)).toBe('35.9');
    expect(opt('TH05-q7', 1)).toBe('약 50.3 kJ');
    expect(correct(quiz(L, 'TH05-q8'))).toContain('과소평가');
  });
});
