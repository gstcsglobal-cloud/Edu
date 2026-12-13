import { describe, expect, it } from 'vitest';
import {
  autoScenario, distMetrics, fopdtStep, lambdaPI, niceCeil, niceFloor, onOffMetrics, openLoopStep, OP, pOnlyLoadOffset, pOnlyOffset,
  recommend, simulate, stepMetrics, ultimateFOPDT, windows, znReaction, znUltimate,
  type Controller, type Process, type Scenario,
} from './pidSim';

// IN16 풀이 ①·② / IN17 1차 지연 예제의 공정: |K| 0.8, τ 60 s, θ 20 s
const LESSON: Process = { K: 0.8, tau: 60, theta: 20 };
const C0: Controller = { mode: 'p', Kc: 1, Ti: 60, Td: 0, gap: 4, antiWindup: true, dOn: 'pv' };
const sc = (o: Partial<Scenario>): Scenario => ({ sp0: 50, spStep: 0, tSp: Infinity, dist: 0, tDist: Infinity, T: 600, dt: 1, ...o });
const at = (res: { t: number[]; pv: number[] }, time: number) => res.pv[res.t.findIndex((x) => Math.abs(x - time) < 1e-9)];

describe('공정 — FOPDT 계단 응답(IN17)', () => {
  it('K 0.8, τ 60, θ 20, MV +10 %: 80 s 에 5.06 %, 200 s 에 7.60 %, 끝값 8 %', () => {
    expect(fopdtStep(LESSON, 10, 80)).toBeCloseTo(5.06, 2);
    expect(fopdtStep(LESSON, 10, 200)).toBeCloseTo(7.60, 2);
    expect(fopdtStep(LESSON, 10, 20)).toBe(0);
    const ol = openLoopStep(LESSON, 10, 2000, 1);
    expect(at(ol, 80) - OP.pv).toBeCloseTo(8 * (1 - Math.exp(-1)), 9);
    expect(at(ol, 200) - OP.pv).toBeCloseTo(8 * (1 - Math.exp(-3)), 9);
    expect(at(ol, 20) - OP.pv).toBe(0); // 데드타임 동안은 꿈쩍 않는다
    expect(ol.pv[ol.pv.length - 1] - OP.pv).toBeCloseTo(8, 6);
  });
  it('이산 계산은 샘플 점에서 해석해와 같다(θ 가 dt 의 배수일 때) — dt 0.5 s', () => {
    const ol = openLoopStep(LESSON, 10, 400, 0.5);
    for (const time of [25, 50, 100, 150, 300]) expect(at(ol, time) - OP.pv).toBeCloseTo(fopdtStep(LESSON, 10, time), 9);
  });
});

describe('P 만 — 남는 편차 = ΔSP ÷ (1 + K·Kc)', () => {
  it('식: IN15 풀이 ① (3) K 2, Kc 4, ΔSP 10 % → 1.1 % · IN17 K 0.8, Kc 2.5 → 3.33 %', () => {
    expect(pOnlyOffset(2, 4, 10)).toBeCloseTo(1.11, 2);
    expect(pOnlyOffset(0.8, 2.5, 10)).toBeCloseTo(3.333, 3);
  });
  it('시뮬레이션 끝값도 같다 — 데드타임이 있어도(안정하면) 정상 상태는 같다', () => {
    for (const [Kc, theta] of [[2.5, 0], [1, 20], [0.5, 20]] as const) {
      const p = { ...LESSON, theta };
      const res = simulate(p, { ...C0, mode: 'p', Kc }, sc({ spStep: 10, tSp: 10, T: 3000 }));
      const end = res.pv[res.pv.length - 1];
      expect(60 - end).toBeCloseTo(pOnlyOffset(p.K, Kc, 10), 3);
    }
  });
  it('θ 0 이면 닫힌 고리 시상수 τ ÷ (1 + KKc) = 60 ÷ 3 = 20 s (IN17 풀이 ① (3))', () => {
    const dt = 0.01;
    const res = simulate({ ...LESSON, theta: 0 }, { ...C0, Kc: 2.5 }, sc({ spStep: 10, tSp: 0, T: 200, dt }));
    const fin = 10 * 2 / 3;
    const i = res.pv.findIndex((v) => v - OP.pv >= 0.632 * fin);
    expect(res.t[i]).toBeGreaterThan(19.5);
    expect(res.t[i]).toBeLessThan(20.5);
  });
  it('부하 외란도: 끝 PV 변화 = K·d ÷ (1 + K·Kc)', () => {
    const res = simulate(LESSON, { ...C0, Kc: 1 }, sc({ dist: -10, tDist: 10, T: 3000 }));
    expect(res.pv[res.pv.length - 1] - 50).toBeCloseTo(pOnlyLoadOffset(0.8, 1, -10), 3);
  });
});

