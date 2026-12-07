// 그림에 박힌 숫자가 맞는지 — 그림 주석에 적은 값과 대조.
import { describe, expect, it } from 'vitest';
import { pressureKPa } from '../components/visuals/GasPiston';
import { rateRatio } from '../components/visuals/Arrhenius';
import { lhvMJperM3, LHV_CH4_KJ_MOL, REF_NORMAL } from '../engine';

describe('visual numbers', () => {
  it('gas piston: 1 mol at 273.15 K and 22.414 L ≈ 101.3 kPa', () => {
    expect(pressureKPa(273.15, REF_NORMAL.vm)).toBeCloseTo(101.325, 1);
  });
  it('arrhenius 300→310 K ratios', () => {
    expect(rateRatio(50, 300, 310)).toBeCloseTo(1.91, 2);
    expect(rateRatio(100, 300, 310)).toBeCloseTo(3.64, 2);
  });
  it('energy diagram ΔH and mol bridge', () => {
    expect(LHV_CH4_KJ_MOL).toBeCloseTo(802.3, 1);
    expect(12.011 + 4 * 1.008).toBeCloseTo(16.04, 2);
    expect(lhvMJperM3()).toBeGreaterThan(35);
  });
  it('heat vs temp', () => {
    expect(1000 / (100 * 4.18)).toBeCloseTo(2.39, 2);
    expect(1000 / (100 * 0.45)).toBeCloseTo(22.2, 1);
  });
});
