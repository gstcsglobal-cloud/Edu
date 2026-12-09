import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA10');
/** 선형 보간 */
const lerp = (x: number, x1: number, y1: number, x2: number, y2: number) => y1 + (x - x1) * (y2 - y1) / (x2 - x1);

describe('MA10 연립방정식과 보간 — 숫자 검산', () => {
  it('사과·배: 2a + b = 2,500, a + b = 1,700 → 800·900 · 오답 850', () => {
    const a = 2500 - 1700, b = 1700 - a;
    expect(a).toBe(800); expect(b).toBe(900); expect(2 * a + b).toBe(2500); expect(1700 / 2).toBe(850);
    has('2,500 − 1,700 = **800원**'); has('1,700 − 800 = **900원**'); has('2 × 800 + 900 = 2,500원 ✓');
    ans('MA10-q1', '900원'); opt('MA10-q1', '800원'); opt('MA10-q1', '850원');
  });
  it('물 밀도 37 °C: 995.65 + 7 × (−0.343) = 993.25 · 표값 993.33(차 0.08, 0.008 %) · 오답 993.935 · 994.62 · 971.64', () => {
    expect(fx(lerp(37, 30, 995.65, 40, 992.22), 2)).toBe('993.25'); expect(fx(lerp(37, 40, 992.22, 30, 995.65), 2)).toBe('993.25');
    expect(fx(992.22 - 995.65, 2)).toBe('-3.43'); expect(fx(0.7 * 3.43, 3)).toBe('2.401');
    expect(fx(993.33 - 993.25, 2)).toBe('0.08'); expect(fx(0.08 / 993.33 * 100, 3)).toBe('0.008');
    expect(fx((995.65 + 992.22) / 2, 3)).toBe('993.935'); expect(fx(992.22 + 0.7 * 3.43, 2)).toBe('994.62'); expect(fx(995.65 - 7 * 3.43, 2)).toBe('971.64');
    expect(fx(992.22 + 0.3 * 3.43, 2)).toBe('993.25');
    has('37 °C ≈ 995.65 − 2.401 = **993.25 kg/m³**'); has('995.65 + 7 × (−0.343) = **993.25 kg/m³**');
    inWhy('992.22 + (−3) × (−0.343) = 993.25'); inWhy('표준 표값 993.33 kg/m³로 차이가 0.08(약 0.008 %)');
    ans('MA10-q2', '993.25'); opt('MA10-q2', '993.935'); opt('MA10-q2', '994.62'); opt('MA10-q2', '971.64');
  });
  it('펌프표 120 L/min: 30 − 2.4 = 27.6 m · 오답 32.4 · 26.4 · 27.0', () => {
    expect(fx(lerp(120, 100, 30, 150, 24), 1)).toBe('27.6'); expect(fx(lerp(120, 150, 24, 100, 30), 1)).toBe('27.6');
    expect(-6 / 50).toBeCloseTo(-0.12, 12); expect(fx(24 + 30 * 6 / 50, 1)).toBe('27.6');
    expect(fx(30 + 2.4, 1)).toBe('32.4'); expect(fx(24 + 2.4, 1)).toBe('26.4'); expect((30 + 24) / 2).toBe(27);
    has('−6 ÷ 50 = −0.12 m/(L/min)'); has('30 + 20 × (−0.12) = 30 − 2.4 = **27.6 m**');
    ans('MA10-q3', '27.6 m'); opt('MA10-q3', '32.4 m'); opt('MA10-q3', '26.4 m'); opt('MA10-q3', '27.0 m');
  });
  it('두 점 교정: a = 100 ÷ 94 = 1.0638, b = −2.128 → 표시 50 → 51.06 ppm · 96 → 100 ✓ · 오답 48 · 52.08 · 49', () => {
    const a = (100 - 0) / (96 - 2), b = 0 - a * 2;
    expect(fx(a, 4)).toBe('1.0638'); expect(fx(b, 3)).toBe('-2.128');
    expect(fx(a * 50 + b, 2)).toBe('51.06'); expect(fx((50 - 2) * 100 / 94, 2)).toBe('51.06'); expect(a * 96 + b).toBeCloseTo(100, 9);
    expect(fx(1.0638 * 50, 2)).toBe('53.19');
    expect(50 - 2).toBe(48); expect(fx(50 * 100 / 96, 2)).toBe('52.08'); expect(fx(50 * 0.94 + 2, 2)).toBe('49.00');
    has('100 = 94a → a = 100 ÷ 94 = 1.0638'); has('참값 = 1.0638 × 50 − 2.128 = 53.19 − 2.13 = 51.06 ppm');
    has('(50 − 2) × 100 ÷ 94 = 48 × 1.0638 = 51.06 ppm'); has('(96 − 2) × 100 ÷ 94 = 100 ppm ✓');
    ans('MA10-q5', '51.06 ppm'); opt('MA10-q5', '48.00 ppm'); opt('MA10-q5', '52.08 ppm'); opt('MA10-q5', '49.00 ppm');
  });
  it('섞임: x + y = 100, 15x + 40y = 3,000 → 40·60 L/min · 반반 27.5 °C · 오답 40 · 50 · 75', () => {
    const y = (3000 - 15 * 100) / (40 - 15), x = 100 - y;
    expect(y).toBe(60); expect(x).toBe(40); expect((15 * x + 40 * y) / 100).toBe(30);
    expect((15 * 50 + 40 * 50) / 100).toBe(27.5); expect(30 / 40 * 100).toBe(75);
    has('1,500 + 25y = 3,000 → y = 60 L/min, x = 40 L/min'); has('(15 × 40 + 40 × 60) ÷ 100 = (600 + 2,400) ÷ 100 = 30 °C ✓');
    ans('MA10-q6', '60 L/min'); opt('MA10-q6', '40 L/min'); opt('MA10-q6', '50 L/min'); opt('MA10-q6', '75 L/min');
  });
  it('최소제곱 (0,1)(50,50)(100,102): a = 5,050 ÷ 5,000 = 1.01, b = 0.5, 잔차 +0.5 · −1.0 · +0.5', () => {
    const X = [0, 50, 100], Y = [1, 50, 102];
    const xm = X.reduce((s, v) => s + v, 0) / 3, ym = Y.reduce((s, v) => s + v, 0) / 3;
    const sxy = X.reduce((s, x, i) => s + (x - xm) * (Y[i] - ym), 0), sxx = X.reduce((s, x) => s + (x - xm) ** 2, 0);
    const a = sxy / sxx, b = ym - a * xm;
    expect(xm).toBe(50); expect(ym).toBe(51); expect(sxy).toBe(5050); expect(sxx).toBe(5000);
    expect(a).toBeCloseTo(1.01, 12); expect(b).toBeCloseTo(0.5, 12);
    const res = X.map((x, i) => Y[i] - (a * x + b));
    expect(res[0]).toBeCloseTo(0.5, 9); expect(res[1]).toBeCloseTo(-1.0, 9); expect(res[2]).toBeCloseTo(0.5, 9);
    expect(res.reduce((s, v) => s + v, 0)).toBeCloseTo(0, 9);
    has('(−50)(−50) + 0 × (−1) + 50 × 51 = 2,500 + 0 + 2,550 = 5,050'); has('a = 5,050 ÷ 5,000 = **1.01**, b = 51 − 1.01 × 50 = **0.5**');
    has('1 − 0.5 = **+0.5**, 50 − 51.0 = **−1.0**, 102 − 101.5 = **+0.5**');
    ans('MA10-q8', '1.01'); ans('MA10-q8', '+0.5·−1.0·+0.5');
  });
  it('증기압 35 °C: 선형 5.816(+3.3 %) vs 표값 5.629, 로그 √(4.247 × 7.385) = 5.600(−0.5 %) · 오답 3.138 · 11.632', () => {
    expect(fx((4.247 + 7.385) / 2, 3)).toBe('5.816'); expect(fx(Math.sqrt(4.247 * 7.385), 3)).toBe('5.600');
    expect(fx(Math.exp((Math.log(4.247) + Math.log(7.385)) / 2), 3)).toBe('5.600');
    expect(fx((5.816 - 5.629) / 5.629 * 100, 1)).toBe('3.3'); expect(fx((5.600 - 5.629) / 5.629 * 100, 1)).toBe('-0.5');
    expect(fx(7.385 - 4.247, 3)).toBe('3.138'); expect(fx(4.247 + 7.385, 3)).toBe('11.632');
    has('(4.247 + 7.385) ÷ 2 = **5.816 kPa** → 약 **+3.3 %** 큼'); has('√(4.247 × 7.385) = **5.600 kPa** → 약 **−0.5 %**');
    ans('MA10-q7', '5.816 kPa'); opt('MA10-q7', '5.600 kPa'); opt('MA10-q7', '3.138 kPa'); opt('MA10-q7', '11.632 kPa');
  });
  it('2 × 2 크라메르 공식: 사과·배에 대입하면 800·900', () => {
    // 2x + 1y = 2,500, 1x + 1y = 1,700 → a=2,b=1,e=2500,c=1,d=1,f=1700
    const A = 2, B = 1, E = 2500, C = 1, D = 1, F = 1700, det = A * D - B * C;
    expect((E * D - B * F) / det).toBe(800); expect((A * F - E * C) / det).toBe(900);
    has('x = (e·d − b·f) ÷ (a·d − b·c), y = (a·f − e·c) ÷ (a·d − b·c)');
  });
});
