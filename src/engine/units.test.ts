import { describe, expect, it } from 'vitest';
import {
  convertLpm, dryToWet, lpmToMolPerS, mgNm3ToPpm, molarVolume, molPerSToLpm, MOLAR_MASS,
  o2Correct, ppmToMgNm3, REF_20C, REF_25C, REF_NORMAL, wetToDry,
} from './units';

describe('units — 기준상태·환산', () => {
  it('이상기체 몰부피가 표기값과 맞는다(0/20/25 °C)', () => {
    expect(molarVolume(273.15)).toBeCloseTo(22.414, 3);
    expect(molarVolume(293.15)).toBeCloseTo(24.055, 3);
    expect(molarVolume(298.15)).toBeCloseTo(24.465, 3);
    for (const r of [REF_NORMAL, REF_20C, REF_25C]) expect(molarVolume(r.T, r.P)).toBeCloseTo(r.vm, 3);
  });

  it('LPM ↔ mol/s 왕복, 기준상태가 다르면 몰수도 다르다', () => {
    const n = lpmToMolPerS(10);
    expect(n).toBeCloseTo(10 / 60 / 22.414, 12);
    expect(molPerSToLpm(n)).toBeCloseTo(10, 12);
    expect(lpmToMolPerS(10, REF_20C)).toBeLessThan(n);
    expect(convertLpm(10, REF_NORMAL, REF_20C)).toBeCloseTo(10 * 24.055 / 22.414, 10);
  });

  it('CO 100 ppm ≈ 125 mg/Nm3 (0 °C)', () => {
    expect(ppmToMgNm3(100, MOLAR_MASS.CO)).toBeCloseTo(124.97, 1);
    expect(mgNm3ToPpm(ppmToMgNm3(100, MOLAR_MASS.CO), MOLAR_MASS.CO)).toBeCloseTo(100, 10);
  });

  it('습 ↔ 건 왕복', () => {
    const wet = 8.5;
    const dry = wetToDry(wet, 0.18);
    expect(dry).toBeCloseTo(8.5 / 0.82, 12);
    expect(dryToWet(dry, 0.18)).toBeCloseTo(wet, 12);
    expect(() => wetToDry(1, 1)).toThrow();
  });

  it('O2 기준 보정식 C_ref = C·(20.9−O2ref)/(20.9−O2meas)', () => {
    // 측정 O2 10 %, 기준 O2 3 %: 100 × 17.9/10.9
    expect(o2Correct(100, 10, 3)).toBeCloseTo(100 * 17.9 / 10.9, 10);
    // 측정 O2 = 기준 O2 이면 그대로
    expect(o2Correct(57, 6, 6)).toBeCloseTo(57, 12);
    expect(() => o2Correct(10, 20.9, 3)).toThrow();
  });
});

describe('o2Correct — 한국 규제식(21)', () => {
  it('40 ppm @ O2 15 % → 4 % 기준: 21 이면 113.3, 20.9 면 114.6 (L27 예제와 같은 값)', async () => {
    const { o2Correct, O2_AIR_PCT_KR } = await import('./units');
    expect(o2Correct(40, 15, 4, O2_AIR_PCT_KR)).toBeCloseTo(113.33, 2);
    expect(o2Correct(40, 15, 4)).toBeCloseTo(114.58, 2);
  });
});
