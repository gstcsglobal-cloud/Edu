import { describe, expect, it } from 'vitest';
import { combustion } from './calc';
import { adiabaticFlame } from './flame';
import { o2PerMix } from './fuel';
import { adiabaticFlameMix, combustionMix, flameCurve, FLAME_CURVE_MAX_POINTS } from './mixFlame';
import { AIR_DRY, AIR_SIMPLE } from './stoich';

describe('mixFlame — 혼합 연료 화염', () => {
  it('순수 CH4 혼합 = adiabaticFlame (비트 단위, 희박·농후·순산소·예열·그을음)', () => {
    const cases: [number, number, number, number, number][] = [
      // fuel, o2, cda, n2, tIn
      [1, 0, 2 / 0.21, 0, 298.15],
      [1, 2, 0, 0, 298.15],
      [1, 2, 0, 10, 298.15],
      [1, 0, (2 * 1.3) / 0.21, 0, 600],
      [1, 0, (2 * 0.9) / 0.21, 0, 298.15],
      [1, 0, (2 * 0.6) / 0.21, 0, 298.15],
      [0, 0, 100, 0, 298.15],
    ];
    for (const [fuel, o2, cda, n2, tIn] of cases) {
      const a = adiabaticFlame({ fuel, o2, cda, n2, air: AIR_SIMPLE }, tIn);
      const b = adiabaticFlameMix({ CH4: 1 }, fuel, o2, cda, n2, tIn);
      expect(Object.is(b.T, a.T)).toBe(true);
      expect(b.lambda).toBe(a.lambda);
      expect(b.richApprox).toBe(a.richApprox);
      expect(b.extrapolated).toBe(a.extrapolated);
      expect(b.products).toEqual(a.products);
    }
  });

  it('순수 CH4 혼합 = combustion() (모든 숫자 출력)', () => {
    const inputs = [
      { fuelLpm: 10, o2Lpm: 0, cdaLpm: 100, n2Lpm: 0 },
      { fuelLpm: 5, o2Lpm: 12, cdaLpm: 0, n2Lpm: 50 },
      { fuelLpm: 0, o2Lpm: 0, cdaLpm: 100, n2Lpm: 0 },
      { fuelLpm: 7, o2Lpm: 3, cdaLpm: 60, n2Lpm: 5, tIn: 500, air: AIR_DRY },
    ];
    for (const inp of inputs) {
      const a = combustion(inp);
      const b = combustionMix({ ...inp, mix: { CH4: 1 } });
      for (const k of ['o2Required', 'lambda', 'phi', 'kW', 'exhaustLpm', 'exhaustDryLpm', 'o2DryPct', 'flameK', 'flameC'] as const) {
        expect(Object.is(b[k], a[k]), k).toBe(true);
      }
    }
  });

  it('양론 프로판-공기(해리 무시) ≈ 2,392 K — 완전연소 문헌값 2,390–2,400 K 안 (±10 K)', () => {
    // 교차 확인: 평형(해리 포함) 값은 ≈2,267 K(Turns, An Introduction to Combustion 부록 표) —
    // 메탄(2,326 vs 평형 2,226, +100 K)과 같은 크기만큼 높게 나오는 것이 정상이다.
    const T = adiabaticFlameMix({ C3H8: 1 }, 1, 0, 5 / 0.21, 0).T;
    expect(T).toBeGreaterThan(2385);
    expect(T).toBeLessThan(2400);
    expect(Math.abs(T - 2392)).toBeLessThan(10);
    expect(T - 2267).toBeGreaterThan(80);
    expect(T - 2267).toBeLessThan(160);
  });

  it('무거운 탄화수소일수록 양론 공기 화염온도가 조금 높다(CH4 < C2H6 < C3H8 < C4H10)', () => {
    const T = (sp: 'CH4' | 'C2H6' | 'C3H8' | 'C4H10') => adiabaticFlameMix({ [sp]: 1 }, 1, 0, o2PerMix({ [sp]: 1 }) / 0.21, 0).T;
    expect(T('CH4')).toBeLessThan(T('C2H6'));
    expect(T('C2H6')).toBeLessThan(T('C3H8'));
    expect(T('C3H8')).toBeLessThan(T('C4H10'));
  });

  it('연료 속 N2 희석은 화염온도를 낮추고 배기에 그대로 나온다', () => {
    const base = { fuelLpm: 10, o2Lpm: 0, cdaLpm: 100, n2Lpm: 0 };
    const pure = combustionMix({ ...base, mix: { CH4: 1 } });
    const dil = combustionMix({ ...base, fuelLpm: 10 / 0.9, mix: { CH4: 0.9, N2: 0.1 } });
    expect(dil.lambda).toBeCloseTo(pure.lambda, 12);
    expect(dil.kW).toBeCloseTo(pure.kW, 12);
    expect(dil.flameK).toBeLessThan(pure.flameK);
    expect(dil.exhaustLpm - pure.exhaustLpm).toBeCloseTo(10 / 0.9 * 0.1, 10);
  });

  it('flameCurve: N2 를 늘리면 화염온도 단조 감소, λ·화력 일정, 배기 증가', () => {
    const pts = flameCurve({ base: { fuelLpm: 10, o2Lpm: 0, cdaLpm: 100, n2Lpm: 0 }, vary: 'n2Lpm', from: 0, to: 200, steps: 50 });
    expect(pts).toHaveLength(50);
    expect(pts[0].x).toBe(0);
    expect(pts[49].x).toBe(200);
    for (let i = 1; i < pts.length; i++) {
      expect(pts[i].flameK).toBeLessThan(pts[i - 1].flameK);
      expect(pts[i].exhaustLpm).toBeGreaterThan(pts[i - 1].exhaustLpm);
      expect(pts[i].lambda).toBe(pts[0].lambda);
      expect(pts[i].kW).toBe(pts[0].kW);
    }
    expect(pts[0].flameK).toBe(combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 100, n2Lpm: 0 }).flameK);
  });

  it('flameCurve: 200 점이 50 ms 안, 입력을 바꾸지 않는다, 점 개수 범위 밖은 던진다', () => {
    const base = { fuelLpm: 10, o2Lpm: 0, cdaLpm: 100, n2Lpm: 0 };
    const copy = { ...base };
    flameCurve({ base, vary: 'cdaLpm', from: 80, to: 300, steps: 20 }); // 데우기(JIT)
    const t0 = performance.now();
    const pts = flameCurve({ base, vary: 'cdaLpm', from: 80, to: 300, steps: FLAME_CURVE_MAX_POINTS, mix: { CH4: 89, C2H6: 7, C3H8: 2.5, C4H10: 1, N2: 0.5 } });
    expect(performance.now() - t0).toBeLessThan(50);
    expect(pts).toHaveLength(200);
    expect(base).toEqual(copy);
    expect(() => flameCurve({ base, vary: 'n2Lpm', from: 0, to: 1, steps: 201 })).toThrow();
    expect(() => flameCurve({ base, vary: 'n2Lpm', from: 0, to: 1, steps: 1 })).toThrow();
    expect(() => flameCurve({ base, vary: 'n2Lpm', from: 0, to: 1, steps: 2.5 })).toThrow();
  });

  it('flameCurve: 연료를 늘려 농후 그을음 영역에 들어가면 NaN 으로 «모른다»', () => {
    const pts = flameCurve({ base: { fuelLpm: 1, o2Lpm: 0, cdaLpm: 100, n2Lpm: 0 }, vary: 'fuelLpm', from: 1, to: 20, steps: 40 });
    expect(pts.some((p) => Number.isNaN(p.flameK))).toBe(true);
    expect(Number.isFinite(pts[0].flameK)).toBe(true);
  });
});
