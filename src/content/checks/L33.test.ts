// L33 사례 연구 ② — CDA 차단 시 CO 감소. 레슨의 숫자를 엔진으로 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from './_lesson';
import { combustion, adiabaticFlame, flameCurve, MOLAR_MASS, REF_NORMAL } from '../../engine';
import { readFileSync as readFileSyncW } from 'node:fs';
import type { Lesson as LessonW, Why } from '../schema';

const L = load('L33');
const run = (o2: number, cda: number) => combustion({ fuelLpm: 10, o2Lpm: o2, cdaLpm: cda, n2Lpm: 100 });
const on = run(25, 200);
const off = run(25, 0);
const corr21 = (c: number, o2m: number, o2ref: number) => c * (21 - o2ref) / (21 - o2m);
/** λ 두 자리 — 1.775 같은 정확한 반값을 사람 관례(반올림)대로 올린다(toFixed 는 이진 오차로 1.77). */
const lam2 = (x: number) => (Math.round(Number(x.toFixed(9)) * 100 + 1e-9) / 100).toFixed(2);
const K = (T: number) => Math.round(T).toLocaleString('en-US');
const gph = (ppm: number, dry: number) => ppm * 1e-6 * dry * 60 / REF_NORMAL.vm * MOLAR_MASS.CO;

