import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { combustion, ppmToMgNm3, wetToDry, dryToWet, MOLAR_MASS, REF_NORMAL, REF_20C, R } from '../../engine';

const { lesson, text } = load('L30');
const F = 96485.33212; // CODATA 2018
const P_SAT_4C = 0.8135, P_SAT_40C = 7.385; // kPa, IAPWS-95 (NIST WebBook)
const k = (M: number) => ppmToMgNm3(1, M);

describe('L30 배기 측정 — 숫자 검산', () => {
  it('ppm → mg/Nm³ 계수: CO 1.250 · NO 1.339 · NO2 2.053 · SO2 2.858', () => {
    expect(fmt(k(MOLAR_MASS.CO), 3)).toBe('1.250');
    expect(fmt(k(MOLAR_MASS.NO), 3)).toBe('1.339');
    expect(fmt(k(MOLAR_MASS.NO2), 3)).toBe('2.053');
    expect(fmt(k(MOLAR_MASS.SO2), 3)).toBe('2.858');
    for (const s of ['**1.250 mg/Nm³**', '**1.339 mg/Nm³**', '**2.053 mg/Nm³**', '**2.858 mg/Nm³**']) shows(text, s);
    // 본문 몰질량은 IUPAC 2021 원자량(C 12.011, N 14.007, O 15.999, S 32.06)으로 직접 합한 값 — 계수는 엔진 값과 같다
    const C = 12.011, N = 14.007, O = 15.999, S = 32.06;
    expect(fmt(C + O, 3)).toBe('28.010'); expect(fmt(N + O, 3)).toBe('30.006');
    expect(fmt(N + 2 * O, 3)).toBe('46.005'); expect(fmt(S + 2 * O, 2)).toBe('64.06');
    expect(fmt(k(N + 2 * O), 3)).toBe('2.053'); expect(fmt(k(S + 2 * O), 3)).toBe('2.858');
    for (const s of ['NO2(46.005)', 'SO2(64.06)', 'NO2 46.005 g/mol']) shows(text, s);
  });

  it('습·건 그림: 메탄 10·CDA 110 → 습 120 · 건 100 LPM, CO2 8.33/10.0 %, O2 2.58/3.10 %, 수분 16.7 %', () => {
    const r = combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 110, n2Lpm: 0 });
    expect(r.exhaustLpm).toBeCloseTo(120, 9); expect(r.exhaustDryLpm).toBeCloseTo(100, 9);
    const x = 1 - r.exhaustDryLpm / r.exhaustLpm;
    expect(fmt(x * 100, 1)).toBe('16.7');
    expect(fmt(10 / 120 * 100, 2)).toBe('8.33');
    expect(fmt(dryToWet(r.o2DryPct, x), 2)).toBe('2.58');
    expect(fmt(r.o2DryPct, 2)).toBe('3.10');
    for (const s of ['CO2 **8.33 %**, O2 **2.58 %**, 수분 **16.7 %**', 'CO2 **10.0 %**, O2 **3.10 %**', '**1.2 배**']) shows(text, s);
    // 그림(WetDry): 수분 18 % 습 50 ppm → 건 61.0
    expect(fmt(wetToDry(50, 0.18), 1)).toBe('61.0'); shows(text, '50 ÷ 0.82 = **61.0 ppm**');
  });

  it('희석과 절대량: 50 ppm × 6 Nm³/h = 0.375 g/h · N2 200 → 16.67 ppm × 18 = 0.375 · 습 41.67 × 7.2 = 375 · 하루 9.0 g', () => {
    const r = combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 110, n2Lpm: 200 });
    expect(r.exhaustDryLpm).toBeCloseTo(300, 9);
    const q0 = 100 * 60 / 1000, q1 = r.exhaustDryLpm * 60 / 1000;
    expect(q0).toBe(6); expect(fmt(q1, 0)).toBe('18');
    const g0 = ppmToMgNm3(50, MOLAR_MASS.CO) * q0 / 1000;
    const c1 = 50 * 100 / r.exhaustDryLpm;
    const g1 = ppmToMgNm3(c1, MOLAR_MASS.CO) * q1 / 1000;
    const cw = dryToWet(50, 20 / 120);
    const gw = ppmToMgNm3(cw, MOLAR_MASS.CO) * 7.2 / 1000;
    expect(fmt(g0, 3)).toBe('0.375'); expect(g1).toBeCloseTo(g0, 12); expect(gw).toBeCloseTo(g0, 12);
    expect(fmt(c1, 1)).toBe('16.7'); expect(fmt(c1, 2)).toBe('16.67'); expect(fmt(cw, 2)).toBe('41.67');
    expect(fmt(g0 * 24, 1)).toBe('9.0');
    for (const s of ['= 16.7 ppm', '0.375 g/h', '7.2 Nm³/h', '9.0 g/day', '41.67 ppm']) exampleHas(lesson, '절대 CO', s);
    shows(text, '**16.7 ppm**'); shows(text, '**0.375 g/h**'); shows(text, '≈ **62.5**');
    // 변환기 카드: 습 41.67 ppm, 수분 16.7 % → 건 50.0
    expect(fmt(wetToDry(41.67, 0.167), 1)).toBe('50.0'); shows(text, '**41.67** 로 넣으면 ppm dry 가 다시 **50.0**');
  });

  it('예제 1 / q4: 습 40 ppm, 수분 15 % → 47.1 ppm → 58.8 mg/Nm³ (약 18 % 크다; 오답 34.0·46.0)', () => {
    const d = wetToDry(40, 0.15);
    expect(fmt(d, 1)).toBe('47.1');
    expect(fmt(ppmToMgNm3(d, MOLAR_MASS.CO), 1)).toBe('58.8');
    expect(Math.round((d / 40 - 1) * 100)).toBe(18);
    exampleHas(lesson, '습가스 CO', '47.1 ppm'); exampleHas(lesson, '습가스 CO', '58.8 mg/Nm³'); exampleHas(lesson, '습가스 CO', '약 18 %');
    answerHas(lesson, 'L30-q4', fmt(d, 1));
    optionHas(lesson, 'L30-q4', 0, fmt(dryToWet(40, 0.15), 1));
    optionHas(lesson, 'L30-q4', 1, fmt(40 * 1.15, 1));
  });

  it('q1: CO 100 ppm → 125 (오답 80 · 116)', () => {
    expect(fmt(ppmToMgNm3(100, 28.01), 0)).toBe('125');
    answerHas(lesson, 'L30-q1', '125');
    optionHas(lesson, 'L30-q1', 0, fmt(100 * REF_NORMAL.vm / 28.01, 0));
    optionHas(lesson, 'L30-q1', 2, fmt(ppmToMgNm3(100, 28.01, REF_20C.vm), 0));
  });

  it('q5: NO 30 ppm → NO2 환산 61.6 (오답 40.2 · 14.6 · 57.4)', () => {
    answerHas(lesson, 'L30-q5', fmt(ppmToMgNm3(30, MOLAR_MASS.NO2), 1));
    optionHas(lesson, 'L30-q5', 0, fmt(ppmToMgNm3(30, MOLAR_MASS.NO), 1));
    optionHas(lesson, 'L30-q5', 2, fmt(30 / k(MOLAR_MASS.NO2), 1));
    optionHas(lesson, 'L30-q5', 3, fmt(ppmToMgNm3(30, MOLAR_MASS.NO2, REF_20C.vm), 1));
  });

  it('q6: CO 20 ppm × 30 Nm³/h → 0.75 g/h (오답 0.60 · 0.48 · 750)', () => {
    const g = ppmToMgNm3(20, MOLAR_MASS.CO) * 30 / 1000;
    expect(fmt(g, 2)).toBe('0.75');
    answerHas(lesson, 'L30-q6', '0.75 g/h');
    optionHas(lesson, 'L30-q6', 0, fmt(20 * 30 / 1000, 2));
    optionHas(lesson, 'L30-q6', 1, fmt(20 / 1.25 * 30 / 1000, 2));
  });

  it('수분: 4 °C 포화 ≈ 0.8 %, 40 °C 포화 ≈ 7.3 % · 함정 20/120 = 0.167', () => {
    expect(fmt(P_SAT_4C / 101.325 * 100, 1)).toBe('0.8');
    expect(fmt(P_SAT_40C / 101.325 * 100, 1)).toBe('7.3');
    shows(text, '**0.8 %**'); shows(text, '**7.3 %**'); shows(text, '20 ÷ 120 = 0.167');
  });

  it('전문: 지르코니아 습 2.58 vs 자기식 건 3.10 · 네른스트 750 °C RT/4F ≈ 22.0 mV, 3 % → 42.8 mV · CO 2,000 ppm → 0.10 %p', () => {
    const rt4f = R * 1023.15 / (4 * F) * 1000;
    expect(fmt(rt4f, 1)).toBe('22.0');
    expect(fmt(rt4f * Math.log(20.95 / 3), 1)).toBe('42.8');
    shows(text, '기준 공기(O2 20.95 %)');
    shows(text, 'E ≈ **42.8 mV**');
    expect(fmt(2000 / 2 / 1e4, 2)).toBe('0.10');
    shows(text, '**0.10 %p**');
    expect(fmt(3.10 * (1 - 1 / 6), 2)).toBe('2.58');
  });

  it('전문 / q8: 시료 라인 5 % 공기 누입 → O2 4.0 %, CO 47.5 ppm (오답 52.5 · 2.9)', () => {
    const o2 = 0.95 * 3.10 + 0.05 * 21, co = 0.95 * 50;
    expect(fmt(o2, 1)).toBe('4.0'); expect(fmt(co, 1)).toBe('47.5');
    shows(text, '= **4.0 %**'); shows(text, '= **47.5 ppm**');
    answerHas(lesson, 'L30-q8', '4.0 %'); answerHas(lesson, 'L30-q8', '47.5 ppm');
    optionHas(lesson, 'L30-q8', 1, fmt(50 * 1.05, 1));
    optionHas(lesson, 'L30-q8', 2, fmt(0.95 * 3.10, 1));
  });
});
