// TH01 계·상태량 — 비체적·밀도·평균 자유 행로 숫자 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from '../../../checks/_lesson';

const L = load('TH01');
const all = L.cards.map(text).join('\n') + JSON.stringify(L.cards.map((c) => c.whys ?? []));
const opt = (id: string, i: number) => quiz(L, id).options[i].text;

describe('TH01 숫자 검산', () => {
  it('풀이 ①: 탱크 잇기 v = 0.5/4 = 0.125 m³/kg, ρ = 8 — 단순 평균 0.15 는 오답', () => {
    const ex = text(card(L, '풀이 ①'));
    expect(0.2 / 1).toBe(0.2);
    expect(0.3 / 3).toBeCloseTo(0.1, 12);
    expect((0.2 + 0.3) / (1 + 3)).toBe(0.125);
    expect(4 / 0.5).toBe(8);
    expect((0.2 + 0.1) / 2).toBeCloseTo(0.15, 12);
    for (const s of ['0.125 m³/kg', '8 kg/m³', '0.15 m³/kg']) expect(ex).toContain(s);
  });

  it('풀이 ②: 공기 20 °C·1 atm ρ = 28.96/24.055 = 1.204 kg/m³, v = 0.831 m³/kg', () => {
    const vm = 8.314462618 * 293.15 / 101.325; // L/mol
    expect(vm.toFixed(3)).toBe('24.055');
    const rho = 28.96 / 24.055;
    expect(shows(text(card(L, '풀이 ②')), rho, 3)).toBe(true);
    expect(shows(text(card(L, '풀이 ②')), 1 / rho, 3)).toBe(true);
    expect((1 / 1.204).toFixed(3)).toBe('0.831');
    expect(all).toContain('0.83 m³/kg');
  });

  it('100 °C 포화 수증기/물 비체적 비 1.672/0.001043 ≈ 1,600배 · 거리 ≈ 세제곱근 ≈ 12배', () => {
    const r = 1.672 / 0.001043;
    expect(r).toBeGreaterThan(1550);
    expect(r).toBeLessThan(1650);
    expect(Math.cbrt(r)).toBeGreaterThan(11.5);
    expect(Math.cbrt(r)).toBeLessThan(12.5);
    expect(12 ** 3).toBe(1728);
    for (const s of ['1.67 m³/kg', '0.001043', '1,600배', '12배', '1,700']) expect(all).toContain(s);
  });

  it('섞기 why: (3×20 + 1×80)/4 = 35 °C, 1 kg씩 → 50 °C', () => {
    expect((3 * 20 + 1 * 80) / 4).toBe(35);
    expect((20 + 80) / 2).toBe(50);
    expect(all).toContain('35 °C');
  });

  it('시상수 5배: e⁻⁵ ≈ 0.0067 (약 0.7 %)', () => {
    expect(Math.exp(-5).toFixed(4)).toBe('0.0067');
    expect(all).toContain('0.0067');
  });

  it('평균 자유 행로 0.07 μm × 101,325 (1 atm → 1 Pa) ≈ 7 mm', () => {
    const mm = 0.07e-6 * 101325 * 1e3;
    expect(mm).toBeGreaterThan(6.5);
    expect(mm).toBeLessThan(7.5);
    expect(all).toContain('0.07 μm');
    expect(all).toContain('7 mm');
  });

  it('q4: v = 0.5/2 = 0.25 · 오답 4 (밀도) · 1.0 (곱함)', () => {
    const q = quiz(L, 'TH01-q4');
    expect(0.5 / 2).toBe(0.25);
    expect(correct(q)).toContain('0.25');
    expect(opt('TH01-q4', 0)).toContain(String(2 / 0.5));
    expect(opt('TH01-q4', 2)).toContain((0.5 * 2).toFixed(1));
  });

  it('q5: (0.1+0.4)/(1+0.5) = 0.333 · 오답 평균 0.45 · 합 0.9 · 밀도 3.0', () => {
    const q = quiz(L, 'TH01-q5');
    expect(((0.1 + 0.4) / 1.5).toFixed(3)).toBe('0.333');
    expect(correct(q)).toContain('0.333');
    expect(((0.1 / 1 + 0.4 / 0.5) / 2).toFixed(2)).toBe('0.45');
    expect(opt('TH01-q5', 0)).toContain('0.45');
    expect((0.1 + 0.8).toFixed(1)).toBe('0.9');
    expect(opt('TH01-q5', 1)).toContain('0.9');
    expect((1.5 / 0.5).toFixed(1)).toBe('3.0');
    expect(opt('TH01-q5', 2)).toContain('3.0');
  });
});
