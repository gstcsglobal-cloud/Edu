// L32 사례 연구 ① — N2 200 LPM·저화력·CO 1,000 ppm. 레슨의 숫자를 엔진으로 다시 계산해 JSON 글자와 대조한다.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from './_lesson';
import { combustion, firingKW, ppmToMgNm3, MOLAR_MASS, REF_NORMAL, LHV_CH4_KJ_MOL, REF_25C, adiabaticFlame, solveFlame, h } from '../../engine';
import { readFileSync as readFileSyncW } from 'node:fs';
import type { Lesson as LessonW, Why } from '../schema';

const L = load('L32');
const run = (fuel: number, o2: number, cda: number, n2: number, tIn?: number) => combustion({ fuelLpm: fuel, o2Lpm: o2, cdaLpm: cda, n2Lpm: n2, tIn });
const base = run(5, 0, 60, 200);
const noN2 = run(5, 0, 60, 0);
/** 국내 공정시험기준 표준산소 보정(21 기준) */
const corr21 = (c: number, o2m: number, o2ref: number) => c * (21 - o2ref) / (21 - o2m);
/** CO 연소열 = ΔHf(CO2) − ΔHf(CO), NIST-JANAF: −393.51, −110.53 kJ/mol */
const CO_HEAT = 393.51 - 110.53;
const all = L.cards.map(text).join('\n');
const has = (s: string, v: number, d: number) => expect(shows(s, v, d), `${v.toFixed(d)} 없음`).toBe(true);
const K = (r: { flameK: number }) => Math.round(r.flameK);