describe('L33 숫자 검산', () => {
  it('λ 3.35 → 1.25, 1,049 K → 1,953 K, 건배기 315 → 115 LPM, O2 14.92 → 4.35 %', () => {
    expect(on.lambda.toFixed(2)).toBe('3.35');
    expect(off.lambda.toFixed(2)).toBe('1.25');
    expect(K(on.flameK)).toBe('1,049');
    expect(K(off.flameK)).toBe('1,953');
    expect(on.exhaustDryLpm).toBeCloseTo(315, 9);
    expect(off.exhaustDryLpm).toBeCloseTo(115, 9);
    expect(on.o2DryPct.toFixed(2)).toBe('14.92');
    expect(off.o2DryPct.toFixed(2)).toBe('4.35');
    expect(on.o2DryPct.toFixed(1)).toBe('14.9');
    expect(off.o2DryPct.toFixed(1)).toBe('4.3');
    const c = text(card(L, '산소는 이미'));
    for (const s of ['**3.35**', '**1.25**', '**약 1,049 K → 약 1,953 K**']) expect(c).toContain(s);
    const calc = text(card(L, '계산기로 직접'));
    for (const s of ['λ 3.35, 화염 온도 약 1,049 K, 건배기 O2 약 14.9 %', 'λ 1.25, 화염 온도 약 1,953 K, 건배기 O2 약 4.3 %']) expect(calc).toContain(s);
    // 순산소 15·CDA 0 → λ 0.75 (그을음 경계, 농후 근사 안내)
    const r15 = run(15, 0);
    expect(r15.lambda.toFixed(2)).toBe('0.75');
    expect(r15.notes.join()).toContain('농후 근사');
    const tl = text(card(L, '사례 흐름'));
    for (const s of ['약 14.9 %', '약 4.3 %', 'λ 1.25']) expect(tl).toContain(s);
  });

  it('공식 카드: (25 + 42) ÷ 20 = 3.35, 25 ÷ 20 = 1.25', () => {
    expect(200 * 0.21).toBeCloseTo(42, 12);
    expect((25 + 42) / 20).toBe(3.35);
    expect(25 / 20).toBe(1.25);
    expect(text(card(L, '두 줄의 산소'))).toContain('(25 + 42) ÷ 20 = **3.35**');
  });

  it('희석 착시 검산: 기대 822 ppm', () => {
    const expectPpm = 300 * on.exhaustDryLpm / off.exhaustDryLpm;
    expect(Math.round(expectPpm)).toBe(822);
    const c = text(card(L, '측정 착시'));
    for (const s of ['**315 LPM → 115 LPM**', '**약 822 ppm**']) expect(c).toContain(s);
    expect(correct(quiz(L, 'L33-q5'))).toContain('822 ppm');
    expect(Math.round(300 * 115 / 315)).toBe(110);
    expect(quiz(L, 'L33-q5').options[0].text).toContain('110 ppm');
  });

  it('풀이 ①: 습배기 335 → 135 LPM, 체류 시간 1.33배', () => {
    expect(on.exhaustLpm).toBeCloseTo(335, 9);
    expect(off.exhaustLpm).toBeCloseTo(135, 9);
    const ratio = (on.exhaustLpm * on.flameK) / (off.exhaustLpm * off.flameK);
    expect(ratio.toFixed(2)).toBe('1.33');
    const c = text(card(L, '풀이 ①'));
    for (const s of ['λ = 67 ÷ 20 = 3.35', 'λ = 1.25', '약 1,049 K → 약 1,953 K', '335 LPM → 135 LPM', '= 1.33', '약 1.33배']) expect(c).toContain(s);
  });

  it('풀이 ②: 7.09 → 0.345 g/h, 20.5배, ppm 7.5배, 유량 2.74배, 보정 740 → 36 ppm', () => {
    const a = gph(300, on.exhaustDryLpm), b = gph(40, off.exhaustDryLpm);
    expect((300e-6 * 315).toFixed(4)).toBe('0.0945');
    expect((40e-6 * 115).toFixed(4)).toBe('0.0046');
    expect(a.toFixed(2)).toBe('7.09');
    expect(b.toFixed(3)).toBe('0.345');
    expect((a / b).toFixed(1)).toBe('20.5');
    expect((300 / 40).toFixed(1)).toBe('7.5');
    expect((315 / 115).toFixed(2)).toBe('2.74');
    expect(Math.round(corr21(300, on.o2DryPct, 6))).toBe(740);
    expect(Math.round(corr21(40, off.o2DryPct, 6))).toBe(36);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['0.0945 LPM', '7.09 g/h', '0.0046 LPM', '0.345 g/h', '20.5배', '7.5배', '2.74배', '740 ppm', '36 ppm', '14.92', '4.35']) expect(c).toContain(s);
    expect(correct(quiz(L, 'L33-q6'))).toContain('20.5배');
    expect(quiz(L, 'L33-q6').options[1].text).toContain('2.7배');
  });

  it('풀이 ③: CDA 0~250 곡선 1,953 / 1,566 / 1,328 / 1,167 / 1,049 / 960 K, 왼쪽 벽 CO 3.6 % = 36,364 ppm', () => {
    const pts = flameCurve({ base: { fuelLpm: 10, o2Lpm: 25, cdaLpm: 0, n2Lpm: 100 }, vary: 'cdaLpm', from: 0, to: 250, steps: 6 });
    const want = [['1.25', '1,953'], ['1.78', '1,566'], ['2.30', '1,328'], ['2.83', '1,167'], ['3.35', '1,049'], ['3.88', '960']];
    const c = text(card(L, '풀이 ③'));
    pts.forEach((p, i) => {
      expect(lam2(p.lambda)).toBe(want[i][0]);
      expect(K(p.flameK)).toBe(want[i][1]);
      expect(c).toContain(`CDA ${p.x} → λ ${want[i][0]}, 약 ${want[i][1]} K`);
    });
    expect(pts[5].flameK).toBeLessThan(1000);
    expect(pts[4].flameK).toBeGreaterThan(1000);
    const r = adiabaticFlame({ fuel: 10, o2: 18, cda: 0, n2: 100 });
    expect(r.lambda.toFixed(2)).toBe('0.90');
    expect(r.richApprox).toBe(true);
    const p = r.products!;
    expect(p.CO).toBeCloseTo(4, 9);
    expect(p.CO2).toBeCloseTo(6, 9);
    const dry = p.CO2 + p.CO + p.N2 + p.O2 + p.H2;
    expect(dry).toBeCloseTo(110, 9);
    expect((p.CO / dry * 100).toFixed(1)).toBe('3.6');
    expect(Math.round(p.CO / dry * 1e6).toLocaleString('en-US')).toBe('36,364');
    expect(Math.round(p.CO / dry * 1e6 / 40 / 100) * 100).toBe(900);
    for (const s of ['CO 4 LPM, CO2 6 LPM', '110 LPM', '3.6 %', '36,364 ppm']) expect(c).toContain(s);
    expect(c).toContain('약 900배');
  });

  it('퀴즈 숫자', () => {
    expect(correct(quiz(L, 'L33-q4'))).toBe('3.35');
    expect((42 / 20).toFixed(2)).toBe('2.10');
    expect(((25 + 200) / 20).toFixed(2)).toBe('11.25');
    expect(correct(quiz(L, 'L33-q1'))).toContain('산소는 순산소로');
    expect(quiz(L, 'L33-q1').options[2].why).toContain('약 1.33배');
    expect(quiz(L, 'L33-q3').options[1].why).toContain('3.6 %');
    const q7 = correct(quiz(L, 'L33-q7'));
    for (const s of ['λ 3.35', '약 1,049 K', 'λ 1.25', '약 1,953 K', '약 1.33배', '약 20.5배']) expect(q7).toContain(s);
  });

  it('정리 카드·전문 카드의 대표 숫자', () => {
    const s = text(card(L, '정리'));
    for (const t of ['λ 3.35, 약 1,049 K', 'λ 1.25, 약 1,953 K', '약 1.33배', '약 822 ppm', '약 20.5배']) expect(s).toContain(t);
    const e = text(card(L, '모델의 한계'));
    for (const t of ['약 822 ppm', '약 7.09 → 0.345 g/h', '약 20.5배', '약 1,049 → 1,953 K', '약 1.33배', '36,364 ppm']) expect(e).toContain(t);
    expect(text(card(L, '판별 시험'))).toContain('14.92 → 4.35 %');
  });

  it('퀴즈 구성', () => {
    const n = (lv: string) => L.quiz.filter((q) => (q.level ?? 'basic') === lv).length;
    expect(n('basic')).toBeGreaterThanOrEqual(3);
    expect(n('deep')).toBeGreaterThanOrEqual(2);
    expect(n('expert')).toBeGreaterThanOrEqual(1);
    for (const id of ['L33-q4', 'L33-q5', 'L33-q6']) expect(quiz(L, id).calc).toBe(true);
    expect(L.cards.filter((c) => c.kind === 'example').length).toBeGreaterThanOrEqual(2);
  });
});

