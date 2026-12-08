import { describe, it, expect } from 'vitest';
import { AW, load, card, quiz, correct, text, shows } from './_lesson';
import { HHV_CH4_KJ_MOL, MOLAR_MASS } from '../../engine';
import type { Card, Why } from '../schema';

const L = load('L06');
const CH4 = AW.C + 4 * AW.H, O2 = 2 * AW.O, CO2 = AW.C + 2 * AW.O, H2O = 2 * AW.H + AW.O, C3H8 = 3 * AW.C + 8 * AW.H;

describe('L06 숫자', () => {
  it('프로판 연소 질량 저울 204.09 = 204.09', () => {
    const t = text(card(L, '프로판 연소'));
    for (const v of [C3H8, 5 * O2, 3 * CO2, 4 * H2O]) expect(shows(t, v, 2), v.toFixed(2)).toBe(true);
    expect((C3H8 + 5 * O2).toFixed(2)).toBe((3 * CO2 + 4 * H2O).toFixed(2));
    expect(shows(t, C3H8 + 5 * O2, 2)).toBe(true);
    expect(44 + 160).toBe(132 + 72);
  });

  it('메탄 1.6 kg/h → CO2 4.389 kg/h (탄소 수지)', () => {
    expect(CH4).toBeCloseTo(MOLAR_MASS.CH4, 3);
    const c = 1.6 * (AW.C / CH4), co2 = c * (CO2 / AW.C);
    const t = text(card(L, '버너 출구의 CO2'));
    expect(shows(t, c, 3)).toBe(true);
    expect(shows(t, co2, 3)).toBe(true);
    expect(card(L, '버너 출구의 CO2').answer).toContain(co2.toFixed(2));
  });

  it('q6 메탄 3.2 kg/h → 8.78 kg/h (오답값 포함)', () => {
    const q = quiz(L, 'L06-q6');
    expect(correct(q)).toBe(`약 ${((3.2 * CO2) / CH4).toFixed(2)} kg/h`);
    const texts = q.options.map((o) => o.text);
    expect(texts).toContain(`약 ${((3.2 * CH4) / CO2).toFixed(2)} kg/h`);
    expect(texts).toContain(`약 ${((1.6 * CO2) / CH4).toFixed(2)} kg/h`);
  });

  it('E = mc²: 메탄 연소 Δm ≈ 9.9×10⁻¹² kg, 상대 1×10⁻¹⁰', () => {
    const c = 299792458;
    const dm = (HHV_CH4_KJ_MOL * 1000) / c ** 2;
    expect(dm.toExponential(1)).toBe('9.9e-12');
    const rel = dm / ((CH4 + 2 * O2) / 1000);
    expect(Math.round(Math.log10(rel))).toBe(-10);
    expect(card(L, 'E = mc²').body).toContain('9.9×10⁻¹² kg');
  });

  it('U-235 핵분열 200 MeV ≈ 질량의 0.09 %', () => {
    expect(((200 / (235 * 931.494)) * 100).toFixed(2)).toBe('0.09');
  });

  it('물 수지 100 − 70 = 30 L/h', () => {
    expect(100 - 70).toBe(30);
    expect(correct(quiz(L, 'L06-q7'))).toContain('30 L/h');
  });
});

// «왜?» 꼬리물기 글자 — 카드 하나의 질문·답 전체(깊이 무관)
const whyAll = (c: Card): string => {
  const walk = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(walk)];
  return (c.whys ?? []).flatMap(walk).join('\n');
};

describe('L06 «왜?» 꼬리물기 숫자', () => {
  it('철 100 g → Fe2O3 약 143 g (붙은 산소 약 43 g)', () => {
    const Fe = 55.845;
    const rust = (100 * (2 * Fe + 3 * AW.O)) / (2 * Fe);
    expect(Math.round(rust)).toBe(143);
    const t = whyAll(card(L, "'사라진 것처럼'"));
    expect(t).toContain('약 143 g');
    expect(t).toContain('약 43 g');
  });
  it('CO2 1 kg 속 탄소 0.273 kg · CO2/C 약 3.66배', () => {
    expect((AW.C / CO2).toFixed(3)).toBe('0.273');
    expect((CO2 / AW.C).toFixed(2)).toBe('3.66');
    const t = whyAll(card(L, '배기로 나간 메탄'));
    expect(t).toContain('0.273 kg');
    expect(t).toContain('약 3.66배');
  });
  it('메탄 16 g → 공기 64 ÷ 0.231 ≈ 277 g ≈ 약 17배', () => {
    expect(Math.round(64 / 0.231)).toBe(277);
    expect(Math.round(64 / 0.231 / 16)).toBe(17);
    const t = whyAll(card(L, '배기로 나간 메탄'));
    expect(t).toContain('277 g');
    expect(t).toContain('약 17배');
  });
  it('달의 중력 ≈ 지구의 1/6', () => {
    expect(Math.round(9.80665 / 1.62)).toBe(6);
  });
});

describe('L06 «왜?» 검토 보강', () => {
  it('메탄 16 g + 산소 64 g 이 탈 때 줄어드는 질량 ≈ 1×10⁻⁸ g (HHV 890.3 kJ ÷ c²)', () => {
    const dmG = (HHV_CH4_KJ_MOL * 1e3 / 299792458 ** 2) * 1e3; // g, 메탄 1 mol(16 g) 기준
    expect(Math.round(dmG / 1e-8)).toBe(1);
    const t = whyAll(card(L, '질량 보존 법칙'));
    expect(t).toContain('메탄 16 g이 산소 64 g과 다 타도(반응물 합 80 g)');
    expect(t).toContain('약 1×10⁻⁸ g');
  });
});
