// TH09 상변화·증기표 — 포화 압력(IF97 식으로 재계산)·현열/잠열·건도·보간·플래시·끓는점 오름 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { psatIF97, K } from './_th';

const L = load('TH09');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const why = (id: string, i: number) => quiz(L, id).options[i].why;
// IAPWS-IF97 포화 상태량(작성자가 IF97 식 region 1·2로 계산해 반올림한 값) — 엔탈피는 여기서 다시 풀지 않고 표 값으로 산술만 검산
const HF100 = 419.10, HFG100 = 2256.5, HG100 = 2675.6, VF100 = 0.001043, VG100 = 1.6719;
const VF120 = 0.001060, VG120 = 0.8913, HF120 = 503.8, HFG120 = 2202.2;
const HF150 = 632.3;

describe('TH09 숫자 검산', () => {
  it('포화 압력 표가 IF97 식과 맞다(12.35·47.4·101.42·198.7·476.1·1,002.6 kPa, 19.95·3.170·2.339 kPa)', () => {
    expect(psatIF97(K(50)).toFixed(2)).toBe('12.35');
    expect(psatIF97(K(80)).toFixed(1)).toBe('47.4');
    expect(psatIF97(K(100)).toFixed(2)).toBe('101.42');
    expect(psatIF97(K(120)).toFixed(1)).toBe('198.7');
    expect(psatIF97(K(150)).toFixed(1)).toBe('476.1');
    expect(psatIF97(K(180)).toFixed(1)).toBe('1002.6');
    expect(psatIF97(K(60)).toFixed(2)).toBe('19.95');
    expect(psatIF97(K(25)).toFixed(3)).toBe('3.170');
    expect(psatIF97(K(20)).toFixed(3)).toBe('2.339');
    const f = text(card(L, '끓는점은 압력이 정한다'));
    for (const s of ['12.35 kPa ↔ 50 °C', '47.4 kPa ↔ 80 °C', '**101.42 kPa ↔ 100 °C**', '198.7 kPa ↔ 120 °C', '476.1 kPa ↔ 150 °C', '1,002.6 kPa ↔ 180 °C']) expect(f).toContain(s);
    // 1 atm 끓는점 99.97 °C: IF97 에서 101.325 kPa 가 99.97 °C 와 99.98 °C 사이
    expect(psatIF97(K(99.97)) < 101.325 && psatIF97(K(99.98)) > 101.325).toBe(true);
    expect(f).toContain('99.97 °C');
  });

  it('기초: 334.4 kJ · 2,257 kJ · 약 6.7배 · 증기/액 부피비 약 1,600', () => {
    expect((4.18 * 80).toFixed(1)).toBe('334.4');
    expect((2257 / 334.4).toFixed(1)).toBe('6.7');
    expect(all).toContain('4.18 × 80 = **334.4 kJ**');
    expect(all).toContain('**약 6.7배**');
    expect(Math.round(VG100 / VF100 / 100) * 100).toBe(1600);
    expect(all).toContain('약 1,600배');
  });

  it('h = h_f + x h_fg: 100 °C 표 값 합 · x 0.9 → 2,450.0', () => {
    expect((HF100 + HFG100).toFixed(1)).toBe(HG100.toFixed(1));
    expect((HF100 + 0.9 * HFG100).toFixed(1)).toBe('2450.0');
    expect(text(card(L, 'h = h_f + x·h_fg'))).toContain('419.10 + 0.9 × 2,256.5 ≈ **2,450.0 kJ/kg**');
  });

  it('현장: 10 kg/h × 2,357.7 ÷ 3,600 ≈ 6.55 kW', () => {
    expect((10 * 2357.7 / 3600).toFixed(2)).toBe('6.55');
    expect(text(card(L, '현장 — 끓지 않아도'))).toContain('10 × 2,357.7 ÷ 3,600 ≈ **6.55 kW**');
  });

  it('보간: h_fg 45 °C 2,394.0 · 포화 압력 보간 9.87 vs IF97 9.594 (약 3 % 높음)', () => {
    expect((2406.0 + 0.5 * (2382.0 - 2406.0)).toFixed(1)).toBe('2394.0');
    const lin = 7.384 + 0.5 * (12.351 - 7.384);
    expect(lin.toFixed(2)).toBe('9.87');
    expect(psatIF97(K(40)).toFixed(3)).toBe('7.384');
    expect(psatIF97(K(50)).toFixed(3)).toBe('12.351');
    expect(psatIF97(K(45)).toFixed(3)).toBe('9.594');
    expect(Math.round((lin / psatIF97(K(45)) - 1) * 100)).toBe(3);
    const f = text(card(L, '선형 보간'));
    expect(f).toContain('2,406.0 + (5/10) × (2,382.0 − 2,406.0) = **2,394.0 kJ/kg**');
    expect(f).toContain('7.384 + 0.5 × (12.351 − 7.384) ≈ **9.87 kPa**');
    expect(f).toContain('**9.594 kPa**(약 3 % 높게');
  });

  it('풀이 ①: v 0.25 · x 0.280 · 0.559 kg · h 1,119.6 · H 2,239 kJ', () => {
    const v = 0.5 / 2;
    const x = (v - VF120) / (VG120 - VF120);
    expect((v - VF120).toFixed(5)).toBe('0.24894');
    expect((VG120 - VF120).toFixed(5)).toBe('0.89024');
    expect(x.toFixed(3)).toBe('0.280');
    expect((2 * x).toFixed(3)).toBe('0.559');
    expect((2 - 2 * x).toFixed(3)).toBe('1.441');
    expect((x * HFG120).toFixed(1)).toBe('615.8');
    const h = HF120 + x * HFG120;
    expect(h.toFixed(1)).toBe('1119.6');
    expect(Math.round(2 * h)).toBe(2239);
    expect(psatIF97(K(120)).toFixed(1)).toBe('198.7');
    const ex = text(card(L, '풀이 ①'));
    for (const s of ['0.5 ÷ 2 = 0.25 m³/kg', '0.24894 ÷ 0.89024 ≈ 0.280', '0.2796 × 2 ≈ 0.559 kg', '503.8 + 0.2796 × 2,202.2 ≈ 503.8 + 615.8 = 1,119.6 kJ/kg', '2 × 1,119.6 ≈ 2,239 kJ']) expect(ex).toContain(s);
  });

  it('풀이 ②: 150 °C 플래시 213.2 ÷ 2,256.5 ≈ 0.0945 → 9.4 %', () => {
    expect((HF150 - HF100).toFixed(1)).toBe('213.2');
    const x = (HF150 - HF100) / HFG100;
    expect(x.toFixed(4)).toBe('0.0945');
    expect((x * 100).toFixed(1)).toBe('9.4');
    expect(((1 - x) * 100).toFixed(1)).toBe('90.6');
    const ex = text(card(L, '풀이 ②'));
    expect(ex).toContain('(632.3 − 419.10) ÷ 2,256.5 = 213.2 ÷ 2,256.5 ≈ 0.0945');
    expect(ex).toContain('약 90.6 %');
  });

  it('전문: 잠열 2,500.9 → 2,256.5 → 2,014.0, 25 °C 3.170 kPa · NaCl 1 mol/kg ≈ 1.0 K · 약 5.5 wt %', () => {
    expect(all).toContain('0.01 °C 2,500.9 → 100 °C 2,256.5 → 180 °C 2,014.0 kJ/kg');
    expect(all).toContain('25 °C 물은 3.170 kPa에서 끓음');
    expect((0.51 * 1 * 2).toFixed(1)).toBe('1.0');
    expect((58.44 / (1000 + 58.44) * 100).toFixed(1)).toBe('5.5');
    expect(all).toContain('0.51 × 1 × 2 ≈ **1.0 K**');
  });

  it('퀴즈 산술(정답·오답 모두)', () => {
    // q2: 2 × (4.18 × 80 + 2,257)
    expect((2 * (4.18 * 80 + 2257)).toFixed(1)).toBe('5182.8');
    expect(correct(quiz(L, 'TH09-q2'))).toBe('약 5,183 kJ');
    expect(Math.round(2 * 4.18 * 80)).toBe(669);
    expect(opt('TH09-q2', 0)).toBe('약 669 kJ');
    expect(Math.round(4.18 * 80 + 2257)).toBe(2591);
    expect(opt('TH09-q2', 1)).toBe('약 2,591 kJ');
    expect(2 * 2257).toBe(4514);
    expect(opt('TH09-q2', 2)).toBe('약 4,514 kJ');
    expect(why('TH09-q2', 3)).toContain('2 × 2,591.4 = 5,182.8 kJ');
    // q4: x 0.8
    expect((HF100 + 0.8 * HFG100).toFixed(1)).toBe('2224.3');
    expect(correct(quiz(L, 'TH09-q4'))).toBe('약 2,224.3 kJ/kg');
    expect((HF100 + 0.2 * HFG100).toFixed(1)).toBe('870.4');
    expect(opt('TH09-q4', 0)).toBe('약 870.4 kJ/kg');
    expect((0.8 * HG100).toFixed(1)).toBe('2140.5');
    expect(opt('TH09-q4', 1)).toBe('약 2,140.5 kJ/kg');
    // q5: 보간 55 °C h_f
    expect((209.34 + 0.5 * (251.15 - 209.34)).toFixed(1)).toBe('230.2');
    expect(correct(quiz(L, 'TH09-q5'))).toBe('약 230.2 kJ/kg');
    expect((0.5 * (251.15 - 209.34)).toFixed(1)).toBe('20.9');
    expect((209.34 + 251.15).toFixed(1)).toBe('460.5');
    expect(opt('TH09-q5', 0)).toBe('약 20.9 kJ/kg');
    expect(opt('TH09-q5', 2)).toBe('약 460.5 kJ/kg');
    // q6: 120 °C → 100 °C 플래시
    const x = (HF120 - HF100) / HFG100;
    expect((x * 100).toFixed(1)).toBe('3.8');
    expect(x.toFixed(4)).toBe('0.0375');
    expect(correct(quiz(L, 'TH09-q6'))).toBe('약 3.8 %');
    expect(((HF120 - HF100) / HG100 * 100).toFixed(1)).toBe('3.2');
    expect(opt('TH09-q6', 0)).toBe('약 3.2 %');
    expect(why('TH09-q6', 2)).toContain('(503.8 − 419.10) ÷ 2,256.5 ≈ 0.0375');
    // q7: 80 °C 47.4 kPa, 60 °C 19.95 kPa
    expect(correct(quiz(L, 'TH09-q7'))).toContain('포화 압력보다 낮아지나');
    expect(why('TH09-q7', 2)).toContain('80 °C면 47.4 kPa, 60 °C면 19.95 kPa');
  });
});