// ── «왜?» 꼬리물기(CONTENT_GUIDE §7) 답에 새로 적은 숫자 검산 — whys 글자만 모아 대조한다.
const whyAll = (() => {
  const l = JSON.parse(readFileSyncW(new URL('../lessons/L33.json', import.meta.url), 'utf8')) as LessonW;
  const f = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(f)];
  return l.cards.flatMap((c) => (c.whys ?? []).flatMap(f)).join('\n');
})();
const why = (s: string) => expect(whyAll.includes(s), `«왜?»에 «${s}» 없음`).toBe(true);

describe('L33 «왜?» — 새 숫자 검산', () => {
  it('공기의 N2/O2 = 79 ÷ 21 = 3.76', () => {
    expect((79 / 21).toFixed(2)).toBe('3.76');
    why('약 **3.76**개(79 ÷ 21)');
  });
  it('O2 14.92 % 를 공기 전용 식 21 ÷ (21 − O2) 에 넣으면 3.45 (실제 λ 3.35)', () => {
    expect(on.o2DryPct.toFixed(2)).toBe('14.92');
    expect((21 / (21 - 14.92)).toFixed(2)).toBe('3.45');
    expect(lam2(on.lambda)).toBe('3.35');
    why('21 ÷ (21 − 14.92) ≈ **3.45**');
  });
  it('체류 시간: 습배기 335 → 135 (2.48배) · 온도 비 1,953 ÷ 1,049 = 1.86 · 2.48 ÷ 1.86 ≈ 1.33', () => {
    expect(on.exhaustLpm).toBeCloseTo(335, 9); expect(off.exhaustLpm).toBeCloseTo(135, 9);
    expect((on.exhaustLpm / off.exhaustLpm).toFixed(2)).toBe('2.48');
    expect((off.flameK / on.flameK).toFixed(2)).toBe('1.86');
    expect((on.exhaustLpm * on.flameK / (off.exhaustLpm * off.flameK)).toFixed(2)).toBe('1.33');
    why('**2.48**배'); why('**1.86**배'); why('2.48 ÷ 1.86 ≈ 1.33배');
  });
  it('보정값 비 740 ÷ 36 = 20.5 = 양(g/h) 비 20.5 — 공기만 바뀌면 보정이 정확히 되돌린다', () => {
    const c1 = corr21(300, on.o2DryPct, 6), c2 = corr21(40, off.o2DryPct, 6);
    expect(Math.round(c1)).toBe(740); expect(Math.round(c2)).toBe(36);
    const massRatio = gph(300, on.exhaustDryLpm) / gph(40, off.exhaustDryLpm);
    expect((c1 / c2).toFixed(1)).toBe('20.5'); expect(massRatio.toFixed(1)).toBe('20.5');
    expect(c1 / c2).toBeCloseTo(massRatio, 9);
    expect((740 / 36).toFixed(1)).toBe('20.6'); // 반올림한 값끼리 나누면 20.6 — «왜?»가 그 차이를 밝힌다
    why('비는 약 **20.5**배로(반올림 전 값끼리'); why('740 ÷ 36 으로 하면 20.6');
  });
  it('λ 0.90 산소 장부: O2 18 − 10(물) = 8 → − 5(C→CO) = 3 → CO 6 개를 CO2 로 → CO2 6 · CO 4', () => {
    const o2 = 18, h2o = 10 * 4 / 2, o2ForH = h2o / 2;
    expect(o2ForH).toBe(10); expect(o2 - o2ForH).toBe(8);
    const left = o2 - o2ForH - 10 / 2;
    expect(left).toBe(3);
    const co2 = 2 * left, co = 10 - co2;
    expect([co2, co]).toEqual([6, 4]);
    why('O2 10을 써요 → 18 − 10 = 8 남음'); why('O2 5 → 3 남음'); why('CO 6을 CO2로'); why('CO2 6, CO 4');
  });
  it('1 mol 당 O2: 메탄 2 · 에탄 3.5 · 프로판 5 (x + y/4)', () => {
    const o = (x: number, y: number) => x + y / 4;
    expect([o(1, 4), o(2, 6), o(3, 8)]).toEqual([2, 3.5, 5]);
    why('에탄은 **3.5** mol'); why('프로판은 **5** mol');
  });
});
