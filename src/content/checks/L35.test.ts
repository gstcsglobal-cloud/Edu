import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { adiabaticFlame, o2Correct, O2_AIR_PCT_KR, REF_NORMAL } from '../../engine';
import { readFileSync as readFileSyncW } from 'node:fs';
import type { Lesson as LessonW, Why } from '../schema';

const { lesson, text } = load('L35');
// L32 사례의 예시 데이터(LPM, 0 °C 기준) — CDA 는 O2 21 %·N2 79 % 로 둔다(L32 와 같은 단순 공기).
const FUEL = 5, CDA = 60, N2P = 200, CO_PPM = 1000, O2_MEAS = 1.0;
const M_CO = 28.01;

describe('L35 보고서 — L32 사례 숫자 검산', () => {
  const o2In = CDA * 0.21, o2Left = o2In - 2 * FUEL;
  const dry = FUEL /* CO2 */ + CDA * 0.79 + N2P + o2Left;

  it('건배기 255 LPM, 계산 O2 1.02 % (측정 1.0 %와 일치)', () => {
    expect(fmt(o2Left, 1)).toBe('2.6');
    expect(fmt(CDA * 0.79, 1)).toBe('47.4');
    expect(fmt(dry, 0)).toBe('255');
    expect(fmt((o2Left / dry) * 100, 2)).toBe('1.02');
    for (const s of ['47.4', '2.6 = 255 LPM', '1.02 %']) exampleHas(lesson, '나쁜 문단', s);
    shows(text, '계산한 1.02 %와 맞아');
  });

  it('CO 양: 0.255 LPM → 19.1 g/h, 연료 탄소의 5.1 %', () => {
    const coLpm = CO_PPM * 1e-6 * dry;
    expect(fmt(coLpm, 3)).toBe('0.255');
    expect(REF_NORMAL.vm).toBe(22.414);
    expect(fmt((coLpm * 60) / REF_NORMAL.vm * M_CO, 1)).toBe('19.1');
    expect(fmt((coLpm / FUEL) * 100, 1)).toBe('5.1');
    for (const s of ['0.255 LPM', '19.1 g/h', '5.1 %']) exampleHas(lesson, '나쁜 문단', s);
  });

  it('기준에 따라: O2 6 % 보정 751 ppm(계산 O2) · 750 ppm(측정 O2, q5) · N2 뺀 기준 4,636 ppm', () => {
    const o2calc = (o2Left / dry) * 100;
    expect(fmt(o2Correct(CO_PPM, Number(o2calc.toFixed(2)), 6, O2_AIR_PCT_KR), 0)).toBe('751');
    expect(fmt((0.255 / 55) * 1e6, 0)).toBe('4636');
    exampleHas(lesson, '나쁜 문단', '751 ppm');
    exampleHas(lesson, '나쁜 문단', '4,636 ppm');
    const q5 = o2Correct(CO_PPM, O2_MEAS, 6, O2_AIR_PCT_KR);
    expect(q5).toBeCloseTo(750, 10);
    answerHas(lesson, 'L35-q5', '750 ppm');
    expect(fmt((CO_PPM * 20) / 15, 0)).toBe('1333');
    optionHas(lesson, 'L35-q5', 0, '1,333 ppm');
    expect(CO_PPM * (6 / 1)).toBe(6000);
    optionHas(lesson, 'L35-q5', 1, '6,000 ppm');
    optionHas(lesson, 'L35-q5', 3, '1,000 ppm');
    shows(text, 'O2 6 % 보정 751 ppm, N2 뺀 기준 4,636 ppm');
  });

  it('공기 전용 식 λ ≈ 21 ÷ (21 − O2)를 N2 희석 배기에 쓰면 1.05 — 실제 1.26 과 다르다', () => {
    const o2calc = (o2Left / dry) * 100;
    expect(fmt(21 / (21 - Number(o2calc.toFixed(2))), 2)).toBe('1.05');
    expect(fmt(o2In / (2 * FUEL), 2)).toBe('1.26');
    shows(text, '실제 1.26이 아니라 약 1.05');
  });

  it('혼합 후 단열 화염 온도 약 795 K(엔진, 해리 무시)', () => {
    const T = adiabaticFlame({ fuel: FUEL, cda: CDA, n2: N2P }).T;
    expect(fmt(T, 0)).toBe('795');
    exampleHas(lesson, '나쁜 문단', '약 795 K');
    shows(text, '약 795 K');
  });

  it('불확도: 0~2,000 ppm ±2 % FS = ±40 ppm → 1,000 ppm에서 ±4 %, 40 ppm에서 ±100 %, 최소 12배 · q6', () => {
    const u = 2000 * 0.02;
    expect(u).toBe(40);
    expect(fmt((u / 1000) * 100, 0)).toBe('4');
    expect(fmt((u / 40) * 100, 0)).toBe('100');
    expect((1000 - u) / (40 + u)).toBe(12);
    for (const s of ['**±40 ppm**', '**±4 %**', '**±100 %**', '**12배 이상**', '(1,000 − 40) ÷ (40 + 40)']) shows(text, s);
    answerHas(lesson, 'L35-q6', '±40 ppm(읽은 값의 약 ±100 %)');
    expect(fmt(40 * 0.02, 1)).toBe('0.8');
    optionHas(lesson, 'L35-q6', 0, '±0.8 ppm');
  });
});

