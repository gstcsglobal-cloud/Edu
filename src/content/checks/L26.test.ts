import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { R } from '../../engine';

const { lesson, text } = load('L26');
// GRI-Mech 3.0: H + O2 <=> O + OH, A 2.65e16 cm³/mol·s, n −0.671, Ea 17,041 cal/mol
const A = 2.65e16, n = -0.671, EaJ = 17041 * 4.184;
const k = (T: number) => A * T ** n * Math.exp(-EaJ / (R * T));

describe('L26 반응 메커니즘 — 숫자 검산', () => {
  it('GRI-Mech 3.0 규모·범위 문구', () => {
    shows(text, '53개'); shows(text, '325개'); shows(text, '1,000~2,500 K');
  });

  it('예제 ①: Ea/R 8,575 K, k(1,500) 6.45e11, k(2,000) 2.22e12, 비 3.44', () => {
    expect(Math.round(EaJ / 100) * 100).toBe(71300);
    expect(Math.round(EaJ / R)).toBe(8575);
    expect(fmt(1500 ** n, 6)).toBe('0.007393');
    expect(fmt(Math.exp(-EaJ / R / 1500), 6)).toBe('0.003290');
    expect(fmt(2000 ** n, 6)).toBe('0.006095');
    expect(fmt(Math.exp(-EaJ / R / 2000), 5)).toBe('0.01374');
    expect(fmt(k(1500) / 1e11, 2)).toBe('6.45');
    expect(fmt(k(2000) / 1e12, 2)).toBe('2.22');
    expect(fmt(k(2000) / k(1500), 2)).toBe('3.44');
    exampleHas(lesson, '분기 반응의 속도 상수', '6.45×10¹¹');
    exampleHas(lesson, '분기 반응의 속도 상수', '2.22×10¹²');
    exampleHas(lesson, '분기 반응의 속도 상수', '3.44');
    answerHas(lesson, 'L26-q4', '3.44');
  });

  it('q4 오답: 온도비 1.33, 지수항만 4.18, cal/J 섞음 1.16', () => {
    const d = 1 / 1500 - 1 / 2000;
    optionHas(lesson, 'L26-q4', 0, fmt(2000 / 1500, 2));
    optionHas(lesson, 'L26-q4', 1, fmt(Math.exp((EaJ / R) * d), 2));
    expect(fmt((2000 / 1500) ** n, 3)).toBe('0.824');
    optionHas(lesson, 'L26-q4', 3, fmt(Math.exp((17041 / 8.314) * d) * (2000 / 1500) ** n, 2));
  });

  it('예제 ②: 정상 상태 근사 → d[NO]/dt = 2 k1[O][N2] (기호 검산: 임의 값으로 확인)', () => {
    const k1 = 3.1, k2 = 47, O = 0.2, N2 = 0.7, O2 = 0.05;
    const N = (k1 * O * N2) / (k2 * O2); // d[N]/dt = 0
    expect(k1 * O * N2 + k2 * N * O2).toBeCloseTo(2 * k1 * O * N2, 12);
    answerHas(lesson, 'L26-q5', '2 k1[O][N2]');
    exampleHas(lesson, '정상 상태 근사로', '2 k1[O][N2]');
  });

  it('cal → kJ: 17,041 cal/mol ≈ 71 kJ/mol (L14 와 같은 값)', () => {
    expect(Math.round(EaJ / 1000)).toBe(71);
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

describe('L26 «왜?» 꼬리물기 — 숫자 검산', () => {
  it('곱하기로 불어나는 라디칼: 2¹⁰ = 1,024 (약 1,000배), 2²⁰ ≈ 100만 배', () => {
    expect(2 ** 10).toBe(1024);
    expect(Math.round(2 ** 20 / 1e6)).toBe(1);
    inWhy('2¹⁰ = 1,024'); inWhy('약 **100만 배**');
  });
  it('풀이 ① 쪼개 보기: Tⁿ 0.82배 × exp 4.2배 = 3.44배', () => {
    const Tn = (T: number) => T ** n;
    const ex = (T: number) => Math.exp(-EaJ / (R * T));
    expect(fmt(Tn(1500), 6)).toBe('0.007393');
    expect(fmt(Tn(2000), 6)).toBe('0.006095');
    expect(fmt(Tn(2000) / Tn(1500), 2)).toBe('0.82');
    expect(fmt(ex(1500), 6)).toBe('0.003290');
    expect(fmt(ex(2000), 5)).toBe('0.01374');
    expect(fmt(ex(2000) / ex(1500), 1)).toBe('4.2');
    expect(fmt(k(2000) / k(1500), 2)).toBe('3.44');
    inWhy('**약 0.82배**'); inWhy('**약 4.2배**'); inWhy('3.44배');
  });
});
