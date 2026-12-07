import { describe, expect, it } from 'vitest';
import { AIR_DRY, AIR_SIMPLE, lambda, o2PerFuel, phi, productsComplete, productsRich, reactants, theoreticalAir } from './stoich';

describe('stoich — 양론', () => {
  it('CH4 1 mol 당 O2 2 mol', () => {
    expect(o2PerFuel()).toBe(2);
  });

  it('양론 공기량 ≈ 9.52 Nm3/Nm3 (O2 0.21 기준), 건조공기 0.2095 는 9.547', () => {
    expect(theoreticalAir()).toBeCloseTo(9.524, 3);
    expect(theoreticalAir(AIR_DRY.o2)).toBeCloseTo(9.547, 3);
  });

  it('공기 조성은 합이 1', () => {
    for (const a of [AIR_SIMPLE, AIR_DRY]) expect(a.o2 + a.n2 + a.ar + a.co2).toBeCloseTo(1, 12);
  });

  it('λ·φ: 양론에서 1, 연료 없으면 λ=∞', () => {
    expect(lambda(10, 20)).toBe(1);
    expect(lambda(10, 30)).toBeCloseTo(1.5, 12);
    expect(phi(1.25)).toBeCloseTo(0.8, 12);
    expect(lambda(0, 5)).toBe(Infinity);
  });

  it('완전연소 생성물 — 원소 수지(C·H·O·N·Ar)가 맞는다', () => {
    const inp = { fuel: 10, o2: 5, cda: 100, n2: 20, air: AIR_DRY };
    const r = reactants(inp);
    const p = productsComplete(inp);
    expect(p.CO2).toBeCloseTo(r.CH4 + r.CO2, 12);
    expect(p.H2O).toBeCloseTo(2 * r.CH4, 12);
    expect(2 * p.CO2 + p.H2O + 2 * p.O2).toBeCloseTo(2 * r.O2 + 2 * r.CO2, 10);
    expect(p.N2).toBeCloseTo(20 + 78.08, 10);
    expect(p.Ar).toBeCloseTo(0.93, 10);
  });

  it('완전연소는 O2 부족이면 던진다(조용히 0 으로 깎지 않는다)', () => {
    expect(() => productsComplete({ fuel: 10, o2: 19 })).toThrow();
  });

  it('농후 근사 — O 원소 수지 보존, λ=1 에서 완전연소와 같다, λ<0.75 는 모른다(null)', () => {
    const p = productsRich({ fuel: 1, o2: 1.75 })!; // λ = 0.875
    expect(p.H2O).toBe(2);
    expect(p.CO + p.CO2).toBeCloseTo(1, 12);
    expect(2 * p.CO2 + p.CO + p.H2O + 2 * p.O2).toBeCloseTo(3.5, 12);
    expect(p.CO).toBeCloseTo(0.5, 12);
    const s = productsRich({ fuel: 1, o2: 2 })!;
    expect(s.CO).toBeCloseTo(0, 12);
    expect(s.CO2).toBeCloseTo(1, 12);
    expect(productsRich({ fuel: 1, o2: 1.4 })).toBeNull();
  });
});
