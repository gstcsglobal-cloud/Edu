import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { REF_NORMAL } from '../../engine';
import { balanced } from './_p3c';

const { lesson, text } = load('L28');
// 생성 엔탈피 kJ/mol (NIST-JANAF·CODATA, 298.15 K)
const H = { CF4: -933.2, C: 716.68, F: 79.38, NF3: -132.09, N: 472.68, Hat: 217.998, CH4: -74.87, CO2: -393.51, H2Og: -241.826, HF: -273.3, HF_janaf: -272.546 };
const GWP = { CF4: 7380, C2F6: 12400, NF3: 17400, SF6: 24300 }; // IPCC AR6 100년
const M_CF4 = 12.011 + 4 * 18.998;

describe('L28 PFC 분해 — 숫자 검산', () => {
  it('반응식 원자 수지', () => {
    for (const eq of ['CF4 + 2 H2O → CO2 + 4 HF', '2 NF3 → N2 + 3 F2', '2 NF3 + 3 H2 → N2 + 6 HF',
      '2 C2F6 + 6 H2O + O2 → 4 CO2 + 12 HF', '2 F2 + 2 H2O → 4 HF + O2', '2 F2 + 2 NaOH → OF2 + 2 NaF + H2O', 'HF + NaOH → NaF + H2O'])
      { expect(balanced(eq), eq).toBe(true); shows(text, eq); }
  });

  it('산화수: CF4 C +4, C2F6 C +3, NF3 N +3', () => {
    expect((4 * 1) / 1).toBe(4); // C = −(4 × −1)
    expect((6 * 1) / 2).toBe(3);
    expect((3 * 1) / 1).toBe(3);
    shows(text, '**+4**'); shows(text, '**+3**');
  });

  it('GWP 표(AR6) 값이 본문에 그대로', () => {
    for (const v of Object.values(GWP)) shows(text, v.toLocaleString('en-US'));
    expect(GWP.CF4 / 1000).toBeCloseTo(7.38, 10);
    shows(text, '7.4톤');
  });

  it('결합 에너지: C–F 492 · C–H 416 · N–F 281 kJ/mol, 원자화 1,967.4', () => {
    const atomCF4 = H.C + 4 * H.F - H.CF4;
    expect(fmt(atomCF4, 1, true)).toBe('1,967.4');
    expect(Math.round(atomCF4 / 4)).toBe(492);
    expect(Math.round((H.C + 4 * H.Hat - H.CH4) / 4)).toBe(416);
    expect(Math.round((H.N + 3 * H.F - H.NF3) / 3)).toBe(281);
    shows(text, '1,967.4'); shows(text, '**492 kJ/mol**'); shows(text, '**416 kJ/mol**'); shows(text, '**281 kJ/mol**');
    answerHas(lesson, 'L28-q6', '281'); answerHas(lesson, 'L28-q6', '492');
  });

  it('가수분해 ΔH ≈ −70 (CODATA HF) ~ −67 (JANAF HF) kJ/mol', () => {
    const dh = (hf: number) => H.CO2 + 4 * hf - (H.CF4 + 2 * H.H2Og);
    expect(Math.round(dh(H.HF))).toBe(-70);
    expect(Math.round(dh(H.HF_janaf))).toBe(-67);
    shows(text, '−70 kJ/mol'); shows(text, '−67~−70');
  });

  it('예제 ①·q4: DRE 95 % (농도만 보면 99.0 %)', () => {
    const out = 500 * 20e-6;
    expect(fmt(out, 3)).toBe('0.010');
    expect(fmt((1 - out / 0.2) * 100, 1)).toBe('95.0');
    const cin = (0.2 / 100.2) * 1e6;
    expect(Math.round(cin)).toBe(1996);
    expect(fmt((1 - 20 / cin) * 100, 1)).toBe('99.0');
    exampleHas(lesson, 'DRE는 농도가 아니라', '95.0 %');
    exampleHas(lesson, 'DRE는 농도가 아니라', '99.0 %');
    exampleHas(lesson, 'DRE는 농도가 아니라', '1,996');
    answerHas(lesson, 'L28-q4', '95.0');
    optionHas(lesson, 'L28-q4', 0, '99.0');
    optionHas(lesson, 'L28-q4', 1, fmt((1 - 0.02 / 0.2) * 100, 1));
    optionHas(lesson, 'L28-q4', 3, fmt((1 - 20e-6 / 0.2) * 100, 2));
  });

  it('예제 ②: 10 sccm × 1년 → 234.5 mol → 20.6 kg → 152 t CO2-eq', () => {
    expect(fmt(M_CF4, 3)).toBe('88.003');
    const min = 365 * 24 * 60;
    expect(min).toBe(525600);
    const L = 0.01 * min;
    expect(Math.round(L)).toBe(5256);
    const mol = L / REF_NORMAL.vm;
    expect(fmt(mol, 1)).toBe('234.5');
    const g = mol * M_CF4;
    expect(Math.round(g / 10) * 10).toBe(20640);
    expect(fmt(g / 1000, 1)).toBe('20.6');
    expect(Math.round((20.6 * GWP.CF4) / 1000) * 1000).toBe(152000);
    expect(Math.round((g / 1000) * GWP.CF4 / 1000)).toBe(152);
    for (const s of ['525,600', '5,256', '234.5 mol', '20,640', '152,000', '152 t']) exampleHas(lesson, 'CO2 환산 톤', s);
  });

  it('q5: CF4 100 kg, DRE 90 % → 73.8 t (오답 664·738·7.38)', () => {
    expect(fmt((100 * (1 - 0.9) * GWP.CF4) / 1000, 1)).toBe('73.8');
    answerHas(lesson, 'L28-q5', '73.8');
    optionHas(lesson, 'L28-q5', 1, String(Math.round((90 * GWP.CF4) / 1000)));
    optionHas(lesson, 'L28-q5', 2, String((100 * GWP.CF4) / 1000));
    optionHas(lesson, 'L28-q5', 3, fmt(GWP.CF4 / 1000, 2));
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

describe('L28 «왜?» 꼬리물기 — 숫자 검산', () => {
  it('H–F 약 571 kJ/mol > C–F 평균 약 492 · F–F 약 159 kJ/mol', () => {
    expect(fmt(H.Hat + H.F - H.HF, 0)).toBe('571');
    expect(fmt((H.C + 4 * H.F - H.CF4) / 4, 0)).toBe('492');
    expect(fmt(2 * H.F, 0)).toBe('159');
    inWhy('약 **571 kJ/mol**'); inWhy('약 159 kJ/mol');
  });
  it('DRE 95 %: CF4 1 kg 중 50 g → CO2 약 369 kg · 95 vs 99 % 남는 양 5배', () => {
    expect(fmt(0.050 * GWP.CF4, 0)).toBe('369');
    expect(Math.round((1 - 0.95) / (1 - 0.99))).toBe(5);
    inWhy('약 **369 kg**'); inWhy('50 g × 7,380'); inWhy('**5배**');
  });
  it('1년 = 525,600 분(약 52만 분) · 본문 20.6 kg · 152 t', () => {
    expect(365 * 24 * 60).toBe(525600);
    inWhy('52만 분'); inWhy('20.6 kg'); inWhy('152 t CO2-eq');
  });
});
