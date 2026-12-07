import { describe, expect, it } from 'vitest';
import { firingKW, hhvMJperM3, HHV_CH4_KJ_MOL, lhvMJperM3, LHV_CH4_KJ_MOL } from './heat';
import { h } from './thermo';

describe('heat — 발열량', () => {
  it('LHV 802.3 kJ/mol, HHV 890.3 kJ/mol (NIST/JANAF 생성엔탈피)', () => {
    expect(LHV_CH4_KJ_MOL).toBeCloseTo(802.3, 1);
    expect(HHV_CH4_KJ_MOL).toBeCloseTo(890.3, 1);
  });

  it('LHV ≈ 35.8 MJ/Nm3 (±0.1), HHV ≈ 39.7 MJ/Nm3', () => {
    expect(Math.abs(lhvMJperM3() - 35.8)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(hhvMJperM3() - 39.7)).toBeLessThanOrEqual(0.1);
  });

  it('firingKW(1 LPM CH4) ≈ 0.597 kW', () => {
    expect(firingKW(1)).toBeCloseTo(0.597, 3);
  });

  it('NASA 다항식으로 구한 LHV 도 표값과 0.1 % 안 — 두 데이터 출처가 서로 맞는다', () => {
    const lhvPoly = -(h('CO2', 298.15) + 2 * h('H2O', 298.15) - h('CH4', 298.15) - 2 * h('O2', 298.15)) / 1000;
    expect(Math.abs(lhvPoly / LHV_CH4_KJ_MOL - 1)).toBeLessThan(0.001);
  });
});