describe('적분(I)이 남는 편차를 지운다(IN15)', () => {
  it('PI 는 SP 계단·부하 외란 모두 끝 편차 ≈ 0, P 는 남는다', () => {
    const s = sc({ spStep: 10, tSp: 10, dist: -10, tDist: 1500, T: 3000 });
    const pi = simulate(LESSON, { ...C0, mode: 'pi', Kc: 0.94, Ti: 60 }, s);
    const p = simulate(LESSON, { ...C0, mode: 'p', Kc: 0.94 }, s);
    const w = windows(s);
    const mPi = stepMetrics(pi, w.sp![0], w.sp![1], 10)!;
    const mP = stepMetrics(p, w.sp![0], w.sp![1], 10)!;
    expect(Math.abs(mPi.offset)).toBeLessThan(0.01);
    expect(mP.offset).toBeCloseTo(pOnlyOffset(0.8, 0.94, 10), 2);
    expect(Math.abs(distMetrics(pi, w.dist![0], w.dist![1])!.offset)).toBeLessThan(0.01);
  });
  it('한 칸 계산: Kc 2, Ti 30 s, 편차 5 % 고정이면 I 는 30 s 에 10 % (IN15 풀이 ②) — 공정 이득 0 으로 편차를 묶어 본다', () => {
    const res = simulate({ K: 0, tau: 10, theta: 0 }, { ...C0, mode: 'pi', Kc: 2, Ti: 30 }, sc({ sp0: 55, T: 60, dt: 0.01 }));
    // u = 50 + P(10) + I. I 는 매 칸 Kc·dt/Ti·e 씩 쌓인다(앞쪽 직사각형 합) → 30 s 뒤 10 %
    expect(at({ t: res.t, pv: res.mv }, 30) - 50 - 10).toBeCloseTo(10, 1);
    expect(at({ t: res.t, pv: res.mv }, 60)).toBeCloseTo(50 + 10 + 20, 1);
  });
});

describe('ON/OFF + 히스테리시스(IN14)', () => {
  const heater: Process = { K: 0.5, tau: 180, theta: 0 };
  it('데드타임 0 이면 PV 는 켜는 점·끄는 점(SV ± 간격/2) 안에서 오르내린다 — SV 60, 간격 4 → 58~62', () => {
    const res = simulate(heater, { ...C0, mode: 'onoff', gap: 4 }, sc({ sp0: 60, T: 4000, dt: 0.1 }));
    const m = onOffMetrics(res, 0, 4000)!;
    expect(m.hi).toBeLessThanOrEqual(62 + 0.05);
    expect(m.lo).toBeGreaterThanOrEqual(58 - 0.05);
    expect(m.swing).toBeGreaterThan(3.9);
    expect(m.period).not.toBeNull();
  });
  it('간격을 넓히면 주기는 길어지고 출렁임은 커진다', () => {
    const a = onOffMetrics(simulate(heater, { ...C0, mode: 'onoff', gap: 2 }, sc({ sp0: 60, T: 4000, dt: 0.1 })), 0, 4000)!;
    const b = onOffMetrics(simulate(heater, { ...C0, mode: 'onoff', gap: 8 }, sc({ sp0: 60, T: 4000, dt: 0.1 })), 0, 4000)!;
    expect(b.period!).toBeGreaterThan(a.period! * 3);
    expect(b.swing).toBeGreaterThan(a.swing * 3);
  });
  it('데드타임이 있으면 간격보다 더 넘친다 — 실제 폭 ≈ 간격 + 속도 × 늦음', () => {
    const res = simulate({ ...heater, theta: 10 }, { ...C0, mode: 'onoff', gap: 4 }, sc({ sp0: 60, T: 6000, dt: 0.1 }));
    const m = onOffMetrics(res, 0, 6000)!;
    // 켜는 점 58 에서 오름 속도 ≈ (75 − 58)/180, 끄는 점 62 에서 내림 속도 ≈ (62 − 25)/180 → 넘침 ≈ 0.94 + 2.06
    // 그 어림(≈ 7.0)은 넘치는 동안 속도가 줄어드는 것을 빼서 조금 크게 나온다 → 6 ~ 7.0 사이
    expect(m.swing).toBeGreaterThan(6);
    expect(m.swing).toBeLessThan(7.0);
  });
});

