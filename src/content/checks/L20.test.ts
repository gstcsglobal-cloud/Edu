import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { o2PerFuelCxHy, o2PerFuel, theoreticalAir, AIR_SIMPLE, AIR_DRY, reactants } from '../../engine';

const { lesson, text } = load('L20');
const AWx = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, Ar: 39.95, CO2: 44.009 };

describe('L20 이론 산소량·이론 공기량 — 숫자 검산', () => {
  it('1/0.21 = 4.76 · 2/0.21 = 9.52 · 질소 7.52 · 사과 9.5 봉지', () => {
    expect(fmt(1 / 0.21, 2)).toBe('4.76');
    expect(fmt(theoreticalAir(), 2)).toBe('9.52');
    expect(fmt(theoreticalAir() * AIR_SIMPLE.n2, 2)).toBe('7.52');
    expect(fmt(2 / 0.21, 1)).toBe('9.5');
    for (const s of ['4.76 배', '**9.52 상자**', '7.52 상자', '**9.52 Nm³**']) shows(text, s);
    answerHas(lesson, 'L20-q1', fmt(theoreticalAir(), 2));
    optionHas(lesson, 'L20-q1', 2, fmt(2 * 0.21, 2));
    optionHas(lesson, 'L20-q1', 3, fmt(theoreticalAir() * 0.79, 2));
    answerHas(lesson, 'L20-q2', '1 ÷ 0.21');
  });

  it('x + y/4 표: CH4 2/9.52, C2H6 3.5/16.7, C3H8 5/23.8, C4H10 6.5/31.0', () => {
    const rows: [number, number, string, string][] = [[1, 4, '**2**', '**9.52**'], [2, 6, '**3.5**', '**16.7**'], [3, 8, '**5**', '**23.8**'], [4, 10, '**6.5**', '**31.0**']];
    for (const [x, y, o, a] of rows) {
      const o0 = o2PerFuelCxHy(x, y);
      expect(`**${o0}**`).toBe(o);
      const d = a === '**9.52**' ? 2 : 1;
      expect(`**${fmt(o0 / 0.21, d)}**`).toBe(a);
      shows(text, `${o} → A₀ = ${a}`);
    }
    answerHas(lesson, 'L20-q3', String(o2PerFuelCxHy(3, 8)));
    optionHas(lesson, 'L20-q3', 0, '3 Nm³');
    optionHas(lesson, 'L20-q3', 1, String(3 + 8));
    optionHas(lesson, 'L20-q3', 2, String(3 + 8 / 2));
  });

  it('현장: 메탄 10 LPM → O2 20, CDA 95.2 (N2 75.2)', () => {
    const r = reactants({ fuel: 10, cda: 10 * theoreticalAir() });
    expect(r.O2).toBeCloseTo(10 * o2PerFuel(), 9);
    shows(text, `**${fmt(10 * theoreticalAir(), 1)} LPM**`);
    shows(text, `**${fmt(r.N2, 1)} LPM**`);
  });

  it('kg 기준: 메탄 2.8 Sm³ = 4 kg → 13.33 Sm³ = 17.24 kg · 0.2095 → 9.55 (0.24 %) · 질량 분율 0.233/0.231', () => {
    expect(fmt(2 * 22.4 / 16, 1)).toBe('2.8');
    expect(2 * 32 / 16).toBe(4);
    expect(fmt(2.8 / 0.21, 2)).toBe('13.33');
    expect(fmt(4 / 0.232, 2)).toBe('17.24');
    shows(text, '**13.33 Sm³**'); shows(text, '**17.24 kg**');
    answerHas(lesson, 'L20-q5', '17.24');
    optionHas(lesson, 'L20-q5', 0, '13.33');
    optionHas(lesson, 'L20-q5', 1, fmt(4 / 0.21, 2));
    optionHas(lesson, 'L20-q5', 3, fmt(2 / 0.232, 2));
    expect(fmt(theoreticalAir(AIR_DRY.o2), 2)).toBe('9.55');
    shows(text, '2 ÷ 0.2095 = **9.55**');
    expect(fmt((theoreticalAir(AIR_DRY.o2) / theoreticalAir() - 1) * 100, 2)).toBe('0.24');
    // 질량 분율: 0.21/0.79 모델 0.233, 실측 건조 공기 0.231 → 시험 관례 0.232 는 그 사이
    const mO2 = 2 * AWx.O, mN2 = 2 * AWx.N;
    const simple = 0.21 * mO2 / (0.21 * mO2 + 0.79 * mN2);
    const dry = AIR_DRY.o2 * mO2 / (AIR_DRY.o2 * mO2 + AIR_DRY.n2 * mN2 + AIR_DRY.ar * AWx.Ar + AIR_DRY.co2 * AWx.CO2);
    expect(fmt(simple, 3)).toBe('0.233');
    expect(fmt(dry * 100, 1)).toBe('23.1');
    shows(text, '약 23.1 %');
    // 앱 값 0.231 로 한 메탄 kg 공기량과 시험 관례(0.232)와의 차
    expect(fmt(4 / 0.231, 2)).toBe('17.32');
    shows(text, '4 ÷ 0.231 = **17.32 kg**');
    expect(fmt((4 / 0.231) / (4 / 0.232) * 100 - 100, 1)).toBe('0.4');
    shows(text, '약 0.4 % 차이');
  });

  it('예제 1·q4: 프로판 1 Sm³ 23.81 · 1 kg 22.73 mol · 2.545 → 12.12 Sm³ · 3.636 → 15.67 kg', () => {
    exampleHas(lesson, '프로판의 이론 공기량', fmt(5 / 0.21, 2));
    exampleHas(lesson, '프로판의 이론 공기량', fmt(1000 / 44, 2));
    const ov = 5 * 22.4 / 44, om = 5 * 32 / 44;
    exampleHas(lesson, '프로판의 이론 공기량', fmt(ov, 3));
    exampleHas(lesson, '프로판의 이론 공기량', fmt(ov / 0.21, 2));
    exampleHas(lesson, '프로판의 이론 공기량', fmt(om, 3));
    exampleHas(lesson, '프로판의 이론 공기량', fmt(om / 0.232, 2));
    exampleHas(lesson, '프로판의 이론 공기량', `약 ${fmt(ov / 0.21, 1)} Sm³ = 약 ${fmt(om / 0.232, 1)} kg`);
    answerHas(lesson, 'L20-q4', fmt(5 / 0.21, 1));
    optionHas(lesson, 'L20-q4', 1, fmt(ov / 0.21, 1));
    optionHas(lesson, 'L20-q4', 3, fmt(5 / 0.232, 1));
  });

  it('예제 2·q6: 1.867C + 5.6H — 2.427 → 11.56 Sm³/kg (오답 2.43·15.56·7.56) · 계수 22.4/12, 22.4/4, 22.4/32', () => {
    expect(fmt(22.4 / 12, 3)).toBe('1.867');
    expect(22.4 / 4).toBeCloseTo(5.6, 12);
    expect(22.4 / 32).toBeCloseTo(0.7, 12);
    const o0 = 1.867 * 0.85 + 5.6 * 0.15;
    exampleHas(lesson, '원소 분석값', fmt(1.867 * 0.85, 3));
    exampleHas(lesson, '원소 분석값', fmt(5.6 * 0.15, 3));
    exampleHas(lesson, '원소 분석값', fmt(o0, 3));
    exampleHas(lesson, '원소 분석값', fmt(o0 / 0.21, 2));
    answerHas(lesson, 'L20-q6', fmt(o0 / 0.21, 2));
    optionHas(lesson, 'L20-q6', 0, fmt(o0, 2));
    optionHas(lesson, 'L20-q6', 1, fmt((1.867 * 0.85 + 11.2 * 0.15) / 0.21, 2));
    optionHas(lesson, 'L20-q6', 2, fmt(1.867 * 0.85 / 0.21, 2));
  });

  it('예제 3: 예시 LNG O₀ 2.200 → A₀ 10.48 (+10 %)', () => {
    const o0 = 0.9 * 2 + 0.06 * 3.5 + 0.025 * 5 + 0.01 * 6.5;
    exampleHas(lesson, '혼합 가스', fmt(o0, 3));
    exampleHas(lesson, '혼합 가스', fmt(o0 / 0.21, 2));
    exampleHas(lesson, '혼합 가스', fmt(o0 / 2, 2));
    for (const [a, b] of [[0.9 * 2, '1.800'], [0.06 * 3.5, '0.210'], [0.025 * 5, '0.125'], [0.01 * 6.5, '0.065']] as const) expect(fmt(a, 3)).toBe(b);
  });

  it('연소 가스량: 메탄 G₀w 10.52 · G₀d 8.52 · CO2max 11.7 %', () => {
    const n2 = 0.79 * theoreticalAir();
    expect(fmt(n2, 2)).toBe('7.52');
    expect(fmt(1 + 2 + n2, 2)).toBe('10.52');
    expect(fmt(1 + n2, 2)).toBe('8.52');
    expect(fmt(100 / (1 + n2), 1)).toBe('11.7');
    for (const s of ['**10.52 Nm³**', '**8.52 Nm³**', '**11.7 %**']) shows(text, s);
    // 이론 습연소 가스량 = A₀ − O₀ + CO2 + H2O 와 같다
    expect(theoreticalAir() - 2 + 1 + 2).toBeCloseTo(1 + 2 + n2, 12);
  });

  it('습공기·q7: 25 °C RH 50 % → 0.0156 · 0.2062 · 9.70 (+1.6 %), 오답 9.40', () => {
    const xw = 0.5 * 3.17 / 101.325;
    const o2 = AIR_DRY.o2 * (1 - xw);
    expect(fmt(xw, 4)).toBe('0.0156');
    expect(fmt(o2, 4)).toBe('0.2062');
    const a = 2 / o2;
    shows(text, `**${fmt(a, 2)}** Nm³`);
    shows(text, `**약 ${fmt((a / theoreticalAir(AIR_DRY.o2) - 1) * 100, 1)} %**`);
    answerHas(lesson, 'L20-q7', fmt(a, 2));
    optionHas(lesson, 'L20-q7', 3, fmt(theoreticalAir(AIR_DRY.o2) * (1 - xw), 2));
  });

  it('산소 부화: z 0.30 → 6.67, N2 4.67 · 공기 N2 7.52 · 순산소 2', () => {
    expect(fmt(2 / 0.3, 2)).toBe('6.67');
    expect(fmt(2 * 0.7 / 0.3, 2)).toBe('4.67');
    expect(fmt(2 * 0.79 / 0.21, 2)).toBe('7.52');
    for (const s of ['산화제 6.67, 질소 **4.67**', '산화제 9.52, 질소 **7.52**', '산화제 2, 질소 **0**']) shows(text, s);
  });
});

