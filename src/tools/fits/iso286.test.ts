// 표 값 대조: ① 레슨(MD23·DR04)이 인용한 숫자는 «정확히» ② 나머지 칸은 ISO 286-1 식과 견줘 오타를 잡는다.
import { describe, it, expect } from 'vitest';
import {
  computeFit, holeZone, shaftZone, itValue, stackUp, IT_TABLE, SHAFT_FD_MAIN, SHAFT_FD_SUB, MAIN_UPPER, SUB_UPPER,
  type FitResult, type HoleClass, type ShaftClass,
} from './iso286';

const fit = (size: number, h: HoleClass, s: ShaftClass) => {
  const r = computeFit(size, h, s);
  if (!r.ok) throw new Error(r.error);
  return r as FitResult;
};

describe('MD23·DR04 가 인용한 표 값', () => {
  it('IT 등급', () => {
    expect([itValue(6, 25), itValue(7, 25), itValue(8, 25)]).toEqual([13, 21, 33]); // 18~30
    expect([itValue(6, 40), itValue(7, 40)]).toEqual([16, 25]);                     // 30~50
    expect(itValue(7, 90)).toBe(35);                                                // 80~120
    expect(itValue(7, 62)).toBe(30);                                                // DR04 φ62 H7
  });
  it('기초 편차 30~50: g −9 · k +2 · p +26', () => {
    expect(shaftZone('g6', 40)!.upper).toBe(-9);
    expect(shaftZone('k6', 40)!.lower).toBe(2);
    expect(shaftZone('p6', 40)!.lower).toBe(26);
  });
  it('φ40 H7/k6 — 최대 틈새 0.023 · 최대 죔새 0.018 (중간)', () => {
    const r = fit(40, 'H7', 'k6');
    expect([r.hole.min, r.hole.max]).toEqual([40, 40.025]);
    expect([r.shaft.min, r.shaft.max]).toEqual([40.002, 40.018]);
    expect(r.maxClearance).toBe(23);
    expect(r.minClearance).toBe(-18);
    expect(r.type).toBe('transition');
  });
  it('φ40 H7/g6 — 틈새 0.009 ~ 0.050 (헐거움)', () => {
    const r = fit(40, 'H7', 'g6');
    expect([r.shaft.min, r.shaft.max]).toEqual([39.975, 39.991]);
    expect([r.minClearance, r.maxClearance]).toEqual([9, 50]);
    expect(r.type).toBe('clearance');
  });
  it('φ40 H7/p6 — 죔새 0.001 ~ 0.042 (억지)', () => {
    const r = fit(40, 'H7', 'p6');
    expect([r.shaft.min, r.shaft.max]).toEqual([40.026, 40.042]);
    expect([-r.maxClearance, -r.minClearance]).toEqual([1, 42]);
    expect(r.type).toBe('interference');
  });
  it('DR04 φ25: H7 25.000~25.021 · g6 24.980~24.993 · k6 25.002~25.015 · p6 25.022~25.035 · H7/g6 0.041/0.007', () => {
    expect([holeZone('H7', 25)!.min, holeZone('H7', 25)!.max]).toEqual([25, 25.021]);
    expect([shaftZone('g6', 25)!.min, shaftZone('g6', 25)!.max]).toEqual([24.98, 24.993]);
    expect([shaftZone('k6', 25)!.min, shaftZone('k6', 25)!.max]).toEqual([25.002, 25.015]);
    expect([shaftZone('p6', 25)!.min, shaftZone('p6', 25)!.max]).toEqual([25.022, 25.035]);
    const r = fit(25, 'H7', 'g6');
    expect([r.maxClearance, r.minClearance]).toEqual([41, 7]);
    expect(fit(25, 'H7', 'k6').type).toBe('transition');
    expect(fit(25, 'H7', 'p6').type).toBe('interference');
  });
  it('MD23 풀이 ② 하우징 φ90 H7 = 0 / +35', () => {
    expect([holeZone('H7', 90)!.lower, holeZone('H7', 90)!.upper]).toEqual([0, 35]);
  });
  it('H7/h6 는 최소 틈새 0 → 헐거운 쪽(ISO 정의: 틈새 0 포함)', () => {
    const r = fit(40, 'H7', 'h6');
    expect(r.minClearance).toBe(0);
    expect(r.type).toBe('clearance');
  });
});

