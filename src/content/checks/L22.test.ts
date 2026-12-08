import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { adiabaticFlame, combustion, AIR_SIMPLE, h, cp, LHV_CH4_KJ_MOL, type Species } from '../../engine';

const { lesson, text } = load('L22');
const T0 = 298.15;
const CDA_STOICH = 2 / AIR_SIMPLE.o2; // 9.524 — 메탄 1 당 CDA
const N2 = 2 * AIR_SIMPLE.n2 / AIR_SIMPLE.o2; // 7.52
const air = (lam: number, tIn = T0) => adiabaticFlame({ fuel: 1, cda: CDA_STOICH * lam }, tIn).T;
/** 298.15 K → T 평균 몰 열용량 [J/mol·K] */
const cpBar = (sp: Species, T: number) => (h(sp, T) - h(sp, T0)) / (T - T0);

describe('L22 단열 화염 온도 — 숫자 검산', () => {
  it('메탄-공기 2,325.5 K(≈2,326) · 순산소 ≈5,154 K 외삽 · 평형 2,226 / 3,050 은 문헌값', () => {
    const Ta = air(1);
    expect(fmt(Ta, 1)).toBe('2325.5');
    expect(Math.round(Ta)).toBe(2325); // 2,325.49 — 본문은 «약 2,326 K»(L15·CLAUDE.md 표기)와 «2,325.5 K»
    expect(Math.abs(Ta - 2326)).toBeLessThan(1);
    const ox = adiabaticFlame({ fuel: 1, o2: 2 });
    expect(Math.round(ox.T)).toBe(5154);
    expect(ox.extrapolated).toBe(true);
    expect(ox.T - 3050).toBeGreaterThan(2000);
    for (const s of ['2,326 K', '2,226 K', '5,154 K', '3,050 K', '2,325.5 K']) shows(text, s);
  });

  it('CDA 95.24 LPM 이 메탄 10 LPM 의 양론 공기', () => {
    expect(fmt(10 * CDA_STOICH, 2)).toBe('95.24');
    const r = combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 95.24, n2Lpm: 0 });
    expect(fmt(r.lambda, 2)).toBe('1.00');
    // q3: 유량을 같은 비율로 두 배 → 온도 그대로
    const r2 = combustion({ fuelLpm: 20, o2Lpm: 0, cdaLpm: 190.48, n2Lpm: 0 });
    expect(Math.abs(r2.flameK - r.flameK)).toBeLessThan(1e-6);
    expect(r2.kW / r.kW).toBeCloseTo(2, 10);
    shows(text, '190.48');
  });

  it('N2 7.52 mol, 열의 몫: N2 64 % · H2O 22 % · CO2 14 %', () => {
    expect(fmt(N2, 2)).toBe('7.52');
    expect(fmt(1 + 2 + N2, 2)).toBe('10.52');
    const Ta = air(1);
    const q = LHV_CH4_KJ_MOL * 1000;
    const share = (sp: Species, n: number) => Math.round((n * (h(sp, Ta) - h(sp, T0))) / q * 100);
    expect(share('N2', N2)).toBe(64);
    expect(share('H2O', 2)).toBe(22);
    expect(share('CO2', 1)).toBe(14);
    for (const s of ['약 64 %', '약 22 %', '약 14 %']) shows(text, s);
  });

  it('cp 표: 298 K → 2,000 K (CO2 37.1→60.4, H2O 33.6→51.8, N2 29.1→36.0)', () => {
    const pairs: [Species, string, string][] = [['CO2', '37.1', '60.4'], ['H2O', '33.6', '51.8'], ['N2', '29.1', '36.0']];
    for (const [sp, a, b] of pairs) {
      expect(fmt(cp(sp, T0), 1)).toBe(a);
      expect(fmt(cp(sp, 2000), 1)).toBe(b);
      shows(text, `${sp}: ${a} → ${b}`);
    }
    shows(text, '298 K 37.1 → 2,000 K 60.4 J/mol·K'); answerHas(lesson, 'L22-q5', 'cp는 온도가 오를수록 커지는데');
  });

  it('상온 cp 로 풀면 ≈2,780 K(엔진 상온 cp: 2,779 K) → 약 450 K 과대', () => {
    const S = cp('CO2', T0) + 2 * cp('H2O', T0) + N2 * cp('N2', T0);
    const T = T0 + LHV_CH4_KJ_MOL * 1000 / S;
    expect(Math.abs(T - 2780)).toBeLessThan(5);
    expect(Math.abs(T - air(1) - 450)).toBeLessThan(10);
    shows(text, '약 2,780 K'); shows(text, '약 450 K');
  });

  it('풀이 ① 평균 cp 55.0/44.5/33.5 → Σ 395.9 J/K → ΔT 2,026 → 2,324 K; 평균 cp 는 엔진 평균과 맞다', () => {
    // 제시한 평균 cp 가 엔진 h 차분 평균(298→2,325 K)을 반올림한 값인지
    const Ta = air(1);
    expect(fmt(cpBar('CO2', Ta), 1)).toBe('54.9'); // 55.0 으로 반올림해 제시(0.2 % 차)
    expect(fmt(cpBar('H2O', Ta), 1)).toBe('44.5');
    expect(fmt(cpBar('N2', Ta), 1)).toBe('33.5');
    const S = 1 * 55.0 + 2 * 44.5 + 7.52 * 33.5;
    expect(fmt(S, 1)).toBe('395.9');
    expect(fmt(7.52 * 33.5, 1)).toBe('251.9');
    expect(Math.round(7.52 * 33.5 / S * 100)).toBe(64);
    const dT = 802300 / S;
    expect(Math.round(dT)).toBe(2026);
    expect(Math.round(298 + dT)).toBe(2324);
    exampleHas(lesson, '메탄-공기 단열', '395.9 J/K');
    exampleHas(lesson, '메탄-공기 단열', '2,026 K');
    exampleHas(lesson, '메탄-공기 단열', '2,324 K');
    exampleHas(lesson, '메탄-공기 단열', '2,325.5 K');
    // q4 보기
    answerHas(lesson, 'L22-q4', '2,324 K');
    optionHas(lesson, 'L22-q4', 0, '2,026 K');
    optionHas(lesson, 'L22-q4', 2, fmt(802.3 / 395.9, 1));
    optionHas(lesson, 'L22-q4', 3, fmt(2324 - 273, 0, true));
  });

  it('풀이 ② 순산소: 평균 cp 58.2/53.5 → Σ 165.2 (공기의 42 %) → ΔT 4,857 → ≈5,155 K', () => {
    const To = adiabaticFlame({ fuel: 1, o2: 2 }).T;
    expect(fmt(cpBar('CO2', To), 1)).toBe('58.2');
    expect(fmt(cpBar('H2O', To), 1)).toBe('53.5');
    const S = 58.2 + 2 * 53.5;
    expect(fmt(S, 1)).toBe('165.2');
    expect(Math.round(S / 395.9 * 100)).toBe(42);
    const dT = 802300 / S;
    expect(Math.round(dT)).toBe(4857);
    expect(Math.round(298 + dT)).toBe(5155);
    expect(Math.round((298 + dT) / 50) * 50).toBe(5150);
    exampleHas(lesson, '순산소로', '4,857 K');
    exampleHas(lesson, '순산소로', '5,155 K');
    exampleHas(lesson, '순산소로', '약 5,150 K');
  });

  it('과잉 공기 λ 1.2/1.5/2.0 → 2,069/1,789/1,481 K, 예열 600 K → 2,547 K(+221)', () => {
    expect(Math.round(air(1.2))).toBe(2069);
    expect(Math.round(air(1.5))).toBe(1789);
    expect(Math.round(air(2.0))).toBe(1481);
    const pre = air(1, 600);
    expect(Math.round(pre)).toBe(2547);
    expect(Math.round(pre - air(1))).toBe(221);
    for (const s of ['약 2,069 K', '약 1,789 K', '약 1,481 K', '약 2,547 K(+221 K)']) shows(text, s);
    answerHas(lesson, 'L22-q6', '600 K로 예열');
    expect(lesson.quiz.find((q) => q.id === 'L22-q6')!.options[3].why).toContain('2,547 K(+221 K)');
    expect(lesson.quiz.find((q) => q.id === 'L22-q6')!.options[0].why).toContain('1,789 K');
    // λ < 1 농후 쪽도 내려간다(최고점은 λ=1 근처)
    expect(air(0.9)).toBeLessThan(air(1));
  });

  it('순산소 배기 몰수 = 공기의 약 29 % (3 / 10.52)', () => {
    expect(Math.round(3 / (3 + N2) * 100)).toBe(29);
    shows(text, '약 29 %');
  });

  it('저위발열량 802.3 kJ/mol', () => {
    expect(fmt(LHV_CH4_KJ_MOL, 1)).toBe('802.3');
    shows(text, '802.3');
  });
});

