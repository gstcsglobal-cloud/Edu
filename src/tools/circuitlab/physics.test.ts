import { describe, it, expect } from 'vitest';
import { blv, earthFault, flow, flyback, heaterRipple, heaterSim, magnetPass, rectify, smoothWave, switching, tauPct, transient, ttRaMax, xfmr, type EarthIn } from './physics';
import { f, sci } from './fmt';

describe('EL01 물–전기 비유', () => {
  it('24 V, 48 Ω → 0.5 A · 10 s 에 5 C · 120 J · 12 W · 3.12×10¹⁸개/s · 3.12×10¹⁹개', () => {
    const r = flow(24, 48, 10);
    expect(r.I).toBe(0.5); expect(r.Q).toBe(5); expect(r.W).toBe(120); expect(r.P).toBe(12);
    expect(sci(r.perSec, 2)).toBe('3.12×10¹⁸'); expect(sci(r.count, 2)).toBe('3.12×10¹⁹');
    expect(sci(flow(1, 1, 1).perSec, 2)).toBe('6.24×10¹⁸');
  });
});

describe('EL07 RC·RL', () => {
  it('풀이 ①: 10 kΩ·470 µF·24 V → τ 4.7 s · 1τ 15.17 V · 5τ 23.84 V · 0.135 J · 2.4 mA', () => {
    const t = transient('rc-charge', 24, 10e3, 470e-6);
    expect(t.tau).toBeCloseTo(4.7, 9);
    expect(f(t.at(t.tau), 2)).toBe('15.17');
    expect(f(t.at(5 * t.tau), 2)).toBe('23.84');
    expect(f(t.energy, 3)).toBe('0.135');
    expect(f(t.i0 * 1000, 1)).toBe('2.4');
    expect(transient('rc-charge', 24, 10e3, 100e-6).tau).toBeCloseTo(1, 9);
  });
  it('충전 곡선 63.2 · 86.5 · 95.0 · 98.2 · 99.3 %', () => {
    expect([1, 2, 3, 4, 5].map((n) => tauPct(n).toFixed(1))).toEqual(['63.2', '86.5', '95.0', '98.2', '99.3']);
    const d = transient('rc-discharge', 24, 10e3, 470e-6);
    expect(f(d.at(d.tau) / 24, 3)).toBe('0.368');
  });
  it('풀이 ②: 0.2 H·48 Ω·24 V → 0.5 A · τ 4.17 ms · 0.025 J · 10 µs 에 끊으면 10,000 V', () => {
    const t = transient('rl-on', 24, 48, 0.2);
    expect(f(t.tau * 1000, 2)).toBe('4.17');
    expect(t.final).toBe(0.5); expect(t.energy).toBeCloseTo(0.025, 12);
    expect(flyback(0.2, 0.5, 10e-6)).toBeCloseTo(10000, 6);
  });
});

describe('EL08 유도', () => {
  it('200회 · 0.01 Wb · 0.1 s → 20 V (자석 0.1 m 를 1 m/s 로) · Blv 0.8×0.3×5 = 1.2 V · 0.5×0.2×10 = 1 V', () => {
    const r = magnetPass(200, 0.01, 0.1, 1);
    expect(r.dt).toBeCloseTo(0.1, 12); expect(r.e).toBeCloseTo(20, 9);
    expect(magnetPass(200, 0.01, 0.1, 2).e).toBeCloseTo(40, 9);
    expect(blv(0.8, 0.3, 5)).toBeCloseTo(1.2, 12); expect(blv(0.5, 0.2, 10)).toBeCloseTo(1, 12);
  });
});

describe('EL13 권수비', () => {
  it('1,100:120 · 220 V → 24 V · 12 Ω 부하 2 A ↔ 0.218 A · 48 VA · a² 84.03 · 1,008 Ω', () => {
    const r = xfmr(220, 1100, 120, 12, 60);
    expect(r.V2).toBeCloseTo(24, 9); expect(r.I2).toBeCloseTo(2, 9);
    expect(f(r.I1, 3)).toBe('0.218'); expect(r.S).toBeCloseTo(48, 9);
    expect(f(r.a, 3)).toBe('9.167'); expect(f(r.a ** 2, 2)).toBe('84.03'); expect(f(r.Z1, 0)).toBe('1,008');
  });
  it('거꾸로 물리면 220 × 1,100 ÷ 120 ≈ 2,017 V · Φm 60 Hz 0.751 · 50 Hz 0.901 mWb', () => {
    expect(f(xfmr(220, 120, 1100, 1e9, 60).V2, 0)).toBe('2,017');
    expect(f(xfmr(220, 1100, 120, 12, 60).phi * 1000, 3)).toBe('0.751');
    expect(f(xfmr(220, 1100, 120, 12, 50).phi * 1000, 3)).toBe('0.901');
  });
});

