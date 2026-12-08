import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { o2Correct, O2_AIR_PCT, O2_AIR_PCT_KR, wetToDry, ppmToMgNm3, molarVolume, combustion, lambda, MOLAR_MASS, REF_20C } from '../../engine';
import { readFileSync as readFileSyncW } from 'node:fs';
import type { Lesson as LessonW, Why } from '../schema';

const { lesson, text } = load('L31');
const KR = O2_AIR_PCT_KR;
const corr = (c: number, o: number, os = 6) => o2Correct(c, o, os, KR);

describe('L31 산소 기준 보정 — 숫자 검산', () => {
  it('식 예: NOx 50 ppm, O2 12 → 83.3 (q2, 오답 30.0 · 100)', () => {
    expect(fmt(corr(50, 12), 1)).toBe('83.3');
    shows(text, '50 × 15 ÷ 9 = **83.3 ppm**');
    answerHas(lesson, 'L31-q2', '83.3');
    optionHas(lesson, 'L31-q2', 0, fmt(50 * 9 / 15, 1));
    optionHas(lesson, 'L31-q2', 3, fmt(50 * 12 / 6, 0));
  });

  it('변환기 카드: 50 ppm @ 3.10 % → 41.9 · 배율 12/18/20 % → 1.67 · 5 · 15', () => {
    expect(fmt(corr(50, 3.10), 1)).toBe('41.9');
    expect([12, 18, 20].map((o) => fmt(corr(1, o), 2))).toEqual(['1.67', '5.00', '15.00']);
    shows(text, '≈ **41.9 ppm**'); shows(text, '1.67 → 5 → 15 배');
  });

  it('유도: 공기 100 LPM 섞기 → O2 12.05 %, 25 ppm → 보정 41.9 = 41.9 · N2 100 → 1.55 %, 19.3', () => {
    const r = combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 110, n2Lpm: 0 });
    expect(r.exhaustDryLpm).toBeCloseTo(100, 9);
    const o2Air = (r.o2DryPct + 21) / 2;
    expect(fmt(o2Air, 2)).toBe('12.05');
    expect(corr(25, o2Air)).toBeCloseTo(corr(50, r.o2DryPct), 9);
    const o2N2 = combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 110, n2Lpm: 100 }).o2DryPct;
    expect(fmt(o2N2, 2)).toBe('1.55');
    expect(fmt(corr(25, o2N2), 1)).toBe('19.3');
    for (const s of ['**12.05 %**', '25 × 15 ÷ 8.95 = **41.9 ppm**', '**1.55 %**', '**19.3 ppm**']) shows(text, s);
  });

  it('예제 1: 습 CO 42.5 · O2 3.40 · 수분 15 % → 50.0 · 4.00 → 44.1 ppm → 55.1 mg/Sm³ · 잘못 A 36.2(−18 %) · B 42.6(−3 %) · C 35.6(−35 %)', () => {
    const co = wetToDry(42.5, 0.15), o2 = wetToDry(3.40, 0.15);
    expect(fmt(co, 1)).toBe('50.0'); expect(fmt(o2, 2)).toBe('4.00');
    const c = corr(co, o2);
    expect(fmt(c, 1)).toBe('44.1');
    const mg = ppmToMgNm3(c, MOLAR_MASS.CO);
    expect(fmt(mg, 1)).toBe('55.1');
    const A = corr(42.5, 3.40), Bm = corr(co, 3.40);
    const vm150 = molarVolume(423.15);
    expect(fmt(vm150, 2)).toBe('34.72');
    const Cw = c * MOLAR_MASS.CO / vm150;
    expect(fmt(A, 1)).toBe('36.2'); expect(Math.round((1 - A / c) * 100)).toBe(18);
    expect(fmt(Bm, 1)).toBe('42.6'); expect(Math.round((1 - Bm / c) * 100)).toBe(3);
    expect(fmt(Cw, 1)).toBe('35.6'); expect(Math.round((1 - Cw / mg) * 100)).toBe(35);
    for (const s of ['50.0 ppm, O2 = 3.40 ÷ 0.850 = 4.00 %', '= 44.1 ppm', '55.1 mg/Sm³', '36.2 ppm', '42.6 ppm', '= 35.6', '약 18 %', '약 3 %', '약 35 %'])
      exampleHas(lesson, '순서', s);
  });

  it('예제 2: 배율 5.00 · 7.50 · 15.0 · 30.0 · 20 % ± 0.1 → 13.64 · 16.67 (−9.1 · +11.1 %) · 20.9 기준 7.84 (+4.6 %)', () => {
    expect([18, 19, 20, 20.5].map((o) => corr(1, o))).toEqual([5, 7.5, 15, 30]);
    expect(fmt(corr(1, 20.1), 2)).toBe('16.67'); expect(fmt(corr(1, 19.9), 2)).toBe('13.64');
    expect(fmt((corr(1, 19.9) / 15 - 1) * 100, 1)).toBe('-9.1');
    expect(fmt((corr(1, 20.1) / 15 - 1) * 100, 1)).toBe('11.1');
    const e = o2Correct(1, 19, 6, O2_AIR_PCT);
    expect(fmt(e, 2)).toBe('7.84'); expect(fmt((e / 7.5 - 1) * 100, 1)).toBe('4.6');
    for (const s of ['5.00', '7.50', '15.0', '30.0', '13.64', '16.67', '−9.1 % ~ +11.1 %', '7.84', '4.6 %']) exampleHas(lesson, '폭주', s);
    // 3.1 % 에서는 21 vs 20.9 차이 약 0.1 %
    expect(fmt((1 - o2Correct(1, 3.1, 6, O2_AIR_PCT) / corr(1, 3.1)) * 100, 1)).toBe('0.1');
  });

  it('함정 카드: 150 °C 몰부피로 mg 환산하면 약 35 % 낮다', () => {
    expect(Math.round((1 - 22.414 / molarVolume(423.15)) * 100)).toBe(35);
    shows(text, '150 °C 에서 약 35 % 낮게');
  });

  it('q4: 습 34 · O2 4.25 · 수분 15 % → 40.0 · 5.00 → 37.5 (오답 30.4 · 35.8)', () => {
    const co = wetToDry(34, 0.15), o2 = wetToDry(4.25, 0.15);
    expect(fmt(co, 1)).toBe('40.0'); expect(fmt(o2, 2)).toBe('5.00');
    answerHas(lesson, 'L31-q4', fmt(corr(co, o2), 1));
    optionHas(lesson, 'L31-q4', 0, fmt(corr(34, 4.25), 1));
    optionHas(lesson, 'L31-q4', 1, fmt(corr(co, 4.25), 1));
    optionHas(lesson, 'L31-q4', 2, fmt(co, 1));
  });

  it('q5: 60 ppm @ 5 % 에 공기 → 13 % 이면 30 ppm, 보정 둘 다 56.3 (오답 23.1)', () => {
    const c = 60 * (21 - 13) / (21 - 5);
    expect(c).toBeCloseTo(30, 12);
    expect(fmt(corr(60, 5), 1)).toBe('56.3'); expect(corr(c, 13)).toBeCloseTo(corr(60, 5), 12);
    answerHas(lesson, 'L31-q5', '30 ppm'); answerHas(lesson, 'L31-q5', '56.3');
    optionHas(lesson, 'L31-q5', 3, fmt(60 * 5 / 13, 1));
  });

  it('q6: 40 ppm → 50.0 mg/Sm³ (오답 150 °C 32.3 · 20 °C 46.6 · 32.0)', () => {
    answerHas(lesson, 'L31-q6', fmt(ppmToMgNm3(40, 28.01), 1));
    optionHas(lesson, 'L31-q6', 0, fmt(40 * 28.01 / molarVolume(423.15), 1));
    optionHas(lesson, 'L31-q6', 2, fmt(ppmToMgNm3(40, 28.01, REF_20C.vm), 1));
    optionHas(lesson, 'L31-q6', 3, fmt(40 * 22.414 / 28.01, 1));
  });

  it('전문: 순산소 CH4 10 + O2 24 → 건배기 14 LPM, O2 28.6 % (21 초과 → 식 무너짐)', () => {
    const r = combustion({ fuelLpm: 10, o2Lpm: 24, cdaLpm: 0, n2Lpm: 0 });
    expect(r.exhaustDryLpm).toBeCloseTo(14, 9);
    expect(fmt(r.o2DryPct, 1)).toBe('28.6');
    expect(() => o2Correct(1, r.o2DryPct, 6, KR)).toThrow();
    shows(text, 'O2 = **28.6 %**');
  });

  it('전문: 부분 부화(O2 5 + CDA 80) vs 공기만(CDA 103.8) — 같은 λ 1.09, ppm 1.25 배, 보정 후 1.28 배, CO2 기준 1.00 배', () => {
    const e = combustion({ fuelLpm: 10, o2Lpm: 5, cdaLpm: 80, n2Lpm: 0 });
    const cda = 21.8 / 0.21;
    const a = combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: cda, n2Lpm: 0 });
    expect(fmt(e.lambda, 2)).toBe('1.09'); expect(a.lambda).toBeCloseTo(e.lambda, 12);
    expect(fmt(lambda(10, 5 + 80 * 0.21), 2)).toBe('1.09');
    expect(fmt(e.exhaustDryLpm, 0)).toBe('75'); expect(fmt(e.o2DryPct, 2)).toBe('2.40');
    expect(fmt(10 / e.exhaustDryLpm * 100, 1)).toBe('13.3');
    expect(fmt(cda, 1)).toBe('103.8'); expect(fmt(a.exhaustDryLpm, 1)).toBe('93.8');
    expect(fmt(a.o2DryPct, 2)).toBe('1.92'); expect(fmt(10 / a.exhaustDryLpm * 100, 1)).toBe('10.7');
    // 같은 g/h 의 CO → ppm 은 건배기 유량에 반비례
    const ppmRatio = a.exhaustDryLpm / e.exhaustDryLpm;
    expect(fmt(ppmRatio, 2)).toBe('1.25');
    const corrRatio = ppmRatio * corr(1, e.o2DryPct) / corr(1, a.o2DryPct);
    expect(fmt(corrRatio, 2)).toBe('1.28');
    const co2Ratio = ppmRatio * ((10 / a.exhaustDryLpm) / (10 / e.exhaustDryLpm));
    expect(co2Ratio).toBeCloseTo(1, 12);
    for (const s of ['O2 **2.40 %**, CO2 **13.3 %**', 'CDA 103.8, 건배기 93.8 LPM, O2 **1.92 %**, CO2 **10.7 %**', '93.8 ÷ 75 = 1.25', '약 **1.28 배**', '(1.00 배)']) shows(text, s);
  });

  it('전문: 불확도 √(2² + (0.2/(21 − Oa))²) — 3.1 % → 1.12 · 2.3 %, 19 % → 10.2 % (q8, 오답 12 · 2.3) · 평균 함정 300 vs 225', () => {
    const u = (o: number) => Math.hypot(2, 0.2 / (21 - o) * 100);
    expect(fmt(0.2 / 17.9 * 100, 2)).toBe('1.12');
    expect(fmt(u(3.1), 1)).toBe('2.3'); expect(fmt(u(19), 1)).toBe('10.2');
    shows(text, '합성 **2.3 %**'); shows(text, '합성 **10.2 %**');
    answerHas(lesson, 'L31-q8', '10.2 %');
    optionHas(lesson, 'L31-q8', 1, fmt(2 + 10, 0));
    optionHas(lesson, 'L31-q8', 3, fmt(u(3.1), 1));
    const inst = (corr(30, 18) + corr(30, 20)) / 2, avg = corr(30, 19);
    expect(inst).toBeCloseTo(300, 9); expect(avg).toBeCloseTo(225, 9);
    shows(text, '= **300 ppm**'); shows(text, '= **225 ppm**');
  });
});

