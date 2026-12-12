// TH21 고온 배기 퀜치 — 배기 1 kg 장부·물 1 kg 2,770.5 kJ·공기 냉각 비교·부피비·완전 증발 물량과 이슬점(IF97)·물 절반 출구 온도·퀴즈 보기 산술 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { psatIF97, solve, K } from './_th';

const L = load('TH21');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const cp = 1.15; // 배기 평균 비열(주어진 값)
const qw = 4.18 * 75 + 2257 + 2.0 * 100; // 25 °C 물 → 200 °C 수증기, kJ/kg

describe('TH21 숫자 검산', () => {
  it('배기 1 kg 920 kJ · 물 1 kg 2,770.5 kJ · 0.33 kg · 데우기만 2.93 kg(8.8배) · 공기 5.2 kg · 176 kJ', () => {
    expect(cp * 800).toBeCloseTo(920, 9);
    expect(4.18 * 75).toBeCloseTo(313.5, 9);
    expect(qw).toBeCloseTo(2770.5, 9);
    expect((920 / qw).toFixed(2)).toBe('0.33');
    expect((920 / 313.5).toFixed(2)).toBe('2.93');
    expect(((920 / 313.5) / (920 / qw)).toFixed(1)).toBe('8.8');
    expect(Math.round(1.005 * 175)).toBe(176);
    expect((920 / (1.005 * 175)).toFixed(1)).toBe('5.2');
    const t = text(card(L, '물 몇 kg'));
    for (const s of ['1.15 × 800 = **920 kJ**', '4.18 × 75 = 313.5 kJ', '2.0 × 100 = 200 kJ', '합 **2,770.5 kJ**',
      '920 ÷ 2,770.5 ≈ **0.33 kg**', '920 ÷ 313.5 ≈ **2.93 kg** — 약 8.8배']) expect(t).toContain(s);
    expect(all).toContain('920 ÷ (1.005 × 175) ≈ **5.2 kg**');
    expect(all).toContain('1.005 × 175 ≈ 176 kJ');
  });

  it('부피: 473.15 ÷ 1,273.15 ≈ 0.37배, 수증기 포함 약 0.57배', () => {
    expect((K(200) / K(1000)).toFixed(2)).toBe('0.37');
    const ng = 0.010 / 28.96, nw = (0.010 * cp * 800 / qw) / 18.015;
    expect((((ng + nw) * K(200)) / (ng * K(1000))).toFixed(2)).toBe('0.57');
    expect(all).toContain('473.15 ÷ 1,273.15 ≈ **0.37배**');
    expect(all).toContain('(3.453 + 1.843) × 473.15 ÷ (3.453 × 1,273.15) ≈ 0.57');
  });

  it('풀이 ①: 9.2 kW · 0.00332 kg/s · 11.95 kg/h · 0.20 L/min · 몰분율 0.348 · 35.26 kPa · 이슬점 72.9 °C', () => {
    const Q = 0.010 * cp * 800;
    expect(Q).toBeCloseTo(9.2, 9);
    const m = Q / qw;
    expect(m.toFixed(5)).toBe('0.00332');
    expect((m * 3600).toFixed(2)).toBe('11.95');
    expect((m * 60).toFixed(2)).toBe('0.20');
    const nw = m / 18.015, ng = 0.010 / 28.96;
    expect((nw * 1e4).toFixed(3)).toBe('1.843');
    expect((ng * 1e4).toFixed(3)).toBe('3.453');
    const y = nw / (nw + ng);
    expect(y.toFixed(3)).toBe('0.348');
    expect((0.348 * 101.325).toFixed(2)).toBe('35.26');
    const Td = solve((T) => psatIF97(T) - y * 101.325, 300, 400) - 273.15;
    expect(Td.toFixed(1)).toBe('72.9');
    expect(Td).toBeLessThan(200);
    const t = text(card(L, '풀이 ① — 완전 증발'));
    for (const s of ['0.010 × 1.15 × (1,000 − 200) = 9.2 kW', '4.18 × 75 + 2,257 + 2.0 × 100 = 2,770.5 kJ/kg',
      '9.2 ÷ 2,770.5 ≈ 0.00332 kg/s ≈ 11.95 kg/h (약 0.20 L/min)', '1.843 ÷ (1.843 + 3.453) ≈ 0.348 → 분압 0.348 × 101.325 ≈ 35.26 kPa',
      '≈ 72.9 °C = 이슬점']) expect(t).toContain(s);
    // 9.2 kW = 1초에 물 3.3 g
    expect((m * 1000).toFixed(1)).toBe('3.3');
    expect(all).toContain('물 3.3 g만');
  });

  it('풀이 ②: 물 0.10 L/min → 출구 약 509 °C · 빼는 열 5.65 kW · 식는 폭 491 K', () => {
    const mw = 0.1 / 60;
    expect(mw.toFixed(6)).toBe('0.001667');
    const T = (0.010 * cp * 1000 - mw * (313.5 + 2257 - 200)) / (0.010 * cp + mw * 2.0);
    expect(Math.round(T)).toBe(509);
    // 장부가 닫히는지
    expect(0.010 * cp * (1000 - T)).toBeCloseTo(mw * (313.5 + 2257 + 2.0 * (T - 100)), 9);
    expect((mw * 2370.5).toFixed(3)).toBe('3.951');
    expect((mw * 2).toFixed(6)).toBe('0.003333');
    expect((11.5 - 3.951).toFixed(3)).toBe('7.549');
    expect((0.0115 + 0.003333).toFixed(6)).toBe('0.014833');
    expect(Math.round(7.549 / 0.014833)).toBe(509);
    expect((0.010 * cp * (1000 - T)).toFixed(2)).toBe('5.65');
    expect(Math.round(1000 - T)).toBe(491);
    const t = text(card(L, '풀이 ② — 노즐이 막혀'));
    for (const s of ['0.010 × 1.15 × (1,000 − T) = 0.001667 × [313.5 + 2,257 + 2.0 × (T − 100)]',
      '11.5 − 0.0115 T', '(0.10 ÷ 60) × (2,370.5 + 2.0 T) ≈ 3.951 + 0.003333 T', '7.549 = 0.014833 T', 'T ≈ 509 °C']) expect(t).toContain(s);
    expect(all).toContain('1,000 − 491 ≈ 509 °C');
  });

  it('퀴즈 산술: q2 0.33·2.93·0.41 / q4 20.9·22.5·26.9·184.9 kg/h', () => {
    expect(correct(quiz(L, 'TH21-q2'))).toBe('약 0.33 kg');
    expect((920 / 2257).toFixed(2)).toBe('0.41');
    const Q4 = 0.020 * cp * 700;
    expect(Q4).toBeCloseTo(16.1, 9);
    expect((Q4 / qw * 3600).toFixed(1)).toBe('20.9');
    expect((Q4 / (qw - 200) * 3600).toFixed(1)).toBe('22.5');
    expect((0.020 * cp * 900 / qw * 3600).toFixed(1)).toBe('26.9');
    expect((Q4 / 313.5 * 3600).toFixed(1)).toBe('184.9');
    expect(correct(quiz(L, 'TH21-q4'))).toBe('약 20.9 kg/h');
    expect(why('TH21-q4', 3)).toContain('0.020 × 1.15 × 700 = 16.1 kW, 16.1 ÷ 2,770.5 × 3,600 ≈ 20.9 kg/h');
    expect(why('TH21-q4', 0)).toContain('2,570.5');
  });

  it('방울 겉넓이(FL20 값) · 재질 한계(MT09 값) 글자', () => {
    // 물 1 L = 1e-3 m³ 를 지름 d 방울로: 겉넓이 = 6V/d
    expect(6 * 1e-3 / 1e-3).toBe(6);
    expect(Math.round(6 * 1e-3 / 100e-6)).toBe(60);
    expect(all).toContain('1 mm 방울로 쪼개면 6 m², 100 µm면 60 m²');
    expect(all).toContain('PVC 약 60 °C · PP 약 80~100 °C · PVDF 약 120~140 °C · PTFE/PFA 약 200~260 °C');
  });
});
