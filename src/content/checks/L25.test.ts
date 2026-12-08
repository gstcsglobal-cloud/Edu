import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { adiabaticFlame, theoreticalAir, o2PerFuel, LHV_CH4_KJ_MOL } from '../../engine';

const { lesson, text } = load('L25');
// 문헌 한계값(vol%) — Zabetakis, Bureau of Mines Bulletin 627. 엔진에 의존하지 않게 여기 적는다.
const LFL = { CH4: 5.0, C2H6: 3.0, C3H8: 2.1 };
const UFL = { CH4: 15.0, C2H6: 12.4, C3H8: 9.5 };
/** 르샤틀리에 혼합 법칙: 100 / Σ(yᵢ/Lᵢ), yᵢ 는 연료만의 vol%(합 100) */
const leChatelier = (y: number[], L: number[]) => 100 / y.reduce((s, yi, i) => s + yi / L[i], 0);
const pctLEL = (vol: number, lel: number) => vol / lel * 100;

describe('L25 연소 한계 — 숫자 검산', () => {
  it('대표 폭발 범위·LOC 표기', () => {
    for (const s of ['5.0 ~ 15.0', '4.4 ~ 17.0', '2.1 ~ 9.5', '4.0 ~ 75', '12.5 ~ 74', '약 12 %', '약 14.5 %', '약 11.5 %']) shows(text, s);
    answerHas(lesson, 'L25-q1', '5.0 ~ 15.0');
  });

  it('%LEL: 2.5 vol% → 50 %LEL(5.0) / 56.8 %LEL(4.4), 20 %LEL → 1.0 / 0.88 vol%, q2 1.5 vol% → 30 %LEL', () => {
    expect(pctLEL(2.5, 5.0)).toBe(50);
    expect(fmt(pctLEL(2.5, 4.4), 1)).toBe('56.8');
    expect(fmt(0.2 * 5.0, 1)).toBe('1.0');
    expect(fmt(0.2 * 4.4, 2)).toBe('0.88');
    shows(text, '**50 %LEL**'); shows(text, '**56.8 %LEL**'); shows(text, '**1.0 vol%**'); shows(text, '**0.88 vol%**');
    expect(fmt(pctLEL(1.5, 5.0), 0)).toBe('30');
    answerHas(lesson, 'L25-q2', '30 %LEL');
    expect(fmt(1.5 * 5.0, 1)).toBe('7.5');
    optionHas(lesson, 'L25-q2', 2, '7.5 %LEL');
    expect(fmt(1.5 / 15 * 100, 0)).toBe('10');
    optionHas(lesson, 'L25-q2', 3, '10 %LEL');
    answerHas(lesson, 'L25-q7', '0.88 vol%');
    optionHas(lesson, 'L25-q7', 1, '1.0 vol%');
  });

  it('양론 농도 1/(1+9.524) = 9.50 %, LOC 어림 = 2 × 5.0 = 10 %', () => {
    expect(fmt(theoreticalAir(), 3)).toBe('9.524');
    expect(fmt(100 / (1 + theoreticalAir()), 2)).toBe('9.50');
    shows(text, '**9.50 %**');
    expect(o2PerFuel() * LFL.CH4).toBe(10);
    shows(text, '2 × 5.0 = **10 %**');
  });

  it('풀이 ①·q5 르샤틀리에: LFL 4.57 %, UFL 14.5 % · 오답 4.76(산술 가중) / 21.9', () => {
    const y = [90, 6, 4];
    const s = 90 / LFL.CH4 + 6 / LFL.C2H6 + 4 / LFL.C3H8;
    expect(fmt(s, 2)).toBe('21.90');
    expect(fmt(4 / LFL.C3H8, 2)).toBe('1.90');
    const lfl = leChatelier(y, [LFL.CH4, LFL.C2H6, LFL.C3H8]);
    expect(fmt(lfl, 2)).toBe('4.57');
    const su = 90 / UFL.CH4 + 6 / UFL.C2H6 + 4 / UFL.C3H8;
    expect(fmt(su, 3)).toBe('6.905');
    expect(fmt(6 / UFL.C2H6, 3)).toBe('0.484');
    expect(fmt(4 / UFL.C3H8, 3)).toBe('0.421');
    const ufl = leChatelier(y, [UFL.CH4, UFL.C2H6, UFL.C3H8]);
    expect(fmt(ufl, 1)).toBe('14.5');
    exampleHas(lesson, '르샤틀리에', '4.57 vol%');
    exampleHas(lesson, '르샤틀리에', '14.5 vol%');
    exampleHas(lesson, '르샤틀리에', '21.90');
    answerHas(lesson, 'L25-q5', '4.57 vol%');
    expect(fmt(0.9 * 5.0 + 0.06 * 3.0 + 0.04 * 2.1, 2)).toBe('4.76');
    optionHas(lesson, 'L25-q5', 0, '4.76');
    optionHas(lesson, 'L25-q5', 3, '21.9');
    expect(lfl).toBeLessThan(LFL.CH4); // «순메탄보다 하한이 낮다»
  });

  it('풀이 ②·q6 퍼지: ln(20.9/10) = 0.74, 압력 퍼지 20.9/5 = 4.18 %, ln(100/1.25) = 4.38 · 오답 2.09 / 0.52', () => {
    expect(fmt(Math.log(20.9 / 10), 2)).toBe('0.74');
    expect(fmt(20.9 / 5, 2)).toBe('4.18');
    expect(0.25 * LFL.CH4).toBe(1.25);
    expect(fmt(Math.log(100 / 1.25), 2)).toBe('4.38');
    expect(12 - 2).toBe(10); // LOC − 2 %p
    for (const s of ['0.74 부피', '4.18 %', '4.38 부피']) exampleHas(lesson, '몇 부피', s);
    answerHas(lesson, 'L25-q6', '0.74배');
    expect(fmt(20.9 / 10, 2)).toBe('2.09');
    optionHas(lesson, 'L25-q6', 0, '2.09배');
    expect(fmt((20.9 - 10) / 20.9, 2)).toBe('0.52');
    optionHas(lesson, 'L25-q6', 1, '0.52배');
  });

  it('온도 보정(Burgess–Wheeler): ΔHc 191.8 kcal/mol, 300 °C → LFL 3.9 %, UFL 16.1 %', () => {
    const dHc = LHV_CH4_KJ_MOL / 4.184;
    expect(fmt(dHc, 1)).toBe('191.8');
    const lflT = LFL.CH4 - 0.75 * (300 - 25) / dHc;
    const uflT = UFL.CH4 + 0.75 * (300 - 25) / dHc;
    expect(fmt(lflT, 1)).toBe('3.9');
    expect(fmt(uflT, 1)).toBe('16.1');
    shows(text, '191.8 kcal/mol'); shows(text, '**약 3.9 %**'); shows(text, '**약 16.1 %**');
  });

  it('한계 화염 온도: 메탄 5 % 공기 혼합물 단열 온도(엔진) ≈ 1,484 K — 1,400~1,600 K 안', () => {
    const T = adiabaticFlame({ fuel: 5, cda: 95 }).T;
    expect(fmt(T, 0, true)).toBe('1,484');
    expect(T).toBeGreaterThan(1400);
    expect(T).toBeLessThan(1600);
    shows(text, '약 1,484 K');
  });

  it('메탄 자연발화온도 표기 규약: 약 537 °C(NFPA; 문헌에 따라 600 °C 안팎까지) — 옛 «540~600 °C» 없음', () => {
    shows(text, '약 537 °C(NFPA; 문헌에 따라 600 °C 안팎까지)');
    expect(text).not.toContain('540~600');
  });
});

