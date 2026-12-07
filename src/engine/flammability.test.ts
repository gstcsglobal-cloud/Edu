import { describe, expect, it } from 'vitest';
import { FLAMMABILITY, FLAMMABILITY_IEC, FLAMMABILITY_SOURCE, lflMix, LOC, percentLEL, uflMix } from './flammability';

describe('flammability — 연소 한계', () => {
  it('표값(Zabetakis/NFPA)과 IEC 대조값', () => {
    expect(FLAMMABILITY.CH4).toEqual({ lfl: 5.0, ufl: 15.0 });
    expect(FLAMMABILITY.C2H6).toEqual({ lfl: 3.0, ufl: 12.4 });
    expect(FLAMMABILITY.C3H8).toEqual({ lfl: 2.1, ufl: 9.5 });
    expect(FLAMMABILITY.C4H10).toEqual({ lfl: 1.8, ufl: 8.4 });
    expect(FLAMMABILITY_IEC.CH4).toEqual({ lfl: 4.4, ufl: 17.0 });
    expect(FLAMMABILITY_SOURCE).toContain('Bulletin 627');
  });

  it('르샤틀리에: CH4/C3H8 50/50 → 1/(0.5/5 + 0.5/2.1) ≈ 2.958 vol%', () => {
    expect(lflMix({ CH4: 0.5, C3H8: 0.5 })).toBeCloseTo(1 / (0.5 / 5 + 0.5 / 2.1), 12);
    expect(lflMix({ CH4: 0.5, C3H8: 0.5 })).toBeCloseTo(2.958, 3);
    expect(uflMix({ CH4: 0.5, C3H8: 0.5 })).toBeCloseTo(1 / (0.5 / 15 + 0.5 / 9.5), 12);
    // 순수 성분은 표값 그대로
    expect(lflMix({ CH4: 1 })).toBe(5);
    expect(lflMix({ C3H8: 1 }, { table: FLAMMABILITY_IEC })).toBeCloseTo(1.7, 12);
  });

  it('희석분 N2·CO2: «fuel» 기준은 가연분만 재정규화, «asSupplied» 는 ÷ 가연분율', () => {
    expect(lflMix({ CH4: 90, N2: 10 })).toBeCloseTo(5, 12);
    expect(lflMix({ CH4: 90, N2: 10 }, { basis: 'asSupplied' })).toBeCloseTo(5 / 0.9, 12);
    expect(Number.isNaN(lflMix({ N2: 1 }))).toBe(true);
  });

  it('LOC (N2 희석): CH4 12, C2H6 11, C3H8 11.5 vol% O2', () => {
    expect(LOC.CH4.n2).toBe(12);
    expect(LOC.C2H6.n2).toBe(11);
    expect(LOC.C3H8.n2).toBe(11.5);
    expect(LOC.CH4.co2).toBeGreaterThan(LOC.CH4.n2); // CO2 가 열용량이 커서 더 높은 O2 에서도 막는다
  });

  it('percentLEL: CH4 0.5 vol% = 10 %LEL, 5000 ppm 도 같다, IEC 4.4 기준이면 11.36', () => {
    expect(percentLEL(0.5, 5)).toBeCloseTo(10, 12);
    expect(percentLEL(5000, 5, 'ppm')).toBeCloseTo(10, 12);
    expect(percentLEL(5000, 4.4, 'ppm')).toBeCloseTo(11.36, 2);
    expect(() => percentLEL(-1, 5)).toThrow();
    expect(() => percentLEL(1, 0)).toThrow();
  });
});
