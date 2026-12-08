import { describe, it, expect } from 'vitest';
import { AW, load, card, quiz, correct, text, shows } from './_lesson';
import { LHV_CH4_KJ_MOL, HHV_CH4_KJ_MOL } from '../../engine';
import type { Card, Why } from '../schema';

const L = load('L05');
const MW_H2O = 2 * AW.H + AW.O;
const HV = 2257, CP = 4.18;

describe('L05 숫자', () => {
  it('40.65 kJ/mol ÷ 18.015 = 2,256.5 kJ/kg ≈ 2,257', () => {
    const v = (40.65 / MW_H2O) * 1000;
    expect(v.toFixed(1)).toBe('2256.5');
    expect(Math.round(v)).toBeGreaterThanOrEqual(2256);
    expect(card(L, '잠열과 현열').body).toContain('2,256.5 kJ/kg');
  });

  it('25 °C 증발열 44.0 kJ/mol ≈ 2,442 kJ/kg', () => {
    expect(Math.round((44.0 / MW_H2O) * 1000)).toBe(2442);
  });

  it('20 °C 물 1 kg → 100 °C 수증기 = 2,591.4 kJ', () => {
    const s = 1 * CP * (100 - 20), total = s + HV;
    const t = text(card(L, '20 °C 물을 100 °C 수증기'));
    expect(shows(t, s, 1)).toBe(true);
    expect(shows(t, total, 1)).toBe(true);
    expect(Math.round((HV / total) * 100)).toBe(87);
  });

  it('연소열(엔진) 802 / 890 kJ/mol, 증발열의 약 20배, 차이 88', () => {
    expect(Math.round(LHV_CH4_KJ_MOL)).toBe(802);
    expect(Math.round(HHV_CH4_KJ_MOL)).toBe(890);
    expect(Math.round(LHV_CH4_KJ_MOL / 40.65)).toBe(20);
    expect(Math.round(HHV_CH4_KJ_MOL - LHV_CH4_KJ_MOL)).toBe(88);
  });

  it('q5 100 °C 물 2 kg 증발 = 4,514 kJ (오답값 포함)', () => {
    const q = quiz(L, 'L05-q5');
    expect(correct(q)).toBe(`약 ${(2 * HV).toLocaleString('en-US')} kJ`);
    const texts = q.options.map((o) => o.text);
    expect(texts).toContain(`약 ${Math.round(CP * 100 * 2)} kJ`);
    expect(texts).toContain(`약 ${Math.round(40.65 * 2)} kJ`);
  });

  it('메탄-이론공기 배기 수증기 19 % · 이슬점 ≈ 59 °C (Antoine, Stull 1947)', () => {
    const n2 = (2 * 79) / 21;
    const x = 2 / (1 + 2 + n2);
    expect(Math.round(x * 100)).toBe(19);
    const pBar = (x * 101.325) / 100;
    const T = 1435.264 / (4.6543 - Math.log10(pBar)) + 64.848 - 273.15;
    expect(Math.round(T)).toBe(59);
    expect(card(L, '연소가 «일어났는지»').body).toContain('**59 °C**');
  });
});

// «왜?» 꼬리물기 글자 — 카드 하나의 질문·답 전체(깊이 무관)
const whyAll = (c: Card): string => {
  const walk = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(walk)];
  return (c.whys ?? []).flatMap(walk).join('\n');
};

describe('L05 «왜?» 꼬리물기 숫자', () => {
  it('N≡N 945 ÷ O=O 498 ≈ 1.9 → «거의 2배»', () => {
    const r = 945 / 498;
    expect(r).toBeGreaterThan(1.8);
    expect(r).toBeLessThan(2);
  });
  it('이론 공기 메탄 배기: 수증기 2/10.52 ≈ 19 % → 약 19 kPa → 이슬점 약 59 °C', () => {
    const y = 2 / (1 + 2 + 2 * 3.76);
    expect(Math.round(y * 100)).toBe(19);
    const p = y * 101.325;
    expect(Math.round(p)).toBe(19);
    // Antoine 식을 거꾸로 풀어 이슬점
    const mmHg = p / 0.133322;
    const tDew = 1730.63 / (8.07131 - Math.log10(mmHg)) - 233.426;
    expect(Math.round(tDew)).toBe(59);
    const t = whyAll(card(L, '연소가 «일어났는지»'));
    for (const s of ['10.52개 중 2개', '약 19%', '약 19 kPa', '약 59 °C']) expect(t).toContain(s);
  });
});