describe('L32 숫자 검산', () => {
  it('기본 사례: λ 1.26, 2.98 kW, 2,005 K → 795 K, 건배기 255 LPM, O2 1.02 %', () => {
    expect(base.lambda.toFixed(2)).toBe('1.26');
    expect(noN2.lambda).toBe(base.lambda);
    expect(firingKW(5).toFixed(2)).toBe('2.98');
    expect((LHV_CH4_KJ_MOL * 5 / 60 / REF_NORMAL.vm).toFixed(2)).toBe('2.98');
    expect(K(noN2)).toBe(2005);
    expect(K(base)).toBe(795);
    expect(base.exhaustDryLpm).toBeCloseTo(255, 9);
    expect(noN2.exhaustDryLpm).toBeCloseTo(55, 9);
    expect(base.o2DryPct.toFixed(2)).toBe('1.02');
    expect(noN2.o2DryPct.toFixed(2)).toBe('4.73');
    expect((60 * 0.21).toFixed(1)).toBe('12.6');
    expect(60 * 0.79 * 1).toBeCloseTo(47.4, 9);
    const c = text(card(L, '숫자부터'));
    for (const s of ['**1.26**', '**2.98 kW**', '**약 2,005 K**', '**약 795 K**', '**12.6 LPM**']) expect(c).toContain(s);
    expect(text(card(L, '사례 흐름'))).toContain('약 795 K');
  });

  it('시뮬레이터 카드: 연료·CDA 두 배면 약 1,065 K', () => {
    const dbl = run(10, 0, 120, 200);
    expect(K(dbl)).toBe(1065);
    expect(dbl.lambda.toFixed(2)).toBe('1.26');
    expect(text(card(L, '시뮬레이터'))).toContain('약 1,065 K');
  });

  it('O2 판별력: 연료 10 % 과다 0.63 / 2.94 %, CDA −20 % 0.03 %, 약 4.6배', () => {
    const f55 = run(5.5, 0, 60, 200), f55n = run(5.5, 0, 60, 0), c48 = run(5, 0, 48, 200);
    expect(f55.o2DryPct.toFixed(2)).toBe('0.63');
    expect(f55n.o2DryPct.toFixed(2)).toBe('2.94');
    expect(c48.o2DryPct.toFixed(2)).toBe('0.03');
    const gainN2 = base.o2DryPct - f55.o2DryPct;
    const gainNo = noN2.o2DryPct - f55n.o2DryPct;
    expect(gainN2.toFixed(1)).toBe('0.4');
    expect((gainNo / gainN2).toFixed(1)).toBe('4.6');
    const c = text(card(L, '산소 부족»의 증거'));
    for (const s of ['**1.02 %**', '**4.73 %**', '**0.63 %**', '**2.94 %**', 'O2 **0.03 %**', '0.4 %p', '약 4.6배']) expect(c).toContain(s);
    // 탄소 수지 검산용 CO2
    expect((5 / base.exhaustDryLpm * 100).toFixed(2)).toBe('1.96');
    expect(text(card(L, '판별 시험 설계'))).toContain('1.96 %');
    // 미리 다 섞으면 메탄 1.9 % — 폭발 하한(약 5 %) 아래
    expect((5 / 265 * 100).toFixed(1)).toBe('1.9');
  });

  it('풀이 ①: 습배기 65/265, 실제 유량 477/771 L/min, τ 1.26 → 0.78 s (0.62배)', () => {
    expect(noN2.exhaustLpm).toBeCloseTo(65, 9);
    expect(base.exhaustLpm).toBeCloseTo(265, 9);
    const q0 = noN2.exhaustLpm * noN2.flameK / 273.15;
    const q1 = base.exhaustLpm * base.flameK / 273.15;
    expect(Math.round(q0)).toBe(477);
    expect(Math.round(q1)).toBe(771);
    const t0 = 10 / q0 * 60, t1 = 10 / q1 * 60;
    expect(t0.toFixed(2)).toBe('1.26');
    expect(t1.toFixed(2)).toBe('0.78');
    expect((t1 / t0).toFixed(2)).toBe('0.62');
    const c = text(card(L, '풀이 ①'));
    for (const s of ['λ = 1.26', '2.98 kW', '477 L/min', '771 L/min', '1.26 s → 0.78 s', '약 0.62배', '65 LPM', '265 LPM']) expect(c).toContain(s);
  });

  it('풀이 ②·기초 수식: CO 0.255 LPM, 0.683 mol/h, 19.1 g/h, 5.1 %, 0.054 kW(1.8 %), 4,636 ppm, 보정 751 ppm', () => {
    const coLpm = 1000e-6 * base.exhaustDryLpm;
    expect(coLpm.toFixed(3)).toBe('0.255');
    const molH = coLpm * 60 / REF_NORMAL.vm;
    expect(molH.toFixed(3)).toBe('0.683');
    const gH = molH * MOLAR_MASS.CO;
    expect(gH.toFixed(1)).toBe('19.1');
    expect((coLpm / 5 * 100).toFixed(1)).toBe('5.1');
    const kW = coLpm / 60 / REF_NORMAL.vm * CO_HEAT;
    expect(kW.toFixed(3)).toBe('0.054');
    expect((kW / base.kW * 100).toFixed(1)).toBe('1.8');
    const n2free = coLpm / noN2.exhaustDryLpm * 1e6;
    expect(Math.round(n2free)).toBe(4636);
    const cor = corr21(1000, base.o2DryPct, 6);
    expect(Math.round(cor)).toBe(751);
    expect(Math.round(ppmToMgNm3(1000, MOLAR_MASS.CO))).toBe(1250);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['0.255 LPM', '0.683 mol/h', '19.1 g/h', '5.1 %', '0.054 kW', '약 1.8 %', '4,636 ppm', '751 ppm', '282.98']) expect(c).toContain(s);
    expect(CO_HEAT.toFixed(2)).toBe('282.98');
    const f = text(card(L, '«양»'));
    for (const s of ['**0.255 LPM**', '**약 4,636 ppm**', '**255 LPM**']) expect(f).toContain(s);
  });

  it('풀이 ③·조치 카드: 795 / 894 / 1,043 / 1,065 / 1,332 / 2,005 K', () => {
    const want: [number, number][] = [
      [K(run(5, 0, 60, 200)), 795], [K(run(5, 12.6, 0, 200)), 894], [K(run(5, 0, 60, 200, 573.15)), 1043],
      [K(run(10, 0, 120, 200)), 1065], [K(run(5, 0, 60, 100)), 1065], [K(run(5, 12.6, 0, 100)), 1332], [K(run(5, 0, 60, 0)), 2005],
    ];
    for (const [got, w] of want) expect(got).toBe(w);
    expect(run(5, 12.6, 0, 200).lambda.toFixed(2)).toBe('1.26');
    expect(K(run(5, 12.6, 0, 200)) - K(base)).toBe(99);
    expect(firingKW(10).toFixed(2)).toBe('5.97');
    const c3 = text(card(L, '풀이 ③'));
    const f = text(card(L, '조치와 확인'));
    for (const s of ['약 795 K', '약 894 K', '+99 K', '약 1,043 K', '약 1,065 K', '약 1,332 K', '약 2,005 K', '47.4 LPM']) expect(c3).toContain(s);
    for (const s of ['약 894 K', '약 1,043 K', '약 1,065 K', '약 1,332 K', '약 2,005 K', '5.97 kW']) expect(f).toContain(s);
    // 1,123 K(850 °C) 를 넘는 것은 N2 를 빼는 대책뿐
    expect(K(run(5, 12.6, 0, 100))).toBeGreaterThan(1123);
    expect(K(run(10, 0, 120, 200))).toBeLessThan(1123);
    expect(K(run(5, 0, 60, 200, 573.15))).toBeLessThan(1123);
    expect((850 + 273.15).toFixed(0)).toBe('1123');
  });

  it('N2 를 화염 뒤로 돌려도 하류에서 다 섞이면 끝 온도는 다시 약 795 K(에너지 보존)', () => {
    // 화염 영역: CH4 5 / CDA 60 / N2 100 → 약 1,065 K. 그 생성물에 298.15 K 의 N2 100 을 섞는다.
    const zone = adiabaticFlame({ fuel: 5, cda: 60, n2: 100 });
    const p = zone.products!;
    const hZone = (['CO2', 'H2O', 'O2', 'N2'] as const).reduce((s, k) => s + p[k] * h(k, zone.T), 0);
    const pAll = { ...p, N2: p.N2 + 100 };
    const fin = solveFlame(pAll, hZone + 100 * h('N2', 298.15), zone.lambda, false);
    expect(Math.round(zone.T)).toBe(1065);
    expect(Math.round(fin.T)).toBe(795);
    expect(text(card(L, '조치와 확인'))).toContain('다시 약 795 K');
    expect(text(card(L, '풀이 ③'))).toContain('다시 약 795 K');
  });

  it('퀴즈 정답·오답 숫자', () => {
    expect(correct(quiz(L, 'L32-q1'))).toContain('1.26');
    expect(((60 + 200) / (5 * 2 / 0.21)).toFixed(2)).toBe('5.46');
    expect(quiz(L, 'L32-q1').options[0].text).toContain('5.46');
    expect((60 / 10).toFixed(1)).toBe('6.0');
    expect(correct(quiz(L, 'L32-q2'))).toContain('N2 희석');
    expect(quiz(L, 'L32-q2').options[0].why).toContain('4.73 %');
    const coLpm = 1000e-6 * 255;
    expect(correct(quiz(L, 'L32-q4'))).toContain('19.1 g/h');
    expect((coLpm * 60 / REF_NORMAL.vm * MOLAR_MASS.CO).toFixed(1)).toBe('19.1');
    expect((1000e-6 * base.exhaustLpm * 60 / REF_NORMAL.vm * MOLAR_MASS.CO).toFixed(1)).toBe('19.9');
    expect((coLpm * 60 / REF_25C.vm * MOLAR_MASS.CO).toFixed(1)).toBe('17.5');
    expect((coLpm / REF_NORMAL.vm * MOLAR_MASS.CO).toFixed(2)).toBe('0.32');
    expect(quiz(L, 'L32-q4').options.map((o) => o.text).join()).toMatch(/19\.9.*17\.5.*0\.32/);
    expect(correct(quiz(L, 'L32-q5'))).toContain('4,636 ppm');
    expect(Math.round(1000 * 55 / 255)).toBe(216);
    expect(quiz(L, 'L32-q5').options[0].text).toContain('216 ppm');
    expect(correct(quiz(L, 'L32-q6'))).toContain('약 894 K');
    expect(quiz(L, 'L32-q6').options[2].why).toContain('약 1,332 K');
    expect(correct(quiz(L, 'L32-q7'))).toContain('약 795 K');
    expect(correct(quiz(L, 'L32-q7'))).toContain('약 0.62배');
  });

  it('정리 카드와 본문 전체의 대표 숫자', () => {
    has(all, base.flameK, 0);
    has(all, noN2.flameK, 0);
    const s = text(card(L, '정리'));
    for (const t of ['λ 1.26', '2.98 kW', '약 2,005 → 795 K', '1.02 %', '약 19.1 g/h', '+99 K']) expect(s).toContain(t);
  });

  it('퀴즈 구성: 기초 3 이상·심화 2 이상·전문 1 이상, 계산 문항 calc', () => {
    const n = (lv: string) => L.quiz.filter((q) => (q.level ?? 'basic') === lv).length;
    expect(n('basic')).toBeGreaterThanOrEqual(3);
    expect(n('deep')).toBeGreaterThanOrEqual(2);
    expect(n('expert')).toBeGreaterThanOrEqual(1);
    for (const id of ['L32-q1', 'L32-q4', 'L32-q5', 'L32-q6']) expect(quiz(L, id).calc).toBe(true);
    expect(L.cards.filter((c) => c.kind === 'example').length).toBeGreaterThanOrEqual(2);
  });
});

