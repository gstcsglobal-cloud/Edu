// FL12 압축성 유동: 음속·정체 관계·임계비·초크 유량·누설 어림 숫자 재계산.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL12');
const Ru = 8.314462618;
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');
const opt = (id: string, i: number) => quiz(L, id).options[i];
const f = (v: number, d: number) => v.toFixed(d);
const sound = (k: number, R: number, T: number) => Math.sqrt(k * R * T);
const k = 1.4;
const Patm = 101.325;

describe('FL12 숫자 검산', () => {
  it('기체 상수: N2 296.8, He 2,077, 공기 287(8.314 ÷ 0.02896)', () => {
    expect(f(Ru / 0.028014, 1)).toBe('296.8');
    expect(Math.round(Ru / 0.0040026)).toBe(2077);
    expect(Math.round(Ru / 0.02896)).toBe(287);
  });

  it('음속: 공기 343(√117,788), N2 349, He 1,007, 800 °C 657', () => {
    expect(Math.round(1.4 * 287 * 293.15)).toBe(117788);
    expect(Math.round(sound(k, 287, 293.15))).toBe(343);
    expect(Math.round(sound(k, 296.8, 293.15))).toBe(349);
    expect(Math.round(sound(1.667, 2077, 293.15))).toBe(1007);
    expect(Math.round(sound(5 / 3, Ru / 0.0040026, 293.15))).toBe(1007);
    expect(Math.round(sound(k, 287, 1073.15))).toBe(657);
    const c = text(card(L, '음속 식'));
    for (const s of ['√(1.4 × 287 × 293.15) = √117,788 = **약 343 m/s**', '√(1.4 × 296.8 × 293.15) = **약 349 m/s**', '√(1.667 × 2,077 × 293.15) = **약 1,007 m/s**', '√(1.4 × 287 × 1,073.15) = **약 657 m/s**']) expect(c).toContain(s);
  });

  it('분자 평균 속력 약 460 m/s(20 °C 공기) > 음속', () => {
    const vbar = Math.sqrt(8 * Ru * 293.15 / (Math.PI * 0.02896));
    expect(Math.round(vbar / 10) * 10).toBe(460);
    expect(all).toContain('약 460 m/s로 음속(343 m/s)보다 커요');
  });

  it('Ma: 덕트 10 m/s ≈ 0.03, Ma 0.3 밀도 4.6 %, FL04 800 °C 약 3.9배', () => {
    expect(f(10 / 343, 2)).toBe('0.03');
    const r = (1 + (k - 1) / 2 * 0.3 ** 2) ** (1 / (k - 1));
    expect(f(r, 3)).toBe('1.046');
    expect(f(1 + 0.2 * 0.09, 3)).toBe('1.018');
    expect(f(1.018 ** 2.5, 3)).toBe('1.046');
    expect(f(1073.15 / 273.15, 1)).toBe('3.9');
    const c = text(card(L, '정체 상태와'));
    expect(c).toContain('T₀/T = 1 + 0.2 × 0.09 = 1.018 → ρ₀/ρ = 1.018^2.5 = **1.046**');
    expect(all).toContain('약 4.6 %');
  });

  it('임계비: 0.8333, 0.5283(0.528), 밀도 0.634, 1.89배, 300 kPa → 158 kPa, 목 244.3 K = −28.9 °C', () => {
    const t = 2 / (k + 1);
    expect(f(t, 4)).toBe('0.8333');
    const pr = t ** (k / (k - 1));
    expect(f(pr, 4)).toBe('0.5283');
    expect(f(t ** 2.5, 3)).toBe('0.634');
    expect(f(1 / pr, 2)).toBe('1.89');
    expect(Math.round(300 * pr)).toBe(158);
    expect(f(293.15 * t, 1)).toBe('244.3');
    expect(f(293.15 * t - 273.15, 1)).toBe('-28.9');
    const c = text(card(L, '정체 상태와'));
    for (const s of ['2 ÷ 2.4 = **0.8333**', '0.8333^3.5 = **0.5283**', '0.8333^2.5 = 0.634']) expect(c).toContain(s);
    expect(all).toContain('293.15 × 0.8333 = 244.3 K(약 −28.9 °C)');
  });

  it('초크 계수: √1.4 × 0.8333³ = 1.1832 × 0.5787 = 0.6847', () => {
    expect(f(Math.sqrt(1.4), 4)).toBe('1.1832');
    expect(f((2 / 2.4) ** 3, 4)).toBe('0.5787');
    const fac = Math.sqrt(k) * (2 / (k + 1)) ** ((k + 1) / (2 * (k - 1)));
    expect(f(fac, 4)).toBe('0.6847');
    expect(text(card(L, '초크 질량 유량 식'))).toContain('√1.4 × 0.8333³ = 1.1832 × 0.5787 = **0.6847**');
  });

  it('풀이 ①: 601.325 kPa, 비 0.169, A 7.854×10⁻⁷, √RT 294.97, 6.58×10⁻⁴ kg/s, 31.6 SLM, 2,369 g/h', () => {
    const P0 = 500 + Patm;
    expect(f(P0, 3)).toBe('601.325');
    expect(f(Patm / P0, 3)).toBe('0.169');
    const A = Math.PI * 0.001 ** 2 / 4;
    expect(f(A * 1e7, 3)).toBe('7.854');
    const s = Math.sqrt(296.8 * 293.15);
    expect(f(s, 2)).toBe('294.97');
    const m = 0.6 * 0.6847 * 7.854e-7 * 601325 / 294.97;
    expect(f(m * 1e4, 2)).toBe('6.58');
    expect(f(0.658 / 28.014, 5)).toBe('0.02349');
    expect(f(0.02349 * 60, 3)).toBe('1.409');
    expect(f(1.409 * 22.414, 1)).toBe('31.6');
    expect(Math.round(0.658 * 3600)).toBe(2369);
    expect(f(0.658 * 3.6, 2)).toBe('2.37');
    const c = text(card(L, '풀이 ①'));
    for (const s2 of [
      'P₀ = 500 + 101.325 = 601.325 kPa', '101.325 ÷ 601.325 = 0.169 < 0.528 → 초크', 'A = π × 0.001² ÷ 4 = 7.854×10⁻⁷ m²',
      '√(296.8 × 293.15) = 294.97 m/s', 'ṁ = 0.6 × 0.6847 × 7.854×10⁻⁷ × 601,325 ÷ 294.97 = 6.58×10⁻⁴ kg/s = 0.658 g/s',
      '0.658 ÷ 28.014 = 0.02349 mol/s → × 60 = 1.409 mol/min', '1.409 × 22.414 = 31.6 SLM', '0.658 × 3,600 = 2,369 g/h ≈ 2.37 kg/h',
    ]) expect(c).toContain(s2);
  });

  it('현장: 비 약 0.17, 감압 0.5 → 0.25 MPa(g) 누설 58 %, 비압축이면 71 %', () => {
    expect(f(Patm / 601.325, 2)).toBe('0.17');
    expect(Math.round(351.325 / 601.325 * 100)).toBe(58);
    expect(Math.round(Math.sqrt(250 / 500) * 100)).toBe(71);
    expect(text(card(L, '0.5 MPa N2 라인'))).toContain('누설은 약 **58 %**');
    expect(all).toContain('351 ÷ 601 ≈ 0.58');
  });

  it('풀이 ②: 0.336, 1.166 → 23.32, 0.9675 → 22.56, 게이지 25, 하류 문턱 159 kPa', () => {
    expect(f(Patm / 301.325, 3)).toBe('0.336');
    expect(f(351.325 / 301.325, 3)).toBe('1.166');
    expect(f(20 * 1.166, 2)).toBe('23.32');
    expect(f(Math.sqrt(293.15 / 313.15), 4)).toBe('0.9675');
    expect(f(23.32 * 0.9675, 2)).toBe('22.56');
    expect(f(20 * (351.325 / 301.325) * Math.sqrt(293.15 / 313.15), 1)).toBe('22.6');
    expect(20 * 0.25 / 0.2).toBeCloseTo(25, 9);
    expect(Math.round(301.325 * 0.528)).toBe(159);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['101.325 ÷ 301.325 = 0.336 < 0.528', '351.325 ÷ 301.325 = 1.166 → 20 × 1.166 = 23.32 ≈ 23.3 SLM', '√(293.15 ÷ 313.15) = 0.9675 → 23.32 × 0.9675 = 22.56 ≈ 22.6 SLM', '0.25 ÷ 0.20 = 1.25)로 계산하면 25 SLM']) expect(c).toContain(s);
  });

  it('줄–톰슨: 0.2 K/bar × 5 bar ≈ 1 K', () => {
    expect(0.2 * 5).toBeCloseTo(1, 9);
    expect(text(card(L, '팽창 냉각'))).toContain('0.5 MPa(5 bar) 강하면 약 1 K');
  });

  it('누설 불확실성: 0.7 mm → 약 절반, 1.4 mm → 약 2배, C_d 1 ÷ 0.6 ≈ 1.7', () => {
    expect(f(0.7 ** 2, 2)).toBe('0.49');
    expect(f(1.4 ** 2, 2)).toBe('1.96');
    expect(f(1 / 0.6, 1)).toBe('1.7');
    const c = text(card(L, '누설량 추정의 한계'));
    for (const s of ['약 1.7배(1 ÷ 0.6) 차이', '0.7 mm면 약 절반, 1.4 mm면 약 2배']) expect(c).toContain(s);
  });

  it('q3·q4·q7: 101/400 ≈ 0.25, 10/343 ≈ 0.03, 101.325/201.325 ≈ 0.503', () => {
    expect(f(101 / 400, 2)).toBe('0.25');
    expect(correct(quiz(L, 'FL12-q3'))).toContain('101 ÷ 400 ≈ 0.25');
    expect(correct(quiz(L, 'FL12-q4'))).toContain('10 ÷ 343 ≈ 0.03');
    expect(f(Patm / 201.325, 3)).toBe('0.503');
    expect(correct(quiz(L, 'FL12-q7'))).toContain('101.325 ÷ 201.325 ≈ 0.503 < 0.528');
  });

  it('q5: 657 · 오답 567(°C) / 343 / 20.8(kJ)', () => {
    expect(Math.round(1.4 * 287 * 1073.15)).toBe(431192);
    expect(correct(quiz(L, 'FL12-q5'))).toBe(`약 ${Math.round(sound(k, 287, 1073.15))} m/s`);
    expect(opt('FL12-q5', 0).text).toBe(`약 ${Math.round(sound(k, 287, 800))} m/s`);
    expect(opt('FL12-q5', 2).text).toBe(`약 ${Math.round(sound(k, 287, 293.15))} m/s`);
    expect(opt('FL12-q5', 3).text).toBe(`약 ${f(sound(k, 0.287, 1073.15), 1)} m/s`);
    expect(opt('FL12-q5', 1).why).toContain('√431,192 ≈ 657 m/s');
  });

  it('q6: 1.75 · 오답 2 / 1.41 / 4', () => {
    expect(f((600 + Patm) / (300 + Patm), 2)).toBe('1.75');
    expect(correct(quiz(L, 'FL12-q6'))).toBe(`약 ${f(701.325 / 401.325, 2)}배`);
    expect(opt('FL12-q6', 0).text).toBe(`${0.6 / 0.3}배`);
    expect(opt('FL12-q6', 1).text).toBe(`약 ${f(Math.sqrt(0.6 / 0.3), 2)}배`);
    expect(opt('FL12-q6', 3).text).toBe(`${(0.6 / 0.3) ** 2}배`);
  });

  it('q8: 32 SLM(31.6), 58 %, 71 %', () => {
    expect(Math.round(31.6)).toBe(32);
    expect(opt('FL12-q8', 2).why).toContain('약 58 %');
    expect(opt('FL12-q8', 2).text).toContain('약 71 %');
  });
});