// «왜?» 꼬리물기에 새로 쓴 숫자 검산
import { cp } from '../../engine';
import type { Why } from '../schema';
const whyAll = (() => {
  const out: string[] = [];
  const walk = (w: Why) => { out.push(w.q, w.a); (w.more ?? []).forEach(walk); };
  for (const c of lesson.cards) (c.whys ?? []).forEach(walk);
  return out.join('\n');
})();
const inWhy = (s: string) => expect(whyAll.includes(s), `«왜?»에 «${s}» 없음`).toBe(true);
const AW25 = { H: 1.008, C: 12.011 }; // IUPAC 2021

describe('L25 «왜?» 꼬리물기 — 숫자 검산', () => {
  it('고이는 곳: 공기 28.96 · 메탄 16.04 · 프로판 44.10 g/mol', () => {
    expect(fmt(AW25.C + 4 * AW25.H, 2)).toBe('16.04');
    expect(fmt(3 * AW25.C + 8 * AW25.H, 2)).toBe('44.10');
    inWhy('**28.96 g/mol**'); inWhy('**16.04**'); inWhy('**44.10**');
  });
  it('몰 열용량(298 K): Ar 약 20.8 < N2 약 29.1 < CO2', () => {
    expect(fmt(cp('Ar', 298.15), 1)).toBe('20.8');
    expect(fmt(cp('N2', 298.15), 1)).toBe('29.1');
    expect(cp('CO2', 298.15)).toBeGreaterThan(cp('N2', 298.15));
    inWhy('약 **20.8 J/mol·K**'); inWhy('약 **29.1**');
  });
  it('하한 혼합물 화염 온도 약 1,484 K · 어림 LOC 2 × 5.0 = 10 % (본문과 같은 글자)', () => {
    shows(text, '약 1,484 K'); inWhy('약 1,484 K');
    expect(2 * LFL.CH4).toBe(10);
    inWhy('2 × 5.0 = 10 %');
  });
});
