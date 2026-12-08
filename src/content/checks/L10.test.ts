import { describe, it, expect } from 'vitest';
import { load, M, fmt, answerHas, exampleHas } from './_p2a';
import { productsComplete, o2PerFuel, lpmToMolPerS, convertLpm, REF_NORMAL, REF_20C, REF_25C, lambda } from '../../engine';

const { lesson, text } = load('L10');

describe('L10 부피비 = 분자수비 — 숫자 검산', () => {
  it('CH4 10 + O2 20 → CO2 10 + H2O 20 (엔진 완전연소)', () => {
    const p = productsComplete({ fuel: 10, o2: 20 });
    expect(p.CO2).toBe(10);
    expect(p.H2O).toBe(20);
    expect(p.O2).toBeCloseTo(0, 12);
    expect(o2PerFuel() * 15).toBe(30);
    answerHas(lesson, 'L10-q2', '30');
    expect(productsComplete({ fuel: 5, o2: 10 }).CO2).toBe(5);
    answerHas(lesson, 'L10-q3', '5 LPM');
  });

  it('예제 1: CH4 10 + O2 25 → O2 5 남음, 합 35', () => {
    const p = productsComplete({ fuel: 10, o2: 25 });
    expect(p.O2).toBe(5);
    expect(p.CO2 + p.H2O + p.O2).toBe(35);
    exampleHas(lesson, '남는 산소', 'O2 5 LPM');
    exampleHas(lesson, '남는 산소', '35 LPM');
    answerHas(lesson, 'L10-q4', '5 LPM');
  });

  it('예제 2·q6: 10 LPM(0 °C) → 0.4461 mol/min, 7.158 g/min, 0.4295 kg/h', () => {
    const molMin = lpmToMolPerS(10, REF_NORMAL) * 60;
    expect(fmt(molMin, 4)).toBe('0.4461');
    const g = molMin * M.CH4;
    exampleHas(lesson, 'LPM 을 질량', fmt(g, 3));
    exampleHas(lesson, 'LPM 을 질량', fmt(g * 60, 1));
    exampleHas(lesson, 'LPM 을 질량', fmt(g * 60 / 1000, 4));
    answerHas(lesson, 'L10-q6', fmt(g, 2));
    // 오답: 25 °C 몰부피로 나눈 값
    expect(fmt(10 / REF_25C.vm * M.CH4, 2)).toBe('6.56');
  });

  it('부피 1:2 → 질량 약 1:4', () => {
    expect(fmt(2 * M.O2 / M.CH4, 2)).toBe('3.99');
    expect(text).toContain('16.04 : 64.00');
    expect(fmt(M.CH4, 2)).toBe('16.04');
    expect(fmt(2 * M.O2, 2)).toBe('64.00');
    answerHas(lesson, 'L10-q5', '1 : 4');
  });

  it('전문: MFC 기준 온도 차이 7.3 % / 9.2 % / 1.7 %, 혼동 시 O2/CH4 = 1.86 (6.8 % 부족)', () => {
    const r20 = convertLpm(1, REF_NORMAL, REF_20C);
    const r25 = convertLpm(1, REF_NORMAL, REF_25C);
    expect(fmt(r20, 3)).toBe('1.073');
    expect(fmt(r25, 3)).toBe('1.092');
    expect(fmt((r20 - 1) * 100, 1)).toBe('7.3');
    expect(fmt((r25 - 1) * 100, 1)).toBe('9.2');
    expect(fmt((REF_25C.vm / REF_20C.vm - 1) * 100, 1)).toBe('1.7');
    const ratio = (20 / REF_20C.vm) / (10 / REF_NORMAL.vm);
    expect(fmt(ratio, 2)).toBe('1.86');
    expect(fmt((1 - ratio / 2) * 100, 1)).toBe('6.8');
    // 엔진 공기비로도 같은 결론: λ ≈ 0.93
    expect(fmt(lambda(10 / REF_NORMAL.vm, 20 / REF_20C.vm), 2)).toBe('0.93');
    expect(fmt((1 - REF_NORMAL.vm / REF_20C.vm) * 100, 1)).toBe('6.8');
    answerHas(lesson, 'L10-q7', '6.8 %');
    answerHas(lesson, 'L10-q7', '7.3 %');
    answerHas(lesson, 'L10-q8', '1.86');
    for (const s of ['7.3 %', '9.2 %', '1.7 %', '1.86', '6.8 %']) expect(text).toContain(s);
  });
});

// «왜?» 꼬리물기 답에 새로 쓴 숫자 — 다시 계산해 답 글자와 대조한다
describe('L10 «왜?» 답의 숫자', () => {
  type W = { q: string; a: string; more?: W[] };
  const whyText = (ws: W[] = []): string => ws.map((w) => w.q + '\n' + w.a + '\n' + whyText(w.more)).join('\n');
  const wt = lesson.cards.map((c) => whyText(c.whys as W[] | undefined)).join('\n');

  it('에탄올 1 mol ≈ 58 mL (M 46.069, 밀도 0.789 g/mL, 20 °C)', () => {
    const m = 2 * 12.011 + 6 * 1.008 + 15.999;
    expect(fmt(m, 3)).toBe('46.069');
    expect(fmt(m / 0.789, 0)).toBe('58');
    expect(wt).toContain('약 58 mL');
  });

  it('25 °C 1 L 는 0 °C 1 L 보다 분자 약 8 % 적다', () => {
    expect(fmt((1 - REF_NORMAL.vm / REF_25C.vm) * 100, 0)).toBe('8');
    expect(fmt((1 - 273.15 / 298.15) * 100, 0)).toBe('8');
    expect(wt).toContain('약 8 % 적어요');
  });

  it('공기 1 ÷ 0.21 = 4.76 · 메탄 10 LPM 에 공기 약 95 LPM', () => {
    expect(fmt(1 / 0.21, 2)).toBe('4.76');
    expect(fmt((2 * 10) / 0.21, 0)).toBe('95');
    expect(wt).toContain('4.76');
    expect(wt).toContain('약 95 LPM');
    expect(wt).toContain('9.52');
  });

  it('20 °C 기준 1 L = 0 °C 기준 0.932 L · 산소 20 → 18.6 · 비 1.86', () => {
    const f = REF_NORMAL.vm / REF_20C.vm;
    expect(fmt(f, 3)).toBe('0.932');
    expect(fmt(20 * f, 1)).toBe('18.6');
    expect(fmt((20 * f) / 10, 2)).toBe('1.86');
    for (const s of ['0.932 L', '18.6', '1.86']) expect(wt).toContain(s);
  });
});