describe('잘 알려진 표 값(ISO 286-2) 몇 칸', () => {
  it('축', () => {
    const z = (c: ShaftClass, d: number) => [shaftZone(c, d)!.upper, shaftZone(c, d)!.lower];
    expect(z('f7', 25)).toEqual([-20, -41]);
    expect(z('e8', 25)).toEqual([-40, -73]);
    expect(z('e9', 40)).toEqual([-50, -112]);
    expect(z('m6', 25)).toEqual([21, 8]);
    expect(z('n6', 25)).toEqual([28, 15]);
    expect(z('s6', 50)).toEqual([59, 43]);
    expect(z('r6', 100)).toEqual([73, 51]);
    expect(z('s6', 100)).toEqual([93, 71]);
    expect(z('s6', 200)).toEqual([151, 122]);
    expect(z('k6', 3)).toEqual([6, 0]);
    expect(z('js6', 25)).toEqual([6.5, -6.5]);
    expect(z('js7', 25)).toEqual([10, -10]); // IT7 21 홀수 → ±10
    expect(z('js7', 40)).toEqual([12, -12]); // IT7 25 → ±12
    expect(z('h9', 500)).toEqual([0, -155]);
  });
  it('G7 구멍 φ40 = +9 / +34', () => {
    const g = holeZone('G7', 40)!;
    expect([g.lower, g.upper]).toEqual([9, 34]);
  });
  it('구간 경계: 30 은 18~30, 30.01 은 30~50', () => {
    expect(itValue(7, 30)).toBe(21);
    expect(itValue(7, 30.01)).toBe(25);
    expect(shaftZone('s6', 65)!.lower).toBe(53);
    expect(shaftZone('s6', 65.5)!.lower).toBe(59);
  });
  it('범위 밖', () => {
    expect(computeFit(0, 'H7', 'g6').ok).toBe(false);
    expect(computeFit(501, 'H7', 'g6').ok).toBe(false);
    expect(computeFit(500, 'H7', 'g6').ok).toBe(true);
  });
});

