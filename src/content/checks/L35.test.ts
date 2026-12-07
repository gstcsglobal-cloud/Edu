import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { adiabaticFlame, o2Correct, O2_AIR_PCT_KR, REF_NORMAL } from '../../engine';

const { lesson, text } = load('L35');
// L32 사례의 예시 데이터(LPM, 0 °C 기준) — CDA 는 O2 21 %·N2 79 % 로 둔다(L32 와 같은 단순 공기).
const FUEL = 5, CDA = 60, N2P = 200, CO_PPM = 1000, O2_MEAS = 1.0;
const M_CO = 28.01;

describe('L35 보고서 — L32 사례 숫자 검산', () => {
  const o2In = CDA * 0.21, o2Left = o2In - 2 * FUEL;
  const dry = FUEL /* CO2 */ + CDA * 0.79 + N2P + o2Left;

  it('건배기 255 LPM, 계산 O2 1.02 % (측정 1.0 %와 일치)', () => {
    expect(fmt(o2Left, 1)).toBe('2.6');
    expect(fmt(CDA * 0.79, 1)).toBe('47.4');
    expect(fmt(dry, 0)).toBe('255');
    expect(fmt((o2Left / dry) * 100, 2)).toBe('1.02');
    for (const s of ['47.4', '2.6 = 255 LPM', '1.02 %']) exampleHas(lesson, '나쁜 문단', s);
    shows(text, '계산한 1.02 %와 맞아');
  });

  it('CO 양: 0.255 LPM → 19.1 g/h, 연료 탄소의 5.1 %', () => {
    const coLpm = CO_PPM * 1e-6 * dry;
    expect(fmt(coLpm, 3)).toBe('0.255');
    expect(REF_NORMAL.vm).toBe(22.414);
    expect(fmt((coLpm * 60) / REF_NORMAL.vm * M_CO, 1)).toBe('19.1');
    expect(fmt((coLpm / FUEL) * 100, 1)).toBe('5.1');
    for (const s of ['0.255 LPM', '19.1 g/h', '5.1 %']) exampleHas(lesson, '나쁜 문단', s);
  });

  it('기준에 따라: O2 6 % 보정 751 ppm(계산 O2) · 750 ppm(측정 O2, q5) · N2 뺀 기준 4,636 ppm', () => {
    const o2calc = (o2Left / dry) * 100;
    expect(fmt(o2Correct(CO_PPM, Number(o2calc.toFixed(2)), 6, O2_AIR_PCT_KR), 0)).toBe('751');
    expect(fmt((0.255 / 55) * 1e6, 0)).toBe('4636');
    exampleHas(lesson, '나쁜 문단', '751 ppm');
    exampleHas(lesson, '나쁜 문단', '4,636 ppm');
    const q5 = o2Correct(CO_PPM, O2_MEAS, 6, O2_AIR_PCT_KR);
    expect(q5).toBeCloseTo(750, 10);
    answerHas(lesson, 'L35-q5', '750 ppm');
    expect(fmt((CO_PPM * 20) / 15, 0)).toBe('1333');
    optionHas(lesson, 'L35-q5', 0, '1,333 ppm');
    expect(CO_PPM * (6 / 1)).toBe(6000);
    optionHas(lesson, 'L35-q5', 1, '6,000 ppm');
    optionHas(lesson, 'L35-q5', 3, '1,000 ppm');
    shows(text, 'O2 6 % 보정 751 ppm, N2 뺀 기준 4,636 ppm');
  });

  it('공기 전용 식 λ ≈ 21 ÷ (21 − O2)를 N2 희석 배기에 쓰면 1.05 — 실제 1.26 과 다르다', () => {
    const o2calc = (o2Left / dry) * 100;
    expect(fmt(21 / (21 - Number(o2calc.toFixed(2))), 2)).toBe('1.05');
    expect(fmt(o2In / (2 * FUEL), 2)).toBe('1.26');
    shows(text, '실제 1.26이 아니라 약 1.05');
  });

  it('혼합 후 단열 화염 온도 약 795 K(엔진, 해리 무시)', () => {
    const T = adiabaticFlame({ fuel: FUEL, cda: CDA, n2: N2P }).T;
    expect(fmt(T, 0)).toBe('795');
    exampleHas(lesson, '나쁜 문단', '약 795 K');
    shows(text, '약 795 K');
  });

  it('불확도: 0~2,000 ppm ±2 % FS = ±40 ppm → 1,000 ppm에서 ±4 %, 40 ppm에서 ±100 %, 최소 12배 · q6', () => {
    const u = 2000 * 0.02;
    expect(u).toBe(40);
    expect(fmt((u / 1000) * 100, 0)).toBe('4');
    expect(fmt((u / 40) * 100, 0)).toBe('100');
    expect((1000 - u) / (40 + u)).toBe(12);
    for (const s of ['**±40 ppm**', '**±4 %**', '**±100 %**', '**12배 이상**', '(1,000 − 40) ÷ (40 + 40)']) shows(text, s);
    answerHas(lesson, 'L35-q6', '±40 ppm(읽은 값의 약 ±100 %)');
    expect(fmt(40 * 0.02, 1)).toBe('0.8');
    optionHas(lesson, 'L35-q6', 0, '±0.8 ppm');
  });
});
