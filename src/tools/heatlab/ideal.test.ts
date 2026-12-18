// 이상기체 과정 — TH02·TH05·TH06·TH08·TH14 레슨 숫자와 대조
import { describe, it, expect } from 'vitest';
import { AIR, GASES, pvPath, pathWork, polyN, snapP2, compare, procCurve, entropyChange, heatFlowSgen, exergy, multistage, twoStageWork, RHO_N_AIR } from './ideal';

const ok = <T extends { ok: boolean }>(r: T | { ok: false; errors: string[] }) => { if (!r.ok) throw new Error((r as { errors: string[] }).errors.join(' ')); return r as T; };
const N2 = GASES[1];

describe('TH02 P–V 경로와 경계일', () => {
  it('등압 200 kPa × 0.1→0.3 m³ = 40 kJ · q3 150 kPa 0.2→0.5 = 45 kJ', () => {
    expect(pathWork('A', { P: 200, V: 0.1 }, { P: 200, V: 0.3 })).toBeCloseTo(40, 10);
    expect(pathWork('poly', { P: 200, V: 0.1 }, { P: 200, V: 0.3 })).toBeCloseTo(40, 10); // n = 0 도 같은 값
    expect(pathWork('C', { P: 150, V: 0.2 }, { P: 150, V: 0.5 })).toBeCloseTo(45, 10);
  });
  it('풀이 ①: (100 kPa, 0.1) → (300 kPa, 0.3): A 20 · B 60 · C 40 kJ', () => {
    const r = ok(pvPath({ P: 100, V: 0.1 }, { P: 300, V: 0.3 }, 'C', AIR));
    expect(r.Wall.A).toBeCloseTo(20, 10);
    expect(r.Wall.B).toBeCloseTo(60, 10);
    expect(r.Wall.C).toBeCloseTo(40, 10);
    expect(r.W).toBeCloseTo(40, 10);
    // 두 점을 잇는 폴리트로픽은 n = ln3/ln(1/3) = −1 → 직선과 같은 40 kJ (P ∝ V 인 직선은 PV⁻¹ 일정)
    expect(r.n).toBeCloseTo(-1, 10);
    expect(r.Wall.poly).toBeCloseTo(40, 10);
  });
  it('q6: (200 kPa, 0.1) → (100 kPa, 0.4): A 60 · B 30 · 한 바퀴(A 로 가고 B 로 돌아옴) 순일 30 kJ', () => {
    const r = ok(pvPath({ P: 200, V: 0.1 }, { P: 100, V: 0.4 }, 'A', AIR, 'B'));
    expect(r.Wall.A).toBeCloseTo(60, 10);
    expect(r.Wall.B).toBeCloseTo(30, 10);
    expect(r.net!).toBeCloseTo(30, 10);
    expect(r.Wall.C).toBeCloseTo(45, 10); // 오답 보기 45
  });
  it('TH05 풀이 ①: 공기 정압 가열 W 57.4 · ΔU 143.6 · Q 201 kJ (c_v/R = 0.718/0.287)', () => {
    const r = ok(pvPath({ P: 100, V: 1 }, { P: 100, V: 1.574 }, 'A', AIR));
    expect(r.W).toBeCloseTo(57.4, 9);
    expect(r.dU).toBeCloseTo(143.6, 9);
    expect(r.Q).toBeCloseTo(201, 9);
  });
  it('공기 1 kg 20 °C 1→7 bar 등온(닫힌 계): W = −163.7 kJ · Q = W · ΔU = 0', () => {
    const V1 = (0.287 * 293.15) / 100;
    const a = { P: 100, V: V1 }, V2 = V1 / 7;
    const b = { P: snapP2(a, V2, 1), V: V2 };
    expect(b.P).toBeCloseTo(700, 9);
    const r = ok(pvPath(a, b, 'poly', AIR));
    expect(r.n).toBeCloseTo(1, 9);
    expect(r.W.toFixed(1)).toBe('-163.7');
    expect(Math.abs(r.dU)).toBeLessThan(1e-9);
    expect(r.Q).toBeCloseTo(r.W, 9);
  });
  it('화면 바로 넣기(0.8413 → 0.1202 m³, 100 → 700 kPa)도 −163.7 kJ', () => {
    expect(ok(pvPath({ P: 100, V: 0.8413 }, { P: 700, V: 0.1202 }, 'poly', AIR)).W.toFixed(1)).toBe('-163.7');
  });
  it('단열선 위로 옮기면 n = k, Q = 0 (닫힌 계 W = −ΔU)', () => {
    const a = { P: 100, V: 1 };
    const b = { P: snapP2(a, 0.4, 1.4), V: 0.4 };
    expect(polyN(a, b)).toBeCloseTo(1.4, 9);
    // c_v/R 를 1/(k−1) = 2.5 로 맞춘 기체면 Q 가 정확히 0
    const r = ok(pvPath(a, b, 'poly', { R: 0.4, cp: 1.4 }));
    expect(Math.abs(r.Q)).toBeLessThan(1e-9);
  });
  it('같은 길로 돌아오기·0 이하 압력은 거절', () => {
    expect(pvPath({ P: 100, V: 0.1 }, { P: 300, V: 0.3 }, 'A', AIR, 'A').ok).toBe(false);
    expect(pvPath({ P: 0, V: 0.1 }, { P: 300, V: 0.3 }, 'A', AIR).ok).toBe(false);
  });
});

