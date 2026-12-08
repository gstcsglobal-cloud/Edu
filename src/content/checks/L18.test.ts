import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';

const { lesson, text } = load('L18');
const K0 = 273.15;

describe('L18 연소 삼각형과 3T — 숫자 검산', () => {
  it('τ = V/Q: 10 L ÷ 5 L/s = 2 s · q4 20 L ÷ 10 L/s = 2 s (오답 0.5·200)', () => {
    expect(10 / 5).toBe(2);
    shows(text, '10 ÷ 5 = **2 s**');
    expect(20 / 10).toBe(2);
    answerHas(lesson, 'L18-q4', '2 s');
    optionHas(lesson, 'L18-q4', 0, fmt(10 / 20, 1));
    optionHas(lesson, 'L18-q4', 1, String(20 * 10));
  });

  it('예제 1·q5: 15 L, 250 L/min(0 °C) → 1,000 °C 에서 1,165.3 L/min · 19.42 L/s · τ 0.772 s (함정 3.6 s, ×4.66)', () => {
    const T = 1000 + K0;
    const qmin = 250 * T / K0;
    const qs = qmin / 60;
    const tau = 15 / qs;
    exampleHas(lesson, '체류 시간', fmt(T, 2, true)); // 1,273.15
    exampleHas(lesson, '체류 시간', fmt(qmin, 1, true));
    exampleHas(lesson, '체류 시간', fmt(qs, 2));
    exampleHas(lesson, '체류 시간', fmt(tau, 3));
    const naive = 15 / (250 / 60);
    exampleHas(lesson, '체류 시간', fmt(naive, 1));
    exampleHas(lesson, '체류 시간', fmt(naive / tau, 2)); // 4.66
    answerHas(lesson, 'L18-q5', fmt(tau, 2));
    optionHas(lesson, 'L18-q5', 0, fmt(naive, 1));
    optionHas(lesson, 'L18-q5', 2, fmt(15 / (250 * 1000 / K0 / 60), 2)); // °C 그대로 → 0.98
    optionHas(lesson, 'L18-q5', 3, fmt(15 / (250 * K0 / T / 60), 1));    // 비 뒤집음 → 16.8
    expect(text).toContain('약 4.7 배');
    expect(fmt(T / K0, 1)).toBe('4.7');
  });

  it('예제 2: 1,000 Nm³/h, 850 °C, 2 s → 4,111.8 m³/h · 1.1422 m³/s · 2.284 m³', () => {
    const q = 1000 * (850 + K0) / K0;
    exampleHas(lesson, '챔버 부피', fmt(850 + K0, 2, true));
    exampleHas(lesson, '챔버 부피', fmt(q, 1, true));
    exampleHas(lesson, '챔버 부피', fmt(q / 3600, 4));
    exampleHas(lesson, '챔버 부피', fmt(q / 3600 * 2, 3));
    exampleHas(lesson, '챔버 부피', fmt(q / 3600 * 2, 2));
  });

  it('전문: 플러그 흐름 kτ = ln100 4.61 · ln1000 6.91, 완전 혼합 99 · 999 · q7 τ = 0.69 s (오답 0.46·99.9·0.10)', () => {
    expect(fmt(Math.log(100), 2)).toBe('4.61');
    expect(fmt(Math.log(1000), 2)).toBe('6.91');
    // 완전 혼합: kτ/(1+kτ) = X → kτ = X/(1−X)
    expect(Math.round(0.99 / 0.01)).toBe(99);
    expect(Math.round(0.999 / 0.001)).toBe(999);
    for (const s of ['**4.61**', '**6.91**', '**99**', '**999**']) shows(text, s);
    const k = 10;
    answerHas(lesson, 'L18-q7', fmt(Math.log(1000) / k, 2));
    optionHas(lesson, 'L18-q7', 0, fmt(Math.log(100) / k, 2));
    optionHas(lesson, 'L18-q7', 1, fmt(999 / k, 1));
    optionHas(lesson, 'L18-q7', 2, fmt(1 / k, 2));
    expect(fmt(1 - Math.exp(-1), 2)).toBe('0.63'); // τ = 1/k 에서 약 63 %
    expect(1 - Math.exp(-k * Math.log(1000) / k)).toBeCloseTo(0.999, 9);
  });

  it('규제 예: 850 °C·2 s, 1,100 °C·2 s, 할로젠 1 %', () => {
    for (const s of ['850 °C 이상에서 2 s', '1,100 °C 이상에서 2 s', '1 %']) shows(text, s);
  });
});

// «왜?» 꼬리물기에 새로 쓴 숫자 검산 (CONTENT_GUIDE §7)
describe('L18 «왜?» 숫자', () => {
  const W = JSON.stringify(lesson.cards.map((c) => c.whys ?? []));
  it('물 증발 2,257 J/g vs 0→100 °C 가열 418 J/g → 5배가 넘는다', () => {
    const heat = 4.184 * 100; // J/g
    expect(fmt(heat, 0)).toBe('418');
    expect(2257 / heat).toBeGreaterThan(5);
    expect(2257 / heat).toBeLessThan(6);
    for (const s of ['약 2,257 J', '약 418 J', '5배가 넘어요']) shows(W, s);
  });
  it('0 °C → 1,000 °C 부피 4.66배 · 복사 2⁴ = 16배 · kτ 4.61 대 99', () => {
    expect(fmt((1000 + K0) / K0, 2)).toBe('4.66');
    expect(2 ** 4).toBe(16);
    expect(fmt(Math.log(100), 2)).toBe('4.61');
    expect(0.99 / (1 - 0.99)).toBeCloseTo(99, 9);
    for (const s of ['약 4.66배', '2⁴ = 16배', '4.61 대 99']) shows(W, s);
  });
  it('상수 표기: 메탄 자연발화 약 537 °C · N≡N 약 945 kJ/mol', () => {
    for (const s of ['약 537 °C', '약 945 kJ/mol']) shows(W, s);
  });
});
