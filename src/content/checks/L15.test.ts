import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas, sR } from './_p2b';
import { adiabaticFlame, AIR_SIMPLE, h, R, DHF, type Species } from '../../engine';

const { lesson, text } = load('L15');
/** 표준 몰 깁스 에너지 [J/mol] = h − T·s (NASA 다항식). */
const g = (sp: Species, T: number) => h(sp, T) - T * sR(sp, T) * R;
const lnK_wgs = (T: number) => -(g('CO2', T) + g('H2', T) - g('CO', T) - g('H2O', T)) / (R * T);
/** X ⇌ Y + ½O2 순수 X 1 atm 해리도 α: Kp = [α/(1+α/2)]·[(α/2)/(1+α/2)]^½ / [(1−α)/(1+α/2)]. */
function alpha(K: number): number {
  const f = (a: number) => { const n = 1 + a / 2; return (a / n) * Math.sqrt(a / 2 / n) / ((1 - a) / n) - K; };
  let lo = 1e-12, hi = 1 - 1e-12;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
  return lo;
}
const Kdiss = (X: Species, Y: Species, T: number) => Math.exp(-(g(Y, T) + 0.5 * g('O2', T) - g(X, T)) / (R * T));

describe('L15 평형과 해리 — 숫자 검산', () => {
  it('화염 온도: 엔진(해리 무시) ≈ 2,326 K, 평형 2,226 K → 약 100 K; 순산소 엔진 > 5,000 K(외삽)', () => {
    const T = adiabaticFlame({ fuel: 1, cda: 2 / AIR_SIMPLE.o2 }).T;
    expect(Math.abs(T - 2326)).toBeLessThan(1);
    expect(Math.abs(T - 2226 - 100)).toBeLessThan(1);
    const o2 = adiabaticFlame({ fuel: 1, o2: 2 });
    expect(o2.T).toBeGreaterThan(5000);
    expect(o2.extrapolated).toBe(true);
    expect(o2.T - 3050).toBeGreaterThan(2000); // «2,000 K 넘는 차이»
    for (const s of ['2,326 K', '2,226 K', '3,050 K', '5,000 K']) shows(text, s);
  });

  it('해리 엔탈피 +283.0 / +241.8 kJ/mol (JANAF 표값과 엔진 다항식 둘 다)', () => {
    const dCO2 = -110.53 - DHF.CO2;
    expect(fmt(dCO2, 1)).toBe('283.0');
    expect(fmt(-DHF.H2O_g, 1)).toBe('241.8');
    const polyCO2 = (h('CO', 298.15) + 0.5 * h('O2', 298.15) - h('CO2', 298.15)) / 1000;
    const polyH2O = (h('H2', 298.15) + 0.5 * h('O2', 298.15) - h('H2O', 298.15)) / 1000;
    expect(Math.abs(polyCO2 - 283.0)).toBeLessThan(0.3);
    expect(Math.abs(polyH2O - 241.8)).toBeLessThan(0.3);
    shows(text, '+283.0 kJ/mol'); shows(text, '+241.8 kJ/mol');
  });

  it('수성가스 전환: K = 1 은 약 1,100 K, 700 K 에서 K ≈ 9, ΔH° ≈ −41 kJ/mol', () => {
    let lo = 800, hi = 1400;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (lnK_wgs(m) > 0) lo = m; else hi = m; }
    expect(Math.abs(lo - 1100)).toBeLessThan(20); // 1,096 K
    const K700 = Math.exp(lnK_wgs(700));
    expect(K700).toBeGreaterThan(8.5);
    expect(K700).toBeLessThan(10);
    const dH = DHF.CO2 - (-110.53) - DHF.H2O_g;
    expect(Math.round(dH)).toBe(-41);
    exampleHas(lesson, '온도를 낮추면', '−41');
  });

  it('예제 ①·② 와 q5: K=1 → 0.5, K=9 → 0.75, K=4 → 2/3 (오답 0.80 = x/(1−x)=4)', () => {
    const x = (K: number) => Math.sqrt(K) / (1 + Math.sqrt(K));
    expect(x(1)).toBe(0.5);
    expect(x(9)).toBe(0.75);
    expect(fmt(x(4), 2)).toBe('0.67');
    exampleHas(lesson, '수성가스', 'x = 0.5 mol');
    exampleHas(lesson, '온도를 낮추면', '0.75 mol');
    answerHas(lesson, 'L15-q5', '0.67');
    optionHas(lesson, 'L15-q5', 1, fmt(4 / 5, 2));
  });

  it('순수 CO2·H2O(1 atm) 해리도: CO2 2,000 K 1.5 %, 2,500 K 13 %, 3,000 K 44 %; H2O 2,500 K 4 %, 3,000 K 15 %', () => {
    // GRI 열데이터의 표준압은 1 atm/1 bar 차이가 ½승으로 0.7 % 이하라 반올림 숫자에 영향 없다.
    expect(fmt(alpha(Kdiss('CO2', 'CO', 2000)) * 100, 1)).toBe('1.5');
    expect(Math.round(alpha(Kdiss('CO2', 'CO', 2500)) * 100)).toBe(13);
    expect(Math.round(alpha(Kdiss('CO2', 'CO', 3000)) * 100)).toBe(44);
    expect(Math.round(alpha(Kdiss('H2O', 'H2', 2500)) * 100)).toBe(4);
    expect(Math.round(alpha(Kdiss('H2O', 'H2', 3000)) * 100)).toBe(15);
    for (const s of ['2,000 K ≈ 1.5 %', '2,500 K ≈ 13 %', '3,000 K ≈ 44 %', '2,500 K ≈ 4 %', '3,000 K ≈ 15 %']) shows(text, s);
    // 해리 K 는 온도와 함께 커진다(흡열)
    expect(Kdiss('CO2', 'CO', 3000)).toBeGreaterThan(Kdiss('CO2', 'CO', 2000));
  });
});

