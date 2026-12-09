// TH11 증발 냉각·세정수 열수지 — 잠열 배율·냉각탑 증발률·퀜치 증발량·물수지·단열 포화 온도 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { psatIF97, solve, K, hum } from './_th';

const L = load('TH11');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const HFG40 = 2406.0, HFG70 = 2333.1; // IAPWS-IF97 로 계산한 증발 잠열 kJ/kg
const makeup = (E: number, N: number) => (E * N) / (N - 1);

describe('TH11 숫자 검산', () => {
  it('잠열 배율: 2,406.0 ÷ 4.18 ≈ 576 · 땀 100 g ≈ 240 kJ', () => {
    expect(Math.round(HFG40 / 4.18)).toBe(576);
    expect(0.1 * 2400).toBe(240);
    expect(all).toContain('2,406.0 ÷ 4.18 ≈ **576 kg**');
    expect(all).toContain('땀 100 g이 증발하면 약 240 kJ');
  });

  it('냉각탑: 5 °C → 약 0.87 % · 상온 «약 2,400» 의 오차 2 % 안팎', () => {
    expect((4.18 * 5 / HFG40 * 100).toFixed(2)).toBe('0.87');
    expect(text(card(L, '냉각탑 — 물 1 %'))).toContain('4.18 × 5 ÷ 2,406.0 ≈ 0.0087 → **약 0.87 %**');
    for (const h of [2441.7, 2406.0, 2382.0]) expect(Math.abs(2400 / h - 1)).toBeLessThan(0.02);
  });

  it('증발량 공식: 10 kW ÷ 2,406.0 → 0.00416 kg/s → 15.0 kg/h · 현장 15 kW → 22.5 kg/h', () => {
    expect((10 / HFG40).toFixed(5)).toBe('0.00416');
    expect((10 / HFG40 * 3600).toFixed(1)).toBe('15.0');
    expect(text(card(L, '증발량 = 없앤 열'))).toContain('10 ÷ 2,406.0 ≈ 0.00416 kg/s ≈ **15.0 kg/h**');
    expect(15 / 2400 * 3600).toBe(22.5);
    expect(all).toContain('15 ÷ 2,400 × 3,600 ≈ **22.5 kg/h**');
  });

  it('풀이 ①: 14.67 kW · 188.1 + 2,333.1 = 2,521.2 · 0.00582 kg/s · 20.95 kg/h · 0.35 L/min', () => {
    const Q = 0.020 * 1.005 * (800 - 70);
    expect(Q.toFixed(2)).toBe('14.67');
    expect((4.18 * 45).toFixed(1)).toBe('188.1');
    const per = 4.18 * 45 + HFG70;
    expect(per.toFixed(1)).toBe('2521.2');
    const m = Q / per;
    expect(m.toFixed(5)).toBe('0.00582');
    expect((m * 3600).toFixed(2)).toBe('20.95');
    expect((m * 60).toFixed(2)).toBe('0.35');
    const ex = text(card(L, '풀이 ① — 퀜치'));
    for (const s of ['0.020 × 1.005 × (800 − 70) ≈ 14.67 kW', '4.18 × 45 + 2,333.1 = 188.1 + 2,333.1 = 2,521.2 kJ/kg', '14.67 ÷ 2,521.2 ≈ 0.00582 kg/s', '0.00582 × 3,600 ≈ 20.95 kg/h ≈ 21 L/h (약 0.35 L/min)']) expect(ex).toContain(s);
  });

  it('풀이 ②: N 4, E 21, D 1 → M 28 · B 6 · N 8 이면 24', () => {
    expect(makeup(21, 4)).toBe(28);
    expect(28 / 4 - 1).toBe(6);
    expect(21 + 6 + 1).toBe(28);
    expect(makeup(21, 8)).toBe(24);
    const ex = text(card(L, '풀이 ② — 보충수'));
    for (const s of ['M = 21 × 4/3 = 28 L/h', 'B = 7 − 1 = 6 L/h', '21 + 6 + 1 = 28 ✓']) expect(ex).toContain(s);
    expect(all).toContain('M = 21 × 8/7 = 24 L/h');
  });

  it('열수지: 블로우다운 6 × 4.18 × 15 ÷ 3,600 ≈ 0.10 kW', () => {
    expect((6 * 4.18 * (40 - 25) / 3600).toFixed(2)).toBe('0.10');
    expect(all).toContain('6 × 4.18 × (40 − 25) ÷ 3,600 ≈ **0.10 kW**');
  });

  it('단열 포화 온도(건조 공기 + 25 °C 물): 44.5 · 58.2 · 70.8 · 74.4 °C, 800 °C 에서 x ≈ 0.29 — 교차 확인 0.0058 kg/s', () => {
    // h_g(t) − h_f(25 °C) 를 2,501 + 1.86t − 4.18×25 로 어림(IF97 로 푼 레슨 값과 0.1 °C 안에서 맞아야 한다)
    const ts = (Tin: number) => solve((t) => 1.005 * (Tin - t) - hum(psatIF97(K(t))) * (2501 + 1.86 * t - 4.18 * 25), 20, 99);
    const want: [number, number][] = [[200, 44.5], [400, 58.2], [800, 70.8], [1000, 74.4]];
    for (const [Tin, v] of want) {
      expect(Math.abs(ts(Tin) - v), `${Tin} °C`).toBeLessThan(0.1);
      expect(all).toContain(`약 **${v} °C**`);
    }
    const x800 = hum(psatIF97(K(ts(800))));
    expect(x800.toFixed(2)).toBe('0.29');
    expect((0.29 * 0.020).toFixed(4)).toBe('0.0058');
    expect(all).toContain('0.29 × 0.020 ≈ 0.0058 kg/s');
  });

  it('농축: 20 mg/L × 4 = 80 mg/L', () => {
    expect(20 * 4).toBe(80);
    expect(all).toContain('보충수 칼슘 20 mg/L, N = 4 → 순환수 약 80 mg/L');
  });

  it('퀴즈 산술(정답·오답 모두)', () => {
    // q2
    expect((2 * 2400 / 3600).toFixed(2)).toBe('1.33');
    expect(correct(quiz(L, 'TH11-q2'))).toBe('약 1.33 kW');
    expect(opt('TH11-q2', 0)).toBe('약 4,800 kW');
    expect(2 * 2400 / 60).toBe(80);
    expect(opt('TH11-q2', 2)).toBe('약 80 kW');
    expect(why('TH11-q2', 2)).toContain('4,800 ÷ 60');
    // q4
    expect(makeup(30, 3)).toBe(45);
    expect(45 / 3).toBe(15);
    expect(30 + 30 / 3).toBe(40);
    expect(30 * 3).toBe(90);
    expect(correct(quiz(L, 'TH11-q4'))).toBe('45 L/h');
    expect(opt('TH11-q4', 1)).toBe('40 L/h');
    expect(opt('TH11-q4', 3)).toBe('90 L/h');
    expect(why('TH11-q4', 3)).toContain('블로우다운이 60 L/h');
    expect(90 / (90 - 30)).toBe(1.5);
    // q5
    expect((1000 * 4.18 * 10 / HFG40).toFixed(1)).toBe('17.4');
    expect((1000 * 4.18 * 10 / 2257).toFixed(1)).toBe('18.5');
    expect((1000 * 4.18 / HFG40).toFixed(1)).toBe('1.7');
    expect(correct(quiz(L, 'TH11-q5'))).toBe('약 17.4 kg/h');
    expect(opt('TH11-q5', 1)).toBe('약 18.5 kg/h');
    expect(opt('TH11-q5', 2)).toBe('약 1.7 kg/h');
    // q6: 800 °C 건조 공기의 단열 포화 약 71 °C
    expect(why('TH11-q6', 1)).toContain('약 71 °C');
  });
});