// K·M·N·P 구멍 — ISO 286-1 특별 규칙(ES = −ei + Δ). 기대값은 ISO 286-2 표 값(작성자가 확실히 아는 칸만).
describe('K · M · N · P 구멍 (ISO 286-2 표 값)', () => {
  const hz = (c: HoleClass, d: number) => { const z = holeZone(c, d)!; return [z.upper, z.lower]; };
  it('φ25 (18~30): K7 +6/−15 · M7 0/−21 · N7 −7/−28 · P7 −14/−35 · K8 +10/−23 · P6 −18/−31', () => {
    expect(hz('K7', 25)).toEqual([6, -15]);
    expect(hz('M7', 25)).toEqual([0, -21]);
    expect(hz('N7', 25)).toEqual([-7, -28]);
    expect(hz('P7', 25)).toEqual([-14, -35]);
    expect(hz('K8', 25)).toEqual([10, -23]);
    expect(hz('P6', 25)).toEqual([-18, -31]);
  });
  it('φ40 (30~50): K6 +3/−13 · K7 +7/−18 · K8 +12/−27 · M6 −4/−20 · M7 0/−25 · N6 −12/−28 · N7 −8/−33 · N8 −3/−42 · P6 −21/−37 · P7 −17/−42', () => {
    expect(hz('K6', 40)).toEqual([3, -13]);
    expect(hz('K7', 40)).toEqual([7, -18]);
    expect(hz('K8', 40)).toEqual([12, -27]);
    expect(hz('M6', 40)).toEqual([-4, -20]);
    expect(hz('M7', 40)).toEqual([0, -25]);
    expect(hz('N6', 40)).toEqual([-12, -28]);
    expect(hz('N7', 40)).toEqual([-8, -33]);
    expect(hz('N8', 40)).toEqual([-3, -42]);
    expect(hz('P6', 40)).toEqual([-21, -37]);
    expect(hz('P7', 40)).toEqual([-17, -42]);
  });
  it('φ90 (80~120): K7 +10/−25 · M7 0/−35 · N7 −10/−45 · P7 −24/−59', () => {
    expect(hz('K7', 90)).toEqual([10, -25]);
    expect(hz('M7', 90)).toEqual([0, -35]);
    expect(hz('N7', 90)).toEqual([-10, -45]);
    expect(hz('P7', 90)).toEqual([-24, -59]);
  });
  it('3 mm 이하는 Δ = 0: K7 0/−10 · M7 −2/−12 · N7 −4/−14 · P7 −6/−16', () => {
    expect(hz('K7', 3)).toEqual([0, -10]);
    expect(hz('M7', 3)).toEqual([-2, -12]);
    expect(hz('N7', 3)).toEqual([-4, -14]);
    expect(hz('P7', 3)).toEqual([-6, -16]);
  });
  it('M7 은 3 mm 초과 모든 구간에서 ES = 0 (m = IT7 − IT6 이라 Δ 와 지워진다)', () => {
    for (const d of [5, 8, 15, 25, 40, 60, 100, 150, 200, 300, 350, 450]) expect(holeZone('M7', d)!.upper).toBe(0);
  });
  it('M6 250~315 특례 ES = −9 (식 −11), 바로 옆 구간은 식대로', () => {
    expect(hz('M6', 300)).toEqual([-9, -41]);
    expect(holeZone('M6', 200)!.upper).toBe(-17 + 9);
  });
  it('짝: φ40 P7/h6 억지(죔새 1~42) · N7/h6 중간 · K7/h6 중간', () => {
    const p = fit(40, 'P7', 'h6');
    expect(p.type).toBe('interference');
    expect([-p.maxClearance, -p.minClearance]).toEqual([1, 42]);
    expect(fit(40, 'N7', 'h6').type).toBe('transition');
    const k = fit(40, 'K7', 'h6');
    expect([k.maxClearance, k.minClearance]).toEqual([23, -18]);
    expect(k.type).toBe('transition');
  });
  it('Δ 규칙의 뜻: K7/h6 과 H7/k6 의 틈새·죔새가 같다(φ25·φ40·φ90)', () => {
    for (const d of [25, 40, 90]) {
      const a = fit(d, 'K7', 'h6'), b = fit(d, 'H7', 'k6');
      expect([a.maxClearance, a.minClearance]).toEqual([b.maxClearance, b.minClearance]);
      const c = fit(d, 'N7', 'h6'), e = fit(d, 'H7', 'n6');
      expect([c.maxClearance, c.minClearance]).toEqual([e.maxClearance, e.minClearance]);
    }
  });
});

