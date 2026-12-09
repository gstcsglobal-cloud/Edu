// TH12 증기 압축 냉동 사이클 — COP·냉매 유량·냉동톤·응축 온도 상승·과냉·압축기 효율·카르노 사다리 검산
// R-134a 엔탈피는 Tillner-Roth & Baehr 상태식(IIR 기준점)으로 작성자가 계산한 표 값 — 여기서는 그 값으로 산술을 다시 한다.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { K } from './_th';

const L = load('TH12');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const H1 = 401.5, H2 = 423.7, H3 = 256.4, HF5 = 206.8; // 5 °C 증발 / 40 °C 응축
const H2_50 = 429.0, H3_50 = 271.6; // 50 °C 응축
const H3_SC = 249.0; // 5 K 과냉
const RT = 3320 * 4.186 / 3600, USRT = 12000 * 1055.06 / 3600 / 1000; // kW

describe('TH12 숫자 검산', () => {
  it('냉동톤: 1 RT ≈ 3.86 kW · 1 USRT ≈ 3.517 kW', () => {
    expect(RT.toFixed(2)).toBe('3.86');
    expect(USRT.toFixed(3)).toBe('3.517');
    expect((1000 * 79.68 / 24).toFixed(0)).toBe('3320'); // 0 °C 물 1 t 을 하루에 얼림(융해열 79.68 kcal/kg)
    expect(2000 * 144 / 24).toBe(12000);
    const f = text(card(L, 'COP = 냉동 효과'));
    expect(f).toContain('1 RT(한국 관례, 3,320 kcal/h) ≈ **3.86 kW**');
    expect(f).toContain('1 USRT(미국, 12,000 Btu/h) ≈ **3.517 kW**');
  });

  it('쉬운 예: 150 ÷ 30 = 5 · 열펌프 쪽 5 + 1 = 6', () => {
    expect((400 - 250) / (430 - 400)).toBe(5);
    expect(text(card(L, 'COP = 냉동 효과'))).toContain('COP = 150 ÷ 30 = **5**');
    expect(all).toContain('5 + 1 = 6 kW');
  });

  it('풀이 ①: 145.1 · 22.2 · 6.54 · 0.0689 kg/s · 1.53 kW · 11.53 kW · 167.3 · 카르노 7.95 · 82 % · x₄ 0.25', () => {
    const qL = H1 - H3, w = H2 - H1;
    expect(qL.toFixed(1)).toBe('145.1');
    expect(w.toFixed(1)).toBe('22.2');
    const cop = qL / w;
    expect(cop.toFixed(2)).toBe('6.54');
    const m = 10 / qL;
    expect(m.toFixed(4)).toBe('0.0689');
    expect((m * w).toFixed(2)).toBe('1.53');
    expect((10 / 6.54).toFixed(2)).toBe('1.53');
    expect((10 + 1.53).toFixed(2)).toBe('11.53');
    expect((H2 - H3).toFixed(1)).toBe('167.3');
    expect((qL + w).toFixed(1)).toBe('167.3');
    const carnot = K(5) / (K(40) - K(5));
    expect(carnot.toFixed(2)).toBe('7.95');
    expect(Math.round(cop / carnot * 100)).toBe(82);
    expect(((H3 - HF5) / (H1 - HF5)).toFixed(2)).toBe('0.25');
    const ex = text(card(L, '풀이 ① — R-134a'));
    for (const s of ['401.5 − 256.4 = 145.1 kJ/kg', '423.7 − 401.5 = 22.2 kJ/kg', 'COP = 145.1 ÷ 22.2 ≈ 6.54', '10 ÷ 145.1 ≈ 0.0689 kg/s', '0.0689 × 22.2 ≈ 1.53 kW', '10 + 1.53 = 11.53 kW', '423.7 − 256.4 = 167.3 kJ/kg ✓', '278.15 ÷ 35 ≈ 7.95', '약 82 %']) expect(ex).toContain(s);
    expect(all).toContain('(256.4 − 206.8) ÷ (401.5 − 206.8) ≈ 0.25');
  });

  it('현장: 응축 50 °C → COP 4.72 · 약 28 % 하락', () => {
    const cop50 = (H1 - H3_50) / (H2_50 - H1);
    expect((H1 - H3_50).toFixed(1)).toBe('129.9');
    expect((H2_50 - H1).toFixed(1)).toBe('27.5');
    expect(cop50.toFixed(2)).toBe('4.72');
    const cop40 = (H1 - H3) / (H2 - H1);
    expect(Math.round((1 - cop50 / cop40) * 100)).toBe(28);
    const f = text(card(L, '고압 트립'));
    expect(f).toContain('1.017 → **1.318 MPa**');
    expect(f).toContain('COP 약 6.54 → **약 4.72** (약 28 % 떨어짐)');
  });

  it('풀이 ②: 5 RT → 19.30 · 4.83 · 24.13 kW · USRT 17.58 · 약 9 % · 약 25 %', () => {
    const QL = 5 * 3.86;
    expect(QL.toFixed(2)).toBe('19.30');
    expect((QL / 4).toFixed(2)).toBe('4.83');
    expect((QL + 4.83).toFixed(2)).toBe('24.13');
    expect((5 * USRT).toFixed(2)).toBe('17.58');
    expect(Math.round((1 - 5 * USRT / QL) * 100)).toBe(9);
    expect(Math.round((24.13 / 19.30 - 1) * 100)).toBe(25);
    const ex = text(card(L, '풀이 ② — 냉동톤'));
    for (const s of ['5 × 3.86 = 19.30 kW', '19.30 ÷ 4 ≈ 4.83 kW', '19.30 + 4.83 = 24.13 kW', '≈ 17.58 kW — 약 9 % 작다']) expect(ex).toContain(s);
  });

  it('과냉 5 K: 152.5 (+7.4) · COP 6.87', () => {
    expect((H1 - H3_SC).toFixed(1)).toBe('152.5');
    expect((H3 - H3_SC).toFixed(1)).toBe('7.4');
    expect(((H1 - H3_SC) / 22.2).toFixed(2)).toBe('6.87');
    const f = text(card(L, '과냉이 주는 덤'));
    expect(f).toContain('401.5 − 249.0 = **152.5 kJ/kg** (+7.4)');
    expect(f).toContain('152.5 ÷ 22.2 ≈ **6.87**');
  });

  it('압축기 효율 0.7: 31.7 · 433.2 · COP 4.58 · 카르노의 58 %', () => {
    expect((22.2 / 0.7).toFixed(1)).toBe('31.7');
    expect((401.5 + 31.7).toFixed(1)).toBe('433.2');
    expect((145.1 / 31.7).toFixed(2)).toBe('4.58');
    expect(Math.round(4.58 / (K(5) / 35) * 100)).toBe(58);
    const f = text(card(L, '실제 사이클'));
    for (const s of ['22.2 ÷ 0.7 ≈ **31.7 kJ/kg**', '401.5 + 31.7 = 433.2', '145.1 ÷ 31.7 ≈ **4.58**', '카르노 7.95 → 이상 증기 압축 6.54(약 82 %) → 압축기 효율 0.7 반영 4.58(카르노의 약 58 %)']) expect(f).toContain(s);
  });

  it('퀴즈 산술(정답·오답 모두)', () => {
    // q3
    expect((10 * 3.86).toFixed(1)).toBe('38.6');
    expect((10 / 3.86).toFixed(2)).toBe('2.59');
    expect((10 * 3.517).toFixed(1)).toBe('35.2');
    expect(correct(quiz(L, 'TH12-q3'))).toBe('약 38.6 kW');
    expect(opt('TH12-q3', 0)).toBe('약 2.59 kW');
    expect(opt('TH12-q3', 1)).toBe('약 35.2 kW');
    // q4
    expect(((395 - 250) / (430 - 395)).toFixed(2)).toBe('4.14');
    expect(((430 - 250) / (430 - 395)).toFixed(2)).toBe('5.14');
    expect(((430 - 395) / (395 - 250)).toFixed(2)).toBe('0.24');
    expect(correct(quiz(L, 'TH12-q4'))).toBe('약 4.14');
    expect(opt('TH12-q4', 0)).toBe('약 0.24');
    expect(opt('TH12-q4', 2)).toBe('약 5.14');
    expect(why('TH12-q4', 1)).toContain('145 ÷ 35 ≈ 4.14');
    // q5
    expect((7 / 145).toFixed(4)).toBe('0.0483');
    expect(Math.round(7 / 145 * 3600)).toBe(174);
    expect((7 / 180).toFixed(4)).toBe('0.0389');
    expect((7 / 35).toFixed(1)).toBe('0.2');
    expect(correct(quiz(L, 'TH12-q5'))).toBe('약 0.0483 kg/s');
    expect(opt('TH12-q5', 0)).toBe('약 0.0389 kg/s');
    expect(opt('TH12-q5', 2)).toBe('약 0.2 kg/s');
    // q6
    expect(why('TH12-q6', 1)).toContain('약 6.54 → 4.72');
  });
});
