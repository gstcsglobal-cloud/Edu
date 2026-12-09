// TH13 칠러·냉각수(PCW)·열 부하 — Q = ṁ c_p ΔT 어림 규칙·연료 열·칠러 응축기·유량 절반·물/공기 체적 열용량·포화 압력 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { psatIF97, K } from './_th';

const L = load('TH13');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const why = (id: string, i: number) => quiz(L, id).options[i].why;
const CP = 4.18; // 물 c_p kJ/(kg·K) — TH04 와 같은 값
const Q = (lpm: number, dT: number) => lpm / 60 * CP * dT; // kW (1 L ≈ 1 kg)

describe('TH13 숫자 검산', () => {
  it('어림 규칙: 1 m³/h × 5 K ≈ 5.8 kW · 20 L/min × 5 K ≈ 6.97 kW · 0.278 kg/s', () => {
    expect((1000 / 3600).toFixed(3)).toBe('0.278');
    expect((1000 / 3600 * CP * 5).toFixed(1)).toBe('5.8');
    expect(Q(20, 5).toFixed(2)).toBe('6.97');
    const f = text(card(L, '열 부하 Q = ṁ c_p ΔT'));
    expect(f).toContain('1,000 ÷ 3,600 × 4.18 × 5 ≈ **5.8 kW**');
    expect(f).toContain('20 ÷ 60 × 4.18 × 5 ≈ **6.97 kW**');
    expect(f).toContain('1 m³/h = 1,000 ÷ 3,600 ≈ 0.278 kg/s');
    expect((1000 / 3600 * CP * 5 / 3.86).toFixed(1)).toBe('1.5');
    expect(all).toContain('5.8 kW ≈ 1.5 RT');
  });

  it('물과 공기: 4,180 vs 1.21 kJ/(m³·K) → 약 3,500배 · 공기 밀도 1.204', () => {
    const rhoAir = 101325 * 0.02896 / (8.314462618 * K(20));
    expect(rhoAir.toFixed(3)).toBe('1.204');
    expect((1.005 * 1.204).toFixed(2)).toBe('1.21');
    expect(Math.round(4180 / (1.005 * 1.204) / 100) * 100).toBe(3500);
    expect(all).toContain('약 1.21 kJ(1.005 × 1.204 kg)이라 **약 3,500배**');
  });

  it('연료 열: 메탄 20 SLM × 35.8 MJ/Nm³ ≈ 11.9 kW · PCW 6.27 kW ≈ 53 %', () => {
    const fuel = 0.020 * 35.8 / 60 * 1000;
    expect(fuel.toFixed(1)).toBe('11.9');
    expect(text(card(L, '열 부하는 어디서'))).toContain('0.020 Nm³/min × 35.8 MJ/Nm³(LHV, chem L19) ÷ 60 ≈ **11.9 kW**');
    expect(Q(30, 3).toFixed(2)).toBe('6.27');
    expect(Math.round(Q(30, 3) / fuel * 100)).toBe(53);
    const e = text(card(L, '냉각수 상실 인터록'));
    expect(e).toContain('30 ÷ 60 × 4.18 × 3 = 6.27 kW, 연료 열의 약 53 %');
  });

  it('현장: 포화 압력 20 °C 2.339 → 30 °C 4.247 kPa (약 1.8배)', () => {
    expect(psatIF97(K(20)).toFixed(3)).toBe('2.339');
    expect(psatIF97(K(30)).toFixed(3)).toBe('4.247');
    expect((4.247 / 2.339).toFixed(1)).toBe('1.8');
    expect(text(card(L, 'PCW 공급 온도가 오르면'))).toContain('20 °C 2.339 kPa → 30 °C 4.247 kPa(약 1.8배');
    expect((1000 * 9.80665 * 1 / 1000).toFixed(1)).toBe('9.8'); // ρgh: 물 1 m ≈ 9.8 kPa
    expect(all).toContain('물 1 m 높이는 약 9.8 kPa');
  });

  it('풀이 ①: 16.72 kW · 4.33 RT · 4.18 kW · 20.90 kW · 1.000 kg/s ≈ 60 L/min · 실수 1,003.2', () => {
    const QL = Q(40, 6);
    expect(QL.toFixed(2)).toBe('16.72');
    expect((QL / 3.86).toFixed(2)).toBe('4.33');
    const W = QL / 4;
    expect(W.toFixed(2)).toBe('4.18');
    const QH = QL + W;
    expect(QH.toFixed(2)).toBe('20.90');
    const m = QH / (CP * 5);
    expect(m.toFixed(3)).toBe('1.000');
    expect(Math.round(m * 60)).toBe(60);
    expect((40 / 60).toFixed(3)).toBe('0.667');
    expect((40 * CP * 6).toFixed(1)).toBe('1003.2');
    const ex = text(card(L, '풀이 ① — 세정수 열 부하'));
    for (const s of ['40 L/min ÷ 60 ≈ 0.667 kg/s', 'Q_L = 40 ÷ 60 × 4.18 × 6 = 16.72 kW (≈ 16.72 ÷ 3.86 ≈ 4.33 RT)',
      'W = Q_L ÷ COP = 16.72 ÷ 4 = 4.18 kW', 'Q_H = Q_L + W = 16.72 + 4.18 = 20.90 kW', 'ṁ = 20.90 ÷ (4.18 × 5) = 1.000 kg/s ≈ 60 L/min']) expect(ex).toContain(s);
    expect(all).toContain('40 × 4.18 × 6 = 1,003.2');
  });

  it('풀이 ②: 2.09 kW/K → 4.78 K·22.8 °C · 1.045 kW/K → 9.57 K·27.6 °C', () => {
    const a = 10 / (0.5 * CP), b = 10 / (0.25 * CP);
    expect((0.5 * CP).toFixed(2)).toBe('2.09');
    expect((0.25 * CP).toFixed(3)).toBe('1.045');
    expect(a.toFixed(2)).toBe('4.78');
    expect(b.toFixed(2)).toBe('9.57');
    expect((18 + a).toFixed(1)).toBe('22.8');
    expect((18 + b).toFixed(1)).toBe('27.6');
    const ex = text(card(L, '풀이 ② — 유량이 반으로'));
    for (const s of ['ṁc_p = 0.5 × 4.18 = 2.09 kW/K', 'ΔT = 10 ÷ 2.09 ≈ 4.78 K → 회수 ≈ 18 + 4.78 ≈ 22.8 °C',
      'ṁc_p = 0.25 × 4.18 = 1.045 kW/K', 'ΔT = 10 ÷ 1.045 ≈ 9.57 K → 회수 ≈ 18 + 9.57 ≈ 27.6 °C']) expect(ex).toContain(s);
  });

  it('퀴즈 계산(정답·오답 보기)', () => {
    expect(correct(quiz(L, 'TH13-q2'))).toBe('약 5.8 kW');
    expect((1000 / 3600 * 5).toFixed(2)).toBe('1.39');
    expect((CP * 5).toFixed(1)).toBe('20.9');
    expect(why('TH13-q2', 1)).toContain('1,000 ÷ 3,600 × 4.18 × 5 ≈ 5.8 kW');
    expect(correct(quiz(L, 'TH13-q4'))).toBe('약 16.7 kW');
    expect(Q(40, 1).toFixed(2)).toBe('2.79');
    expect(why('TH13-q4', 1)).toContain('40 ÷ 60 × 4.18 × 6 = 16.72 kW');
    expect(correct(quiz(L, 'TH13-q5'))).toBe('25 kW');
    expect(20 / 4 + 20).toBe(25);
    expect(20 - 20 / 4).toBe(15);
    expect(20 * 4).toBe(80);
    expect(why('TH13-q5', 2)).toContain('W = 20 ÷ 4 = 5 kW, Q_H = 20 + 5 = 25 kW');
    expect(correct(quiz(L, 'TH13-q3'))).toBe('약 두 배가 된다');
  });
});
