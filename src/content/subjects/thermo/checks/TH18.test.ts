// TH18 열교환기 — 두 장부·Q = UA·ΔT·LMTD(대향류/병류)·풀이 ① 넓이·풀이 ② 오염 계수·ε–NTU 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('TH18');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const lm = (a: number, b: number) => (a - b) / Math.log(a / b);
const C = (lpm: number) => (lpm / 60) * 4.18; // kW/K

describe('TH18 숫자 검산', () => {
  it('두 장부: 16.72 kW · 세정수 5.0 K · C 2.787 / 3.344 kW/K', () => {
    expect(C(40) * 6).toBeCloseTo(16.72, 9);
    expect(C(48)).toBeCloseTo(3.344, 9);
    expect(C(40).toFixed(3)).toBe('2.787');
    expect((16.72 / C(48)).toFixed(1)).toBe('5.0');
    const t = text(card(L, '두 장부에 똑같이'));
    expect(t).toContain('Q = 40 ÷ 60 × 4.18 × 6 = **16.72 kW**');
    expect(t).toContain('16.72 ÷ (48 ÷ 60 × 4.18) = **5.0 K**');
    expect(t).toContain('냉수 C = 2.787 kW/K, 세정수 C = 3.344 kW/K');
  });

  it('Q = UA·ΔT: 2,000 × 0.5 × 10 = 10,000 W · U 직렬 저항', () => {
    expect(2000 * 0.5 * 10).toBe(10000);
    expect(text(card(L, 'Q = UA·ΔT_m'))).toContain('Q = 2,000 × 0.5 × 10 = **10,000 W**');
  });

  it('LMTD: 대향류 16·12 → 13.90 · 병류 22·6 → 12.31 · 산술 14', () => {
    expect(lm(16, 12).toFixed(2)).toBe('13.90');
    expect(lm(22, 6).toFixed(2)).toBe('12.31');
    expect((16 + 12) / 2).toBe(14);
    expect((22 + 6) / 2).toBe(14);
    // 40→30, 18→24 에서 끝 온도 차 확인
    expect([40 - 24, 30 - 18, 40 - 18, 30 - 24]).toEqual([16, 12, 22, 6]);
    const t = text(card(L, 'LMTD — 왜 산술'));
    expect(t).toContain('(16 − 12) ÷ ln(16 ÷ 12) ≈ **13.90 K**');
    expect(t).toContain('(22 − 6) ÷ ln(22 ÷ 6) ≈ **12.31 K**');
    expect(Math.abs(14 - lm(16, 12)) / lm(16, 12)).toBeLessThan(0.01);
    expect((14 / lm(22, 6) - 1) * 100).toBeCloseTo(13.7, 1); // «약 14 % 틀려요»
    expect(all).toContain('14 vs 12.31로 약 14 % 틀려요');
  });

  it('풀이 ①: LMTD 11.49 · A 0.727 · 병류 10.56 · 1.09배 · UA 1,455', () => {
    expect(Math.log(12 / 11).toFixed(5)).toBe('0.08701');
    const cf = lm(12, 11), pf = lm(17, 6);
    expect(cf.toFixed(2)).toBe('11.49');
    expect(pf.toFixed(2)).toBe('10.56');
    expect((16.72 / C(40)).toFixed(1)).toBe('6.0');
    expect((1 / 0.08701).toFixed(3)).toBe('11.493');
    expect((16720 / (2000 * 11.493)).toFixed(3)).toBe('0.727');
    expect((16720 / (2000 * 11.49)).toFixed(3)).toBe('0.728'); // 반올림한 11.49 로 나누면 0.728 — 본문은 11.493 을 쓴다
    expect((11.49 / 10.56).toFixed(2)).toBe('1.09');
    expect(Math.round(16720 / 11.493)).toBe(1455);
    expect(Math.round(2000 * 0.727)).toBe(1454); // 반올림 사슬 차이 1 — 본문은 Q ÷ LMTD 로 1,455
    const t = text(card(L, '풀이 ① — 세정수 열교환기'));
    for (const s of ['48 ÷ 60 × 4.18 = 3.344 kW/K → Q = 3.344 × (35 − 30) = 16.72 kW', '16.72 ÷ 2.787 ≈ 6.0 K → 출구 24 °C',
      'ΔT₁ = 35 − 24 = 11 K, ΔT₂ = 30 − 18 = 12 K', '(12 − 11) ÷ ln(12 ÷ 11) = 1 ÷ 0.08701 ≈ 11.493 K', '16,720 ÷ (2,000 × 11.493) ≈ 0.727 m²',
      'LMTD = 11 ÷ ln(17 ÷ 6) ≈ 10.56 K', '11.49 ÷ 10.56 ≈ 1.09배']) expect(t).toContain(s);
    expect(all).toContain('16,720 ÷ 11.493 ≈ 1,455 W/K');
  });

  it('풀이 ②: Q 13.376 · 냉수 22.8 °C · LMTD 12.60 · UA 1,062(73 %) · U 1,461 · R_f 1.8×10⁻⁴', () => {
    const Q1 = 3.344 * 4;
    expect(Q1).toBeCloseTo(13.376, 9);
    expect((Q1 / C(40)).toFixed(1)).toBe('4.8');
    expect(Math.log(13 / 12.2).toFixed(5)).toBe('0.06351');
    const l1 = lm(13, 12.2);
    expect(l1.toFixed(2)).toBe('12.60');
    expect(Math.round(13376 / 12.6)).toBe(1062);
    expect(Math.round(13376 / l1)).toBe(1062);
    expect(Math.round((1062 / 1455) * 100)).toBe(73);
    expect(Math.round(1062 / 0.727)).toBe(1461);
    expect((1 / 1461).toFixed(6)).toBe('0.000684');
    const rf = 1 / 1461 - 1 / 2000;
    expect((rf * 1e4).toFixed(1)).toBe('1.8');
    expect(((0.727 / (13376 / l1) - 0.727 / (16720 / lm(12, 11))) * 1e4).toFixed(1)).toBe('1.8');
    expect(Math.round((1 - 13.376 / 16.72) * 100)).toBe(20);
    const t = text(card(L, '풀이 ② — 출구 온도 1 K'));
    for (const s of ['Q = 3.344 × (35 − 31) = 13.376 kW', '13.376 ÷ 2.787 ≈ 4.8 K → 냉수 출구 22.8 °C', 'ΔT₁ = 35 − 22.8 = 12.2 K, ΔT₂ = 31 − 18 = 13 K',
      '(13 − 12.2) ÷ ln(13 ÷ 12.2) = 0.8 ÷ 0.06351 ≈ 12.60 K', 'UA = 13,376 ÷ 12.60 ≈ 1,062 W/K (새것 1,455의 약 73 %)', '1,062 ÷ 0.727 ≈ 1,461 W/(m²·K)',
      '1/1,461 − 1/2,000 ≈ 0.000684 − 0.000500 ≈ 1.8×10⁻⁴ m²·K/W']) expect(t).toContain(s);
  });

  it('ε–NTU: C_r 0.833 · NTU 0.522 · ε 0.353 = 6/17 · PCW 22 °C → 12.79 kW(약 24 % 감소) · C_r 1 포화', () => {
    const Cmin = C(40), Cmax = C(48), Cr = Cmin / Cmax, NTU = (16720 / lm(12, 11)) / 1000 / Cmin;
    expect(Cr.toFixed(3)).toBe('0.833');
    expect(NTU.toFixed(3)).toBe('0.522');
    const e = (1 - Math.exp(-NTU * (1 - Cr))) / (1 - Cr * Math.exp(-NTU * (1 - Cr)));
    expect(e.toFixed(3)).toBe('0.353');
    expect((6 / 17).toFixed(3)).toBe('0.353');
    expect((0.353 * 2.787 * 13).toFixed(2)).toBe('12.79');
    expect(Math.round((1 - 12.79 / 16.72) * 100)).toBe(24);
    for (const [n, v] of [[1, '0.5'], [4, '0.8'], [9, '0.9']] as const) expect((n / (1 + n)).toFixed(1)).toBe(v);
    const t = text(card(L, '열교환기 유효도와 NTU'));
    expect(t).toContain('C_r = 2.787 ÷ 3.344 ≈ 0.833, NTU = 1.455 ÷ 2.787 ≈ 0.522');
    expect(t).toContain('ε = 6 ÷ (35 − 18) = 6 ÷ 17 ≈ 0.353');
    expect(t).toContain('Q = 0.353 × 2.787 × (35 − 22) ≈ **12.79 kW**');
  });

  it('어프로치 2 K · 온도계 ±0.5 K → 50 %', () => {
    expect((0.5 + 0.5) / 2 * 100).toBe(50);
    expect(text(card(L, '측정 불확도'))).toContain('최대 ±1 K — **50 %**');
  });

  it('퀴즈 계산(정답·오답 보기)', () => {
    expect(correct(quiz(L, 'TH18-q2'))).toBe('10 kW');
    expect(2000 * 10).toBe(20000);
    expect(2000 * 0.5).toBe(1000);
    expect(correct(quiz(L, 'TH18-q4'))).toBe('약 13.9 K');
    expect(Math.log(16 / 12).toFixed(4)).toBe('0.2877');
    expect(why('TH18-q4', 0)).toContain('4 ÷ 0.2877 ≈ 13.90 K');
    expect(correct(quiz(L, 'TH18-q5'))).toBe('약 12.79 kW');
    expect((2.787 * 13).toFixed(1)).toBe('36.2');
    expect((0.353 * 3.344 * 13).toFixed(2)).toBe('15.35');
    expect(correct(quiz(L, 'TH18-q6'))).toBe('1.25×10⁻⁴ m²·K/W');
    expect(1 / 1600 - 1 / 2000).toBeCloseTo(0.000125, 12);
    expect(1 / 400).toBe(0.0025);
    expect(why('TH18-q6', 2)).toContain('0.000625 − 0.000500 = 0.000125');
  });
});
