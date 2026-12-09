// MT15 고온 산화 — 포물선 법칙·PBR·두께 추세(두 점·최소제곱)·잔여 수명을 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { card, quiz, correct, text } from '../../../checks/_lesson';
import { lessonText } from './_mt';

const { L, has } = lessonText('MT15');
const AW = { Mg: 24.305, Al: 26.982, Cr: 51.996, O: 15.999 }; // IUPAC 2021
const RHO = { Mg: 1.74, MgO: 3.58, Al: 2.7, Al2O3: 3.99, Cr: 7.19, Cr2O3: 5.22 }; // CRC

describe('MT15 숫자 검산', () => {
  it('포물선: 100 h 10 µm → 400 h 20 · 900 h 30 · q2 오답 40 / 160 / 14', () => {
    expect(10 * Math.sqrt(400 / 100)).toBe(20);
    expect(10 * Math.sqrt(900 / 100)).toBe(30);
    has('400 h 에 10 × √4 = 20 µm, 900 h 에 10 × √9 = 30 µm');
    const q = quiz(L, 'MT15-q2');
    expect(correct(q)).toBe('약 20 µm');
    expect(10 * 4).toBe(40);
    expect(10 * 16).toBe(160);
    expect((10 * Math.SQRT2).toFixed(1)).toBe('14.1');
  });

  it('풀이 ①: k 0.625 · 50 µm · 75 µm · 직선 100·225', () => {
    const k = 25 ** 2 / 1000;
    expect(k).toBe(0.625);
    expect(Math.sqrt(k * 4000)).toBeCloseTo(50, 10);
    expect(Math.sqrt(k * 9000)).toBeCloseTo(75, 10);
    const tx = text(card(L, '1,000 h 에 25 µm'));
    for (const s of ['25² ÷ 1,000 = 625 ÷ 1,000 = 0.625 µm²/h', '√(0.625 × 4,000) = √2,500 = 50 µm', '√(0.625 × 9,000) = √5,625 = 75 µm', '25 × 4 = 100 µm, 25 × 9 = 225 µm']) expect(tx).toContain(s);
  });

  it('PBR: Mg 0.81 · Al 1.28 · Cr 약 2 · q5 오답 1.24 / 1.66 / 2.06', () => {
    const mgo = AW.Mg + AW.O;
    expect(mgo.toFixed(2)).toBe('40.30');
    expect((40.3 / RHO.MgO).toFixed(2)).toBe('11.26');
    expect((24.31 / RHO.Mg).toFixed(2)).toBe('13.97');
    expect((11.26 / 13.97).toFixed(2)).toBe('0.81');
    expect(((mgo / RHO.MgO) / (AW.Mg / RHO.Mg)).toFixed(2)).toBe('0.81');
    const al2o3 = 2 * AW.Al + 3 * AW.O;
    expect(al2o3.toFixed(2)).toBe('101.96');
    expect((101.96 / RHO.Al2O3).toFixed(2)).toBe('25.55');
    expect(((2 * 26.98) / RHO.Al).toFixed(2)).toBe('19.99');
    expect((25.55 / 19.99).toFixed(2)).toBe('1.28');
    const cr = ((2 * AW.Cr + 3 * AW.O) / RHO.Cr2O3) / ((2 * AW.Cr) / RHO.Cr);
    expect(cr).toBeGreaterThan(1.9);
    expect(cr).toBeLessThan(2.1);
    for (const s of ['MgO 40.30 ÷ 3.58 = 11.26 cm³ · Mg 24.31 ÷ 1.74 = 13.97 cm³ → 11.26 ÷ 13.97 = **0.81**', 'Al2O3 101.96 ÷ 3.99 = 25.55 cm³ · 2 × 26.98 ÷ 2.70 = 19.99 cm³ → 25.55 ÷ 19.99 = **1.28**', '크롬은 비가 약 2']) has(s);
    const q = quiz(L, 'MT15-q5');
    expect(correct(q)).toBe('약 0.81 — 금속을 다 못 덮어 보호적이지 않다');
    expect((13.97 / 11.26).toFixed(2)).toBe('1.24');
    expect((40.3 / 24.31).toFixed(2)).toBe('1.66');
    expect((3.58 / 1.74).toFixed(2)).toBe('2.06');
  });

  it('풀이 ②: 두 점 0.60 · 3.5년 · 최소제곱 −0.592 · 1.75년', () => {
    const t = [0, 0.5, 1.0, 1.5], x = [6.0, 5.68, 5.42, 5.1];
    const tm = t.reduce((a, b) => a + b) / 4, xm = x.reduce((a, b) => a + b) / 4;
    expect(tm).toBe(0.75);
    expect(xm.toFixed(2)).toBe('5.55');
    const sxy = t.reduce((a, ti, i) => a + (ti - tm) * (x[i] - xm), 0);
    const sxx = t.reduce((a, ti) => a + (ti - tm) ** 2, 0);
    expect(sxy.toFixed(2)).toBe('-0.74');
    expect(sxx).toBe(1.25);
    expect((sxy / sxx).toFixed(3)).toBe('-0.592');
    expect(((6.0 - 5.1) / 1.5).toFixed(2)).toBe('0.60');
    expect(((5.1 - 3.0) / 0.6).toFixed(1)).toBe('3.5');
    expect(((5.1 - 3.0) / 0.592).toFixed(1)).toBe('3.5');
    expect(3.5 / 2).toBe(1.75);
    const tx = text(card(L, '라이너 두께 추세'));
    for (const s of ['(6.00 − 5.10) ÷ 1.5 = 0.90 ÷ 1.5 = 0.60 mm/년', '(5.10 − 3.0) ÷ 0.60 = 2.10 ÷ 0.60 = 3.5년', '(−0.75)(0.45) + (−0.25)(0.13) + (0.25)(−0.13) + (0.75)(−0.45) = −0.74', '0.5625 + 0.0625 + 0.0625 + 0.5625 = 1.25', '−0.74 ÷ 1.25 = −0.592 mm/년 → 남은 수명 2.10 ÷ 0.592 = 3.5년', '3.5 ÷ 2 = 1.75년 이내']) expect(tx).toContain(s);
  });

  it('q6: 6년 · 3년 · 오답 14 / 8 / 2.4', () => {
    expect(((5.6 - 3.2) / 0.4).toFixed(1)).toBe('6.0');
    expect((5.6 / 0.4).toFixed(1)).toBe('14.0');
    expect((3.2 / 0.4).toFixed(1)).toBe('8.0');
    expect((5.6 - 3.2).toFixed(1)).toBe('2.4');
    const q = quiz(L, 'MT15-q6');
    expect(correct(q)).toBe('6년 · 3년 이내');
    expect(q.options[2].why).toContain('(5.6 − 3.2) ÷ 0.4 = 2.4 ÷ 0.4 = 6년');
  });

  it('MT07 과 같은 글자: MoF6 약 34 °C · WF6 약 17 °C', () => {
    has('MoF6 는 약 34 °C, WF6 는 약 17 °C 에서 끓음');
  });
});
