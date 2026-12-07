import { describe, expect, it } from 'vitest';
import { combustion } from './calc';

describe('calc — 계산기 묶음', () => {
  it('CH4 10 LPM + CDA 100 LPM (λ=1.05)', () => {
    const r = combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 100, n2Lpm: 0 });
    expect(r.o2Required).toBe(20);
    expect(r.lambda).toBeCloseTo(1.05, 10);
    expect(r.phi).toBeCloseTo(1 / 1.05, 10);
    expect(r.kW).toBeCloseTo(5.97, 2);
    // 습배기 = CO2 10 + H2O 20 + O2 1 + N2 79 = 110, 건배기 90
    expect(r.exhaustLpm).toBeCloseTo(110, 10);
    expect(r.exhaustDryLpm).toBeCloseTo(90, 10);
    expect(r.o2DryPct).toBeCloseTo(100 / 90, 10);
    expect(r.flameC).toBeCloseTo(r.flameK - 273.15, 10);
    expect(r.notes.length).toBeGreaterThan(0);
  });

  it('순산소 + N2 희석 혼합 입력', () => {
    const r = combustion({ fuelLpm: 5, o2Lpm: 12, cdaLpm: 0, n2Lpm: 50 });
    expect(r.lambda).toBeCloseTo(1.2, 10);
    expect(r.exhaustDryLpm).toBeCloseTo(5 + 2 + 50, 10);
    expect(r.o2DryPct).toBeCloseTo((2 / 57) * 100, 10);
  });

  it('연료 0 이면 화염 없음(NaN)·배기 = 투입', () => {
    const r = combustion({ fuelLpm: 0, o2Lpm: 0, cdaLpm: 100, n2Lpm: 0 });
    expect(Number.isNaN(r.flameK)).toBe(true);
    expect(r.kW).toBe(0);
    expect(r.exhaustLpm).toBeCloseTo(100, 10);
    expect(r.o2DryPct).toBeCloseTo(21, 10);
  });

  it('음수 유량은 던진다', () => {
    expect(() => combustion({ fuelLpm: -1, o2Lpm: 0, cdaLpm: 0, n2Lpm: 0 })).toThrow();
  });
});
