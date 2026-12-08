import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { lambda, phi, combustion, adiabaticFlame, theoreticalAir, AIR_DRY, REF_NORMAL, REF_20C } from '../../engine';

const { lesson, text } = load('L21');

/** 메탄-공기(O2 21 %) 완전 연소의 건조 배기 O2 분율. 생성물: CO2 1, O2 2(λ−1), N2 0.79·A₀·λ. */
const dryO2 = (L: number) => (2 * (L - 1)) / (1 + 2 * (L - 1) + 0.79 * theoreticalAir() * L);

describe('L21 공기비·당량비 — 숫자 검산', () => {
  it('정의: λ 1.2 → φ 0.83, 과잉 20 % · λ 0.9 → φ 1.11 · q1·q3', () => {
    expect(fmt(phi(1.2), 2)).toBe('0.83');
    expect(fmt(phi(0.9), 2)).toBe('1.11');
    shows(text, 'φ = 1/1.2 = 0.83'); shows(text, 'φ = 1.11');
    answerHas(lesson, 'L21-q1', fmt((1.2 - 1) * 100, 0) + ' %');
    optionHas(lesson, 'L21-q1', 3, fmt(phi(1.2) * 100, 0));
    answerHas(lesson, 'L21-q3', fmt(phi(1.25), 1));
    optionHas(lesson, 'L21-q3', 2, fmt(1.25 - 1, 2));
  });

  it('순산소: CH4 10, O2 24 → λ 1.2 (오답 2.4·0.83·0.25)', () => {
    expect(lambda(10, 24)).toBeCloseTo(1.2, 12);
    shows(text, '24 ÷ 20 = **1.2**');
    answerHas(lesson, 'L21-q4', '1.2');
    optionHas(lesson, 'L21-q4', 0, fmt(24 / 10, 1));
    optionHas(lesson, 'L21-q4', 1, fmt(20 / 24, 2));
    optionHas(lesson, 'L21-q4', 2, fmt(lambda(10, 24 * 0.21), 2));
  });

  it('MFC → λ: CH4 10, CDA 110 → 1.155 (0.2095 → 1.152), φ 0.866, 15.5 % · O2 5 + CDA 80 → 1.09, φ 0.917', () => {
    const a = lambda(10, 110 * 0.21);
    expect(fmt(a, 3)).toBe('1.155');
    exampleHas(lesson, 'MFC 설정', '23.1');
    exampleHas(lesson, 'MFC 설정', fmt(a, 3));
    exampleHas(lesson, 'MFC 설정', fmt(phi(a), 3));
    exampleHas(lesson, 'MFC 설정', fmt((a - 1) * 100, 1) + ' %');
    exampleHas(lesson, 'MFC 설정', fmt(lambda(10, 110 * AIR_DRY.o2), 3));
    const b = lambda(10, 5 + 80 * 0.21);
    expect(fmt(b, 2)).toBe('1.09');
    exampleHas(lesson, 'MFC 설정', '21.8');
    exampleHas(lesson, 'MFC 설정', fmt(phi(b), 3));
    exampleHas(lesson, 'MFC 설정', fmt((b - 1) * 100, 0) + ' %');
    shows(text, `λ = 23.1 ÷ 20 = **${fmt(a, 3)}**`);
  });

  it('간이식 21/(21 − O2): 3 % → 1.17(1.167) · 5 % → 1.31 · q6 오답 0.76·4.2', () => {
    expect(fmt(21 / 18, 2)).toBe('1.17');
    expect(fmt(21 / 18, 3)).toBe('1.167');
    shows(text, '21 ÷ 18 ≈ 1.17');
    answerHas(lesson, 'L21-q6', fmt(21 / 16, 2));
    answerHas(lesson, 'L21-q6', `약 ${Math.round((21 / 16 - 1) * 100)} %`);
    optionHas(lesson, 'L21-q6', 2, fmt(16 / 21, 2));
    optionHas(lesson, 'L21-q6', 3, fmt(21 / 5, 1));
  });

  it('예제 2: CO2 10, O2 3, N2 87 → m 1.149 (간이 1.167, +1.5 %) · 메탄 정확해와 일치', () => {
    const m = 87.0 / (87.0 - 3.76 * 3.0);
    exampleHas(lesson, '배기 분석값', fmt(87.0 - 3.76 * 3.0, 2));
    exampleHas(lesson, '배기 분석값', fmt(m, 3));
    exampleHas(lesson, '배기 분석값', fmt(21 / 18, 3));
    exampleHas(lesson, '배기 분석값', fmt((21 / 18) / m, 3));
    exampleHas(lesson, '배기 분석값', fmt(((21 / 18) / m - 1) * 100, 1) + ' %');
    exampleHas(lesson, '배기 분석값', fmt((m - 1) * 100, 1) + ' %');
    exampleHas(lesson, '배기 분석값', fmt((21 / 18 - 1) * 100, 1) + ' %');
    // 메탄 정확해: 건조 O2 3 % 가 되는 λ (이분법) 와 질소식이 0.1 % 안에서 같다 → 질소식은 이 경우 정확
    let lo = 1, hi = 2;
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (dryO2(mid) < 0.03) lo = mid; else hi = mid; }
    expect(Math.abs(lo / m - 1)).toBeLessThan(0.001);
    // 간이식은 메탄에서 λ 를 크게 본다
    expect(21 / 18).toBeGreaterThan(lo);
  });

  it('q5 시험형: CO2 12, O2 5, N2 83 → 1.29 (오답 1.31·1.06·0.77)', () => {
    const m = 83 / (83 - 3.76 * 5);
    answerHas(lesson, 'L21-q5', fmt(m, 2));
    shows(text, fmt(83 - 3.76 * 5, 1));
    optionHas(lesson, 'L21-q5', 0, fmt(21 / 16, 2));
    optionHas(lesson, 'L21-q5', 1, fmt(83 / 78, 2));
    optionHas(lesson, 'L21-q5', 3, fmt((83 - 3.76 * 5) / 83, 2));
  });

  it('배기량: G = 8.52 + (m − 1) × 9.52 · CO2max 11.7', () => {
    shows(text, '8.52 + (m − 1) × 9.52');
    expect(fmt(1 + 0.79 * theoreticalAir(), 2)).toBe('8.52');
    expect(fmt(100 / (1 + 0.79 * theoreticalAir()), 1)).toBe('11.7');
  });

  it('화염 온도(엔진, 해리 무시): λ 1.0 ≈ 2,326 · 1.2 ≈ 2,069 · 1.5 ≈ 1,789 K', () => {
    const T = (L: number) => adiabaticFlame({ fuel: 1, cda: 2 * L / 0.21 }).T;
    expect(Math.abs(T(1.0) - 2326)).toBeLessThan(1);
    expect(fmt(T(1.2), 0, true)).toBe('2,069');
    expect(fmt(T(1.5), 0, true)).toBe('1,789');
    for (const s of ['**2,326 K**', '**2,069 K**', '**1,789 K**']) shows(text, s);
  });

  it('계산기 카드: CH4 10·CDA 110 → λ 1.155, O2 3.1 % · N2 200 더하면 1.0 %', () => {
    const r = combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 110, n2Lpm: 0 });
    expect(fmt(r.lambda, 3)).toBe('1.155');
    expect(fmt(r.o2DryPct, 1)).toBe('3.1');
    const d = combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 110, n2Lpm: 200 });
    expect(d.lambda).toBeCloseTo(r.lambda, 12);
    expect(fmt(d.o2DryPct, 1)).toBe('1.0');
    shows(text, '배기 O2(건조) ≈ **3.1 %**'); shows(text, '약 **1.0 %**');
  });

  it('전문: 기준 온도 22.414/24.055 = 0.932 → 1.155 × 0.932 = 1.076 (q7 1.08, 오답 1.24·0.93) · LNG 1.15 → 1.05', () => {
    const k = REF_NORMAL.vm / REF_20C.vm;
    expect(fmt(k, 3)).toBe('0.932');
    const real = lambda(10, 110 * k * 0.21);
    expect(fmt(real, 3)).toBe('1.076');
    shows(text, `**${fmt(real, 3)}**`);
    answerHas(lesson, 'L21-q7', fmt(real, 2));
    expect(lesson.quiz.find((q) => q.id === 'L21-q7')!.options[1].why).toContain(fmt(real, 3));
    optionHas(lesson, 'L21-q7', 0, fmt(1.155 / k, 2));
    optionHas(lesson, 'L21-q7', 3, fmt(k, 2));
    expect(fmt((real - 1) * 100, 1)).toBe('7.6');
    const o0 = 0.9 * 2 + 0.06 * 3.5 + 0.025 * 5 + 0.01 * 6.5;
    expect(fmt(1.15 * 2 / o0, 2)).toBe('1.05');
  });

  it('전문: 습배기 O2 — 건조 3.00 % 인 λ 에서 습 2.50 %', () => {
    let lo = 1, hi = 2;
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (dryO2(mid) < 0.03) lo = mid; else hi = mid; }
    const L = lo;
    const wet = (2 * (L - 1)) / (1 + 2 + 2 * (L - 1) + 0.79 * theoreticalAir() * L);
    expect(fmt(wet * 100, 2)).toBe('2.50');
    shows(text, '**3.00 %**'); shows(text, '**2.50 %**');
  });

  it('전문: 희석 — 건조 배기 CO2 10 · O2 3.1 · N2 86.9 + 공정 N2 200 → 300 LPM 중 1.03 %, 간이식 1.05 · q8', () => {
    const o2 = 110 * 0.21 - 20, n2 = 110 * 0.79;
    expect(fmt(o2, 1)).toBe('3.1'); expect(fmt(n2, 1)).toBe('86.9');
    const tot = 10 + o2 + n2 + 200;
    expect(fmt(tot, 1)).toBe('300.0');
    const pct = o2 / tot * 100;
    expect(fmt(pct, 2)).toBe('1.03');
    shows(text, `**${fmt(pct, 2)} %**`);
    shows(text, `≈ **${fmt(21 / (21 - pct), 2)}**`);
    shows(text, 'CO2 10, O2 3.1, N2 86.9 LPM');
    answerHas(lesson, 'L21-q8', fmt(pct, 2));
    optionHas(lesson, 'L21-q8', 0, fmt(21 / 20, 2));
    // 계산기 엔진과도 같은 값
    expect(fmt(combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 110, n2Lpm: 200 }).o2DryPct, 2)).toBe(fmt(pct, 2));
  });
});