describe('TH06 압축 과정 비교', () => {
  const air7 = ok(compare({ T1: 20, P1: 1, P2: 7, n: 1.3, eta: 0.8, gas: AIR }));
  it('풀이 ①: 등온 163.7 · 단열 511.1 K(238 °C) · 219.1 · 1.34배', () => {
    expect(air7.iso.w.toFixed(1)).toBe('163.7');
    expect(air7.ad.T2.toFixed(1)).toBe('511.1');
    expect(Math.round(air7.ad.T2 - 273.15)).toBe(238);
    expect(air7.ad.w.toFixed(1)).toBe('219.1');
    expect(air7.ratio.toFixed(2)).toBe('1.34');
  });
  it('풀이 ②: n = 1.3 → 459.3 K(186 °C) · w 206.7 · q −39.7', () => {
    expect(air7.poly.T2.toFixed(1)).toBe('459.3');
    expect(Math.round(air7.poly.T2 - 273.15)).toBe(186);
    expect(air7.poly.w.toFixed(1)).toBe('206.7');
    expect(air7.poly.q.toFixed(1)).toBe('-39.7');
  });
  it('등엔트로피 효율 0.8 → 565.6 K(292 °C) · 273.9 kJ/kg · Δs > 0', () => {
    expect(air7.act.T2.toFixed(1)).toBe('565.6');
    expect(Math.round(air7.act.T2 - 273.15)).toBe(292);
    expect(air7.act.w.toFixed(1)).toBe('273.9');
    expect(air7.act.ds).toBeGreaterThan(0);
  });
  it('실린더 급개방 1→150 bar → 1,227 K(954 °C) · q4 27 °C 1→4 bar → 446 K', () => {
    const c = ok(compare({ T1: 20, P1: 1, P2: 150, n: 1.3, eta: 1, gas: AIR }));
    expect(Math.round(c.ad.T2)).toBe(1227);
    expect(Math.round(c.ad.T2 - 273.15)).toBe(954);
    expect(Math.round(ok(compare({ T1: 27, P1: 1, P2: 4, n: 1.3, eta: 1, gas: AIR })).ad.T2)).toBe(446);
  });
  it('그림 곡선: 단열은 Δs ≈ 0(T–s 수직), 등온은 −R ln 7 = −0.5585', () => {
    const ad = procCurve(293.15, 1, 7, 1.4, AIR);
    expect(Math.abs(ad[ad.length - 1].s)).toBeLessThan(0.0005); // 0.5588 − 0.5585 (TH08)
    const iso = procCurve(293.15, 1, 7, 1, AIR);
    expect(iso[iso.length - 1].s.toFixed(4)).toBe('-0.5585');
    expect(iso[0].v.toFixed(3)).toBe('0.841'); // 0.287 × 293.15 ÷ 100 kPa (TH05 은 101.325 kPa 에서 0.830)
  });
  it('팽창·n ≤ 1·효율 > 1 은 거절', () => {
    expect(compare({ T1: 20, P1: 7, P2: 1, n: 1.3, eta: 1, gas: AIR }).ok).toBe(false);
    expect(compare({ T1: 20, P1: 1, P2: 7, n: 1, eta: 1, gas: AIR }).ok).toBe(false);
    expect(compare({ T1: 20, P1: 1, P2: 7, n: 1.3, eta: 1.2, gas: AIR }).ok).toBe(false);
  });
});