// ISO 286-1 의 식으로 표를 다시 만들어 «근처»인지 — 표를 옮겨 적다 생긴 오타를 잡는다(반올림 규칙 때문에 ±1~2 µm 는 정상).
describe('표 ↔ ISO 286-1 식 (오타 검사)', () => {
  const geo = (lo: number, hi: number) => Math.sqrt((lo === 0 ? 1 : lo) * hi);
  const i = (D: number) => 0.45 * Math.cbrt(D) + 0.001 * D;
  const near = (t: number, f: number) => Math.abs(t - f) <= Math.max(1.6, 0.04 * Math.abs(f));
  const mainD = MAIN_UPPER.map((hi, k) => geo(k === 0 ? 0 : MAIN_UPPER[k - 1], hi));
  const subD = SUB_UPPER.map((hi, k) => geo(k === 0 ? 0 : SUB_UPPER[k - 1], hi));
  const mult = { 5: 7, 6: 10, 7: 16, 8: 25, 9: 40 } as const;

  it('IT5~IT9 = k × i', () => {
    // 3 mm 이하 첫 구간은 표가 식에서 크게 벗어나도록 따로 정해져 있다(IT9 25 vs 식 21.6 등) — 그 칸은 위 «알려진 값»으로만 본다.
    for (const g of [5, 6, 7, 8, 9] as const) mainD.forEach((D, k) => {
      if (k > 0) expect(near(IT_TABLE[g][k], mult[g] * i(D)), `IT${g} 구간 ${k}`).toBe(true);
    });
  });
  it('e · f · g · k · n', () => {
    mainD.forEach((D, k) => {
      expect(near(-SHAFT_FD_MAIN.e[k], 11 * D ** 0.41), `e ${k}`).toBe(true);
      expect(near(-SHAFT_FD_MAIN.f[k], 5.5 * D ** 0.41), `f ${k}`).toBe(true);
      expect(near(-SHAFT_FD_MAIN.g[k], 2.5 * D ** 0.34), `g ${k}`).toBe(true);
      if (k > 0) expect(near(SHAFT_FD_MAIN.k[k], 0.6 * Math.cbrt(D)), `k ${k}`).toBe(true);
      if (k > 0) expect(near(SHAFT_FD_MAIN.n[k], 5 * D ** 0.34), `n ${k}`).toBe(true);
    });
  });
  it('m = IT7 − IT6 · p = IT7 + 0~5 (3 mm 초과)', () => {
    for (let k = 1; k < MAIN_UPPER.length; k++) {
      expect(SHAFT_FD_MAIN.m[k]).toBe(IT_TABLE[7][k] - IT_TABLE[6][k]);
      const d = SHAFT_FD_MAIN.p[k] - IT_TABLE[7][k];
      expect(d).toBeGreaterThanOrEqual(0);
      expect(d).toBeLessThanOrEqual(5);
    }
  });
  it('s: 50 이하 IT8 + 1~4, 50 초과 IT7 + 0.4D · r = √(p × s)', () => {
    const mainIdx = (hi: number) => MAIN_UPPER.findIndex((u) => hi <= u);
    SUB_UPPER.forEach((hi, k) => {
      const mi = mainIdx(hi);
      const s = SHAFT_FD_SUB.s[k];
      if (hi <= 50) {
        if (k > 0) { expect(s - IT_TABLE[8][mi]).toBeGreaterThanOrEqual(1); expect(s - IT_TABLE[8][mi]).toBeLessThanOrEqual(4); }
      } else {
        expect(near(s, IT_TABLE[7][mi] + 0.4 * subD[k]), `s ${hi}`).toBe(true);
      }
      expect(near(SHAFT_FD_SUB.r[k], Math.sqrt(SHAFT_FD_MAIN.p[mi] * s)), `r ${hi}`).toBe(true);
    });
  });
});

describe('공차 누적 (MD23)', () => {
  it('와셔 5 ± 0.1 세 장 → 15 mm, 최악 ± 0.3', () => {
    const r = stackUp([{ nominal: 5, tol: 0.1 }, { nominal: 5, tol: 0.1 }, { nominal: 5, tol: 0.1 }]);
    expect(r.nominal).toBeCloseTo(15, 9);
    expect(r.worst).toBeCloseTo(0.3, 9);
  });
  it('4 × ± 0.05 → 최악 ± 0.20 · RSS ± 0.10', () => {
    const r = stackUp(Array.from({ length: 4 }, () => ({ nominal: 10, tol: 0.05 })));
    expect(r.worst).toBeCloseTo(0.2, 9);
    expect(r.rss).toBeCloseTo(0.1, 9);
  });
  it('5 × ± 0.02 → 최악 ± 0.10 · RSS ± 0.045 (q4·q5)', () => {
    const r = stackUp(Array.from({ length: 5 }, () => ({ nominal: 2, tol: 0.02 })));
    expect(r.worst).toBeCloseTo(0.1, 9);
    expect(r.rss.toFixed(3)).toBe('0.045');
  });
  it('잘못된 입력', () => {
    expect(stackUp([]).ok).toBe(false);
    expect(stackUp([{ nominal: 5, tol: -1 }]).ok).toBe(false);
    expect(stackUp([{ nominal: NaN, tol: 1 }]).ok).toBe(false);
  });
});
