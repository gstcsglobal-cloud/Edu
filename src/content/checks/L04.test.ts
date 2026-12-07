import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text, shows } from './_lesson';
import { MOLAR_MASS, REF_NORMAL } from '../../engine';

const L = load('L04');
const RHO_L = 422.6, RHO_G = 0.717;

describe('L04 숫자', () => {
  it('액체 메탄 1 m³ → 기체 589.4 m³', () => {
    const t = text(card(L, 'LNG가 기체가 되면'));
    expect(shows(t, RHO_L / RHO_G, 1)).toBe(true);
    expect(Math.round(RHO_L / RHO_G)).toBe(589);
  });

  it('기체 밀도 0.717 은 엔진의 0 °C 몰부피와 맞는다(실제 기체 보정 0.2 % 이내)', () => {
    const ideal = MOLAR_MASS.CH4 / REF_NORMAL.vm; // g/L = kg/m³
    expect(Math.abs(RHO_G / ideal - 1)).toBeLessThan(0.003);
  });

  it('q6 2 m³ → 1,179 m³ (오답값 포함)', () => {
    const q = quiz(L, 'L04-q6');
    expect(correct(q)).toBe(`약 ${Math.round((2 * RHO_L) / RHO_G).toLocaleString('en-US')} m³`);
    expect(q.options[q.answer].why).toContain((2 * RHO_L).toFixed(1));
    const texts = q.options.map((o) => o.text).join('|');
    expect(texts).toContain(`${Math.round(RHO_L / RHO_G / 2)} m³`);
    expect(texts).toContain(`${Math.round(RHO_L / RHO_G)} m³`);
    expect(texts).toContain(`약 ${(2 * RHO_G).toFixed(1)} m³`); // 액체 부피 × 기체 밀도 오답
  });

  it('임계 온도 K → °C', () => {
    const b = card(L, '상태도와 임계점').body;
    const tc: [number, string][] = [[190.56, '−82.6'], [126.19, '−147.0'], [154.58, '−118.6'], [304.13, '31.0'], [369.89, '96.7'], [647.096, '373.9']];
    for (const [k, c] of tc) {
      expect((k - 273.15).toFixed(1).replace('-', '−')).toBe(c);
      expect(b).toContain(`(${c} °C)`);
    }
  });

  it('메탄 증발열 8.19 kJ/mol ≈ 510 kJ/kg', () => {
    expect(Math.round((8.19 / MOLAR_MASS.CH4) * 1000 / 10) * 10).toBe(510);
  });
});
