import { describe, it, expect } from 'vitest';
import { energize, emptyState, halvingSteps, isOn, readAmp, readOhm, readVolt, solve, withFault, type Circuit, type State } from './circuit';
import { CIRCUITS, pt100 } from './circuits';

const C = (id: string) => CIRCUITS.find((c) => c.id === id)!;
const live = (c: Circuit, st: State) => { const e = energize(c, st); return { st: { ...st, blown: e.blown }, sol: e.sol }; };
const fc = (c: Circuit, id: string) => c.faults.find((f) => f.id === id)!;

describe('MNA 풀이 — 레슨 숫자', () => {
  it('EL03 직렬 24 V, 10·20·30 Ω → 0.4 A, 4·8·12 V', () => {
    const c = C('series'); const { st, sol } = live(c, emptyState(c));
    expect(sol.I.R1).toBeCloseTo(0.4, 4);
    expect(sol.V.P - sol.V.A).toBeCloseTo(4, 3);
    expect(sol.V.A - sol.V.B).toBeCloseTo(8, 3);
    expect(sol.V.B - sol.V.C).toBeCloseTo(12, 3);
    expect(readVolt(c, st, 'A', 'N').text).toBe('20.00 V');
    expect(readVolt(c, st, 'B', 'A').text).toBe('−8.00 V');
    expect(readOhm(c, st, 'P', 'C').text).toBe('60.0 Ω');
  });
  it('EL03 직렬 R2 끊김: 전류 0, 끊긴 R2 양 끝에 24 V', () => {
    const c = C('series'); const { st, sol } = live(c, withFault(c, emptyState(c), fc(c, 'R2o')));
    expect(Math.abs(sol.I.R1)).toBeLessThan(1e-6);
    expect(readVolt(c, st, 'A', 'B').value).toBeCloseTo(24, 1);
  });
  it('EL03 병렬 히터 32 ∥ 32 = 16 Ω · 하나 끊기면 32 Ω (OL 아님)', () => {
    const c = C('heater');
    expect(readOhm(c, emptyState(c), 'A', 'B').text).toBe('16.0 Ω');
    expect(readOhm(c, withFault(c, emptyState(c), fc(c, 'H1o')), 'A', 'B').text).toBe('32.0 Ω');
    expect(readOhm(c, withFault(c, emptyState(c), fc(c, 'H2o')), 'A', 'B').text).toBe('32.0 Ω');
    expect(c.ohmOnly).toBe(true);
  });
  it('EL03 브리지: Pt100 100 °C = 138.5 Ω 이면 평형(0 V) · 0 °C 면 벌어짐 · 1 °C 에 0.385 Ω', () => {
    expect(pt100(100)).toBeCloseTo(138.5, 9);
    expect(pt100(1) - pt100(0)).toBeCloseTo(0.385, 9);
    const c = C('bridge'); const st = emptyState(c);
    expect(Math.abs(readVolt(c, st, 'R', 'L').value)).toBeLessThan(1e-4);
    const cold = { ...st, values: { Rx: pt100(0) } };
    // R 마디 10 × 100/200 = 5 V, L 마디 10 × 138.5/238.5 ≈ 5.807 V
    expect(readVolt(c, cold, 'R', 'L').value).toBeCloseTo(5 - (10 * 138.5) / 238.5, 3);
  });
  it('EL05 마디 해석: V_A = 15 V · R1 4.5 A · R2 0.75 A(전원 쪽으로) · R3 3.75 A', () => {
    const c = C('nodal'); const { st, sol } = live(c, emptyState(c));
    expect(sol.V.A).toBeCloseTo(15, 4);
    expect(sol.I.R1).toBeCloseTo(4.5, 3);
    expect(sol.I.R2).toBeCloseTo(-0.75, 3); // P2 → A 방향이 − = A 에서 12 V 쪽으로 흐름
    expect(sol.I.R3).toBeCloseTo(3.75, 3);
    expect(readAmp(sol, 'R3').text).toBe('3.750 A');
    expect(readVolt(c, st, 'A', 'N').text).toBe('15.00 V');
    const r2o = live(c, withFault(c, emptyState(c), fc(c, 'R2o')));
    expect(r2o.sol.V.A).toBeCloseTo(16, 3);
  });
});

