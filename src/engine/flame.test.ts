import { describe, expect, it } from 'vitest';
import { adiabaticFlame, DISSOCIATION_NOTE } from './flame';
import { AIR_SIMPLE } from './stoich';

/** 양론 메탄-공기(O2 21 % / N2 79 %, 즉 CH4 + 2(O2 + 3.76 N2)). */
const STOICH_AIR = { fuel: 1, cda: 2 / AIR_SIMPLE.o2 };

describe('flame — 단열화염온도(해리 무시)', () => {
  it('양론 메탄-공기: 해리 무시 값 ≈ 2,328 K (완전연소 문헌값, ±15 K)', () => {
    const r = adiabaticFlame(STOICH_AIR);
    expect(r.richApprox).toBe(false);
    expect(r.extrapolated).toBe(false);
    expect(Math.abs(r.T - 2328)).toBeLessThan(15);
  });

  it('해리 무시 값은 평형값 2,220~2,226 K 보다 50~150 K 높다', () => {
    // 왜 높은가: 2,200 K 이상에서는 CO2→CO+½O2, H2O→OH+½H2 등 흡열 해리가 일어나
    // 연소열의 일부가 «온도를 올리는 대신 결합을 끊는 데» 쓰인다. 이 엔진은 그 흡열을 빼므로
    // 언제나 평형값보다 높게 나온다. 스펙의 «≈1,950 °C(≈2,220 K)» 는 평형(해리 포함) 값이라
    // 엔진을 거기에 억지로 맞추면 에너지 수지가 틀린 엔진이 된다 — 차이를 정직하게 검사한다.
    const T = adiabaticFlame(STOICH_AIR).T;
    expect(T - 2220).toBeGreaterThan(50);
    expect(T - 2220).toBeLessThan(150);
  });

  it('순산소 양론은 공기보다 훨씬 높다 — 해리 무시로 4,000 K 초과(실제 평형값은 해리로 ≈3,050 K)', () => {
    const air = adiabaticFlame(STOICH_AIR).T;
    const o2 = adiabaticFlame({ fuel: 1, o2: 2 });
    expect(o2.T).toBeGreaterThan(4000);
    expect(o2.T).toBeGreaterThan(air + 1500);
    // 3,500 K 를 넘으면 다항식 외삽임을 숨기지 않는다.
    expect(o2.extrapolated).toBe(true);
    expect(o2.notes.join(' ')).toContain('외삽');
  });

  it('N2 희석을 늘리면 화염온도가 단조 감소한다', () => {
    let prev = Infinity;
    for (const n2 of [0, 2, 5, 10, 20, 40]) {
      const T = adiabaticFlame({ fuel: 1, o2: 2, n2 }).T;
      expect(T).toBeLessThan(prev);
      prev = T;
    }
  });

  it('희박(λ>1)으로 갈수록 온도가 내려간다, 양론 부근이 최대', () => {
    const T = (lam: number) => adiabaticFlame({ fuel: 1, cda: (2 * lam) / 0.21 }).T;
    expect(T(1.2)).toBeLessThan(T(1.0));
    expect(T(1.5)).toBeLessThan(T(1.2));
  });

  it('예열(tIn)을 올리면 화염온도도 오른다', () => {
    expect(adiabaticFlame(STOICH_AIR, 600).T).toBeGreaterThan(adiabaticFlame(STOICH_AIR).T + 200);
  });

  it('농후(λ<1)는 richApprox 로 표시, λ<0.75 는 NaN 으로 «모른다»', () => {
    const r = adiabaticFlame({ fuel: 1, cda: (2 * 0.9) / 0.21 });
    expect(r.richApprox).toBe(true);
    expect(r.T).toBeGreaterThan(1800);
    expect(r.T).toBeLessThan(2328);
    const s = adiabaticFlame({ fuel: 1, cda: (2 * 0.6) / 0.21 });
    expect(Number.isNaN(s.T)).toBe(true);
  });

  it('해리 경고문이 결과와 상수에 있다', () => {
    expect(DISSOCIATION_NOTE).toContain('해리');
    expect(DISSOCIATION_NOTE).toContain('100 K');
    expect(adiabaticFlame(STOICH_AIR).notes).toContain(DISSOCIATION_NOTE);
  });
});
