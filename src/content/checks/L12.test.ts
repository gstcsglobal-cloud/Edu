import { describe, it, expect } from 'vitest';
import { load, fmt, answerHas, exampleHas } from './_p2a';
import { DHF, LHV_CH4_KJ_MOL, HHV_CH4_KJ_MOL, lhvMJperM3, firingKW, REF_25C, REF_NORMAL } from '../../engine';

const { lesson, text } = load('L12');

// 평균 결합 에너지(교재 표) — 레슨 본문과 같은 값
const BE = { CH: 413, OO: 495, CO_CO2: 799, CO_generic: 745, OH: 467 };
// 원자 생성 엔탈피(CODATA Key Values) [kJ/mol]
const AT = { C: 716.68, H: 217.998, O: 249.18 };

describe('L12 반응열·결합 에너지 — 숫자 검산', () => {
  it('생성 엔탈피로 LHV 802.30, HHV 890.30, 차 88.0', () => {
    const dH = DHF.CO2 + 2 * DHF.H2O_g - DHF.CH4 - 2 * DHF.O2;
    expect(fmt(dH, 2)).toBe('-802.30');
    expect(fmt(LHV_CH4_KJ_MOL, 1)).toBe('802.3');
    expect(fmt(HHV_CH4_KJ_MOL, 1)).toBe('890.3');
    expect(fmt(HHV_CH4_KJ_MOL - LHV_CH4_KJ_MOL, 1)).toBe('88.0');
    for (const s of ['−802.30', '802.3', '890.3', '88.0', '−393.51', '−241.83', '−74.87']) expect(text).toContain(s);
  });

  it('예제 1·q4: 결합 에너지 어림 2,642 − 3,466 = −824 (2.7 %), 일반 C=O 면 −716 (11 %)', () => {
    const brk = 4 * BE.CH + 2 * BE.OO;
    const mk = 2 * BE.CO_CO2 + 4 * BE.OH;
    expect(brk).toBe(2642);
    expect(mk).toBe(3466);
    expect(brk - mk).toBe(-824);
    exampleHas(lesson, '결합 에너지로', '2,642');
    exampleHas(lesson, '결합 에너지로', '3,466');
    exampleHas(lesson, '결합 에너지로', '−824');
    expect(fmt((824 - LHV_CH4_KJ_MOL) / LHV_CH4_KJ_MOL * 100, 1)).toBe('2.7');
    expect(824 - 802.3).toBeCloseTo(21.7, 6); // «차이 22 kJ»
    answerHas(lesson, 'L12-q4', '−824');
    // 오답 보기
    expect(4 * BE.CH + BE.OO - mk).toBe(-1319);
    expect(brk - (2 * BE.CO_CO2 + 2 * BE.OH)).toBe(110);
    const generic = brk - (2 * BE.CO_generic + 4 * BE.OH);
    expect(generic).toBe(-716);
    expect(fmt((LHV_CH4_KJ_MOL - 716) / LHV_CH4_KJ_MOL * 100, 0)).toBe('11');
  });

  it('전문: 원자화 엔탈피로 정확히 −802.30 (헤스 한 바퀴)', () => {
    const aCH4 = AT.C + 4 * AT.H - DHF.CH4;
    const aO2 = 2 * AT.O - DHF.O2;
    const aCO2 = AT.C + 2 * AT.O - DHF.CO2;
    const aH2O = 2 * AT.H + AT.O - DHF.H2O_g;
    expect(fmt(aCH4, 1)).toBe('1663.5');
    expect(fmt(aCH4 / 4, 1)).toBe('415.9');
    expect(fmt(aCO2 / 2, 1)).toBe('804.3');
    expect(fmt(aO2, 1)).toBe('498.4');
    expect(fmt(aH2O / 2, 1)).toBe('463.5');
    const brk = aCH4 + 2 * aO2;
    const mk = aCO2 + 2 * aH2O;
    expect(fmt(brk, 2, true)).toBe('2,660.26');
    expect(fmt(mk, 2, true)).toBe('3,462.56');
    expect(fmt(brk - mk, 2)).toBe('-802.30');
    for (const s of ['1,663.5', '415.9', '804.3', '498.4', '463.5', '2,660.26', '3,462.56', '716.68', '217.998', '249.18']) expect(text).toContain(s);
  });

  it('예제 2·q5: 헤스 — C + ½O2 → CO = −110.53', () => {
    const dH2 = DHF.CO2 - (-110.53); // CO + ½O2 → CO2
    expect(fmt(dH2, 2)).toBe('-282.98');
    const dH = DHF.CO2 - dH2;
    expect(fmt(dH, 2)).toBe('-110.53');
    exampleHas(lesson, '헤스', '−110.53');
    exampleHas(lesson, '헤스', '282.98');
    expect(fmt(-393.5 - -283.0, 1)).toBe('-110.5');
    answerHas(lesson, 'L12-q5', '−110.5');
    expect(fmt(-393.5 + -283.0, 1)).toBe('-676.5');
    expect(fmt(393.5 / 2, 1)).toBe('196.8');
  });

  it('현장·q6: 10 LPM(0 °C) ≈ 5.97 kW, 35.79 MJ/Nm³, 50.0 MJ/kg, 25 °C 기준 32.79', () => {
    const kw = firingKW(10, REF_NORMAL);
    expect(fmt(kw, 2)).toBe('5.97');
    expect(fmt(kw, 1)).toBe('6.0');
    expect(fmt(10 / 60 / REF_NORMAL.vm, 5)).toBe('0.00744');
    answerHas(lesson, 'L12-q6', '6.0 kW');
    expect(fmt(firingKW(10, REF_25C), 1)).toBe('5.5');
    expect(fmt(LHV_CH4_KJ_MOL * 10 / REF_NORMAL.vm, 0)).toBe('358');
    expect(fmt(lhvMJperM3(), 2)).toBe('35.79');
    expect(fmt(lhvMJperM3(REF_25C), 2)).toBe('32.79');
    expect(fmt(1000 / 16.043 * LHV_CH4_KJ_MOL / 1000, 1)).toBe('50.0');
    for (const s of ['35.79', '32.79', '50.0 MJ', '35.8 MJ', '0.00744']) expect(text).toContain(s);
  });

  it('q7: 질량 변화 ~10⁻¹⁰ (E=mc²)', () => {
    const rel = (LHV_CH4_KJ_MOL * 1000) / (0.080 * (2.998e8) ** 2);
    expect(rel).toBeGreaterThan(5e-11);
    expect(rel).toBeLessThan(5e-10);
  });
});