describe('EL18 정류', () => {
  it('24 V 평균: 브리지 21.6 · 반파 10.8 · 평활 꼭대기 33.9 − 1.4 = 32.5 V', () => {
    const b = rectify('bridge', 24, 60, 0.0047, 2, 0.7), h = rectify('half', 24, 60, 0.0047, 2, 0.7);
    expect(f(b.avg, 1)).toBe('21.6'); expect(f(h.avg, 1)).toBe('10.8');
    expect(f(Math.SQRT2 * 24, 1)).toBe('33.9'); expect(f(b.peak, 1)).toBe('32.5');
    expect(Math.round(Math.SQRT2 * 220)).toBe(311);
  });
  it('리플 I ÷ (2fC): 2 A·60 Hz·4,700 µF → 3.55 V · 10,000 µF 1.67 V · 반파 7.09 V', () => {
    expect(f(rectify('bridge', 24, 60, 0.0047, 2, 0.7).ripple, 2)).toBe('3.55');
    expect(f(rectify('bridge', 24, 60, 0.01, 2, 0.7).ripple, 2)).toBe('1.67');
    expect(f(rectify('half', 24, 60, 0.0047, 2, 0.7).ripple, 2)).toBe('7.09');
  });
  it('시간 흉내의 리플은 어림식보다 조금 작다(재충전 시간만큼) — 80~100 %', () => {
    for (const k of ['bridge', 'half'] as const) {
      const pts = smoothWave(k, 24, 60, 0.7, 0.0047, 2, 0.1, 6000).filter((p) => p.t > 0.05);
      const vs = pts.map((p) => p.v); const pp = Math.max(...vs) - Math.min(...vs);
      const est = rectify(k, 24, 60, 0.0047, 2, 0.7).ripple;
      expect(pp).toBeLessThanOrEqual(est * 1.001); expect(pp).toBeGreaterThan(est * 0.8);
    }
  });
});

describe('EL19 듀티비–온도', () => {
  const base = { P: 3000, duty: 0.4, period: 2, tau: 300, rise: 300, Ta: 25, cutoff: 250, ssrShort: false, tEnd: 3000 };
  it('3 kW · 2 s 중 0.8 s → 40 % → 1.2 kW · 평균 온도 25 + 0.4 × 300 = 145 °C', () => {
    const r = heaterSim(base);
    expect(r.Pavg).toBeCloseTo(1200, 9); expect(r.Tmean).toBeCloseTo(145, 9);
    const tail = r.pts.filter((p) => p.t > 2800).map((p) => p.T);
    const mean = tail.reduce((a, b) => a + b, 0) / tail.length;
    expect(mean).toBeCloseTo(145, 0);
    expect(r.tripAt).toBeNull();
  });
  it('출렁임: 주기가 τ 보다 짧으면 ≈ rise·D(1−D)·T/τ, 시뮬레이션과 맞다', () => {
    expect(heaterRipple(300, 0.4, 2, 300)).toBeCloseTo(300 * 0.4 * 0.6 * 2 / 300, 2);
    const r = heaterSim({ ...base, period: 60 });
    const tail = r.pts.filter((p) => p.t > 2400).map((p) => p.T);
    expect(Math.max(...tail) - Math.min(...tail)).toBeCloseTo(r.ripple, 0);
  });
  it('SSR 단락 → 계속 올라 과온 차단(250 °C)에서 끊김 · 그 뒤 내려감', () => {
    const r = heaterSim({ ...base, ssrShort: true });
    expect(r.tripAt).not.toBeNull();
    // 25 + 300(1 − e^(−t/300)) = 250 → t = 300 ln 4 ≈ 415.9 s
    expect(r.tripAt!).toBeCloseTo(300 * Math.log(4), 0);
    expect(r.pts[r.pts.length - 1].T).toBeLessThan(250);
  });
  it('10 s 주기 → 하루 8,640회 → 100만 회 약 116일', () => {
    const s = switching(10, 1e6);
    expect(s.perDay).toBe(8640); expect(Math.round(s.days)).toBe(116);
  });
});

describe('EL27·SF05 고장 전류', () => {
  const base: EarthIn = { sys: 'TT', U0: 220, RB: 10, RA: 40, Zs: 0.6, Rpe: 0.3, Rbody: 1000, touch: false, In: 20, mult: 10, rcd: null };
  it('TN: 220 ÷ 0.6 = 366.7 A ≥ 200 A → 순간 동작 · 외함 110 V', () => {
    const r = earthFault({ ...base, sys: 'TN' });
    expect(f(r.If, 1)).toBe('366.7'); expect(f(r.Vencl, 0)).toBe('110'); expect(r.mcbTrips).toBe(true);
  });
  it('TT: 4.4 A < 200 A → 못 끊음 · 외함 176 V · 30 mA 누전차단기는 동작 · R_A 최대 약 1,667 Ω', () => {
    const r = earthFault(base);
    expect(f(r.If, 1)).toBe('4.4'); expect(f(r.Vencl, 0)).toBe('176'); expect(r.mcbTrips).toBe(false); expect(r.cleared).toBe(false);
    expect(earthFault({ ...base, rcd: 0.03 }).rcdTrips).toBe(true);
    expect(f(ttRaMax(0.03), 0)).toBe('1,667');
  });
  it('SF05: 만지면 병렬까지 약 175 mA · R_A 4 Ω 이면 62.9 V · 접지 없으면 218 mA', () => {
    expect(f(earthFault({ ...base, touch: true }).Ibody * 1000, 0)).toBe('175');
    expect(f(earthFault({ ...base, RA: 4 }).Vencl, 1)).toBe('62.9');
    const no = earthFault({ ...base, sys: 'TT-noPE', touch: true });
    expect(f(no.Ibody * 1000, 0)).toBe('218');
    expect(earthFault({ ...base, sys: 'TT-noPE' }).Vencl).toBe(220);
  });
});
