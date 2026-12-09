// TH17 복사 — 스테판–볼츠만 방출·°C 함정·외벽 덮개·h_r·맨 열전대 오차·평행판과 차폐·빈 변위 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { K } from './_th';

const L = load('TH17');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const S = 5.670e-8;
const net = (e: number, A: number, T1: number, T2: number) => e * S * A * (T1 ** 4 - T2 ** 4);
const hr = (e: number, Ts: number, Tu: number) => e * S * (Ts + Tu) * (Ts ** 2 + Tu ** 2);

describe('TH17 숫자 검산', () => {
  it('흑체 1 m²: 1,000 K 56,700 W · 500 K 3,544 W · 16배 · 300→600 °C 5.39배', () => {
    expect(S * 1000 ** 4).toBeCloseTo(56700, 6);
    expect(Math.round(S * 500 ** 4)).toBe(3544);
    expect((S * 1000 ** 4) / (S * 500 ** 4)).toBeCloseTo(16, 9);
    expect(((K(600) / K(300)) ** 4).toFixed(2)).toBe('5.39');
    const t = text(card(L, '스테판–볼츠만 법칙 —'));
    expect(t).toContain('5.670×10⁻⁸ × 1,000⁴ = **56,700 W**');
    expect(t).toContain('5.670×10⁻⁸ × 500⁴ ≈ **3,544 W**');
    expect(t).toContain('(873.15 ÷ 573.15)⁴ ≈ **5.39배**');
  });

  it('외벽 덮개: 흑체 250.4 W · ε 0.9 → 225 W · ε 0.1 → 25 W · 자연 대류 175 W', () => {
    const bb = net(1, 1, K(60), K(25));
    expect(bb.toFixed(1)).toBe('250.4');
    expect(Math.round(0.9 * bb)).toBe(225);
    expect(Math.round(0.1 * bb)).toBe(25);
    expect(5 * 1 * 35).toBe(175);
    const t = text(card(L, '반응실 외벽 덮개'));
    expect(t).toContain('5.670×10⁻⁸ × (333.15⁴ − 298.15⁴) ≈ 250.4 W');
    expect(t).toContain('ε 0.9): 약 **225 W**');
    expect(t).toContain('ε 0.1): 약 **25 W**');
    expect(t).toContain('5 × 1 × 35 = **175 W**');
  });

  it('h_r: 60 °C 6.44 · 800 °C 86.8 W/(m²·K)', () => {
    expect(hr(0.9, K(60), K(25)).toFixed(2)).toBe('6.44');
    expect(hr(0.9, K(800), K(25)).toFixed(1)).toBe('86.8');
    const t = text(card(L, '복사 열전달 계수와 형상 계수'));
    expect(t).toContain('h_r ≈ **6.44 W/(m²·K)**');
    expect(t).toContain('h_r ≈ **86.8 W/(m²·K)**');
  });

  it('풀이 ①: 맨 열전대 800 °C · 벽 700 °C → 오차 194.8 K · 가스 약 995 °C (h 2배면 약 97 K)', () => {
    const a = K(800) ** 4, b = K(700) ** 4;
    expect((a / 1e12).toFixed(4)).toBe('1.3263');
    expect((b / 1e11).toFixed(3)).toBe('8.968');
    expect(((a - b) / 1e11).toFixed(3)).toBe('4.295');
    const flux = 0.8 * S * (a - b);
    expect(Math.round(flux / 10) * 10).toBe(19480);
    expect((flux / 100).toFixed(1)).toBe('194.8');
    expect(Math.round(800 + flux / 100)).toBe(995);
    expect(Math.round(flux / 200)).toBe(97);
    const t = text(card(L, '풀이 ① — 반응실 열전대'));
    for (const s of ['T_tc = 1,073.15 K, T_w = 973.15 K', '1.3263×10¹² − 8.968×10¹¹ ≈ 4.295×10¹¹ K⁴', '0.8 × 5.670×10⁻⁸ × 4.295×10¹¹ ≈ 19,480 W/m²',
      'T_g − T_tc = 19,480 ÷ 100 ≈ 194.8 K', 'T_g ≈ 800 + 194.8 ≈ 995 °C']) expect(t).toContain(s);
    expect(all).toContain('오차 약 97 K로 절반');
  });

  it('풀이 ②: 평행판 56,241 → ÷1.5 = 37,494 · 차폐 ε 0.1 ÷20.5 = 2,743 · 13.7분의 1 · ε 0.8 판은 절반', () => {
    const bb = S * (1000 ** 4 - 300 ** 4);
    expect(Math.round(bb)).toBe(56241);
    const d0 = 1 / 0.8 + 1 / 0.8 - 1, ds = (1 / 0.8 + 1 / 0.1 - 1) * 2, d8 = (1 / 0.8 + 1 / 0.8 - 1) * 2;
    expect(d0).toBeCloseTo(1.5, 12);
    expect(ds).toBeCloseTo(20.5, 12);
    expect(d8).toBeCloseTo(3.0, 12);
    expect(Math.round(bb / d0)).toBe(37494);
    expect(Math.round(bb / ds)).toBe(2743);
    expect((ds / d0).toFixed(1)).toBe('13.7');
    const t = text(card(L, '풀이 ② — 이중 벽'));
    for (const s of ['5.670×10⁻⁸ × (1.0×10¹² − 8.1×10⁹) ≈ 56,241 W/m²', '1/0.8 + 1/0.8 − 1 = 1.5 → q″ = 56,241 ÷ 1.5 ≈ 37,494 W/m²',
      '(1/0.8 + 1/0.1 − 1) × 2 = 20.5', 'q″ = 56,241 ÷ 20.5 ≈ 2,743 W/m²', '20.5 ÷ 1.5 ≈ 13.7분의 1', '분모 3.0 → 딱 절반']) expect(t).toContain(s);
  });

  it('(800 − 300)⁴ 함정 · 빈 변위 9.7 / 2.9 / 0.50 μm', () => {
    expect(800 ** 4 - 300 ** 4).toBeCloseTo(4.0150e11, -8);
    expect(500 ** 4).toBe(6.25e10);
    expect((800 ** 4 - 300 ** 4) / 500 ** 4).toBeGreaterThan(6);
    expect(all).toContain('800⁴ − 300⁴는 약 4.02×10¹¹');
    expect((2898 / 300).toFixed(1)).toBe('9.7');
    expect((2898 / 1000).toFixed(1)).toBe('2.9');
    expect((2898 / 5800).toFixed(2)).toBe('0.50');
  });

  it('퀴즈 계산(정답·오답 보기)', () => {
    expect(correct(quiz(L, 'TH17-q2'))).toBe('16배');
    expect(correct(quiz(L, 'TH17-q3'))).toBe('약 5.39배');
    expect((K(600) / K(300)).toFixed(4)).toBe('1.5234');
    expect(correct(quiz(L, 'TH17-q4'))).toBe('약 9.11 kW');
    expect(Math.round(net(0.8, 0.5, 800, 300))).toBe(9106);
    expect((0.8 * S * 0.5 * 500 ** 4 / 1000).toFixed(2)).toBe('1.42');
    expect((net(1, 0.5, 800, 300) / 1000).toFixed(2)).toBe('11.38');
    expect((0.8 * S * 0.5 * 800 ** 4 / 1000).toFixed(2)).toBe('9.29');
    expect(why('TH17-q4', 0)).toContain('≈ 9,106 W');
    expect(correct(quiz(L, 'TH17-q6'))).toBe('양면 방사율 0.1인 반짝이는 판');
    expect(((1 / 0.8 + 1 / 0.9 - 1) * 2).toFixed(2)).toBe('2.72');
    expect(why('TH17-q6', 0)).toContain('≈ 2.72');
  });
});