// ── «왜?» 꼬리물기(CONTENT_GUIDE §7) 답에 새로 적은 숫자 검산 — whys 글자만 모아 대조한다.
const whyAll = (() => {
  const l = JSON.parse(readFileSyncW(new URL('../lessons/L31.json', import.meta.url), 'utf8')) as LessonW;
  const f = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(f)];
  return l.cards.flatMap((c) => (c.whys ?? []).flatMap(f)).join('\n');
})();
const why = (s: string) => expect(whyAll.includes(s), `«왜?»에 «${s}» 없음`).toBe(true);

describe('L31 «왜?» — 새 숫자 검산', () => {
  it('Os ÷ Oa 오해: 6 ÷ 12 = 0.5 vs 15 ÷ 9 = 1.67', () => {
    expect(6 / 12).toBe(0.5); expect(fmt(corr(1, 12), 2)).toBe('1.67');
    why('6 ÷ 12 = 0.5배'); why('15 ÷ 9 = 1.67배');
  });
  it('섞은 뒤 21 − O2 = f × (21 − Oa) (공기 몫 1 − f)', () => {
    for (const [f, oa] of [[0.5, 3.1], [0.3, 12], [0.9, 1.0]]) {
      const mix = f * oa + (1 - f) * 21;
      expect(21 - mix).toBeCloseTo(f * (21 - oa), 12);
    }
    why('**21 − O2섞은뒤 = f × (21 − Oa)**');
  });
  it('공기의 N2/O2 = 79 ÷ 21 = 3.76 · 순산소 배기 O2 4 ÷ 14 = 28.6 %', () => {
    expect(fmt(79 / 21, 2)).toBe('3.76'); expect(fmt(4 / 14 * 100, 1)).toBe('28.6');
    why('약 **3.76**개(79 ÷ 21)'); why('28.6 %');
  });
  it('불확도: 단순 합 2 + 1.12 = 3.12 % vs 제곱합 루트 2.3 %', () => {
    const u = 0.2 / (21 - 3.1) * 100;
    expect(fmt(u, 2)).toBe('1.12');
    expect(fmt(2 + Number(fmt(u, 2)), 2)).toBe('3.12');
    expect(fmt(Math.hypot(2, u), 1)).toBe('2.3');
    why('2 % + 1.12 % = **3.12 %**'); why('제곱합 루트는 2.3 %');
  });
  it('볼록성: 배율 18 % 5 · 19 % 7.5 · 20 % 15 → 평균 10배 vs 7.5배 (300 · 225 ppm)', () => {
    const m = (o: number) => corr(1, o);
    expect([m(18), m(19), m(20)]).toEqual([5, 7.5, 15]);
    expect((m(18) + m(20)) / 2).toBe(10);
    expect(30 * (m(18) + m(20)) / 2).toBe(300); expect(30 * m(19)).toBe(225);
    why('5배(−2.5)'); why('15배(+7.5)'); why('평균(**10**배)'); why('300 대 225 ppm');
  });
  it('20.9 와 21 의 차이 19 %에서 약 5 % · N2 뺀 기준 4,636 ppm (L32 값)', () => {
    expect(Math.round((o2Correct(1, 19, 6, O2_AIR_PCT) / corr(1, 19) - 1) * 100)).toBe(5);
    expect(Math.round(1000 * 255 / 55)).toBe(4636);
    why('19 %에서 약 5 %'); why('약 4,636 ppm');
  });
});