// «왜?» 꼬리물기(CONTENT_GUIDE §7)에 새로 쓴 숫자
type WhyNode = { q: string; a: string; more?: WhyNode[] };
const whyAll = (ws: WhyNode[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyAll(w.more)]);
const whysOf = (l: typeof lesson) => l.cards.flatMap((c) => whyAll((c as { whys?: WhyNode[] }).whys)).join('\n');

describe('L15 «왜?» 숫자 검산', () => {
  const W = whysOf(lesson);
  const has = (s: string) => expect(W.includes(s), `whys 에 «${s}» 없음`).toBe(true);
  it('메탄 연소(H2O 기체) 298 K: ΔG° ≈ −800 kJ/mol, ln K > 300, K ≈ 10¹⁴⁰', () => {
    const T = 298.15;
    const dG = g('CO2', T) + 2 * g('H2O', T) - g('CH4', T) - 2 * g('O2', T);
    expect(Math.abs(dG / 1000 + 800)).toBeLessThan(5);
    const lnK = -dG / (R * T);
    expect(lnK).toBeGreaterThan(300);
    expect(Math.round(lnK / Math.LN10)).toBe(140);
    has('약 **10¹⁴⁰**'); has('약 −800 kJ/mol'); has('ln K가 300을 넘어요');
    has('802.3 kJ/mol'); // 본문(L13) LHV 인용
  });
  it('전체 압력 2배 → Q 가 √2 ≈ 1.41배', () => {
    const Q = (P: number) => (P * 0.1) * Math.sqrt(P * 0.05) / (P * 0.85); // 조성 고정, 분압 = x·P
    expect(fmt(Q(2) / Q(1), 2)).toBe(fmt(Math.SQRT2, 2));
    has(`√2 ≈ ${fmt(Math.SQRT2, 2)}배`);
  });
  it('본문 값 인용: 약 3,050 K, 78 %', () => {
    has('약 3,050 K'); has('약 78 %');
  });
});
