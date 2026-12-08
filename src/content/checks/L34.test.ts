import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { FLAMMABILITY, FLAMMABILITY_IEC, percentLEL, relativeDensity, O2_AIR_PCT, M_AIR, FUEL_MOLAR_MASS } from '../../engine';
import { readFileSync as readFileSyncW } from 'node:fs';
import type { Lesson as LessonW, Why } from '../schema';

const { lesson, text } = load('L34');
const ZERO_C = 273.15;
/** %LEL → vol% (vol% = %LEL × LFL ÷ 100) */
const volFromLel = (lel: number, lfl: number) => (lel * lfl) / 100;

describe('L34 안전 — 숫자 검산', () => {
  it('상대밀도: 메탄 0.554, 프로판 약 1.52 (엔진)', () => {
    expect(fmt(relativeDensity({ CH4: 100 }), 3)).toBe('0.554');
    expect(fmt(relativeDensity({ C3H8: 100 }), 2)).toBe('1.52');
    shows(text, '**0.554**');
    shows(text, '약 1.52');
  });

  it('%LEL: 10 %LEL = 0.5 vol% = 5,000 ppm(5.0) / 0.44 vol% = 4,400 ppm(4.4) · q2', () => {
    const lfl = FLAMMABILITY.CH4.lfl, iec = FLAMMABILITY_IEC.CH4.lfl;
    expect(lfl).toBe(5.0); expect(iec).toBe(4.4);
    expect(fmt(volFromLel(10, lfl), 1)).toBe('0.5');
    expect(fmt(volFromLel(10, iec), 2)).toBe('0.44');
    expect(Math.round(volFromLel(10, lfl) * 1e4)).toBe(5000);
    expect(Math.round(volFromLel(10, iec) * 1e4)).toBe(4400);
    expect(percentLEL(5000, lfl, 'ppm')).toBeCloseTo(10, 10);
    expect(percentLEL(0.44, iec)).toBeCloseTo(10, 10);
    for (const s of ['**0.5 vol%**', '**5,000 ppm**', '**0.44 vol%**', '**4,400 ppm**']) shows(text, s);
    answerHas(lesson, 'L34-q2', '5,000 ppm');
    optionHas(lesson, 'L34-q2', 0, '500 ppm');        // 0.05 vol% 로 착각
    optionHas(lesson, 'L34-q2', 1, '4,400 ppm');      // IEC 기준으로 계산
    expect(Math.round(lfl * 1e4)).toBe(50000);
    optionHas(lesson, 'L34-q2', 2, '50,000 ppm');     // = 100 %LEL
  });

  it('질식 vs 폭발: 메탄 5 %일 때 O2 19.9 %, O2 18 %가 되려면 메탄 13.9 %', () => {
    expect(O2_AIR_PCT).toBe(20.9);
    expect(fmt(O2_AIR_PCT * (1 - FLAMMABILITY.CH4.lfl / 100), 1)).toBe('19.9');
    expect(fmt((1 - 18 / O2_AIR_PCT) * 100, 1)).toBe('13.9');
    shows(text, '**19.9 %**'); shows(text, '**13.9 %**');
  });

  it('기초 수식: 400 kPa × 297 ÷ 300 = 396 kPa', () => {
    expect(400 * 297 / 300).toBe(396);
    shows(text, '400 × 297 ÷ 300 = **396 kPa**');
  });

  it('풀이 ① 리크 테스트: 보정 강하 1.29 kPa, 냉각분 2.7 kPa, 누설 0.236 L(0.47 L/h, 7.9 mL/min)', () => {
    const Patm = 101.3, V = 20;
    const P1 = 300.0 + Patm, P2 = 296.0 + Patm;
    const T1 = 22.0 + ZERO_C, T2 = 20.0 + ZERO_C;
    expect(fmt(P1, 1)).toBe('401.3'); expect(fmt(P2, 1)).toBe('397.3');
    const P2c = (P2 * T1) / T2;
    expect(fmt(P2c, 2)).toBe('400.01');
    const drop = P1 - P2c;
    expect(fmt(drop, 2)).toBe('1.29');
    expect(fmt(4.0 - drop, 1)).toBe('2.7');
    const d = P1 / T1 - P2 / T2;
    expect(fmt(d, 6)).toBe('0.004369');
    const nl = V * d * ZERO_C / 101.325;
    expect(fmt(nl, 3)).toBe('0.236');
    expect(fmt(nl * 2, 2)).toBe('0.47');
    expect(fmt(nl * 1000 / 30, 1)).toBe('7.9');
    for (const s of ['401.3 kPa', '397.3 kPa', '400.01 kPa', '1.29 kPa', '2.7 kPa', '0.004369', '0.236 L', '0.47 L/h', '7.9 mL/min']) exampleHas(lesson, '리크 테스트의 온도 보정', s);
    // 온도계 ±0.5 K 가 보정 압력에 주는 흔들림(본문에는 쓰지 않지만 1.29 kPa 가 그보다 큰지 확인)
    expect(P2 * 0.5 / T2).toBeLessThan(drop);
    expect(fmt(P2 * 0.5 / T2, 2)).toBe('0.68');
    exampleHas(lesson, '리크 테스트의 온도 보정', '±0.68 kPa');
  });

  it('풀이 ② 퍼지 타이머: 96 s, e^-4 = 1.8 %LEL, 200 L/min이면 2.67 부피·약 7 %LEL', () => {
    const V = 0.12 * 1000;
    expect(V).toBe(120);
    const t = (4 * V) / 300;
    expect(t).toBeCloseTo(1.6, 10);
    expect(Math.round(t * 60)).toBe(96);
    expect(fmt(Math.exp(-4), 4)).toBe('0.0183');
    expect(fmt(Math.exp(-4) * 100, 1)).toBe('1.8');
    const n = (t * 200) / V;
    expect(fmt(t * 200, 0)).toBe('320');
    expect(fmt(n, 2)).toBe('2.67');
    expect(fmt(Math.exp(-n), 3)).toBe('0.069');
    expect(fmt(Math.exp(-n) * 100, 0)).toBe('7');
    for (const s of ['480 L', '96 s', '0.0183', '1.8 %LEL', '320 L', '2.67 부피', '0.069', '약 7 %LEL']) exampleHas(lesson, '퍼지 타이머', s);
    shows(text, '120 L ÷ 300 L/min × 4 = 96 s');
  });

  it('q5 온도 보정(절대압): 342.4 kPa(g) · 오답 344.1(게이지압) / 280(섭씨) / 350.0', () => {
    const P1 = 350.0 + 101.3;
    const P2 = (P1 * (20.0 + ZERO_C)) / (25.0 + ZERO_C);
    expect(fmt(P2, 1)).toBe('443.7');
    expect(fmt(P2 - 101.3, 1)).toBe('342.4');
    answerHas(lesson, 'L34-q5', '342.4 kPa');
    expect(fmt((350 * (20 + ZERO_C)) / (25 + ZERO_C), 1)).toBe('344.1');
    optionHas(lesson, 'L34-q5', 1, '344.1');
    expect((350 * 20) / 25).toBe(280);
    optionHas(lesson, 'L34-q5', 3, '280');
    optionHas(lesson, 'L34-q5', 0, '350.0');
  });

  it('q6 퍼지 시간: 4 × 150 ÷ 250 = 2.4 min = 144 s · 오답 36 s / 24 min', () => {
    const t = (4 * 150) / 250;
    expect(t).toBeCloseTo(2.4, 10);
    expect(Math.round(t * 60)).toBe(144);
    answerHas(lesson, 'L34-q6', '144 s');
    expect(Math.round((150 / 250) * 60)).toBe(36);
    optionHas(lesson, 'L34-q6', 1, '36 s');
    expect((4 * 1500) / 250).toBe(24);
    optionHas(lesson, 'L34-q6', 2, '24 min');
  });

  it('q7 SIL: PFDavg 5×10⁻³ → RRF 200 → SIL 2 (10⁻³ ≤ PFD < 10⁻²) · 오답 20배', () => {
    const pfd = 5e-3;
    expect(Math.round(1 / pfd)).toBe(200);
    expect(pfd >= 1e-3 && pfd < 1e-2).toBe(true);
    answerHas(lesson, 'L34-q7', '200배, SIL 2');
    expect(Math.round(1 / 0.05)).toBe(20);
    optionHas(lesson, 'L34-q7', 0, '20배');
  });

  it('차가운 LNG 증기: 메탄 밀도 = 20 °C 공기 밀도가 되는 온도 ≈ 162 K(약 −111 °C)', () => {
    const T = (FUEL_MOLAR_MASS.CH4 / M_AIR) * (20 + ZERO_C);
    expect(fmt(T, 0)).toBe('162');
    expect(fmt(T - ZERO_C, 0)).toBe('-111');
    shows(text, '**162 K(약 −111 °C)**');
  });
});