// «왜?» 꼬리물기 답에 새로 쓴 숫자 — 다시 계산해 답 글자와 대조한다
describe('L12 «왜?» 답의 숫자', () => {
  type W = { q: string; a: string; more?: W[] };
  const whyText = (ws: W[] = []): string => ws.map((w) => w.q + '\n' + w.a + '\n' + whyText(w.more)).join('\n');
  const wt = lesson.cards.map((c) => whyText(c.whys as W[] | undefined)).join('\n');

  it('메탄 LHV ÷ O2 2 mol ≈ 401 kJ/mol-O2', () => {
    expect(fmt(LHV_CH4_KJ_MOL / 2, 0)).toBe('401');
    expect(wt).toContain('802.3 ÷ 2 ≈ 401 kJ');
  });

  it('물 응축열 88.0 ÷ 2 = 44.0 kJ/mol', () => {
    expect(fmt((HHV_CH4_KJ_MOL - LHV_CH4_KJ_MOL) / 2, 1)).toBe('44.0');
    expect(wt).toContain('44.0 kJ');
  });

  it('메탄 자연발화 약 537 °C (CONTENT_GUIDE §4 같은 글자)', () => {
    expect(wt).toContain('약 537 °C');
  });
});

describe('L12 «왜?» 검토 보강', () => {
  type W = { q: string; a: string; more?: W[] };
  const whyText = (ws: W[] = []): string => ws.map((w) => w.q + '\n' + w.a + '\n' + whyText(w.more)).join('\n');
  const wt = lesson.cards.map((c) => whyText(c.whys as W[] | undefined)).join('\n');
  it('O=O 498 은 CO2 속 C=O 799 보다 약하다 (본문 결합 에너지 표와 같은 글자)', () => {
    expect(498).toBeLessThan(799);
    expect(wt).toContain('O=O(498 kJ/mol)');
    expect(wt).toContain('C=O(799)');
    expect(text).toContain('799');
  });
});
