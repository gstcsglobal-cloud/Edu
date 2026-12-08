import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { R as RGAS, adiabaticFlame, combustion, firingKW, LHV_CH4_KJ_MOL, REF_NORMAL } from '../../engine';

const { lesson, text } = load('L23');
const run = (n2: number, cda = 95.24) => combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: cda, n2Lpm: n2 });
/** 국내 공정시험기준 표준산소 보정(21 기준) — 엔진 o2Correct 는 20.9 기준이라 식을 직접 쓴다. */
const corr21 = (c: number, o2m: number, o2ref: number) => c * (21 - o2ref) / (21 - o2m);
const why = (qid: string, i: number) => lesson.quiz.find((q) => q.id === qid)!.options[i].why;

describe('L23 N2 희석 — 숫자 검산', () => {
  it('N2 0/50/100/200 LPM → 약 2,326 / 1,775 / 1,463 / 1,121 K, λ·화력 그대로', () => {
    // N2 0 은 2,325.46 K(CDA 95.24 반올림) — 앱 표기 규약 «2,326 K»(엔진 양론 2,325.5 K)로 적는다.
    const want: [number, string][] = [[0, '2,326'], [50, '1,775'], [100, '1,463'], [200, '1,121']];
    for (const [n2, s] of want) {
      if (n2 === 0) expect(Math.abs(run(n2).flameK - 2326)).toBeLessThan(1);
      else expect(fmt(run(n2).flameK, 0, true)).toBe(s);
      shows(text, `N2 ${n2} LPM → ${n2 === 0 || n2 === 200 ? '**' : ''}약 ${s} K`);
    }
    expect(run(200).flameK).toBeLessThan(run(0).flameK / 2); // «절반 아래»
    expect(fmt(run(200).lambda, 2)).toBe('1.00');
    expect(fmt(run(0).lambda, 2)).toBe('1.00');
    expect(run(200).kW).toBe(run(0).kW);
  });

  it('풀이 ①: O2 20.0 LPM, λ 1.00, 화력 5.97 kW, CH4 3.28 %, O2 6.55 %', () => {
    expect(fmt(95.24 * 0.21, 1)).toBe('20.0');
    const kW = LHV_CH4_KJ_MOL * (10 / 60 / REF_NORMAL.vm);
    expect(fmt(kW, 2)).toBe('5.97');
    expect(fmt(firingKW(10), 2)).toBe('5.97');
    const tot = 10 + 95.24 + 200;
    expect(fmt(tot, 2)).toBe('305.24');
    expect(fmt(10 / tot * 100, 2)).toBe('3.28');
    expect(fmt(95.24 * 0.21 / tot * 100, 2)).toBe('6.55');
    exampleHas(lesson, 'λ와 화력', '5.97 kW');
    exampleHas(lesson, 'λ와 화력', '3.28 %');
    exampleHas(lesson, 'λ와 화력', '6.55 %');
    exampleHas(lesson, 'λ와 화력', '약 1,121 K');
    expect(why('L23-q1', 2)).toContain('1.00');
  });

  it('체류 시간: 몰수 105.24 → 305.24(2.9배), 온도 0.48배, 부피 1.4배, τ 0.72배', () => {
    const a = run(0), b = run(200);
    expect(fmt(a.exhaustLpm, 2)).toBe('105.24');
    expect(fmt(b.exhaustLpm, 2)).toBe('305.24');
    expect(fmt(b.exhaustLpm / a.exhaustLpm, 1)).toBe('2.9');
    expect(fmt(b.flameK / a.flameK, 2)).toBe('0.48');
    const vol = (b.exhaustLpm * b.flameK) / (a.exhaustLpm * a.flameK);
    expect(fmt(vol, 1)).toBe('1.4');
    expect(fmt(1 / vol, 2)).toBe('0.72');
    for (const s of ['105.24 → 305.24 LPM', '약 2.9배', '약 0.48배', '1.4배', '약 0.72배']) shows(text, s);
  });

  it('풀이 ② 배기 희석: O2 4.73 → 1.68 %, CO 30 → 10.6 ppm, 보정 27.7 vs 8.3 ppm(약 3.3배)', () => {
    const a = run(0, 120), b = run(200, 120);
    expect(fmt(a.lambda, 2)).toBe('1.26');
    expect(fmt(120 * 0.21 - 20, 1)).toBe('5.2');
    expect(fmt(120 * 0.79, 1)).toBe('94.8');
    expect(fmt(a.exhaustDryLpm, 0)).toBe('110');
    expect(fmt(b.exhaustDryLpm, 0)).toBe('310');
    expect(fmt(a.o2DryPct, 2)).toBe('4.73');
    expect(fmt(b.o2DryPct, 2)).toBe('1.68');
    const co = 30 * a.exhaustDryLpm / b.exhaustDryLpm;
    expect(fmt(co, 1)).toBe('10.6');
    const ca = corr21(30, a.o2DryPct, 6);
    const cb = corr21(co, b.o2DryPct, 6);
    expect(fmt(ca, 1)).toBe('27.7');
    expect(fmt(cb, 1)).toBe('8.3');
    expect(fmt(ca / cb, 1)).toBe('3.3');
    for (const s of ['4.73 %', '1.68 %', '10.6 ppm', '27.7 ppm', '8.3 ppm', '약 3.3배']) exampleHas(lesson, '배기 O2·CO', s);
    // q4: 정답 1.68 %, 오답 1.58 % = 습배기 330 LPM, 13.3 % 는 N2 를 공기로 본 값
    answerHas(lesson, 'L23-q4', '1.68 %');
    expect(fmt(a.exhaustLpm, 0)).toBe('130');
    expect(fmt(5.2 / (a.exhaustLpm + 200) * 100, 2)).toBe('1.58');
    optionHas(lesson, 'L23-q4', 2, '1.58 %');
    expect(fmt((5.2 + 200 * 0.21) / 310 * 100, 1)).toBe('15.2'); // N2 를 공기로 본 틀린 길
    optionHas(lesson, 'L23-q4', 3, '15.2 %');
    // q6
    answerHas(lesson, 'L23-q6', '10.6 ppm');
    expect(fmt(30 * 310 / 110, 0)).toBe('85');
    optionHas(lesson, 'L23-q6', 1, '85 ppm');
    expect(fmt(310 / 110, 1)).toBe('2.8');
    expect(why('L23-q6', 2)).toContain('약 2.8배');
  });

  it('전문: 메탄 폭발 하한(5 %) 혼합물의 단열 온도 ≈ 1,484 K > 1,121 K', () => {
    const T = adiabaticFlame({ fuel: 5, cda: 95 }).T;
    expect(fmt(T, 0, true)).toBe('1,484');
    expect(run(200).flameK).toBeLessThan(T);
    shows(text, '엔진 약 1,484 K');
    expect(3.28).toBeLessThan(5);
    expect(6.55).toBeLessThan(12);
  });
});