// ── «왜?» 꼬리물기(CONTENT_GUIDE §7) 답에 새로 적은 숫자 검산 — whys 글자만 모아 대조한다.
const whyAll = (() => {
  const l = JSON.parse(readFileSyncW(new URL('../lessons/L32.json', import.meta.url), 'utf8')) as LessonW;
  const f = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(f)];
  return l.cards.flatMap((c) => (c.whys ?? []).flatMap(f)).join('\n');
})();
const why = (s: string) => expect(whyAll.includes(s), `«왜?»에 «${s}» 없음`).toBe(true);

describe('L32 «왜?» — 새 숫자 검산', () => {
  it('습배기 65 → 265 LPM(4.08배, «4배 넘게») · 올라간 몫 약 1,707 K · 단순 나눗셈 약 717 K < 엔진 약 795 K', () => {
    expect(noN2.exhaustLpm).toBeCloseTo(65, 9); expect(base.exhaustLpm).toBeCloseTo(265, 9);
    const ratio = base.exhaustLpm / noN2.exhaustLpm;
    expect(ratio.toFixed(2)).toBe('4.08'); expect(ratio).toBeGreaterThan(4);
    const rise = noN2.flameK - 298.15;
    expect(Math.round(rise)).toBe(1707);
    const naive = 298.15 + rise / ratio;
    expect(Math.round(rise / ratio)).toBe(419);
    expect(Math.round(naive)).toBe(717);
    expect(naive).toBeLessThan(base.flameK);
    expect(Math.round(base.flameK)).toBe(795); expect(Math.round(noN2.flameK)).toBe(2005);
    why('**4배 넘게**'); why('2,005 − 298 = 약 **1,707 K**'); why('4.08로 나누면 약 **419 K** — 들어온 298 K에 더하면 약 **717 K**'); why('약 795 K로 더 높아요');
  });
  it('CO → CO2 열 282.98 ÷ 메탄 802.3 = 약 35 % · 5.1 % × 0.35 ≈ 1.8 % · 메탄 → CO 단계 약 519 kJ/mol', () => {
    expect(CO_HEAT.toFixed(2)).toBe('282.98');
    expect(LHV_CH4_KJ_MOL.toFixed(1)).toBe('802.3');
    expect(Math.round(CO_HEAT / LHV_CH4_KJ_MOL * 100)).toBe(35);
    expect((0.051 * CO_HEAT / LHV_CH4_KJ_MOL * 100).toFixed(1)).toBe('1.8');
    expect(Math.round(LHV_CH4_KJ_MOL - CO_HEAT)).toBe(519);
    why('약 **35 %**'); why('5.1 % × 0.35 ≈ 1.8 %'); why('802.3 − 282.98 = 약 **519** kJ/mol');
  });
  it('연료 10 % 과다(5.5 LPM): 남는 O2 2.6 → 1.6 LPM · N2 없이 4.73 → 2.94 %(약 1.8 %p) · N2 200 에서 1.02 → 0.63 %(약 0.4 %p)', () => {
    const rich0 = run(5.5, 0, 60, 0), rich = run(5.5, 0, 60, 200);
    expect((12.6 - 11).toFixed(1)).toBe('1.6');
    expect(noN2.o2DryPct.toFixed(2)).toBe('4.73'); expect(rich0.o2DryPct.toFixed(2)).toBe('2.94');
    expect(base.o2DryPct.toFixed(2)).toBe('1.02'); expect(rich.o2DryPct.toFixed(2)).toBe('0.63');
    expect((noN2.o2DryPct - rich0.o2DryPct).toFixed(1)).toBe('1.8');
    expect((base.o2DryPct - rich.o2DryPct).toFixed(1)).toBe('0.4');
    why('2.6 → 1.6 LPM'); why('4.73 → 2.94 %로 약 **1.8 %p**'); why('1.02 → 0.63 %로 약 **0.4 %p**');
  });
  it('2,005 K 가스는 0 °C 기준보다 7배 넘게 부푼다 (2,005 ÷ 273.15 = 7.34)', () => {
    const x = noN2.flameK / 273.15;
    expect(x.toFixed(2)).toBe('7.34'); expect(x).toBeGreaterThan(7);
    why('**7배 넘게**(2,005 ÷ 273.15)');
  });
  it('예열 573 K → 약 1,043 K · CDA 에 딸린 N2 47.4 LPM · N2 100 → 약 1,065 K (본문 값 재사용)', () => {
    expect(Math.round(run(5, 0, 60, 200, 573.15).flameK)).toBe(1043);
    expect((60 * 0.79).toFixed(1)).toBe('47.4');
    why('795 → 약 1,043 K'); why('47.4 LPM뿐');
  });
});