describe('TH08 엔트로피·엑서지', () => {
  it('정압 20→120 °C 0.295 · 풀이 ① 1→5 bar −0.167', () => {
    expect(ok(entropyChange(20, 120, 1, 1, AIR)).ds.toFixed(3)).toBe('0.295');
    const r = ok(entropyChange(20, 120, 1, 5, AIR));
    expect(r.sT.toFixed(4)).toBe('0.2950');
    expect(r.sP.toFixed(4)).toBe('0.4619');
    expect(r.ds.toFixed(3)).toBe('-0.167');
  });
  it('풀이 ② 교축 7→1 bar 0.5585 · 잃은 일 163.7 · q5 5→1 bar +0.462 · q4 27→327 °C 0.696', () => {
    const r = ok(entropyChange(20, 20, 7, 1, AIR));
    expect(r.ds.toFixed(4)).toBe('0.5585');
    expect((293.15 * r.ds).toFixed(1)).toBe('163.7');
    expect(r.steps.join('\n')).toContain('163.7 kJ/kg');
    expect(ok(entropyChange(20, 20, 5, 1, AIR)).ds.toFixed(3)).toBe('0.462');
    expect(ok(entropyChange(27, 327, 1, 1, AIR)).ds.toFixed(3)).toBe('0.696');
  });
  it('열이 1,000 K → 300 K 로 1 kJ: +0.00233 kJ/K · 301 → 300 K 0.000011', () => {
    expect(ok(heatFlowSgen(1, 1000, 300)).sgen.toFixed(5)).toBe('0.00233');
    expect(ok(heatFlowSgen(1, 301, 300)).sgen.toFixed(6)).toBe('0.000011');
    expect(heatFlowSgen(1, 300, 1000).ok).toBe(false);
  });
  it('엑서지: 1,000 °C (주위 25 °C) 979.9 · 432.8 · 544.9(56 %) · 퀜치 60 °C 35.2 · 1.92(5 %) · 99 % 넘게 파괴', () => {
    const r = ok(exergy(1000, 25, 1.005, 60));
    expect(r.q.toFixed(1)).toBe('979.9');
    expect((r.anergy / 1.005).toFixed(1)).toBe('432.8');
    expect(r.psi.toFixed(1)).toBe('544.9');
    expect(Math.round(r.frac * 100)).toBe(56);
    expect(r.after!.q.toFixed(1)).toBe('35.2');
    expect(r.after!.psi.toFixed(2)).toBe('1.92');
    expect(Math.round(r.after!.frac * 100)).toBe(5);
    expect(r.after!.destroyed).toBeGreaterThan(0.99);
    expect(exergy(20, 25, 1.005).ok).toBe(false);
  });
});

describe('TH14 다단 압축', () => {
  const base = { P1: 1, P2: 7, T1: 20, eta: 1, flow: 10, gas: AIR, rho: RHO_N_AIR };
  it('ρ_N = 28.96/22.414 = 1.292 · ṁ 0.2153 kg/s', () => {
    expect(RHO_N_AIR.toFixed(3)).toBe('1.292');
    expect(ok(multistage({ ...base, N: 1 })).m.toFixed(4)).toBe('0.2153');
  });
  it('1단 219.1 kJ/kg · 238 °C · 47.2 kW', () => {
    const r = ok(multistage({ ...base, N: 1 }));
    expect(r.w.toFixed(1)).toBe('219.1');
    expect((r.T1st - 273.15).toFixed(0)).toBe('238');
    expect(r.P.toFixed(1)).toBe('47.2');
  });
  it('2단: 중간 2.646 bar · 각 단 113.9 °C · 188.8 kJ/kg · 13.8 % 절약 · 6.5 kW', () => {
    const r = ok(multistage({ ...base, N: 2 }));
    expect(r.rows[0].Pout.toFixed(3)).toBe('2.646');
    expect((r.rows[0].Tout - 273.15).toFixed(1)).toBe('113.9');
    expect((r.rows[1].Tout - 273.15).toFixed(1)).toBe('113.9');
    expect(r.w.toFixed(1)).toBe('188.8');
    expect((r.save * 100).toFixed(1)).toBe('13.8');
    expect(r.saveKW.toFixed(1)).toBe('6.5');
    // 레슨은 반올림한 0.2153 × 188.8 = 40.6 kW 로 적었다 — 끝까지 들고 가면 40.66
    expect(Math.abs(r.P - 40.6)).toBeLessThan(0.07);
    expect(r.wIso.toFixed(1)).toBe('163.7');
  });
  it('단을 늘릴수록 등온 한계(163.7)에 다가간다', () => {
    const w = [1, 2, 3, 4, 6].map((N) => ok(multistage({ ...base, N })).w);
    for (let i = 1; i < w.length; i++) expect(w[i]).toBeLessThan(w[i - 1]);
    expect(w[w.length - 1]).toBeGreaterThan(163.7);
  });
  it('중간 압력: √(1 × 9) = 3 bar 에서 최소 — 산술 평균 5 bar 는 더 먹는다 (TH14 q4)', () => {
    const at = (pm: number) => twoStageWork(1, pm, 9, 20, AIR);
    expect(at(3)).toBeLessThan(at(5));
    expect(at(3)).toBeLessThan(at(2.9));
    expect(at(3)).toBeLessThan(at(3.1));
    expect(ok(multistage({ ...base, P2: 9, N: 2 })).rows[0].Pout).toBeCloseTo(3, 10);
    expect(twoStageWork(1, Math.sqrt(7), 7, 20, AIR).toFixed(1)).toBe('188.8');
  });
  it('효율 0.8 → 1단 273.9 kJ/kg (TH14 누설 동력 카드)', () => {
    expect(ok(multistage({ ...base, N: 1, eta: 0.8 })).w.toFixed(1)).toBe('273.9');
  });
  it('N2 값도 받는다 · 잘못된 단 수 거절', () => {
    expect(ok(multistage({ ...base, N: 2, gas: N2 })).w).toBeGreaterThan(0);
    expect(multistage({ ...base, N: 0 }).ok).toBe(false);
    expect(multistage({ ...base, P2: 0.5, N: 2 }).ok).toBe(false);
  });
});