// «왜?» 꼬리물기에 새로 쓴 숫자 검산 (CONTENT_GUIDE §7)
describe('L20 «왜?» 숫자', () => {
  const W = JSON.stringify(lesson.cards.map((c) => c.whys ?? []));
  it('건조 공기 조성 78.08 / 0.93 / 0.04 % (엔진 AIR_DRY)', () => {
    expect(fmt(AIR_DRY.n2 * 100, 2)).toBe('78.08');
    expect(fmt(AIR_DRY.ar * 100, 2)).toBe('0.93');
    expect(fmt(AIR_DRY.co2 * 100, 2)).toBe('0.04');
    for (const s of ['질소 78.08 %', '아르곤 0.93 %', '이산화탄소 0.04 %']) shows(W, s);
  });
  it('끓는점 N2 −195.8 °C · O2 −183.0 °C (77.36 K · 90.19 K, L04 와 같은 글자)', () => {
    expect(fmt(77.36 - 273.15, 1)).toBe('-195.8');
    expect(fmt(90.19 - 273.15, 1)).toBe('-183.0');
    for (const s of ['−195.8 °C', '−183.0 °C']) shows(W, s);
  });
  it('연료 속 산소: 22.4 ÷ 32 = 0.7 = 5.6 ÷ 8 · 순산소는 공기보다 약 5배 진함', () => {
    expect(22.4 / 32).toBeCloseTo(0.7, 12);
    expect(5.6 / 8).toBeCloseTo(0.7, 12);
    expect(Math.round(1 / 0.21)).toBe(5);
    for (const s of ['22.4 ÷ 32 = 0.7', '5.6 ÷ 8 = 0.7', '5.6H − 0.7O', '약 5배']) shows(W, s);
  });
});
