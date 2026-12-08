import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { cp, sensibleH, firingKW, lhvMJperM3, hhvMJperM3, LHV_CH4_KJ_MOL, HHV_CH4_KJ_MOL, LHV_KJ_MOL, HHV_KJ_MOL, DHF, adiabaticFlame, AIR_SIMPLE, AIR_DRY, R, REF_NORMAL, REF_20C } from '../../engine';

const { lesson, text } = load('L13');
const C_WATER = 4.18, C_IRON = 0.45;

describe('L13 열과 온도 — 숫자 검산', () => {
  it('Q = m c ΔT: 물 1 kg 10 K = 41.8 kJ, 같은 열로 쇠 1 kg ≈ 92.9 K, 비 ≈ 9', () => {
    const Q = 1000 * C_WATER * 10;
    expect(Q).toBeCloseTo(41800, 6);
    shows(text, '41,800 J = 41.8 kJ');
    shows(text, fmt(Q / (1000 * C_IRON), 1)); // 92.9
    expect(C_WATER / C_IRON).toBeGreaterThan(9);
    expect(C_WATER / C_IRON).toBeLessThan(9.5);
  });

  it('메탄 LHV 35.8 / HHV 39.7 MJ/Nm³, 1 LPM 0.597 kW, 10 LPM 5.97, 20 LPM 11.9', () => {
    expect(fmt(lhvMJperM3(), 1)).toBe('35.8');
    expect(fmt(hhvMJperM3(), 1)).toBe('39.7');
    expect(fmt(firingKW(1), 3)).toBe('0.597');
    expect(fmt(firingKW(10), 2)).toBe('5.97');
    expect(fmt(firingKW(20), 1)).toBe('11.9');
    shows(text, '0.597 kW'); shows(text, '5.97 kW');
    answerHas(lesson, 'L13-q4', '11.9');
    optionHas(lesson, 'L13-q4', 0, '6.0');
    optionHas(lesson, 'L13-q4', 1, fmt(20 / 0.597, 1)); // 33.5
  });

  it('N2 cp(298 K) = 29.12 (엔진), 물 4.18 × 18.015 = 75.3 J/mol·K, 20 °C 기준 몰수 약 7 % 적음', () => {
    expect(fmt(cp('N2', 298.15), 2)).toBe('29.12');
    expect(fmt(C_WATER * 18.015, 1)).toBe('75.3');
    const less = 1 - REF_NORMAL.vm / REF_20C.vm;
    expect(Math.round(less * 100)).toBe(7);
  });

  it('예제 ①: 35.8 MJ → 물 100 kg ΔT ≈ 85.6 K (HHV면 95.0 K)', () => {
    exampleHas(lesson, '물 몇 도', fmt(35.8e6 / (100000 * C_WATER), 1));
    exampleHas(lesson, '물 몇 도', fmt(39.7e6 / (100000 * C_WATER), 1));
    exampleHas(lesson, '물 몇 도', '418,000');
  });

  it('예제 ②·q6: N2 100 LPM 100 K → 0.07436 mol/s, 216.5 W, 엔진 온도별 cp 와 1 % 안, ≈0.36 LPM 메탄', () => {
    const n = 100 / 60 / 22.414;
    expect(fmt(n, 5)).toBe('0.07436');
    const W = n * 29.12 * 100;
    expect(fmt(W, 1)).toBe('216.5');
    exampleHas(lesson, 'N2 퍼지', '0.07436');
    exampleHas(lesson, 'N2 퍼지', '216.5');
    exampleHas(lesson, 'N2 퍼지', fmt(W / 1000 / firingKW(1), 2)); // 0.36
    const Weng = n * (sensibleH('N2', 398.15) - sensibleH('N2', 298.15));
    expect(Math.abs(Weng / W - 1)).toBeLessThan(0.01);
    answerHas(lesson, 'L13-q6', String(Math.round(W)));
    optionHas(lesson, 'L13-q6', 1, fmt(W * 60 / 1000, 1));   // 13.0 kW (÷60 누락)
    optionHas(lesson, 'L13-q6', 2, fmt(100 * 29.12 / 1000, 2)); // 2.91 kW
    optionHas(lesson, 'L13-q6', 3, fmt(n * 29.12, 1)); // 2.2 W (ΔT 누락)
  });

  it('HHV − LHV = 2 × 44.0 kJ/mol = 88.0 → 3.93 MJ/Nm³, HHV/LHV ≈ +11 %', () => {
    const vap = DHF.H2O_g - DHF.H2O_l;
    expect(fmt(vap, 1)).toBe('44.0');
    expect(HHV_CH4_KJ_MOL - LHV_CH4_KJ_MOL).toBeCloseTo(88.0, 6);
    expect(fmt(88.0 / 22.414, 2)).toBe('3.93');
    expect(fmt(39.7 - 35.8, 1)).toBe('3.9');
    expect(Math.round((HHV_CH4_KJ_MOL / LHV_CH4_KJ_MOL - 1) * 100)).toBe(11);
    shows(text, '890.3'); shows(text, '802.3');
    answerHas(lesson, 'L13-q5', '3.93');
    optionHas(lesson, 'L13-q5', 0, fmt(44.0 / 22.414, 2));
    optionHas(lesson, 'L13-q5', 3, fmt(88.0 / 24.465, 2));
  });

  it('q2: 물 2 kg 10 K = 83.6 kJ, 오답 250.8 = 30 K', () => {
    answerHas(lesson, 'L13-q2', fmt(2000 * C_WATER * 10 / 1000, 1));
    optionHas(lesson, 'L13-q2', 3, fmt(2000 * C_WATER * 30 / 1000, 1));
  });

  it('전문: cp 표(엔진) 와 7/2R, 9/2R, 15/2R 한계', () => {
    const tab: [Parameters<typeof cp>[0], number, string][] = [
      ['N2', 298.15, '29.12'], ['N2', 1000, '32.68'], ['N2', 2000, '36.01'],
      ['CO2', 298.15, '37.14'], ['CO2', 1000, '54.32'], ['CO2', 2000, '60.36'],
      ['H2O', 298.15, '33.59'], ['H2O', 1000, '41.29'], ['H2O', 2000, '51.75'],
    ];
    for (const [sp, T, s] of tab) expect(fmt(cp(sp, T), 2), `${sp}@${T}`).toBe(s);
    shows(text, '32.68(1,000 K) → 36.01(2,000 K)');
    shows(text, '37.14 → 54.32 → 60.36');
    shows(text, '33.59 → 41.29 → 51.75');
    expect(fmt(3.5 * R, 2)).toBe('29.10');
    expect(fmt(4.5 * R, 1)).toBe('37.4');
    expect(fmt(7.5 * R, 1)).toBe('62.4');
    expect(cp('N2', 2000) / cp('N2', 298.15) - 1).toBeCloseTo(0.24, 2); // q7 «약 24 %»
    expect(Math.abs(1.4388 * 667 - 960)).toBeLessThan(5); // 굽힘 진동 667 cm⁻¹ ≈ 960 K (hc/k = 1.4388 cm·K)
  });

  it('전문: 고정 cp 화염 ≈ 2,780 K vs 엔진 ≈ 2,326 K → 약 450 K 과대', () => {
    const nN2 = (2 / AIR_SIMPLE.o2) * AIR_SIMPLE.n2;
    expect(fmt(nN2, 3)).toBe('7.524');
    expect(fmt(2 / AIR_SIMPLE.o2, 3)).toBe('9.524');
    const sum = cp('CO2', 298.15) + 2 * cp('H2O', 298.15) + nN2 * cp('N2', 298.15);
    expect(fmt(sum, 1)).toBe('323.4');
    const dT = LHV_CH4_KJ_MOL * 1000 / sum;
    expect(Math.round(dT)).toBe(2481);
    const Tfix = 298.15 + dT;
    expect(Math.abs(Tfix - 2780)).toBeLessThan(5);
    const Teng = adiabaticFlame({ fuel: 1, cda: 2 / AIR_SIMPLE.o2 }).T;
    const Tdry = adiabaticFlame({ fuel: 1, cda: 2 / AIR_DRY.o2, air: AIR_DRY }).T;
    expect(Math.abs(Teng - 2326)).toBeLessThan(1); // 2,325.5
    expect(Math.abs(Tdry - 2326)).toBeLessThan(1); // 2,326.8
    expect(Math.abs(Tfix - Teng - 450)).toBeLessThan(10);
    shows(text, '2,481'); shows(text, '2,780'); shows(text, '2,326');
    const meanN2 = sensibleH('N2', 2300) / (2300 - 298.15);
    expect(fmt(meanN2, 1)).toBe('33.5');
  });
});

