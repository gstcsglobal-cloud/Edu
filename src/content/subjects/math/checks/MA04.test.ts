import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA04');
const NA = 6.02214076e23, VM0 = 22.414;
/** 과학적 표기 문자열: 2.69e25 → "2.69×10²⁵" */
const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sci = (v: number, d: number) => {
  const [m, e] = v.toExponential(d).split('e');
  return `${m}×10${String(Number(e)).split('').map((c) => SUP[c]).join('')}`;
};

describe('MA04 지수와 과학적 표기 — 숫자 검산', () => {
  it('종이 접기: 2¹⁰ = 1,024 → 102.4 mm · 2⁴² × 0.1 mm ≈ 44만 km (달 약 38만 km) · 2³² ≈ 43억', () => {
    expect(2 ** 10).toBe(1024);
    expect(fx(0.1 * 2 ** 10, 1)).toBe('102.4');
    expect(2 ** 3).toBe(8);
    const km = 0.1 * 2 ** 42 / 1e6;
    expect(Math.round(km / 1e4)).toBe(44);
    expect(km).toBeGreaterThan(384400);
    expect(Math.round(2 ** 32 / 1e8)).toBe(43);
    has('**1,024배**'); has('약 **102 mm**'); inWhy('≈ **44만 km**'); inWhy('약 38만 km'); inWhy('2³² ≈ 43억 배');
  });

  it('6.022×10²³ 을 1초에 하나씩: 1.9×10¹⁶ 년 ≈ 우주 나이(138억 년)의 약 140만 배', () => {
    const yr = 3.156e7;
    expect(sci(6.022e23 / yr, 1)).toBe('1.9×10¹⁶');
    expect(Math.round(6.022e23 / yr / 1.38e10 / 1e5) * 10).toBe(140);
    inWhy('3.156×10⁷초'); inWhy('**1.9×10¹⁶년**'); inWhy('**약 140만 배**');
  });

  it('과학적 표기: 0.00045 = 4.5×10⁻⁴ · 72,000 = 7.2×10⁴ · 6.022E23 · 오답 4.5×10⁻⁵ / 4.5×10⁴', () => {
    expect(sci(0.00045, 1)).toBe('4.5×10⁻⁴');
    expect(sci(72000, 1)).toBe('7.2×10⁴');
    expect(sci(NA, 3)).toBe('6.022×10²³');
    has('0.00045 → **4.5×10⁻⁴**'); has('72,000 → **7.2×10⁴**'); has('6.022E23');
    ans('MA04-q2', '4.5×10⁻⁴'); opt('MA04-q2', '4.5×10⁻⁵'); opt('MA04-q2', '4.5×10⁴');
    ans('MA04-q1', '0.001'); opt('MA04-q1', '0.0001');
  });

  it('지수 곱·나눗셈: 10²×10³ = 10⁵ · 10³×10⁻⁶ = 10⁻³ · 10⁶÷10² = 10⁴ · (2×10³)(3×10⁴) = 6×10⁷ · (5×10³)(4×10²) = 2×10⁶', () => {
    expect(1e2 * 1e3).toBe(1e5);
    expect(1e3 * 1e-6).toBeCloseTo(1e-3, 15);
    expect(1e6 / 1e2).toBe(1e4);
    expect(sci(2e3 * 3e4, 0)).toBe('6×10⁷');
    expect(sci(5e3 * 4e2, 0)).toBe('2×10⁶');
    has('= **10⁵**'); has('10³ × 10⁻⁶ = **10⁻³**'); has('= **6×10⁷**'); has('= **2×10⁶**');
    ans('MA04-q3', '10⁻³'); opt('MA04-q3', '10⁻¹⁸'); opt('MA04-q3', '10⁹');
  });

  it('넓이·부피: 1 m² = 10⁶ mm² · 1 m³ = 10⁹ mm³ = 1,000 L · 200 × 300 mm = 6×10⁴ mm² = 0.06 m² (오답 60 m²)', () => {
    expect(1e3 ** 2).toBe(1e6);
    expect(1e3 ** 3).toBe(1e9);
    expect(1e9 / 1e6).toBe(1000); // mm³ → L(=10⁶ mm³)
    expect(200 * 300).toBe(60000);
    expect(fx(60000 / 1e6, 2)).toBe('0.06');
    expect(fx(0.2 * 0.3, 2)).toBe('0.06');
    expect(60000 / 1000).toBe(60);
    has('**10⁶ mm²**'); has('**10⁹ mm³** = 1,000 L'); has('**6×10⁴ mm²**'); has('**0.06 m²**'); has('60 m²');
    ans('MA04-q4', '10⁶ mm²');
  });

  it('지수 법칙 예: (10³)² = 10⁶ · (2×10³)² = 4×10⁶ · 100^(1/2) = 10 · 2×10³ + 3×10² = 2.3×10³ · (3+4)² = 49 vs 25 · 2³×3² = 72', () => {
    expect((1e3) ** 2).toBe(1e6);
    expect(sci((2e3) ** 2, 0)).toBe('4×10⁶');
    expect(Math.sqrt(100)).toBe(10);
    expect(sci(2e3 + 3e2, 1)).toBe('2.3×10³');
    expect((3 + 4) ** 2).toBe(49); expect(3 ** 2 + 4 ** 2).toBe(25);
    expect(2 ** 3 * 3 ** 2).toBe(72);
    has('**2.3×10³**'); has('(3 + 4)² = 49'); has('= 72'); has('(2×10³)² = 4×10⁶');
    ans('MA04-q6', '2.3×10³');
  });

  it('풀이 ①·q5: 1 Pa·m³ = 10⁻² mbar × 10³ L = 10 mbar·L → 1×10⁻⁹ Pa·m³/s = 1×10⁻⁸ mbar·L/s · 오답 10⁻¹⁰ / 10⁻⁴ / 10⁻⁶', () => {
    const f = (1 / 100) * 1000; // Pa → mbar, m³ → L
    expect(f).toBe(10);
    expect(sci(1e-9 * f, 0)).toBe('1×10⁻⁸');
    expect(sci(1e-9 / f, 0)).toBe('1×10⁻¹⁰');
    expect(sci(1e-9 * 100 * 1000, 0)).toBe('1×10⁻⁴');
    expect(sci(1e-9 * 1000, 0)).toBe('1×10⁻⁶');
    has('1 Pa·m³/s = 10 mbar·L/s');
    has('1×10⁻⁹ Pa·m³/s × 10 = 1×10⁻⁹⁺¹ = 1×10⁻⁸ mbar·L/s'); has('10⁻² mbar × 10³ L = 10⁻²⁺³ mbar·L = 10¹ mbar·L'); has('1×10⁻⁸ mbar·L/s');
    ans('MA04-q5', '1×10⁻⁸'); opt('MA04-q5', '1×10⁻¹⁰'); opt('MA04-q5', '1×10⁻⁴'); opt('MA04-q5', '1×10⁻⁶');
  });

  it('풀이 ②·q7: 10³/22.414 = 44.6 mol · × N_A = 2.69×10²⁵ (= 로슈미트 수 2.687×10²⁵ m⁻³) · 1 ppm = 2.69×10¹⁹ = 2,690경', () => {
    const mol = 1000 / VM0;
    expect(fx(mol, 1)).toBe('44.6');
    expect(fx(4.46 * 6.022, 1)).toBe('26.9');
    const n = mol * NA;
    expect(sci(n, 2)).toBe('2.69×10²⁵');
    expect(sci(n, 3)).toBe('2.687×10²⁵'); // CODATA 로슈미트 상수 2.686 780 111×10²⁵ m⁻³ 와 같은 값
    expect(sci(n * 1e-6, 2)).toBe('2.69×10¹⁹');
    expect(Math.round(n * 1e-6 / 1e16)).toBe(2687); // 경 = 10¹⁶ → «2,690경»은 반올림
    has('44.6 mol');
    has('(4.46 × 6.022) × 10¹⁺²³ = 26.9×10²⁴ = 2.69×10²⁵ 개'); has('2.69×10²⁵ × 10⁻⁶ = 2.69×10¹⁹ 개'); has('10³ L ÷ 22.414 L/mol = 44.6 mol'); has('2.69×10²⁵ 개'); has('2.69×10¹⁹ 개'); has('2,690경 개');
    ans('MA04-q7', '2.69×10¹⁹'); opt('MA04-q7', '2.69×10³¹'); opt('MA04-q7', '2.69×10¹⁷');
  });

  it('거듭제곱 법칙·q8: 0.9³ = 0.729 (27 %) · 0.9² = 0.81 (19 %) · 2⁴ = 16 · 1/2³ = 1/8 · 1.01³ = 1.0303 · 선형 어림 30 % vs 27.1 %', () => {
    expect(fx(0.9 ** 3, 3)).toBe('0.729');
    expect(fx((1 - 0.9 ** 3) * 100, 1)).toBe('27.1');
    expect(Math.round((1 - 0.9 ** 3) * 100)).toBe(27);
    expect(Math.round((1 - 0.9 ** 2) * 100)).toBe(19);
    expect(2 ** 4).toBe(16);
    expect(1 / 2 ** 3).toBe(1 / 8);
    expect(fx(1.01 ** 3, 4)).toBe('1.0303');
    expect(3 * 10).toBe(30);
    has('0.9³ = **0.729**'); has('**27 % 절감**'); has('2⁴ = **16배**'); has('1/2³ = **1/8**');
    inWhy('1.01³ = 1.0303'); inWhy('27.1 %');
    ans('MA04-q8', '27 %'); opt('MA04-q8', '19 %'); opt('MA04-q8', '30 %');
  });

  it('차수: 10⁻⁸ vs 10⁻⁶ = 100배 · 온도 1 % 오차 → T⁴ 약 4 %', () => {
    expect(1e-6 / 1e-8).toBeCloseTo(100, 9);
    expect(Math.round((1.01 ** 4 - 1) * 100)).toBe(4);
    has('**100배**'); has('복사 약 4 % 오차');
  });
});