describe('와인드업 방지(클램핑)', () => {
  it('출력이 100 % 에 붙는 큰 계단에서 클램핑이 오버슈트를 줄인다', () => {
    const s = sc({ spStep: 30, tSp: 10, T: 2000, dt: 0.5 });
    const ctrl: Controller = { ...C0, mode: 'pi', Kc: 2, Ti: 40 };
    const off = simulate(LESSON, { ...ctrl, antiWindup: false }, s);
    const on = simulate(LESSON, { ...ctrl, antiWindup: true }, s);
    expect(Math.max(...off.mv)).toBe(100); // 실제로 포화했다
    const mOff = stepMetrics(off, 10, 2000, 30)!, mOn = stepMetrics(on, 10, 2000, 30)!;
    expect(mOn.overshoot).toBeLessThan(mOff.overshoot * 0.7);
    expect(Math.abs(mOn.offset)).toBeLessThan(0.05);
  });
});

describe('미분 — PV 에 걸면 킥이 없다(IN15)', () => {
  it('SP 계단 순간 D on error 는 출력이 한계로 튀고, D on PV 는 P 몫만큼만 바뀐다', () => {
    const s = sc({ spStep: 10, tSp: 10, T: 30, dt: 0.1 });
    const ctrl: Controller = { ...C0, mode: 'pid', Kc: 1.5, Ti: 60, Td: 2 };
    const err = simulate(LESSON, { ...ctrl, dOn: 'error' }, s);
    const pv = simulate(LESSON, { ...ctrl, dOn: 'pv' }, s);
    const k = err.t.findIndex((x) => x >= 10 - 1e-9);
    expect(err.mv[k]).toBe(100); // 1.5 × 2 × 10/0.1 = 300 % → 한계
    expect(pv.mv[k]).toBeCloseTo(50 + 1.5 * 10 + 1.5 * 0.1 / 60 * 10, 6);
  });
});

describe('튜닝 규칙 — IN16 풀이 ② 숫자', () => {
  it('람다 λ = 60 s → Kc 0.94, Ti 60 · λ = 20 s → Kc 1.9', () => {
    expect(lambdaPI(LESSON, 60).Kc).toBeCloseTo(0.9375, 4);
    expect(lambdaPI(LESSON, 60).Ti).toBe(60);
    expect(lambdaPI(LESSON, 20).Kc).toBeCloseTo(1.875, 4);
    expect(recommend(LESSON, 'lambda-slow').tuning!.Kc.toFixed(2)).toBe('0.94');
    expect(recommend(LESSON, 'lambda-fast').tuning!.Kc.toFixed(1)).toBe('1.9');
  });
  it('지글러–니콜스 반응 곡선 PI → Kc 3.4, Ti 66.7 s · PID → 1.2τ/(Kθ) 4.5, 2θ 40 s, 0.5θ 10 s', () => {
    const pi = znReaction(LESSON, 'pi');
    expect(pi.Kc.toFixed(1)).toBe('3.4');
    expect(pi.Ti.toFixed(1)).toBe('66.7');
    const pid = recommend(LESSON, 'zn-pid').tuning!;
    expect(pid.Kc).toBeCloseTo(4.5, 9);
    expect(pid.Ti).toBe(40);
    expect(pid.Td).toBe(10);
    expect(pid.mode).toBe('pid');
  });
  it('한계 감도 PID: Ku 4.0, Pu 40 s → Kc 2.4, Ti 20 s, Td 5 s', () => {
    const t = znUltimate(4, 40, 'pid');
    expect(t.Kc).toBeCloseTo(2.4, 9);
    expect(t.Ti).toBe(20);
    expect(t.Td).toBe(5);
  });
  it('θ = 0 이면 Z–N 은 거절하고, 람다 빠르게는 λ 를 τ/10 으로 둔다', () => {
    expect(recommend({ ...LESSON, theta: 0 }, 'zn-pi').ok).toBe(false);
    const r = recommend({ ...LESSON, theta: 0 }, 'lambda-fast');
    expect(r.tuning!.Kc).toBeCloseTo(60 / (0.8 * 6), 9);
    expect(r.note).toBeTruthy();
  });
});