// «왜?» 꼬리물기(CONTENT_GUIDE §7)에 새로 쓴 숫자 — 답(a) 글자 안에 실제로 있는지까지 본다.
type WhyNode = { q: string; a: string; more?: WhyNode[] };
const whyAll = (ws: WhyNode[] = []): string[] => ws.flatMap((w) => [w.q, w.a, ...whyAll(w.more)]);
const whysOf = (l: typeof lesson) => l.cards.flatMap((c) => whyAll((c as { whys?: WhyNode[] }).whys)).join('\n');

describe('L13 «왜?» 숫자 검산', () => {
  const W = whysOf(lesson);
  const has = (s: string) => expect(W.includes(s), `whys 에 «${s}» 없음`).toBe(true);
  const M_FE = 55.845, M_H2O = 18.015; // IUPAC 2021

  it('물 vs 쇠: 1 g당 입자 수 약 3.1배, 몰당 75.3 vs 25.1(약 3배), 3R ≈ 24.9', () => {
    has(`약 ${fmt(M_FE / M_H2O, 1)}배`); // 3.1
    has(fmt(C_WATER * M_H2O, 1)); // 75.3
    has(fmt(C_IRON * M_FE, 1)); // 25.1
    expect(Math.round((C_WATER * M_H2O) / (C_IRON * M_FE))).toBe(3);
    has(`3R ≈ ${fmt(3 * R, 1)}`); // 24.9
    // «둘을 곱하면 약 9배»: 입자 수 비 × 몰당 비 = 비열 비
    expect(Math.round((M_FE / M_H2O) * (C_WATER * M_H2O) / (C_IRON * M_FE))).toBe(9);
  });

  it('메탄 LHV 50.0 MJ/kg, 1 LPM = 0.0007436 mol/s → 0.597 kW, 20 °C 기준 0.556 kW', () => {
    has(`${fmt(LHV_CH4_KJ_MOL / 16.043, 1)} MJ/kg`); // 50.0
    has(fmt(1 / 60 / 22.414, 7)); // 0.0007436
    has(`${fmt(firingKW(1, REF_20C), 3)} kW`); // 0.556
  });

  it('HHV/LHV: 메탄 약 11 %, 프로판 약 9 %, 수소 약 18 %', () => {
    has(`약 ${Math.round((HHV_CH4_KJ_MOL / LHV_CH4_KJ_MOL - 1) * 100)} %`);
    has(`프로판: 약 ${Math.round((HHV_KJ_MOL.C3H8 / LHV_KJ_MOL.C3H8 - 1) * 100)} %`);
    has(`약 **${Math.round((DHF.H2O_l / DHF.H2O_g - 1) * 100)} %**`); // H2: 생성물이 물뿐 → HHV/LHV = ΔHf(l)/ΔHf(g)
  });

  it('41.8 kJ → 물 1 kg 10 K, 쇠 1 kg 약 92.9 K (본문 값을 whys 에서 그대로 인용)', () => {
    has('41.8 kJ'); has(`약 ${fmt(41800 / (1000 * C_IRON), 1)} K`);
  });
});