describe('24 V 제어 회로 고장', () => {
  const c = C('control');
  it('정상: 램프·릴레이 켜짐, 전체 0.125 A, 전원을 끄고 B–D ≈ 192 Ω', () => {
    const { sol } = live(c, emptyState(c));
    expect(isOn(c, sol, 'H1')).toBe(true); expect(isOn(c, sol, 'K1')).toBe(true);
    expect(sol.I.F1).toBeCloseTo(0.125, 3);
    expect(readOhm(c, emptyState(c), 'B', 'D').text).toBe('192.0 Ω');
  });
  it('S1 을 떼면 둘 다 꺼짐 · S1 양 끝에 24 V', () => {
    const s0 = emptyState(c); const st = { ...s0, closed: { S1: false } };
    const { sol } = live(c, st);
    expect(isOn(c, sol, 'H1')).toBe(false);
    expect(readVolt(c, st, 'A', 'B').value).toBeCloseTo(24, 1);
  });
  it('램프 단락 → 퓨즈가 끊긴다 · 전원을 끄고 B–D 0 Ω 근처', () => {
    const { st, sol } = live(c, withFault(c, emptyState(c), fc(c, 'H1s')));
    expect(st.blown).toContain('F1');
    expect(isOn(c, sol, 'K1')).toBe(false);
    expect(readVolt(c, st, 'A', 'P').value).toBeCloseTo(-24, 1);
    const r = readOhm(c, st, 'B', 'D'); expect(r.value).toBeLessThan(1); expect(r.beep).toBe(true);
  });
  it('퓨즈만 끊김 → P–A 24 V, 전원 끄고 B–D 192 Ω(정상), F1 양 끝 OL', () => {
    const { st } = live(c, withFault(c, emptyState(c), fc(c, 'F1o')));
    expect(readVolt(c, st, 'P', 'A').value).toBeCloseTo(24, 1);
    expect(readOhm(c, st, 'B', 'D').text).toBe('192.0 Ω');
    expect(readOhm(c, st, 'P', 'A').ol).toBe(true);
  });
  it('0 V 선 E–D 끊김 → E 를 재면 0 이 아니라 24 V 근처 · 램프는 켜짐', () => {
    const { st, sol } = live(c, withFault(c, emptyState(c), fc(c, 'w3o')));
    expect(isOn(c, sol, 'H1')).toBe(true); expect(isOn(c, sol, 'K1')).toBe(false);
    expect(readVolt(c, st, 'E', 'N').value).toBeGreaterThan(23);
  });
  it('코일 끊김 → C 24 V, E 0 V, 램프 켜짐', () => {
    const { st, sol } = live(c, withFault(c, emptyState(c), fc(c, 'K1o')));
    expect(isOn(c, sol, 'H1')).toBe(true); expect(isOn(c, sol, 'K1')).toBe(false);
    expect(readVolt(c, st, 'C', 'N').value).toBeCloseTo(24, 1);
    expect(Math.abs(readVolt(c, st, 'E', 'N').value)).toBeLessThan(0.1);
  });
  it('B–C 선 끊김 → C 0 V 근처 · 공통선 D–N 끊김 → D 24 V 근처, 퓨즈 멀쩡', () => {
    const a = live(c, withFault(c, emptyState(c), fc(c, 'w1o')));
    expect(Math.abs(readVolt(c, a.st, 'C', 'N').value)).toBeLessThan(0.1);
    const b = live(c, withFault(c, emptyState(c), fc(c, 'w2o')));
    expect(readVolt(c, b.st, 'D', 'N').value).toBeGreaterThan(23); expect(b.st.blown).toHaveLength(0);
    expect(isOn(c, b.sol, 'H1')).toBe(false);
  });
  it('고장마다 증상(램프·릴레이·퓨즈) 또는 측정값이 갈린다', () => {
    const sig = c.faults.map((f) => {
      const { st, sol } = live(c, withFault(c, emptyState(c), f));
      const v = ['A', 'B', 'C', 'D', 'E'].map((n) => Math.round(readVolt(c, st, n, 'N').value));
      return [isOn(c, sol, 'H1'), isOn(c, sol, 'K1'), ...v, Math.round(Math.min(999, readOhm(c, st, 'B', 'D').value))].join(',');
    });
    expect(new Set(sig).size).toBe(c.faults.length);
  });
});

describe('EL30 반분법 — 접점 8개', () => {
  const c = C('chain');
  it('log₂ 8 = 3번 · 어느 접점이 열려도 그 앞까지만 24 V', () => {
    expect(halvingSteps(8)).toBe(3);
    for (let k = 1; k <= 8; k++) {
      const { st, sol } = live(c, withFault(c, emptyState(c), fc(c, `c${k}o`)));
      expect(isOn(c, sol, 'K1')).toBe(false);
      const before = k === 1 ? 'A' : `n${k - 1}`;
      expect(readVolt(c, st, before, 'N').value).toBeCloseTo(24, 1);
      expect(Math.abs(readVolt(c, st, `n${k}`, 'N').value)).toBeLessThan(0.1);
    }
  });
  it('반분법 놀이: 가운데부터 재면 3번에 찾는다(모든 경우)', () => {
    const order = ['A', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8'];
    for (let k = 1; k <= 8; k++) {
      const { st } = live(c, withFault(c, emptyState(c), fc(c, `c${k}o`)));
      let lo = 0, hi = 8, n = 0; // order[lo] 은 24 V, order[hi] 는 0 V
      while (hi - lo > 1) { const m = (lo + hi) >> 1; n++; if (readVolt(c, st, order[m], 'N').value > 12) lo = m; else hi = m; }
      expect(hi).toBe(k); expect(n).toBeLessThanOrEqual(3);
    }
  });
});

describe('풀이기 기본', () => {
  it('떠 있는 마디가 있어도 풀린다 · 전원을 끄면 모든 전압 0', () => {
    const c = C('control');
    const sol = solve(c, withFault(c, emptyState(c), fc(c, 'w1o')), false);
    expect(sol.ok).toBe(true);
    for (const v of Object.values(sol.V)) expect(Math.abs(v)).toBeLessThan(1e-9);
  });
});
