import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA20');

describe('MA20 열과 온도 — 숫자 검산', () => {
  it('K = °C + 273.15: 298.15 · 오답 248.15 · 77 °F · 차이 10 K · 18 °F', () => {
    expect(fx(25 + 273.15, 2)).toBe('298.15'); expect(fx(273.15 - 25, 2)).toBe('248.15'); expect(25 * 1.8 + 32).toBe(77);
    expect(30 - 20).toBe(10); expect(10 * 1.8).toBe(18);
    has('25 °C = **298.15 K**');
    ans('MA20-q1', '298.15 K'); opt('MA20-q1', '248.15 K'); opt('MA20-q1', '77 K'); opt('MA20-q1', '25 K');
    ans('MA20-q2', '10 K'); opt('MA20-q2', '283.15 K'); opt('MA20-q2', '18 K');
  });
  it('kcal: 1 kWh ≈ 860 kcal · 1 kcal/h ≈ 1.163 W · 200 kcal ≈ 837 kJ', () => {
    expect(fx(3600 / 4.1868, 0)).toBe('860'); expect(fx(4186.8 / 3600, 3)).toBe('1.163'); expect(fx(200 * 4.184, 0)).toBe('837');
    has('3,600 ÷ 4.1868 ≈ **860 kcal**'); has('1 kcal/h ≈ 1.163 W(4,186.8 J ÷ 3,600 s)'); inWhy('약 837 kJ이에요(200 × 4.184)');
  });
  it('세정수 1,000 kg·10 °C: 41,800 kJ · 11.6 kWh · 2.32 h · 19.2 min · 오답 4.18 MJ · 418 MJ', () => {
    expect(1000 * 4.18 * 10).toBeCloseTo(41800, 6); expect(fx(41800 / 3600, 1)).toBe('11.6'); expect(fx(11.6 / 5, 2)).toBe('2.32'); expect(fx(0.32 * 60, 1)).toBe('19.2');
    expect(fx(1000 * 4.18, 0)).toBe('4180');
    has('Q = 1,000 × 4.18 × 10 = **41,800 kJ = 41.8 MJ**'); has('41,800 ÷ 3,600 = **11.6 kWh**'); has('11.6 ÷ 5 = **2.32 h**'); inWhy('0.32 h × 60 min/h = 19.2 min');
    ans('MA20-q3', '41.8 MJ'); opt('MA20-q3', '41.8 kJ'); opt('MA20-q3', '4.18 MJ'); opt('MA20-q3', '418 MJ');
    ans('MA20-q4', '욕조');
  });
  it('PCW: 0.3333 kg/s × 4.18 × 5 = 6.97 kW · 오답 418 · 0.116 · 100', () => {
    const q = (20 / 60) * 4.18 * 5;
    expect(fx(20 / 60, 4)).toBe('0.3333'); expect(fx(q, 2)).toBe('6.97'); expect(fx(20 * 4.18 * 5, 0)).toBe('418'); expect(fx(q / 60, 3)).toBe('0.116'); expect(20 * 5).toBe(100);
    has('20 kg ÷ 60 s = 0.3333 kg/s'); has('0.3333 × 4.18 × 5 = **6.97 kW**');
    ans('MA20-q5', '6.97 kW'); opt('MA20-q5', '418 kW'); opt('MA20-q5', '0.116 kW'); opt('MA20-q5', '100 kW');
  });
  it('잠열: 334 + 418 + 2,257 = 3,009 · 75.0 % · 2,257 ÷ 418 > 5 · 오답 2,675', () => {
    expect(1 * 4.18 * 100).toBeCloseTo(418, 9); expect(334 + 418 + 2257).toBe(3009); expect(fx(2257 / 3009, 3)).toBe('0.750'); expect(2257 / 418).toBeGreaterThan(5);
    expect(418 + 2257).toBe(2675);
    has('1 × 4.18 × 100 = 418 kJ'); has('합 = 334 + 418 + 2,257 = 3,009 kJ'); has('2,257 ÷ 3,009 = 0.750 → 75.0 %'); has('**5배가 넘어요**');
    ans('MA20-q6', '3,009 kJ'); opt('MA20-q6', '418 kJ'); opt('MA20-q6', '2,675 kJ'); opt('MA20-q6', '2,257 kJ');
  });
  it('혼합: 26 °C · 쇠+물 24.7 °C · 175 · 4.7 · 오답 110 · 56', () => {
    expect((200 * 30 + 50 * 10) / 250).toBe(26); expect(200 * 30 + 50 * 10).toBe(6500);
    const cs = 5 * 0.45, cw = 20 * 4.18, T = (cs * 200 + cw * 20) / (cs + cw);
    expect(fx(cs, 2)).toBe('2.25'); expect(fx(cw, 1)).toBe('83.6'); expect(fx(cs * 200, 0)).toBe('450'); expect(fx(cw * 20, 0)).toBe('1672'); expect(fx(cs + cw, 2)).toBe('85.85');
    expect(fx(T, 1)).toBe('24.7'); expect(200 - T).toBeGreaterThan(175); expect(fx(T - 20, 1)).toBe('4.7');
    expect((200 + 20) / 2).toBe(110); expect((5 * 200 + 20 * 20) / 25).toBe(56); expect(fx(0.45 / 4.18, 3)).toBe('0.108');
    has('T = (200 × 30 + 50 × 10) ÷ (200 + 50) = 6,500 ÷ 250 = 26 °C'); has('쇠 5 × 0.45 = 2.25 kJ/K, 물 20 × 4.18 = 83.6 kJ/K');
    has('(450 + 1,672) ÷ 85.85 = 24.7 °C'); inWhy('(5 × 200 + 20 × 20) ÷ 25 = 56 °C');
    ans('MA20-q7', '24.7 °C'); opt('MA20-q7', '110 °C'); opt('MA20-q7', '56 °C'); opt('MA20-q7', '20 °C');
  });
  it('열 수지: 5 ÷ (500 × 4.18) = 0.002392 K/s = 8.61 K/h · 6 ÷ 8.61 = 0.70', () => {
    const r = 5 / (500 * 4.18);
    expect(fx(r, 6)).toBe('0.002392'); expect(fx(r * 3600, 2)).toBe('8.61'); expect(fx(6 / 8.61, 2)).toBe('0.70');
    has('5 ÷ (500 × 4.18) = 0.002392 K/s = **8.61 K/h**'); has('6 ÷ 8.61 = 0.70');
    ans('MA20-q8', '복사 열을 잃어 가스보다 낮게'); opt('MA20-q8', '높게 읽으므로');
  });
});
