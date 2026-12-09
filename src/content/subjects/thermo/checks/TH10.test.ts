// TH10 습공기 — 포화 압력(IF97)·얼음 승화 압력(IAPWS 2011)으로 상대·절대 습도, 이슬점, 엔탈피, 덕트 응축, 압력 노점 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { psatIF97, psubIce, solve, K, hum } from './_th';

const L = load('TH10');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const hAir = (t: number, x: number) => 1.006 * t + x * (2501 + 1.86 * t); // ASHRAE 습공기 엔탈피 kJ/kg′
const ps = (c: number) => psatIF97(K(c));

describe('TH10 숫자 검산', () => {
  it('포화 압력 표 값이 IF97 과 맞다(3.170·7.384·4.247·1.228·2.339 kPa)', () => {
    expect(ps(25).toFixed(3)).toBe('3.170');
    expect(ps(40).toFixed(3)).toBe('7.384');
    expect(ps(30).toFixed(3)).toBe('4.247');
    expect(ps(10).toFixed(3)).toBe('1.228');
    expect(ps(20).toFixed(3)).toBe('2.339');
  });

  it('상대 습도: 25 °C 50 % → 1.585 kPa · 40 °C로 데우면 21.5 %', () => {
    expect((0.5 * 3.170).toFixed(3)).toBe('1.585');
    expect((1.585 / 7.384 * 100).toFixed(1)).toBe('21.5');
    const f = text(card(L, '상대 습도 — 좌석'));
    expect(f).toContain('φ = 50 % → p_v = 1.585 kPa');
    expect(f).toContain('φ = 1.585 ÷ 7.384 ≈ **21.5 %**');
  });

  it('이슬점 13.9 °C (IF97 로 p_s = 1.585 kPa 인 온도를 풂)', () => {
    const td = solve((t) => ps(t) - 1.585, 0, 25);
    expect(td.toFixed(1)).toBe('13.9');
    expect(text(card(L, '이슬점 — 식히다'))).toContain('**약 13.9 °C**');
  });

  it('절대 습도: 0.622 = 18.015/28.96 · 25 °C 50 % → 9.88 g/kg′', () => {
    expect((18.015 / 28.96).toFixed(3)).toBe('0.622');
    expect((2 * 1.008 + 15.999).toFixed(3)).toBe('18.015');
    expect((hum(1.585) * 1000).toFixed(2)).toBe('9.88');
    expect(text(card(L, '절대 습도 x'))).toContain('0.622 × 1.585 ÷ (101.325 − 1.585) ≈ **0.00988 kg/kg′ = 9.88 g/kg′**');
  });

  it('현장: 40 °C 포화 48.9 → 25 °C 20.1 → 28.8 g/kg′ · 0.646 kg/min · 0.0186 · 1.12 kg/h · 하루 약 27 L', () => {
    const x40 = hum(7.384), x25 = hum(3.170);
    expect((x40 * 1000).toFixed(1)).toBe('48.9');
    expect((x25 * 1000).toFixed(1)).toBe('20.1');
    expect(((x40 - x25) * 1000).toFixed(1)).toBe('28.8');
    const rho = 28.96 / 22.414;
    expect(rho.toFixed(3)).toBe('1.292');
    expect((28.014 / 22.414).toFixed(3)).toBe('1.250');
    const m = 0.5 * rho;
    expect(m.toFixed(3)).toBe('0.646');
    expect((0.646 * 0.0288).toFixed(4)).toBe('0.0186');
    expect((0.646 * 0.0288 * 60).toFixed(2)).toBe('1.12');
    expect(Math.round(0.646 * 0.0288 * 60 * 24)).toBe(27);
    const f = text(card(L, '습식 타워를 나온 배기'));
    for (const s of ['0.622 × 7.384 ÷ (101.325 − 7.384) ≈ **48.9 g/kg′**', '0.622 × 3.170 ÷ (101.325 − 3.170) ≈ **20.1 g/kg′**', '48.9 − 20.1 ≈ **28.8 g/kg′**', '0.5 × 1.292 ≈ 0.646 kg/min', '0.646 × 0.0288 ≈ 0.0186 kg/min ≈ **1.12 kg/h — 하루 약 27 L**']) expect(f).toContain(s);
  });

  it('습구 17.9 °C(단열 포화 장부로 풂) · 엔탈피 50.3 kJ/kg′', () => {
    // 단열 포화 장부 h(25, x₁) + (x* − x₁)·4.18·t* = h(t*, x*) 를 풀면 습구(≈ 단열 포화) 온도
    const x1 = hum(1.585);
    const tw = solve((t) => hAir(25, x1) + (hum(ps(t)) - x1) * 4.18 * t - hAir(t, hum(ps(t))), 10, 25);
    expect(tw.toFixed(1)).toBe('17.9');
    expect(all).toContain('습구 약 **17.9 °C**');
    expect(hAir(25, hum(1.585)).toFixed(1)).toBe('50.3');
    expect(text(card(L, '건구·습구 온도'))).toContain('1.006 × 25 + 0.00988 × (2,501 + 1.86 × 25) ≈ **50.3 kJ/kg′**');
  });

  it('풀이 ①: x₁ 0.00988 · x₂ 0.00763 · 2.25 g · h₁ 50.3 · h₂ 29.3 · Q 20.9 kJ/kg′ · 이슬점보다 낮음', () => {
    const x1 = hum(1.585), x2 = hum(1.228);
    expect(x1.toFixed(5)).toBe('0.00988');
    expect(x2.toFixed(5)).toBe('0.00763');
    expect(((x1 - x2) * 1000).toFixed(2)).toBe('2.25');
    const h1 = hAir(25, x1), h2 = hAir(10, x2);
    expect(h1.toFixed(1)).toBe('50.3');
    expect(h2.toFixed(1)).toBe('29.3');
    expect((h1 - h2).toFixed(1)).toBe('21.0');
    expect(((x1 - x2) * 42.0).toFixed(2)).toBe('0.09');
    expect((h1 - h2 - (x1 - x2) * 42.0).toFixed(1)).toBe('20.9');
    expect((1.006 * 15).toFixed(1)).toBe('15.1');
    expect(ps(10)).toBeLessThan(1.585); // 10 °C 는 이슬점 아래
    const ex = text(card(L, '풀이 ① — 냉각 감습'));
    for (const s of ['0.622 × 1.585 ÷ (101.325 − 1.585) ≈ 0.00988 kg/kg′', '0.622 × 1.228 ÷ (101.325 − 1.228) ≈ 0.00763 kg/kg′', '0.00988 − 0.00763 ≈ 0.00225 kg/kg′ (2.25 g)', '≈ 50.3 kJ/kg′', '≈ 29.3 kJ/kg′', '≈ 21.0 − 0.09 ≈ 20.9 kJ/kg′']) expect(ex).toContain(s);
    expect(all).toContain('1.006 × 15 ≈ 15.1 kJ');
  });

  it('풀이 ②: 재열 φ 38.7 % · Q 15.09 + 0.21 ≈ 15.3', () => {
    expect((1.228 / 3.170 * 100).toFixed(1)).toBe('38.7');
    const x2 = hum(1.228);
    expect((1.006 * 15).toFixed(2)).toBe('15.09');
    expect((x2 * 1.86 * 15).toFixed(2)).toBe('0.21');
    expect((1.006 * 15 + x2 * 1.86 * 15).toFixed(1)).toBe('15.3');
    const ex = text(card(L, '풀이 ② — 재열'));
    expect(ex).toContain('1.228 ÷ 3.170 ≈ 0.387 → 38.7 %');
    expect(ex).toContain('≈ 15.09 + 0.21 ≈ 15.3 kJ/kg′');
  });

  it('압력 노점: −40 °C 얼음 12.84 Pa · 801.325 · 1.62 Pa → −57 °C · 거꾸로 101.6 Pa → −20 °C · 7.9배', () => {
    const pi = psubIce(K(-40));
    expect(pi.toFixed(2)).toBe('12.84');
    expect(psubIce(K(-20)).toFixed(1)).toBe('103.2');
    const Pa = 101.325 + 700;
    expect(Pa.toFixed(3)).toBe('801.325');
    const pv1 = pi * 101.325 / Pa;
    expect(pv1.toFixed(2)).toBe('1.62');
    expect(Math.round(solve((T) => psubIce(T) - pv1, 180, 273.15) - 273.15)).toBe(-57);
    const pv2 = pi * Pa / 101.325;
    expect(pv2.toFixed(1)).toBe('101.6');
    expect(Math.round(solve((T) => psubIce(T) - pv2, 180, 273.15) - 273.15)).toBe(-20);
    expect((Pa / 101.325).toFixed(1)).toBe('7.9');
    const f = text(card(L, '압력 노점 vs'));
    for (const s of ['12.84 × 101.325 ÷ 801.325 ≈ **1.62 Pa**', '≈ **−57 °C**', '12.84 × 801.325 ÷ 101.325 ≈ 101.6 Pa', '≈ **−20 °C**']) expect(f).toContain(s);
  });

  it('퀴즈 산술(정답·오답 모두)', () => {
    // q3
    expect(Math.round(1.17 / 2.339 * 100)).toBe(50);
    expect((1.17 / 101.325 * 100).toFixed(1)).toBe('1.2');
    expect(Math.round(2.339 / 1.17 * 100)).toBe(200);
    expect(correct(quiz(L, 'TH10-q3'))).toBe('약 50 %');
    expect(opt('TH10-q3', 0)).toBe('약 1.2 %');
    expect(opt('TH10-q3', 1)).toBe('약 200 %');
    // q4
    const pv = 0.6 * 4.247;
    expect(pv.toFixed(3)).toBe('2.548');
    expect((hum(pv) * 1000).toFixed(1)).toBe('16.0');
    expect((0.622 * pv / 101.325 * 1000).toFixed(1)).toBe('15.6');
    expect((hum(4.247) * 1000).toFixed(1)).toBe('27.2');
    expect(correct(quiz(L, 'TH10-q4'))).toBe('약 16.0 g/kg′');
    expect(opt('TH10-q4', 0)).toBe('약 15.6 g/kg′');
    expect(opt('TH10-q4', 2)).toBe('약 27.2 g/kg′');
    // q5
    expect(correct(quiz(L, 'TH10-q5'))).toBe('약 28.8 g');
    expect(opt('TH10-q5', 0)).toBe('약 48.9 g');
    expect(opt('TH10-q5', 1)).toBe('약 20.1 g');
    // q6
    expect(correct(quiz(L, 'TH10-q6'))).toBe('약 −20 °C');
    expect(opt('TH10-q6', 0)).toBe('약 −57 °C');
    expect(why('TH10-q6', 1)).toContain('12.84 × 801.325 ÷ 101.325 ≈ 101.6 Pa');
    expect(why('TH10-q6', 2)).toContain('약 7.9배');
    // q7
    expect(why('TH10-q7', 1)).toContain('대기압 노점 약 −57 °C');
    expect(why('TH10-q7', 1)).toContain('압력 노점 약 −20 °C');
  });
});