// ── «왜?» 꼬리물기(CONTENT_GUIDE §7) 답에 새로 적은 숫자 검산 — whys 글자만 모아 대조한다.
const whyAll = (() => {
  const l = JSON.parse(readFileSyncW(new URL('../lessons/L34.json', import.meta.url), 'utf8')) as LessonW;
  const f = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(f)];
  return l.cards.flatMap((c) => (c.whys ?? []).flatMap(f)).join('\n');
})();
const why = (s: string) => expect(whyAll.includes(s), `«왜?»에 «${s}» 없음`).toBe(true);

describe('L34 «왜?» — 새 숫자 검산', () => {
  it('메탄/공기 = 16.043 ÷ 28.96 = 0.554 · 공기 평균 몰질량 28.96 (조성 가중 평균)', () => {
    expect(FUEL_MOLAR_MASS.CH4).toBeCloseTo(16.043, 3);
    expect((16.043 / 28.96).toFixed(3)).toBe('0.554');
    const mAir = 0.7808 * 28.014 + 0.2095 * 31.998 + 0.0093 * 39.95 + 0.0004 * 44.009;
    expect(Math.abs(mAir - 28.96)).toBeLessThan(0.01);
    why('16.043 ÷ 28.96 = **0.554**'); why('가중 평균하면 28.96');
  });
  it('0.5 vol% 는 메탄 10 %LEL · 프로판(LFL 2.1) 약 24 %LEL', () => {
    expect(percentLEL(0.5, FLAMMABILITY.CH4.lfl)).toBeCloseTo(10, 9);
    expect(FLAMMABILITY.C3H8.lfl).toBe(2.1);
    expect(Math.round(percentLEL(0.5, FLAMMABILITY.C3H8.lfl))).toBe(24);
    why('약 2.1 vol%인 프로판은 약 **24 %LEL**');
  });
  it('완전 혼합 퍼지: 1 부피마다 e⁻¹ ≈ 37 % · 4 부피 e⁻⁴ ≈ 1.8 %', () => {
    expect(Math.round(Math.exp(-1) * 100)).toBe(37);
    expect((Math.exp(-4) * 100).toFixed(1)).toBe('1.8');
    why('e⁻¹ ≈ **37 %**'); why('e⁻⁴ ≈ 1.8 %');
  });
  it('직렬 밸브 0.01 × 0.01 = 0.0001 · PFDavg ≈ r·T/2 = 10⁻⁶ × 8,760 ÷ 2 = 4.4 × 10⁻³ (SIL 2: 10⁻³~10⁻²)', () => {
    expect(0.01 * 0.01).toBeCloseTo(1e-4, 15);
    const pfd = 1e-6 * 8760 / 2;
    expect((pfd * 1e3).toFixed(1)).toBe('4.4');
    expect(pfd >= 1e-3 && pfd < 1e-2).toBe(true);
    why('0.01 × 0.01 = **0.0001**'); why('약 **4.4 × 10⁻³** — SIL 2 범위'); why('1년(8,760 h)');
  });
  it('리크 테스트: 절대 401.3 kPa ≈ 대기압의 4배 · 300 K → 297 K 는 1 %, 400 → 396 kPa', () => {
    expect(Math.round(401.3 / 101.325)).toBe(4);
    expect(3 / 300).toBeCloseTo(0.01, 12); expect(400 * 297 / 300).toBe(396);
    why('절대 401.3 kPa ≈ 대기압의 **4배**'); why('400 → 396 kPa');
  });
});
