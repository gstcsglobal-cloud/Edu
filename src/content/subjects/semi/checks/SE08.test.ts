// SE08 숫자 검산 — 체류 시간(샤를 법칙 온도 보정), O2 vs CDA(이론 공기량), 오답 산수
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE08');

describe('SE08 Burn-Wet 스크러버 해부', () => {
  it('식 카드: 30 L ÷ 30 L/s = 1 s', () => {
    expect(30 / 30).toBe(1);
    const c = card(L, '반응실 체류 시간');
    expect(c.body).toContain('τ = 30 ÷ 30 = **1 s**');
    expect(c.formula).toBe('τ = V ÷ Q(실제 온도·압력)');
  });
  it('풀이 ①: 20 L, 300 SLM, 1,200 °C → 1,618.0 L/min → 26.97 L/s → 0.74 s (보정 없으면 4.0 s)', () => {
    const T = 1200 + 273.15;
    const q = (300 * T) / 273.15;
    expect(T.toFixed(2)).toBe('1473.15');
    expect(q.toFixed(1)).toBe('1618.0');
    expect((q / 60).toFixed(2)).toBe('26.97');
    const tau = 20 / (q / 60);
    expect(tau.toFixed(2)).toBe('0.74');
    expect((20 / (300 / 60)).toFixed(1)).toBe('4.0');
    expect((T / 273.15).toFixed(1)).toBe('5.4');
    const t = text(card(L, '풀이 ①'));
    for (const s of ['1,200 + 273.15 = 1,473.15 K', '300 × 1,473.15 ÷ 273.15 ≈ 1,618.0 L/min', '1,618.0 ÷ 60 ≈ 26.97 L/s', '20 ÷ 26.97 ≈ 0.74 s', '20 ÷ 5 = 4.0 s'])
      expect(t).toContain(s);
    expect(correct(quiz(L, 'SE08-q5'))).toBe('약 0.74 s');
    expect((20 / 300).toFixed(3)).toBe('0.067');
    expect((q / 60 / 20).toFixed(2)).toBe('1.35');
  });
  it('풀이 ②: 메탄 20 SLM → O2 40 · CDA 190.5 · N2 150.5 SLM (9.52 = 2 ÷ 0.21, chem L20)', () => {
    const o2 = 20 * 2, cda = o2 / 0.21, n2 = cda - o2;
    expect(cda.toFixed(1)).toBe('190.5');
    expect(n2.toFixed(1)).toBe('150.5');
    expect((2 / 0.21).toFixed(2)).toBe('9.52');
    expect(JSON.stringify(load('L20'))).toContain('9.52');
    const t = text(card(L, '풀이 ②'));
    for (const s of ['20 × 2 = 40 SLM', '40 ÷ 0.21 ≈ 190.5 SLM', '190.5 − 40 = 150.5 SLM']) expect(t).toContain(s);
    expect(correct(quiz(L, 'SE08-q6'))).toBe('약 190.5 SLM');
    expect((20 / 0.21).toFixed(1)).toBe('95.2');
  });
});