describe('한계 이득 — 그 이득에서 출렁임이 끊이지 않는다', () => {
  it('Ku 의 0.9 배는 가라앉고 1.1 배는 커진다(P 만, dt 0.02 s)', () => {
    const { Ku, Pu } = ultimateFOPDT(LESSON);
    expect(Ku).toBeGreaterThan(2);
    expect(Pu).toBeGreaterThan(2 * LESSON.theta); // 데드타임 고리의 Pu 는 2θ~4θ 사이
    expect(Pu).toBeLessThan(4 * LESSON.theta);
    const amp = (Kc: number) => {
      const res = simulate(LESSON, { ...C0, mode: 'p', Kc }, sc({ spStep: 0.01, tSp: 0, T: 2000, dt: 0.02 })); // 계단은 작게 — 커지는 쪽이 한계에 닿아 잘리지 않게
      const half = (from: number, to: number) => {
        let lo = Infinity, hi = -Infinity;
        res.t.forEach((x, i) => { if (x >= from && x < to) { lo = Math.min(lo, res.pv[i]); hi = Math.max(hi, res.pv[i]); } });
        return hi - lo;
      };
      return half(1500, 2000) / half(500, 1000);
    };
    expect(amp(0.9 * Ku)).toBeLessThan(0.5);
    expect(amp(1.1 * Ku)).toBeGreaterThan(2);
  });
  it('θ = 0 이면 1차 고리는 한계 이득이 없다(IN17)', () => {
    expect(ultimateFOPDT({ ...LESSON, theta: 0 }).Ku).toBe(Infinity);
  });
});

describe('읽는 숫자와 시간 창', () => {
  it('오버슈트 = (최고 − 최종) ÷ 변화량 × 100 — 지글러–니콜스가 람다보다 크게 넘친다', () => {
    const s = sc({ spStep: 10, tSp: 10, T: 1500, dt: 0.5 });
    const zn = simulate(LESSON, { ...C0, ...znReaction(LESSON, 'pi') }, s);
    const lam = simulate(LESSON, { ...C0, ...lambdaPI(LESSON, 60) }, s);
    const mz = stepMetrics(zn, 10, 1500, 10)!, ml = stepMetrics(lam, 10, 1500, 10)!;
    expect(mz.overshoot).toBeGreaterThan(20);
    expect(ml.overshoot).toBeLessThan(5);
    expect(ml.settling).not.toBeNull();
  });
  it('보기 좋은 수: niceCeil 640 → 800, niceFloor 1.6 → 1', () => {
    expect(niceCeil(640)).toBe(800);
    expect(niceCeil(28)).toBe(30);
    expect(niceFloor(1.6)).toBe(1);
    expect(niceFloor(0.06)).toBe(0.05);
  });
  it('autoScenario: 두 사건이면 창 두 개, 데드타임이 dt 의 정수 배', () => {
    const s = autoScenario(LESSON, 'both', 50, 10, -10);
    expect(s.T).toBeCloseTo(80 + 1600, 9);
    expect(s.tSp).toBe(80);
    expect(s.tDist).toBe(880);
    expect(Number.isInteger(LESSON.theta / s.dt)).toBe(true);
    const w = windows(s);
    expect(w.sp).toEqual([80, 880]);
  });
});
