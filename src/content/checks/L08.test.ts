import { describe, it, expect } from 'vitest';
import { load, M, NA, AW, fmt, shows, answerHas, exampleHas } from './_p2a';
import { MOLAR_MASS } from '../../engine';

const { lesson, text } = load('L08');

describe('L08 몰 — 숫자 검산', () => {
  it('몰질량(IUPAC 2021 원자량 합)', () => {
    expect(fmt(M.CH4, 3)).toBe('16.043');
    expect(fmt(M.O2, 3)).toBe('31.998');
    expect(fmt(M.CO2, 3)).toBe('44.009');
    expect(fmt(M.H2O, 3)).toBe('18.015');
    expect(M.CH4).toBeCloseTo(MOLAR_MASS.CH4, 6); // 엔진과 같은 값
    for (const v of ['16.043', '31.998', '44.009', '18.015', '1.008', '12.011', '14.007', '15.999']) expect(text).toContain(v);
    expect(AW.C).toBe(12.011);
  });

  it('아보가드로 수 정의값', () => {
    expect(NA).toBe(6.02214076e23);
    expect(text).toContain('6.02214076 × 10²³');
    expect(text).toContain('602,214,076,000,000,000,000,000');
    expect(602214076000000000000000).toBe(NA);
  });

  it('예제 1: 메탄 1 kg → 62.33 mol, 3.754×10²⁵ 개', () => {
    const n = 1000 / M.CH4;
    const N = n * NA;
    exampleHas(lesson, '메탄 1 kg', fmt(n, 2));
    exampleHas(lesson, '메탄 1 kg', (N / 1e25).toFixed(3) + ' × 10²⁵');
    exampleHas(lesson, '메탄 1 kg', (N / 1e25).toFixed(2) + ' × 10²⁵');
    shows(text, n, 1); // 62.3 (현장 카드·정리)
    // 현장 카드: 산소 2배 124.7 mol
    shows(text, 2 * n, 1);
    // 퀴즈 q6 정답과 오답(kg 그대로: 1/16.043 × NA)
    answerHas(lesson, 'L08-q6', (N / 1e25).toFixed(2) + ' × 10²⁵');
    expect(((1 / M.CH4) * NA / 1e22).toFixed(2)).toBe('3.75');
  });

  it('예제 2: CO2 88 g → 2.000 mol, O 4.000 mol', () => {
    const n = 88 / M.CO2;
    exampleHas(lesson, 'CO2 88 g', fmt(n, 3));
    exampleHas(lesson, 'CO2 88 g', fmt(2 * Number(fmt(n, 3)), 3)); // 반올림한 2.000 × 2
    expect(Math.abs(n - 2) / 2).toBeLessThan(1e-3); // 정수 원자량 어림과 차이 0.01 % 미만
    expect(fmt(Math.abs(n - 2) / 2 * 100, 2)).toBe('0.02');
    expect(text).toContain('차이 약 0.02 %');
    answerHas(lesson, 'L08-q5', '2 mol');
    expect(88 / (12 + 2 * 16)).toBe(2);
  });

  it('기초 수식 카드·퀴즈: 물 36 g = 2 mol, 1.2×10²⁴ 개 · CH4 16 · H2O 2 mol = 36 g', () => {
    expect(36 / 18).toBe(2);
    expect((2 * NA / 1e24).toFixed(1)).toBe('1.2');
    expect(12 + 4 * 1).toBe(16);
    answerHas(lesson, 'L08-q2', '16');
    answerHas(lesson, 'L08-q3', '36');
    // q4: 16 g CH4 = 1 mol, 16 g O2 = 0.5 mol
    expect(16 / 16).toBe(1);
    expect(16 / 32).toBe(0.5);
  });

  it('kmol: CH4 1 kmol = 16.043 kg', () => {
    expect(text).toContain('16.043 kg = 1 kmol');
  });
});

// «왜?» 꼬리물기 답에 새로 쓴 숫자 — 다시 계산해 답 글자와 대조한다
describe('L08 «왜?» 답의 숫자', () => {
  type W = { q: string; a: string; more?: W[] };
  const whyText = (ws: W[] = []): string => ws.map((w) => w.q + '\n' + w.a + '\n' + whyText(w.more)).join('\n');
  const wt = lesson.cards.map((c) => whyText(c.whys as W[] | undefined)).join('\n');

  it('수소 원자 하나의 질량 1.67 × 10⁻²⁴ g', () => {
    const g = AW.H / NA;
    expect((g / 1e-24).toFixed(2)).toBe('1.67');
    expect(wt).toContain('1.67 × 10⁻²⁴ g');
  });

  it('¹H 원자 질량 약 1.0078 (AME 1.00782503 u)', () => {
    expect((1.00782503).toFixed(4)).toBe('1.0078');
    expect(wt).toContain('1.0078');
  });

  it('메탄 연소열 802.3 kJ 의 질량 환산 ≈ 반응물 질량의 10⁻¹⁰', () => {
    const c = 299792458;
    const dmG = (802.3e3 / c ** 2) * 1000; // g
    const ratio = dmG / (M.CH4 + 2 * M.O2);
    expect(ratio).toBeGreaterThan(0.5e-10);
    expect(ratio).toBeLessThan(2e-10);
    expect(wt).toContain('10⁻¹⁰(100억분의 1)');
  });

  it('메탄 1 kg 에 산소 124.7 mol ≈ 4 kg', () => {
    const o2kg = (2 * 1000 / M.CH4) * M.O2 / 1000;
    expect(Math.round(o2kg)).toBe(4);
    expect(wt).toContain('약 **4 kg**');
  });
});

describe('L08 «왜?» 검토 보강', () => {
  type W = { q: string; a: string; more?: W[] };
  const whyText = (ws: W[] = []): string => ws.map((w) => w.q + '\n' + w.a + '\n' + whyText(w.more)).join('\n');
  const wt = lesson.cards.map((c) => whyText(c.whys as W[] | undefined)).join('\n');
  it('킬로그램 원기 어긋남 약 50 µg = 1 kg 의 1억분의 5', () => {
    expect(50e-9 / 1).toBeCloseTo(5e-8, 12);
    expect(wt).toContain('약 50 µg(1억분의 5)');
    expect(wt).toContain('백금-이리듐');
    expect(wt).not.toContain('쇠붙이');
  });
  it('탄소 원자량 구간 [12.0096, 12.0116] 은 표준값 12.011 을 품고, 폭은 소수 셋째 자리', () => {
    expect(12.011).toBeGreaterThanOrEqual(12.0096);
    expect(12.011).toBeLessThanOrEqual(12.0116);
    expect(fmt(12.0116 - 12.0096, 3)).toBe('0.002');
    expect(wt).toContain('12.0096~12.0116');
  });
});