// ── «왜?» 꼬리물기(CONTENT_GUIDE §7) 답에 새로 적은 숫자 검산 — whys 글자만 모아 대조한다.
const whyAll = (() => {
  const l = JSON.parse(readFileSyncW(new URL('../lessons/L35.json', import.meta.url), 'utf8')) as LessonW;
  const f = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(f)];
  return l.cards.flatMap((c) => (c.whys ?? []).flatMap(f)).join('\n');
})();
const why = (s: string) => expect(whyAll.includes(s), `«왜?»에 «${s}» 없음`).toBe(true);

describe('L35 «왜?» — 새 숫자 검산', () => {
  it('민감도: 공정 N2 100 LPM 만 섞이면 약 1,065 K (1,000 K 문턱 위)', () => {
    const t = adiabaticFlame({ fuel: FUEL, o2: 0, cda: CDA, n2: 100, air: { o2: 0.21, n2: 0.79, ar: 0, co2: 0 } }).T;
    expect(Math.round(t)).toBe(1065); expect(t).toBeGreaterThan(1000);
    why('약 **1,065 K**');
  });
  it('같은 배기, 다른 숫자: 습 41.67 · 건 50 · O2 6 % 보정 41.9 ppm (메탄 10 · CDA 110)', () => {
    const x = 20 / 120; // 습배기 120 중 물 20
    expect((50 * (1 - x)).toFixed(2)).toBe('41.67');
    expect(o2Correct(50, 3.10, 6, O2_AIR_PCT_KR).toFixed(1)).toBe('41.9');
    why('습가스로 **41.67** ppm'); why('건가스로 **50** ppm'); why('**41.9** ppm');
  });
  it('y축 950 부터: 960 · 1,000 → 높이 10 대 50 (5배), 실제 약 4 % 차이', () => {
    expect((1000 - 950) / (960 - 950)).toBe(5);
    expect(Math.round((1000 / 960 - 1) * 100)).toBe(4);
    why('10 대 50, **5배**'); why('약 **4 %** 차이');
  });
  it('공기 전용식에 O2 1.02 % → 약 1.05 · O2/CO2 로는 1 + 0.52 ÷ 2 = 1.26', () => {
    const o2Left = CDA * 0.21 - 2 * FUEL, dry = FUEL + CDA * 0.79 + N2P + o2Left;
    const o2 = o2Left / dry * 100, co2 = FUEL / dry * 100;
    expect(o2.toFixed(2)).toBe('1.02'); expect(co2.toFixed(2)).toBe('1.96');
    expect((21 / (21 - 1.02)).toFixed(2)).toBe('1.05');
    expect((o2 / co2).toFixed(2)).toBe('0.52');
    expect((1 + (o2 / co2) / 2).toFixed(2)).toBe('1.26');
    expect(1 + (o2 / co2) / 2).toBeCloseTo(CDA * 0.21 / (2 * FUEL), 12);
    why('약 1.05'); why('O2 1.02 %, CO2 1.96 % → 1 + 0.52 ÷ 2 = **1.26**');
  });
});