// «왜?» 꼬리물기에 새로 쓴 숫자 검산 (CONTENT_GUIDE §7)
describe('L23 «왜?» 숫자', () => {
  const W = JSON.stringify(lesson.cards.map((c) => c.whys ?? []));
  it('상승분 약 2,027 K → 약 823 K (약 2.5분의 1) · 몰수 약 2.9배', () => {
    const r0 = run(0), r2 = run(200);
    const d0 = r0.flameK - 298.15, d2 = r2.flameK - 298.15;
    expect(Math.round(d0)).toBe(2027);
    expect(Math.round(d2)).toBe(823);
    expect(fmt(d0 / d2, 1)).toBe('2.5');
    expect(fmt(305.24 / 105.24, 1)).toBe('2.9');
    for (const s of ['약 2,027 K', '약 823 K', '약 2.5분의 1', '약 2.9배']) shows(W, s);
  });
  it('아르곤 cp = 5/2 R ≈ 20.8 J/mol·K · N≡N 약 945 kJ/mol', () => {
    expect(fmt(2.5 * RGAS, 1)).toBe('20.8');
    for (const s of ['약 20.8 J/mol·K', '약 945 kJ/mol']) shows(W, s);
  });
  it('N2 희석 되돌리기: 10.6 ppm × 310 ÷ 110 ≈ 30 ppm', () => {
    const co = 30 * 110 / 310;
    expect(fmt(co, 1)).toBe('10.6');
    expect(Math.round(co * 310 / 110)).toBe(30);
    expect(Math.round(10.6 * 310 / 110)).toBe(30);
    shows(W, '10.6 ppm × 310 ÷ 110 ≈ 30 ppm');
  });
});
