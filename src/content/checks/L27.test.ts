import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { R, o2Correct, O2_AIR_PCT_KR, ppmToMgNm3, MOLAR_MASS, REF_NORMAL } from '../../engine';
import { balanced } from './_p3c';

const { lesson, text } = load('L27');
/** 국내 법령식(공기 O2 = 21). 엔진 o2Correct 기본값은 20.9(EPA 관례), airPct 로 21 을 넘길 수 있다. */
const corr21 = (c: number, oa: number, os: number) => (c * (21 - os)) / (21 - oa);
const zel = (T1: number, T2: number) => Math.exp(38370 * (1 / T1 - 1 / T2));

describe('L27 NOx — 숫자 검산', () => {
  it('젤도비치 Ea = 38,370 K × R ≈ 319 kJ/mol', () => {
    expect(Math.round((38370 * R) / 1000)).toBe(319);
    shows(text, '319 kJ/mol');
  });

  it('예제 ①·q4: 40 ppm, O2 15 → 4 %: 113.3 ppm(21) · 114.6(20.9) · NO2 232.6 mg/Sm³', () => {
    const c = corr21(40, 15, 4);
    expect(fmt(c, 1)).toBe('113.3');
    expect(fmt(o2Correct(40, 15, 4), 1)).toBe('114.6');
    expect(fmt(o2Correct(40, 15, 4, O2_AIR_PCT_KR), 1)).toBe(fmt(c, 1)); // 엔진에 21 을 넘기면 법령식과 같다
    expect(MOLAR_MASS.NO2).toBe(46.005);
    expect(REF_NORMAL.vm).toBe(22.414);
    expect(fmt(ppmToMgNm3(1, MOLAR_MASS.NO2), 4)).toBe('2.0525');
    expect(fmt(ppmToMgNm3(c, MOLAR_MASS.NO2), 1)).toBe('232.6'); // 반올림 전 113.33 으로 곱한다(113.3 × 2.0525 = 232.55 는 경계)
    expect(fmt(c / 40, 1)).toBe('2.8');
    exampleHas(lesson, '표준산소 보정과', '113.3 ppm');
    exampleHas(lesson, '표준산소 보정과', '232.6');
    exampleHas(lesson, '표준산소 보정과', '114.6');
    answerHas(lesson, 'L27-q4', '113');
    optionHas(lesson, 'L27-q4', 0, fmt((40 * 6) / 17, 1)); // 14.1 (거꾸로)
    optionHas(lesson, 'L27-q4', 2, String(Math.round((40 * 16) / 5))); // 128 (21 대신 20 사용)
    optionHas(lesson, 'L27-q4', 3, String(Math.round((40 * 21) / 15))); // 56
  });

  it('예제 ②·q5: 1,800→1,900 K 3.07배, →2,000 K 8.43배', () => {
    expect(fmt((1 / 1800 - 1 / 1900) * 1e5, 3)).toBe('2.924');
    expect(fmt(38370 * (1 / 1800 - 1 / 1900), 3)).toBe('1.122');
    expect(fmt(zel(1800, 1900), 2)).toBe('3.07');
    expect(fmt((1 / 1800 - 1 / 2000) * 1e5, 3)).toBe('5.556');
    expect(fmt(38370 * (1 / 1800 - 1 / 2000), 3)).toBe('2.132');
    expect(fmt(zel(1800, 2000), 2)).toBe('8.43');
    exampleHas(lesson, '100 K 올리면', '3.07');
    exampleHas(lesson, '100 K 올리면', '8.43');
    answerHas(lesson, 'L27-q5', '3.1');
    optionHas(lesson, 'L27-q5', 0, fmt(1900 / 1800, 2));
    optionHas(lesson, 'L27-q5', 3, fmt(zel(1800, 2000), 1));
  });

  it('전문 카드·q7: 21 vs 20.9 배율, O2 19 % 에서 255 vs 267 ppm', () => {
    expect(fmt(17 / 6, 2)).toBe('2.83');
    expect(fmt(16.9 / 5.9, 2)).toBe('2.86');
    expect(fmt(17 / 2, 2)).toBe('8.50');
    expect(fmt(16.9 / 1.9, 2)).toBe('8.89');
    expect(fmt(17 / 1.9, 2)).toBe('8.95');
    expect(Math.round((8.89 / 8.5 - 1) * 100)).toBe(5);
    expect(Math.round((8.95 / 8.5 - 1) * 100)).toBe(5);
    shows(text, '**8.50배**'); shows(text, '**8.89배**'); shows(text, '8.95배');
    expect(corr21(30, 19, 4)).toBe(255);
    expect(Math.round(o2Correct(30, 19, 4))).toBe(267);
    answerHas(lesson, 'L27-q7', '255 ppm');
    answerHas(lesson, 'L27-q7', '267 ppm');
    optionHas(lesson, 'L27-q7', 2, fmt((30 * 2) / 17, 1)); // 3.5 (거꾸로)
  });

  it('SCR·요소 반응식 원자 수지', () => {
    expect(balanced('4 NO + 4 NH3 + O2 → 4 N2 + 6 H2O')).toBe(true);
    expect(balanced('CON2H4 + H2O → 2 NH3 + CO2')).toBe(true); // 요소 CO(NH2)2
    shows(text, '4 NO + 4 NH3 + O2 → 4 N2 + 6 H2O');
  });

  it('SNCR·SCR 온도 범위: EPA 화씨값 환산과 일치', () => {
    const c = (f: number) => ((f - 32) * 5) / 9;
    expect(Math.round(c(1600) / 10) * 10).toBe(870);
    expect(Math.round(c(2100) / 10) * 10).toBe(1150);
    expect(Math.round(c(480) / 10) * 10).toBe(250);
    expect(Math.round(c(800) / 10) * 10).toBe(430);
    shows(text, '870~1,150 °C'); shows(text, '250~430 °C');
  });
});

