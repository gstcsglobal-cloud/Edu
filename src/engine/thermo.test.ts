import { describe, expect, it } from 'vitest';
import { cp, cpR, h, hRT, NASA, R, sensibleH, inFitRange, type Species } from './thermo';

const ALL = Object.keys(NASA) as Species[];

describe('thermo — NASA 7계수', () => {
  it('R 은 CODATA 정확값', () => {
    expect(R).toBe(8.314462618);
  });

  it.each(ALL)('%s: 1000 K 에서 두 구간 cp 가 0.5 % 안에서 이어진다', (sp) => {
    const lo = cpR(sp, 999.9999);
    const hi = cpR(sp, 1000);
    expect(Math.abs(hi / lo - 1)).toBeLessThan(0.005);
  });

  it.each(ALL)('%s: 1000 K 에서 엔탈피도 이어진다(0.1 %)', (sp) => {
    const lo = h(sp, 999.9999);
    const hi = h(sp, 1000);
    expect(Math.abs(hi - lo)).toBeLessThan(Math.abs(hi) * 1e-3 + 50);
  });

  it('cp(N2, 298.15) ≈ 29.12 J/mol·K (JANAF 29.124)', () => {
    expect(cp('N2', 298.15)).toBeCloseTo(29.12, 1);
  });

  it('cp(O2, 298.15) ≈ 29.38, cp(CO2) ≈ 37.12, cp(H2O) ≈ 33.59 (JANAF)', () => {
    expect(cp('O2', 298.15)).toBeCloseTo(29.38, 1);
    expect(cp('CO2', 298.15)).toBeCloseTo(37.12, 1);
    expect(cp('H2O', 298.15)).toBeCloseTo(33.59, 1);
  });

  it('h(CO2, 298.15) ≈ −393.5 kJ/mol — 다항식 a6 가 생성엔탈피를 품는다', () => {
    expect(h('CO2', 298.15) / 1000).toBeCloseTo(-393.5, 1);
  });

  it('h(H2O, 298.15) ≈ −241.8, h(CO) ≈ −110.5, h(CH4) ≈ −74.6~−74.9 kJ/mol', () => {
    expect(h('H2O', 298.15) / 1000).toBeCloseTo(-241.8, 1);
    expect(h('CO', 298.15) / 1000).toBeCloseTo(-110.5, 0);
    expect(h('CH4', 298.15) / 1000).toBeGreaterThan(-75.0);
    expect(h('CH4', 298.15) / 1000).toBeLessThan(-74.5);
  });

  it.each(['O2', 'N2', 'H2', 'Ar'] as Species[])('원소 기준 물질 %s 의 h(298.15) ≈ 0', (sp) => {
    expect(Math.abs(h(sp, 298.15))).toBeLessThan(20);
  });

  it('sensibleH(298.15) = 0, N2 현열 1000 K ≈ 21.46 kJ/mol (JANAF)', () => {
    expect(sensibleH('N2', 298.15)).toBe(0);
    expect(sensibleH('N2', 1000) / 1000).toBeCloseTo(21.46, 1);
  });

  it('hRT·R·T = h, cpR·R = cp (정의 일관성)', () => {
    expect(hRT('CO2', 1500) * R * 1500).toBeCloseTo(h('CO2', 1500), 6);
    expect(cpR('H2O', 700) * R).toBeCloseTo(cp('H2O', 700), 10);
  });

  it('맞춤 범위 밖은 외삽으로 표시된다', () => {
    expect(inFitRange('CO2', 3000)).toBe(true);
    expect(inFitRange('CO2', 4000)).toBe(false);
    expect(inFitRange('N2', 5500)).toBe(true);
  });

  it('잘못된 온도는 던진다', () => {
    expect(() => cp('N2', 0)).toThrow();
    expect(() => cp('N2', NaN)).toThrow();
  });
});
