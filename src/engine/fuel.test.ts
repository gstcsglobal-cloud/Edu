import { describe, expect, it } from 'vitest';
import {
  combustibleFraction, FUEL_MOLAR_MASS, hhvMix, hhvMixMJperM3, HHV_KJ_MOL, lambdaMix, LHV_KJ_MOL, lhvMix, lhvMixMJperM3,
  LNG_EXAMPLES, M_AIR, mixMolarMass, normalizeMix, o2PerMix, productsCompleteMix, productsRichMix, reactantsMix,
  relativeDensity, theoreticalAirMix, wobbeIndex,
} from './fuel';
import { HHV_CH4_KJ_MOL, hhvMJperM3, LHV_CH4_KJ_MOL, lhvMJperM3, DHF } from './heat';
import { AIR_DRY, o2PerFuel, productsComplete, productsRich, theoreticalAir } from './stoich';
import { h } from './thermo';
import { MOLAR_MASS } from './units';

describe('fuel — 혼합 연료 조성·양론', () => {
  it('정규화: % 로 줘도 분율로, 음수·모르는 성분·합 0 은 던진다', () => {
    const m = normalizeMix({ CH4: 90, C2H6: 10 });
    expect(m.CH4).toBeCloseTo(0.9, 15);
    expect(m.C2H6).toBeCloseTo(0.1, 15);
    expect(m.N2).toBe(0);
    expect(() => normalizeMix({ CH4: -1, C2H6: 2 })).toThrow();
    expect(() => normalizeMix({ CH4: 0 })).toThrow();
    expect(() => normalizeMix({ H2: 1 } as never)).toThrow();
    expect(() => normalizeMix({ CH4: NaN })).toThrow();
  });

  it('순수 CH4 혼합 = 기존 CH4 함수(비트 단위)', () => {
    const ch4 = { CH4: 1 };
    expect(o2PerMix(ch4)).toBe(o2PerFuel());
    expect(theoreticalAirMix(ch4)).toBe(theoreticalAir());
    expect(theoreticalAirMix(ch4, AIR_DRY.o2)).toBe(theoreticalAir(AIR_DRY.o2));
    expect(lhvMix(ch4)).toBe(LHV_CH4_KJ_MOL);
    expect(hhvMix(ch4)).toBe(HHV_CH4_KJ_MOL);
    expect(lhvMixMJperM3(ch4)).toBe(lhvMJperM3());
    expect(hhvMixMJperM3(ch4)).toBe(hhvMJperM3());
    expect(mixMolarMass(ch4)).toBe(MOLAR_MASS.CH4);
    const feed = { fuel: 10, o2: 5, cda: 100, n2: 20, air: AIR_DRY };
    expect(productsCompleteMix({ ...feed, mix: ch4 })).toEqual(productsComplete(feed));
    const rich = { fuel: 1, o2: 1.75 };
    expect(productsRichMix({ ...rich, mix: ch4 })).toEqual(productsRich(rich));
  });

  it('C3H8 은 O2 5 mol, 양론 공기 23.8 Nm3/Nm3 (0.21 기준) · C2H6 3.5/16.67 · n-C4H10 6.5/30.95', () => {
    expect(o2PerMix({ C3H8: 1 })).toBe(5);
    expect(theoreticalAirMix({ C3H8: 1 })).toBeCloseTo(23.81, 2);
    expect(o2PerMix({ C2H6: 1 })).toBe(3.5);
    expect(theoreticalAirMix({ C2H6: 1 })).toBeCloseTo(16.667, 3);
    expect(o2PerMix({ C4H10: 1 })).toBe(6.5);
    expect(theoreticalAirMix({ C4H10: 1 })).toBeCloseTo(30.952, 3);
    // 희석분은 O2 를 쓰지 않는다: CH4 50 + N2 50 → 1.0
    expect(o2PerMix({ CH4: 50, N2: 50 })).toBeCloseTo(1, 15);
    expect(combustibleFraction({ CH4: 97, N2: 2, CO2: 1 })).toBeCloseTo(0.97, 12);
  });

  it('LHV: C2H6 ≈ 1428.6 kJ/mol(63.74 MJ/Nm3), C3H8 ≈ 2043.2(91.16), n-C4H10 ≈ 2657.4(118.6)', () => {
    // 0 °C 이상기체 기준. 흔히 보는 «에탄 64 MJ/Nm3» 는 실제기체(ISO 6976, Z≈0.99) 값이라 0.4 % 크다.
    expect(LHV_KJ_MOL.C2H6).toBeCloseTo(1428.66, 2);
    expect(LHV_KJ_MOL.C3H8).toBeCloseTo(2043.17, 2);
    expect(LHV_KJ_MOL.C4H10).toBeCloseTo(2657.40, 2);
    expect(lhvMixMJperM3({ C2H6: 1 })).toBeCloseTo(63.74, 2);
    expect(Math.abs(lhvMixMJperM3({ C2H6: 1 }) / 64.0 - 1)).toBeLessThan(0.005);
    expect(lhvMixMJperM3({ C3H8: 1 })).toBeCloseTo(91.16, 2);
    expect(Math.abs(lhvMixMJperM3({ C3H8: 1 }) - 91)).toBeLessThan(0.5);
  });

  it('HHV = LHV + (y/2)·44.0: C2H6 1560.7, C3H8 2219.2, n-C4H10 2877.4 kJ/mol', () => {
    expect(HHV_KJ_MOL.C2H6).toBeCloseTo(1560.66, 2);
    expect(HHV_KJ_MOL.C3H8).toBeCloseTo(2219.17, 2);
    expect(HHV_KJ_MOL.C4H10).toBeCloseTo(2877.40, 2);
    expect(hhvMixMJperM3({ C3H8: 1 })).toBeCloseTo(99.01, 2);
    // 혼합은 몰분율 가중합
    expect(hhvMix({ CH4: 0.5, C3H8: 0.5 })).toBeCloseTo((HHV_CH4_KJ_MOL + HHV_KJ_MOL.C3H8) / 2, 10);
  });

  it('표값 발열량과 NASA 다항식이 0.1 % 안 — C2H6·C4H10 (C3H8 은 GRI 계수가 0.83 kJ/mol 어긋나 0.05 %)', () => {
    const lhvPoly = (sp: 'C2H6' | 'C3H8' | 'C4H10', c: number, hh: number) =>
      -(c * h('CO2', 298.15) + (hh / 2) * h('H2O', 298.15) - h(sp, 298.15) - (c + hh / 4) * h('O2', 298.15)) / 1000;
    expect(Math.abs(lhvPoly('C2H6', 2, 6) / LHV_KJ_MOL.C2H6 - 1)).toBeLessThan(0.001);
    expect(Math.abs(lhvPoly('C3H8', 3, 8) / LHV_KJ_MOL.C3H8 - 1)).toBeLessThan(0.001);
    expect(Math.abs(lhvPoly('C4H10', 4, 10) / LHV_KJ_MOL.C4H10 - 1)).toBeLessThan(0.001);
    // 생성엔탈피: 다항식 vs 표 — 어긋남을 숨기지 않고 크기를 고정해 둔다.
    expect(Math.abs(h('C2H6', 298.15) / 1000 - DHF.C2H6)).toBeLessThan(0.01);
    expect(Math.abs(h('C4H10', 298.15) / 1000 - DHF.C4H10)).toBeLessThan(0.01);
    expect(h('C3H8', 298.15) / 1000 - DHF.C3H8).toBeCloseTo(0.83, 2);
  });

  it('몰질량·상대밀도: CH4 0.554, C3H8 1.522 (공기 28.9647)', () => {
    expect(M_AIR).toBe(28.9647);
    expect(relativeDensity({ CH4: 1 })).toBeCloseTo(0.5539, 4);
    expect(relativeDensity({ C3H8: 1 })).toBeCloseTo(1.5224, 4);
    expect(mixMolarMass({ CH4: 0.5, N2: 0.5 })).toBeCloseTo((FUEL_MOLAR_MASS.CH4 + FUEL_MOLAR_MASS.N2) / 2, 12);
  });

  it('웨버지수: CH4 = 39.72/√0.5539 ≈ 53.37 MJ/Nm3 (HHV, 0 °C, 이상기체)', () => {
    const w = wobbeIndex({ CH4: 1 });
    expect(w).toBeCloseTo(hhvMJperM3() / Math.sqrt(MOLAR_MASS.CH4 / 28.9647), 12);
    expect(w).toBeCloseTo(53.37, 2);
    expect(Math.abs(w - 53.4)).toBeLessThan(0.1);
    expect(wobbeIndex({ CH4: 1 }, { basis: 'LHV' })).toBeCloseTo(48.10, 2);
  });

  it('완전연소 생성물(혼합) — 원소 수지, 연료 속 N2·CO2 는 그대로 통과', () => {
    const inp = { mix: { CH4: 89, C2H6: 7, C3H8: 2.5, C4H10: 1, N2: 0.3, CO2: 0.2 }, fuel: 10, cda: 150 };
    const r = reactantsMix(inp);
    const p = productsCompleteMix(inp);
    expect(r.C).toBeCloseTo(10 * (0.89 + 0.14 + 0.075 + 0.04), 12);
    expect(p.CO2).toBeCloseTo(r.C + 10 * 0.002, 12);
    expect(p.H2O).toBeCloseTo(r.H / 2, 12);
    expect(p.N2).toBeCloseTo(150 * 0.79 + 10 * 0.003, 10);
    expect(2 * p.O2 + 2 * p.CO2 + p.H2O).toBeCloseTo(2 * r.O2 + 2 * r.CO2, 10);
    expect(lambdaMix(inp)).toBeCloseTo((150 * 0.21) / r.o2Need, 12);
    expect(() => productsCompleteMix({ ...inp, cda: 10 })).toThrow();
  });

  it('농후 근사(혼합): 그을음 경계는 조성마다 — CH4 0.75, C3H8 0.70', () => {
    expect(productsRichMix({ mix: { C3H8: 1 }, fuel: 1, o2: 5 * 0.71 })).not.toBeNull();
    expect(productsRichMix({ mix: { C3H8: 1 }, fuel: 1, o2: 5 * 0.69 })).toBeNull();
    expect(productsRichMix({ mix: { CH4: 1 }, fuel: 1, o2: 2 * 0.74 })).toBeNull();
  });

  it('LNG 예시는 «예시»로 표시되고 정규화된다, 농후할수록 발열량·웨버지수가 크다', () => {
    expect(LNG_EXAMPLES.length).toBeGreaterThanOrEqual(2);
    for (const e of LNG_EXAMPLES) {
      expect(e.label).toContain('예시');
      expect(e.note).toContain('예시');
      const m = normalizeMix(e.mix);
      expect(Object.values(m).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    }
    const lean = LNG_EXAMPLES.find((e) => e.id === 'lean')!;
    const rich = LNG_EXAMPLES.find((e) => e.id === 'rich')!;
    expect(hhvMixMJperM3(rich.mix)).toBeGreaterThan(hhvMixMJperM3(lean.mix));
    expect(wobbeIndex(rich.mix)).toBeGreaterThan(wobbeIndex(lean.mix));
  });
});