// «왜?» 꼬리물기에 새로 쓴 숫자 검산
import type { Why } from '../schema';
const whyAll = (() => {
  const out: string[] = [];
  const walk = (w: Why) => { out.push(w.q, w.a); (w.more ?? []).forEach(walk); };
  for (const c of lesson.cards) (c.whys ?? []).forEach(walk);
  return out.join('\n');
})();
const inWhy = (s: string) => expect(whyAll.includes(s), `«왜?»에 «${s}» 없음`).toBe(true);
// JANAF 원자 생성 엔탈피(298.15 K, kJ/mol): 2배 = 이원자 분자 결합 해리 엔탈피
const HfAtom = { N: 472.68, O: 249.18 };

describe('L27 «왜?» 꼬리물기 — 숫자 검산', () => {
  it('N≡N 약 945 kJ/mol, O=O 약 498 kJ/mol (두 배 가까이)', () => {
    expect(fmt(2 * HfAtom.N, 0)).toBe('945');
    expect(fmt(2 * HfAtom.O, 0)).toBe('498');
    expect((2 * HfAtom.N) / (2 * HfAtom.O)).toBeGreaterThan(1.8);
    inWhy('약 **945 kJ/mol**'); inWhy('약 **498 kJ/mol**');
  });
  it('보정식 유도: 배기(O2 0 %)에 공기를 섞으면 부피 = 21 ÷ (21 − O2) 배 → C ÷ (21 − O2) 일정', () => {
    const V0 = 1, n = 100e-6; // 연소 배기 1, 오염물 몰
    for (const Va of [0, 0.5, 2, 9]) {
      const V = V0 + Va, o2 = (21 * Va) / V, C = n / V;
      expect(V).toBeCloseTo(21 / (21 - o2), 9);
      expect(C / (21 - o2)).toBeCloseTo(n / (21 * V0), 12);
    }
    inWhy('**21 ÷ (21 − O2)**'); inWhy('«농도 ÷ (21 − O2)»');
  });
  it('건조 공기 O2 20.95 % (L01 과 같은 글자)', () => { inWhy('**20.95 %**'); });
});
