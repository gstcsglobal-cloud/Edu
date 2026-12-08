import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { adiabaticFlame, AIR_SIMPLE, ppmToMgNm3, mgNm3ToPpm, wetToDry, dryToWet, MOLAR_MASS, REF_NORMAL, REF_25C } from '../../engine';

const { lesson, text } = load('L24');
const corr21 = (c: number, o2m: number, o2ref: number) => c * (21 - o2ref) / (21 - o2m);
/** GRI-Mech 3.0: OH + CO <=> H + CO2, A = 4.76e7, b = 1.228, Ea = 70 cal/mol */
const kCO = (T: number) => 4.76e7 * T ** 1.228 * Math.exp(-70 * 4.184 / (8.314462618 * T));
const why = (qid: string, i: number) => lesson.quiz.find((q) => q.id === qid)!.options[i].why;

describe('L24 불완전 연소와 CO — 숫자 검산', () => {
  it('1 ppm CO = 1.250 mg/Nm³ (28.01 ÷ 22.414), q4: 100 ppm → 125 mg/Nm³ · 오답 80 / 114 / 2,801', () => {
    expect(MOLAR_MASS.CO).toBe(28.010);
    expect(fmt(ppmToMgNm3(1, MOLAR_MASS.CO), 3)).toBe('1.250');
    expect(fmt(ppmToMgNm3(1, MOLAR_MASS.CO), 2)).toBe('1.25');
    shows(text, '1 ppm CO = 1.25 mg/Nm³');
    expect(fmt(ppmToMgNm3(100, MOLAR_MASS.CO), 0)).toBe('125');
    answerHas(lesson, 'L24-q4', '125 mg/Nm³');
    expect(fmt(mgNm3ToPpm(100, MOLAR_MASS.CO), 0)).toBe('80');
    optionHas(lesson, 'L24-q4', 0, '80 mg/Nm³');
    expect(fmt(ppmToMgNm3(100, MOLAR_MASS.CO, REF_25C.vm), 0)).toBe('114');
    optionHas(lesson, 'L24-q4', 2, '114 mg/Nm³');
    expect(fmt(100 * 28.01, 0, true)).toBe('2,801');
    optionHas(lesson, 'L24-q4', 3, '2,801 mg/Nm³');
  });

  it('풀이 ①·q5: 80 ppm @ O2 10 % → 6 % 보정 109.1 ppm → 136.3 mg/Nm³ · 오답 58.7 / 48', () => {
    const c = corr21(80, 10, 6);
    expect(fmt(c, 1)).toBe('109.1');
    const mg = ppmToMgNm3(c, MOLAR_MASS.CO, REF_NORMAL.vm);
    expect(fmt(mg, 1)).toBe('136.3');
    exampleHas(lesson, 'mg/Nm³로', '109.1 ppm');
    exampleHas(lesson, 'mg/Nm³로', '136.3 mg/Nm³');
    exampleHas(lesson, 'mg/Nm³로', '1.250 mg/Nm³');
    answerHas(lesson, 'L24-q5', '109 ppm');
    expect(fmt(80 * 11 / 15, 1)).toBe('58.7');
    optionHas(lesson, 'L24-q5', 0, '58.7');
    expect(80 * 6 / 10).toBe(48);
    optionHas(lesson, 'L24-q5', 1, '48');
  });

  it('q6 습 → 건: 50 ppm, 수분 18 % → 61.0 ppm · 오답 41 / 59', () => {
    expect(fmt(wetToDry(50, 0.18), 1)).toBe('61.0');
    answerHas(lesson, 'L24-q6', '61 ppm');
    expect(fmt(dryToWet(50, 0.18), 0)).toBe('41');
    optionHas(lesson, 'L24-q6', 0, '41 ppm');
    expect(fmt(50 * 1.18, 0)).toBe('59');
    optionHas(lesson, 'L24-q6', 2, '59 ppm');
  });

  it('풀이 ② TWA: (60×3 + 10×5)/8 = 28.75 ppm — 국내 30 미만, ACGIH 25 초과', () => {
    const twa = (60 * 3 + 10 * 5) / 8;
    expect(twa).toBe(28.75);
    expect(fmt(twa, 1)).toBe('28.8');
    expect(twa).toBeLessThan(30);
    expect(twa).toBeGreaterThan(25);
    exampleHas(lesson, 'TWA', '28.75 ppm');
    exampleHas(lesson, 'TWA', '28.8 ppm');
    for (const s of ['TWA **30 ppm**', 'STEL **200 ppm**', 'TLV-TWA **25 ppm**', '**1,200 ppm**', 'CO **30 ppm 미만**']) shows(text, s);
  });

  it('CO + OH 속도 상수는 온도에 둔하다: k(1,000)/k(1,500) ≈ 0.60', () => {
    expect(fmt(kCO(1000) / kCO(1500), 2)).toBe('0.60');
    shows(text, '≈ **0.60**');
    expect(why('L24-q7', 2)).toContain('0.60');
  });

  it('λ 1.2 → 약 2,069 K, λ 2.0 → 약 1,481 K (엔진)', () => {
    const T = (lam: number) => adiabaticFlame({ fuel: 1, cda: (2 / AIR_SIMPLE.o2) * lam }).T;
    expect(fmt(T(1.2), 0, true)).toBe('2,069');
    expect(fmt(T(2.0), 0, true)).toBe('1,481');
    shows(text, 'λ = 1.2 약 2,069 K'); shows(text, 'λ = 2.0 약 1,481 K');
  });

  it('850 °C = 약 1,123 K', () => {
    expect(Math.round(850 + 273.15)).toBe(1123);
    shows(text, '850 °C(약 1,123 K)');
  });
});

