import { describe, expect, it } from 'vitest';
import { finiteRuns, gapIntervals, linear, niceDomain, niceTicks, pathD, richIntervals, SIM_BASE, simAt, sweep, tickCountFor, type SimPoint } from './flameSim';

describe('flame sim — 계산', () => {
  it('메탄-공기 이론비에서 λ = 1, 약 2,325 K', () => {
    const p = simAt(SIM_BASE, 'n2', 0);
    expect(p.lambda).toBeCloseTo(1, 3);
    expect(p.K).toBeGreaterThan(2300);
    expect(p.K).toBeLessThan(2350);
  });
  it('N2 200 LPM 희석이면 약 1,121 K (λ 는 그대로)', () => {
    const p = simAt(SIM_BASE, 'n2', 200);
    expect(p.K).toBeCloseTo(1121, -1);
    expect(p.lambda).toBeCloseTo(1, 3);
    expect(p.exhaust).toBeCloseTo(305.24, 1);
  });
  it('연료를 늘려 계산 범위 밖이면 NaN — 0 이 아니다', () => {
    const pts = sweep(SIM_BASE, 'fuel', 0, 30, 30);
    expect(Number.isNaN(pts[0].K)).toBe(true); // 연료 0
    expect(Number.isNaN(pts[30].K)).toBe(true); // λ ≈ 0.33
    expect(pts.some((p) => p.K === 0)).toBe(false);
  });
  it('쓸기(flameCurve)와 한 점 계산(combustion)이 같은 값', () => {
    const pts = sweep(SIM_BASE, 'cda', 0, 300, 30);
    for (const p of [pts[10], pts[20], pts[30]]) { // CDA 100·200·300 — 모두 계산 범위 안
      const q = simAt(SIM_BASE, 'cda', p.x);
      expect(Number.isFinite(p.K)).toBe(true);
      expect(p.K).toBeCloseTo(q.K, 6);
      expect(p.lambda).toBeCloseTo(q.lambda, 9);
    }
    expect(sweep(SIM_BASE, 'n2', 0, 300, 1000).length).toBeLessThanOrEqual(200);
  });
  it('N2 를 늘리면 화염 온도는 단조 감소', () => {
    const pts = sweep(SIM_BASE, 'n2', 0, 300, 30);
    for (let i = 1; i < pts.length; i++) expect(pts[i].K).toBeLessThan(pts[i - 1].K);
  });
});

describe('flame sim — 그래프 기하', () => {
  it('niceTicks 는 1·2·2.5·5 간격', () => {
    expect(niceTicks(0, 300, 5)).toEqual([0, 100, 200, 300]);
    expect(niceTicks(900, 2400, 5)).toEqual([1000, 1500, 2000]);
    expect(niceTicks(0, 1, 4)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(niceTicks(5, 5)).toEqual([5]);
    expect(niceTicks(NaN, 1)).toEqual([]);
  });
  it('niceDomain 은 바깥으로 넓힌다', () => {
    expect(niceDomain(934, 2325, 5)).toEqual([500, 2500]);
    const [a, b] = niceDomain(3, 3);
    expect(a).toBeLessThan(3);
    expect(b).toBeGreaterThan(3);
  });
  it('linear 축척(뒤집힌 y 포함)', () => {
    const y = linear(0, 100, 200, 0);
    expect(y(0)).toBe(200);
    expect(y(100)).toBe(0);
    expect(y(25)).toBe(150);
  });
  it('NaN 은 틈 — 덩어리가 나뉘고 path 에 M 이 둘', () => {
    const vals = [1, 2, NaN, NaN, 3, 4];
    expect(finiteRuns(vals, (v) => v)).toEqual([[1, 2], [3, 4]]);
    const d = pathD(vals.map((v, i) => ({ i, v })), (p) => p.v, (p) => p.i * 10, (v) => v);
    expect(d.match(/M/g)?.length).toBe(2);
    expect(d).not.toContain('NaN');
  });
  it('λ<1 구간은 λ=1 이 되는 x 를 보간해 찾는다', () => {
    const pt = (x: number, lambda: number): SimPoint => ({ x, lambda, K: 1, C: 1, kW: 1, exhaust: 1 });
    // CH4 를 늘리는 경우: λ = 10/x → x = 10 에서 λ = 1
    const pts = [5, 8, 12, 15].map((x) => pt(x, 10 / x));
    const iv = richIntervals(pts);
    expect(iv.length).toBe(1);
    expect(iv[0][0]).toBeGreaterThan(9);
    expect(iv[0][0]).toBeLessThan(11);
    expect(iv[0][1]).toBe(15);
    expect(richIntervals([pt(0, Infinity), pt(1, 2)])).toEqual([]);
    expect(richIntervals([pt(0, NaN), pt(1, 0.5)])).toEqual([[0.5, 1]]);
  });
  it('실제 쓸기: 연료 0–30 에서 연료 과잉은 약 10 LPM 부터', () => {
    const iv = richIntervals(sweep(SIM_BASE, 'fuel', 0, 30, 60));
    expect(iv.length).toBe(1);
    expect(iv[0][0]).toBeCloseTo(10, 0);
    expect(iv[0][1]).toBe(30);
  });
  it('좁은 화면일수록 눈금 수가 줄어든다(겹침 방지)', () => {
    expect(tickCountFor(260)).toBeLessThan(tickCountFor(500));
    expect(tickCountFor(100)).toBeGreaterThanOrEqual(2);
    expect(tickCountFor(5000)).toBeLessThanOrEqual(8);
  });
  it('계산 범위 밖 구간(틈)을 찾는다', () => {
    const pts = [0, 1, 2, 3, 4].map((x) => ({ x, v: x === 0 || x >= 3 ? NaN : 1 }));
    expect(gapIntervals(pts, (p) => p.v)).toEqual([[0, 0.5], [2.5, 4]]);
    expect(gapIntervals([{ x: 0, v: 1 }], (p) => p.v)).toEqual([]);
  });
});