// «왜?» 꼬리물기에 새로 쓴 숫자 검산 (CONTENT_GUIDE §7)
describe('L21 «왜?» 숫자', () => {
  const W = JSON.stringify(lesson.cards.map((c) => c.whys ?? []));
  it('간이식 유도: O2 = 21(λ−1)/λ ⇔ λ = 21/(21 − O2)', () => {
    for (const L of [1.05, 1.155, 1.5]) {
      const o2 = (21 * (L - 1)) / L;
      expect(21 / (21 - o2)).toBeCloseTo(L, 12);
    }
    shows(W, '21 × (λ − 1) ÷ λ');
  });
  it('0 °C/20 °C 몰수비 0.932 · (나) 21.8 ÷ 20 = 1.09 · 희석 후 간이식 1.05 · 습 2.50 %', () => {
    expect(fmt(REF_NORMAL.vm / REF_20C.vm, 3)).toBe('0.932');
    expect(fmt((5 + 80 * 0.21) / 20, 2)).toBe('1.09');
    expect(fmt(21 / (21 - 1.03), 2)).toBe('1.05');
    for (const s of ['22.414 ÷ 24.055 = 0.932', '21.8 ÷ 20 = 1.09', 'λ ≈ 1.05', '약 2.50 %', '1.155']) shows(W, s);
  });
  it('해리 무시 엔진의 최고점은 정확히 λ = 1: 0.98 → 약 2,305 K · 1.0 → 2,326 K · 1.02 → 약 2,296 K', () => {
    const T = (L: number) => adiabaticFlame({ fuel: 1, cda: 2 * L / 0.21 }).T;
    expect(fmt(T(0.98), 0, true)).toBe('2,305');
    expect(Math.abs(T(1.0) - 2325.5)).toBeLessThan(0.1); // §4: 2,326 K(엔진 2,325.5 K)
    expect(fmt(T(1.02), 0, true)).toBe('2,296');
    for (const L of [0.97, 0.99, 0.995, 1.005, 1.01, 1.03]) expect(T(L)).toBeLessThan(T(1.0));
    shows(W, 'λ 0.98 → 약 2,305 K, 1.0 → 2,326 K, 1.02 → 약 2,296 K');
  });
});