// «왜?» 꼬리물기에 새로 쓴 숫자 — 이 파일 안에서 다시 계산한다(공용 헬퍼는 건드리지 않는다).
import { h, hRT, R as Rg24 } from '../../engine';
import { sR } from './_p2b';
import type { Why } from '../schema';
const whyAll24 = (() => {
  const out: string[] = [];
  const walk = (w: Why) => { out.push(w.q, w.a); (w.more ?? []).forEach(walk); };
  for (const c of lesson.cards) (c.whys ?? []).forEach(walk);
  return out.join('\n');
})();
const inWhy24 = (s: string) => expect(whyAll24.includes(s), `«왜?»에 «${s}» 없음`).toBe(true);
/** GRI-Mech 3.0 수정 아레니우스 k = A·T^b·exp(−Ea/RT), Ea 는 cal/mol */
const kGRI = (A: number, b: number, Ecal: number, T: number) => A * T ** b * Math.exp(-Ecal * 4.184 / (Rg24 * T));

describe('L24 «왜?» 꼬리물기 — 숫자 검산', () => {
  it('산소 하나당 열: CO → CO2 283 kJ/mol > H2 → H2O(g) 242 kJ/mol, 차 41 = 수성가스 전환 ΔH', () => {
    const coToCo2 = (h('CO', 298.15) - h('CO2', 298.15)) / 1000;
    const h2ToH2o = (h('H2', 298.15) - h('H2O', 298.15)) / 1000;
    expect(fmt(coToCo2, 0)).toBe('283');
    expect(fmt(h2ToH2o, 0)).toBe('242');
    const dH = (h('CO2', 298.15) + h('H2', 298.15) - h('CO', 298.15) - h('H2O', 298.15)) / 1000;
    expect(fmt(dH, 0)).toBe('-41');
    inWhy24('**283 kJ/mol**'); inWhy24('**242 kJ/mol**'); inWhy24('ΔH ≈ −41 kJ/mol = 283 − 242');
  });

  it('수성가스 전환 K = 1 온도: NASA-7 로 약 1,100 K(800~850 °C) · 298 K 값만으로는 약 980 K', () => {
    const lnK = (T: number) => -((hRT('CO2', T) + hRT('H2', T) - hRT('CO', T) - hRT('H2O', T)) - (sR('CO2', T) + sR('H2', T) - sR('CO', T) - sR('H2O', T)));
    let lo = 500, hi = 2000;
    for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (lnK(m) > 0) lo = m; else hi = m; }
    const T1 = lo;
    expect(Math.round(T1 / 100) * 100).toBe(1100);
    expect(T1 - 273.15).toBeGreaterThan(800);
    expect(T1 - 273.15).toBeLessThan(850);
    expect(lnK(1000)).toBeGreaterThan(0);   // 더 차가우면 CO2 + H2 쪽
    expect(lnK(1500)).toBeLessThan(0);      // 더 뜨거우면 CO + H2O 쪽
    inWhy24('약 **1,100 K(약 800~850 °C)**');
    const dH = h('CO2', 298.15) + h('H2', 298.15) - h('CO', 298.15) - h('H2O', 298.15);
    const dS = Rg24 * (sR('CO2', 298.15) + sR('H2', 298.15) - sR('CO', 298.15) - sR('H2O', 298.15));
    expect(fmt(dS, 0)).toBe('-42');
    expect(Math.round(dH / dS / 10) * 10).toBe(980);
    inWhy24('약 −42 J/mol·K'); inWhy24('약 **980 K**');
  });

  it('표준 엔트로피(298 K): H2 130.7 · CO 197.7 · H2O 188.8 · CO2 213.8, 합 차 약 42', () => {
    const S = (sp: 'H2' | 'CO' | 'H2O' | 'CO2') => sR(sp, 298.15) * Rg24;
    expect(fmt(S('H2'), 1)).toBe('130.7');
    expect(fmt(S('CO'), 1)).toBe('197.7');
    expect(fmt(S('H2O'), 1)).toBe('188.8');
    expect(fmt(S('CO2'), 1)).toBe('213.8');
    expect(fmt(S('CO') + S('H2O') - S('CO2') - S('H2'), 0)).toBe('42');
    for (const s of ['H2 **130.7**', 'CO **197.7**', 'H2O **188.8**', 'CO2 **213.8**', '약 **42**']) inWhy24(s);
  });

  it('C → CO 110.5 · CO → CO2 283.0 · 합 393.5, CO에서 멈추면 약 72 % 손실', () => {
    expect(fmt(-h('CO', 298.15) / 1000, 1)).toBe('110.5');
    expect(fmt((h('CO', 298.15) - h('CO2', 298.15)) / 1000, 1)).toBe('283.0');
    expect(fmt(-h('CO2', 298.15) / 1000, 1)).toBe('393.5');
    expect(fmt((h('CO', 298.15) - h('CO2', 298.15)) / -h('CO2', 298.15) * 100, 0)).toBe('72');
    inWhy24('**110.5 kJ/mol**'); inWhy24('**283.0 kJ/mol**'); inWhy24('393.5'); inWhy24('**약 72 %**');
  });

  it('1,500 K: OH + CH4, OH + H2 의 k 는 OH + CO 의 약 11배 (GRI-Mech 3.0)', () => {
    const kCO = kGRI(4.76e7, 1.228, 70, 1500);
    const rCH4 = kGRI(1.0e8, 1.6, 3120, 1500) / kCO;   // OH + CH4 <=> CH3 + H2O
    const rH2 = kGRI(2.16e8, 1.51, 3430, 1500) / kCO;  // OH + H2 <=> H + H2O
    expect(Math.round(rCH4)).toBe(11); // 11.5 · OH + H2 는 11.6 — 둘 다 «약 11배»(10~12) 안
    expect(rCH4).toBeGreaterThan(10); expect(rH2).toBeGreaterThan(10);
    expect(rCH4).toBeLessThan(12); expect(rH2).toBeLessThan(12);
    inWhy24('**약 11배**');
  });

  it('분기 H + O2 → OH + O: 1,500 → 1,000 K 에 약 13분의 1 · CO + OH 의 T^1.228 몫 1.5^1.228 ≈ 1.65', () => {
    const kb = (T: number) => kGRI(2.65e16, -0.671, 17041, T);
    expect(Math.round(kb(1500) / kb(1000))).toBe(13);
    inWhy24('약 **13분의 1**'); inWhy24('약 13배');
    expect(fmt(1.5 ** 1.228, 2)).toBe('1.65');
    inWhy24('1.5^1.228 ≈ **1.65배**');
  });

});