// «왜?» 꼬리물기에 새로 쓴 숫자 검산 (CONTENT_GUIDE §7)
describe('L22 «왜?» 숫자', () => {
  const W = JSON.stringify(lesson.cards.map((c) => c.whys ?? []));
  it('cp 298 → 2,000 K 증가율: N2 +24 % · CO2 +63 %', () => {
    expect(Math.round((cp('N2', 2000) / cp('N2', T0) - 1) * 100)).toBe(24);
    expect(Math.round((cp('CO2', 2000) / cp('CO2', T0) - 1) * 100)).toBe(63);
    for (const s of ['+24 %', '+63 %', '29.1 → 36.0', '37.1 → 60.4']) shows(W, s);
  });
  it('예열 600 K: 반응물 약 302 K 데움 → 화염 +221 K', () => {
    expect(Math.round(600 - T0)).toBe(302);
    expect(Math.round(air(1, 600) - air(1))).toBe(221);
    for (const s of ['약 302 K', '221 K']) shows(W, s);
  });
  it('덩치 395.9 → 165.2 J/K · 배기 몰수 약 29 % · CO2 → CO + ½O2 는 1 → 1.5', () => {
    expect(fmt(55.0 + 2 * 44.5 + 7.52 * 33.5, 1)).toBe('395.9');
    expect(fmt(58.2 + 2 * 53.5, 1)).toBe('165.2');
    expect(Math.round(3 / (3 + N2) * 100)).toBe(29);
    expect(1 + 0.5).toBe(1.5);
    for (const s of ['395.9 J/K', '165.2 J/K', '약 29 %', '1개가 1.5개', '802.3 kJ', '약 3,050 K', '5,154 K']) shows(W, s);
  });
});
