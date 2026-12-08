// SE06 숫자 검산 — NF3 세정 HF·NaOH, 봉우리 배수, CH4 H 장부, GWP(AR6 = chem L28), 반응식 원자 보존
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE06');
const AW = { H: 1.008, F: 18.998, Na: 22.99, O: 15.999 };
const M_HF = AW.H + AW.F;
const M_NaOH = 40.0; // 39.997 → 40.00
const VM0 = 22.414;

describe('SE06 챔버 세정', () => {
  it('NaOH 몰질량 39.997 ≈ 40.00', () => {
    expect((AW.Na + AW.O + AW.H).toFixed(2)).toBe('40.00');
  });
  it('풀이 ①: NF3 2 SLM × 5 min → 0.4461 mol → HF 1.3384 mol ≈ 26.8 g, NaOH ≈ 53.5 g', () => {
    const n = 10 / VM0, hf = n * 3;
    expect(n.toFixed(4)).toBe('0.4461');
    expect(hf.toFixed(4)).toBe('1.3384');
    expect((hf * M_HF).toFixed(1)).toBe('26.8');
    expect((hf * M_NaOH).toFixed(1)).toBe('53.5');
    const t = text(card(L, '풀이 ①'));
    for (const s of ['2 L/min × 5 min = 10 L', '10 ÷ 22.414 = 0.4461 mol', '0.4461 × 3 = 1.3384 mol', '1.3384 × 20.006 ≈ 26.8 g', '1.3384 mol × 40.00 ≈ 53.5 g'])
      expect(t).toContain(s);
    const q = quiz(L, 'SE06-q4');
    expect(correct(q)).toBe('약 26.8 g');
    expect((n * M_HF).toFixed(1)).toBe('8.9');
    expect((n * 2 * M_HF).toFixed(1)).toBe('17.9');
    expect(q.options.map((o) => o.text)).toContain('약 53.5 g');
  });
  it('풀이 ②: 평균 0.446 · 봉우리 5.36 g/min · 12배', () => {
    const g = 26.8;
    expect((g / 60).toFixed(3)).toBe('0.447'); // 26.8 반올림값으로는 0.447 — 레슨은 26.777 g 으로 계산
    const g0 = (10 / VM0) * 3 * M_HF;
    expect((g0 / 60).toFixed(3)).toBe('0.446');
    expect((g0 / 5).toFixed(2)).toBe('5.36');
    expect(60 / 5).toBe(12);
    const t = text(card(L, '풀이 ②'));
    for (const s of ['≈ 0.446 g/min', '≈ 5.36 g/min', '60 ÷ 5 = 12배']) expect(t).toContain(s);
    expect(correct(quiz(L, 'SE06-q5'))).toBe('12배');
  });
  it('H 장부: 4 NF3 + 3 CH4 + 3 O2 → 2 N2 + 12 HF + 3 CO2 · NF3 2 SLM → CH4 1.5 SLM', () => {
    type F = Record<string, number>;
    const sum = (xs: [number, F][]) => xs.reduce((a, [k, f]) => { for (const e in f) a[e] = (a[e] ?? 0) + k * f[e]; return a; }, {} as F);
    expect(sum([[4, { N: 1, F: 3 }], [3, { C: 1, H: 4 }], [3, { O: 2 }]])).toEqual(sum([[2, { N: 2 }], [12, { H: 1, F: 1 }], [3, { C: 1, O: 2 }]]));
    expect(sum([[2, { N: 1, F: 3 }], [3, { H: 2 }]])).toEqual(sum([[1, { N: 2 }], [6, { H: 1, F: 1 }]]));
    expect(sum([[1, { Si: 1, O: 2 }], [4, { F: 1 }]])).toEqual(sum([[1, { Si: 1, F: 4 }], [1, { O: 2 }]]));
    expect(sum([[1, { Si: 3, N: 4 }], [12, { F: 1 }]])).toEqual(sum([[3, { Si: 1, F: 4 }], [2, { N: 2 }]]));
    expect(sum([[2, { F: 2 }], [2, { H: 2, O: 1 }]])).toEqual(sum([[4, { H: 1, F: 1 }], [1, { O: 2 }]]));
    expect(sum([[2, { F: 2 }], [2, { Na: 1, O: 1, H: 1 }]])).toEqual(sum([[1, { O: 1, F: 2 }], [2, { Na: 1, F: 1 }], [1, { H: 2, O: 1 }]]));
    const b = card(L, 'H 장부').body;
    expect(b).toContain('4 NF3 + 3 CH4 + 3 O2 → 2 N2 + 12 HF + 3 CO2');
    expect(b).toContain('N 4 · F 12 · C 3 · H 12 · O 6');
    expect(b).toContain(`CH4 = 2 × 3 ÷ 4 = ${(2 * 3 / 4).toFixed(1)} SLM`);
    expect(correct(quiz(L, 'SE06-q6'))).toBe('1.5 SLM');
    expect(((2 * 4) / 3).toFixed(2)).toBe('2.67');
    expect(card(L, 'F 원자 하나').formula).toBe('2 NF3 + 3 H2 → N2 + 6 HF');
    const ex = card(L, 'F2 를 물로만').body;
    expect(ex).toContain('2 F2 + 2 H2O → 4 HF + O2');
    expect(ex).toContain('2 F2 + 2 NaOH → OF2 + 2 NaF + H2O');
    expect(JSON.stringify(load('L28'))).toContain('2 F2 + 2 NaOH → OF2 + 2 NaF + H2O');
  });
  it('GWP NF3 17,400 = chem L28 · SE04 (AR6)', () => {
    const s = JSON.stringify(L);
    expect(s).toContain('17,400');
    expect(JSON.stringify(load('L28'))).toContain('NF3 **17,400**');
    expect(card(load('SE04'), '성분표와 GWP').body).toContain('NF3 **17,400**');
  });
  it('전문: NF3 장부 31.68 g × 0.05 × 0.05 ≈ 0.0792 g × 17,400 ≈ 1,378 g · 24회 ≈ 33 kg', () => {
    const M = 14.007 + 3 * 18.998;
    expect(M.toFixed(2)).toBe('71.00');
    const g = (10 / VM0) * M;
    expect(g.toFixed(2)).toBe('31.68');
    const e = g * 0.05 * 0.05;
    expect(e.toFixed(4)).toBe('0.0792');
    expect(Math.round(e * 17400)).toBe(1378);
    expect(Math.round((e * 17400 * 24) / 1000)).toBe(33);
    const b = card(L, 'NF3 배출 장부').body;
    for (const s of ['10 ÷ 22.414 × 71.00 g/mol ≈ 31.68 g', '31.68 × 0.05 × 0.05 ≈ 0.0792 g', '0.0792 × 17,400 ≈ 1,378 g ≈ 1.38 kg', '약 33 kg']) expect(b).toContain(s);
  });
});
