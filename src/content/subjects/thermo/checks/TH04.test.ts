// TH04 제1법칙(개방계) — 유동일·히터·혼합·노즐·퀜치 숫자 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { firingKW } from '../../../../engine';

const L = load('TH04');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const R_AIR = 0.287, CP_AIR = 1.005, CP_N2 = 1.04, M_N2 = 28.014;
const VM0 = 22.414, VM20 = 24.055;
const mdotN2 = (slm: number, vm = VM0) => (slm / 60 / vm) * M_N2 / 1000; // kg/s

describe('TH04 숫자 검산', () => {
  it('N2 c_p = 29.12/28.014 ≈ 1.04 kJ/kg·K', () => {
    expect((29.12 / M_N2).toFixed(2)).toBe('1.04');
  });

  it('공기 20 °C Pv = RT = 0.287 × 293.15 = 84.1 kJ/kg', () => {
    expect((R_AIR * 293.15).toFixed(1)).toBe('84.1');
    expect(all).toContain('84.1 kJ/kg');
  });

  it('속도 10 m/s → 0.05 kJ/kg · 높이 10 m → 0.098 kJ/kg · 300 m/s → 45 kJ/kg', () => {
    expect(10 ** 2 / 2 / 1000).toBe(0.05);
    expect((9.81 * 10 / 1000).toFixed(3)).toBe('0.098');
    expect(300 ** 2 / 2 / 1000).toBe(45);
    for (const s of ['0.05 kJ/kg', '0.098 kJ/kg', '45 kJ/kg']) expect(all).toContain(s);
  });

  it('현장: 1,000 SLM → 0.7436 mol/s · 20.83 g/s · ΔT ≈ 138 K(c_p·몰 두 방식) · 163 °C · 100 SLM 1,385 K · 20 °C 기준 149 K', () => {
    expect((1000 / 60 / VM0).toFixed(4)).toBe('0.7436');
    expect((mdotN2(1000) * 1000).toFixed(2)).toBe('20.83');
    const dT = 3 / (mdotN2(1000) * CP_N2);
    const dTmol = 3000 / ((1000 / 60 / VM0) * 29.12);
    expect(Math.round(dT)).toBe(138);
    expect(Math.round(dTmol)).toBe(139); // 138.55 — 본문은 «약 138 K»로 두 방식 공통 어림
    expect(Math.abs(dT - dTmol)).toBeLessThan(0.1);
    expect(Math.round(25 + dT)).toBe(163);
    expect(Math.round(3 / (mdotN2(100) * CP_N2))).toBe(1385);
    expect(Math.round(3000 / ((1000 / 60 / VM20) * 29.12))).toBe(149);
    expect((293.15 / 273.15).toFixed(3)).toBe('1.073');
    const f = text(card(L, '히터 3 kW'));
    for (const s of ['0.7436 mol/s', '20.83 g/s', '0.02083 kg/s', '138 K', '163 °C']) expect(f).toContain(s);
    for (const s of ['1,385 K', '149 K', '1.073']) expect(all).toContain(s);
  });

  it('풀이 ①: 0.2 × 400 + 0.8 × 25 = 100 °C · 60 c_p 양쪽 · 단순 평균 212.5 오답', () => {
    const T3 = 0.2 * 400 + 0.8 * 25;
    expect(T3).toBe(100);
    expect(0.2 * (400 - T3)).toBeCloseTo(60, 10);
    expect(0.8 * (T3 - 25)).toBeCloseTo(60, 10);
    expect((400 + 25) / 2).toBe(212.5);
    const ex = text(card(L, '풀이 ①'));
    for (const s of ['100 °C', '60 c_p', '212.5 °C']) expect(ex).toContain(s);
  });

  it('풀이 ②: 300² / 2 = 45,000 J/kg → 45/1.005 = 44.8 K', () => {
    expect(300 ** 2 / 2).toBe(45000);
    expect((45 / CP_AIR).toFixed(1)).toBe('44.8');
    const ex = text(card(L, '풀이 ②'));
    for (const s of ['45,000 J/kg', '44.8 K']) expect(ex).toContain(s);
  });

  it('메탄 10 LPM 화력 ≈ 5.97 kW (엔진 firingKW 와 손계산)', () => {
    expect(firingKW(10).toFixed(2)).toBe('5.97');
    expect((10 / 60 / VM0 * 802.3).toFixed(2)).toBe('5.97');
    expect(all).toContain('5.97 kW');
    expect(all).toContain('2,326 K');
  });

  it('퀜치: 4.18 × 75 = 313.5 + 2,257 = 2,570 kJ · 증발 몫 88 % · 약 8배', () => {
    const s = 4.18 * 75;
    expect(s).toBeCloseTo(313.5, 10);
    const tot = s + 2257;
    expect(Math.floor(tot)).toBe(2570);
    expect(Math.round((2257 / tot) * 100)).toBe(88);
    expect(Math.round(tot / s)).toBe(8);
    const ex = text(card(L, '퀜치를 혼합실로'));
    for (const t of ['313.5 kJ', '2,257 kJ', '2,570 kJ', '88 %', '8배']) expect(ex).toContain(t);
    expect(correct(quiz(L, 'TH04-q8'))).toContain('증발 잠열');
  });

  it('q3: 0.5 × 1.005 × 60 = 30.15 · 오답 c_v 21.5 · 유량 빠짐 60.3', () => {
    expect((0.5 * CP_AIR * 60).toFixed(2)).toBe('30.15');
    expect(correct(quiz(L, 'TH04-q3'))).toBe('약 30.2 kW');
    expect((0.5 * 0.718 * 60).toFixed(1)).toBe('21.5');
    expect(opt('TH04-q3', 0)).toBe('약 21.5 kW');
    expect((CP_AIR * 60).toFixed(1)).toBe('60.3');
    expect(opt('TH04-q3', 2)).toBe('약 60.3 kW');
  });

  it('q5: 0.3 × 300 + 0.7 × 20 = 104 · 오답 160 · 216', () => {
    expect(0.3 * 300 + 0.7 * 20).toBeCloseTo(104, 10);
    expect(correct(quiz(L, 'TH04-q5'))).toBe('104 °C');
    expect((300 + 20) / 2).toBe(160);
    expect(0.7 * 300 + 0.3 * 20).toBeCloseTo(216, 10);
    expect(opt('TH04-q5', 1)).toBe('216 °C');
  });

  it('q6: 250²/2/1000/1.005 = 31.1 · 오답 62.2 · 31,100', () => {
    expect((250 ** 2 / 2 / 1000 / CP_AIR).toFixed(1)).toBe('31.1');
    expect(correct(quiz(L, 'TH04-q6'))).toBe('약 31.1 K');
    expect((250 ** 2 / 1000 / CP_AIR).toFixed(1)).toBe('62.2');
    expect(opt('TH04-q6', 1)).toBe('약 62.2 K');
  });

  it('q7: N2 500 SLM 25→125 °C ≈ 1.08 kW · 오답 c_v 0.77 · ÷60 빠짐 65.0', () => {
    expect((mdotN2(500) * CP_N2 * 100).toFixed(2)).toBe('1.08');
    expect((mdotN2(500) * 1000).toFixed(1)).toBe('10.4');
    expect(correct(quiz(L, 'TH04-q7'))).toBe('약 1.08 kW');
    expect((mdotN2(500) * 0.743 * 100).toFixed(2)).toBe('0.77');
    expect((mdotN2(500) * 60 * CP_N2 * 100).toFixed(1)).toBe('65.0');
    expect(opt('TH04-q7', 2)).toBe('약 65.0 kW');
  });
});
