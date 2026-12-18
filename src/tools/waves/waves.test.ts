import { describe, expect, it } from 'vitest';
import {
  aliasFreq, beat, divsPerPeriod, fftResolution, harmonicReport, numericRms, nyquistOk, recordFor, rlcSeries, rmsWithHarmonics,
  scopeFreq, shapeAt, squareCoeffs, squareOvershoot, squarePartial, synth, thd, threePhase, unbalance, waveStats,
} from './waves';

describe('파형과 실효값 (MA21·EL09)', () => {
  it('220 V 사인파: 최댓값 311 V · pk-pk 622 V · 평균값 198 V', () => {
    const s = waveStats('sine', 220 * Math.SQRT2, 60);
    expect(s.peak).toBeCloseTo(311.1, 1);
    expect(Math.round(s.pp)).toBe(622);
    expect(s.rms).toBeCloseTo(220, 10);
    expect(Math.round(s.avgRect)).toBe(198);
    expect(s.T * 1000).toBeCloseTo(16.67, 2);
  });
  it('파고율: 사인 √2 = 1.414 · 네모 1.0 · 세모 √3 = 1.732, 파형률 사인 1.111', () => {
    expect(waveStats('sine', 1, 50).crest).toBeCloseTo(Math.SQRT2, 12);
    expect(waveStats('square', 1, 50).crest).toBe(1);
    expect(waveStats('triangle', 1, 50).crest).toBeCloseTo(1.732, 3);
    expect(waveStats('sine', 1, 50).form).toBeCloseTo(1.111, 3);
    expect(waveStats('triangle', 1, 50).rms).toBeCloseTo(0.577, 3);
  });
  it('식으로 낸 실효값 = 수치(제곱→평균→제곱근)', () => {
    for (const sh of ['sine', 'square', 'triangle'] as const) {
      expect(numericRms((x) => shapeAt(sh, x))).toBeCloseTo(waveStats(sh, 1, 1).rms, 3);
    }
  });
  it('MA21: 4.5 mm/s rms → 최댓값 6.36 · pk-pk 12.7 (pk-pk ≈ 2.83 × rms)', () => {
    const s = waveStats('sine', 4.5 * Math.SQRT2, 40, 'mm/s');
    expect(s.peak).toBeCloseTo(6.36, 2);
    expect(s.pp).toBeCloseTo(12.7, 1);
    expect(s.pp / s.rms).toBeCloseTo(2.83, 2);
  });
  it('EL30 오실로스코프: 4칸 × 5 ms = 20 ms → 50 Hz · 60 Hz 는 약 3.3칸', () => {
    expect(scopeFreq(4, 5)).toBe(50);
    expect(divsPerPeriod(60, 5)).toBeCloseTo(3.33, 2);
  });
});

describe('페이저 R–L–C (EL10·EL11)', () => {
  it('0.1 H: 60 Hz 37.7 Ω · 50 Hz 31.4 Ω / 100 µF: 60 Hz 26.5 Ω · 50 Hz 31.8 Ω', () => {
    expect(rlcSeries({ R: 1, Lm: 100, Cu: 0, f: 60, V: 1 }).XL).toBeCloseTo(37.7, 1);
    expect(rlcSeries({ R: 1, Lm: 100, Cu: 0, f: 50, V: 1 }).XL).toBeCloseTo(31.4, 1);
    expect(rlcSeries({ R: 1, Lm: 0, Cu: 100, f: 60, V: 1 }).XC).toBeCloseTo(26.5, 1);
    expect(rlcSeries({ R: 1, Lm: 0, Cu: 100, f: 50, V: 1 }).XC).toBeCloseTo(31.8, 1);
  });
  it('EL10 풀이 ①: R 30 Ω + X_L 40 Ω(106.1 mH, 60 Hz), 220 V → Z 50 Ω · I 4.4 A · θ 53.13° 지상 · 132 V · 176 V', () => {
    const L = (40 / (2 * Math.PI * 60)) * 1000;
    expect(L).toBeCloseTo(106.1, 1);
    const r = rlcSeries({ R: 30, Lm: L, Cu: 0, f: 60, V: 220 });
    expect(r.Z).toBeCloseTo(50, 9);
    expect(r.I).toBeCloseTo(4.4, 9);
    expect(r.thetaDeg).toBeCloseTo(53.13, 2);
    expect(r.kind).toBe('지상');
    expect(r.VR).toBeCloseTo(132, 6);
    expect(r.VL).toBeCloseTo(176, 6);
    expect(r.PF).toBeCloseTo(0.6, 9);
  });
  it('EL10 풀이 ②: R 2 Ω, 1 mH, 10 µF → f₀ ≈ 1,591.5 Hz, 공진 때 I = 5 A, 동상', () => {
    const r0 = rlcSeries({ R: 2, Lm: 1, Cu: 10, f: 60, V: 10 });
    expect(r0.f0!).toBeCloseTo(1591.5, 1);
    const r = rlcSeries({ R: 2, Lm: 1, Cu: 10, f: r0.f0!, V: 10 });
    expect(r.I).toBeCloseTo(5, 6);
    expect(r.kind).toBe('동상');
    expect(r.VL).toBeCloseTo(50, 3);
  });
  it('커패시터가 이기면 진상, 단락(Z = 0)은 거부', () => {
    expect(rlcSeries({ R: 10, Lm: 0, Cu: 100, f: 60, V: 220 }).kind).toBe('진상');
    expect(rlcSeries({ R: 0, Lm: 0, Cu: 0, f: 60, V: 220 }).ok).toBe(false);
  });
});

describe('3상 (EL12·EL30)', () => {
  it('평형 220 V → 선간 √3 × 220 ≈ 381 V, 세 상의 합 0', () => {
    const t = threePhase([220, 220, 220]);
    for (const v of t.line) expect(v).toBeCloseTo(381.05, 2);
    expect(t.residual).toBeLessThan(1e-9);
    expect(t.ub.pct).toBe(0);
  });
  it('EL30 ①: 31·30·29 A → 3.3 %', () => {
    expect(unbalance([31, 30, 29]).pct).toBeCloseTo(3.33, 2);
  });
  it('EL30 ②: 10.4·10.0·9.0 A → 평균 9.8 A, 가장 먼 차이 0.8 A → 8.2 % (함정 14.3 %)', () => {
    const u = unbalance([10.4, 10.0, 9.0]);
    expect(u.avg).toBeCloseTo(9.8, 10);
    expect(u.maxDev).toBeCloseTo(0.8, 10);
    expect(u.pct).toBeCloseTo(8.16, 2);
    expect(u.naivePct).toBeCloseTo(14.3, 1);
  });
  it('한 상만 작으면 합이 0 이 아니다(그 차이만큼)', () => {
    expect(threePhase([220, 220, 200]).residual).toBeCloseTo(20, 9);
  });
});

describe('고조파·푸리에 (EL14·MA21)', () => {
  it('EL14 예: 220 V 에 5차 11 V, 7차 6.6 V → THD 5.83 % (그냥 더하면 8 %), 실효 220.4 V', () => {
    expect(thd(220, [11, 6.6]) * 100).toBeCloseTo(5.83, 2);
    const r = harmonicReport(220, [{ h: 5, amp: 0.05, phaseDeg: 0 }, { h: 7, amp: 0.03, phaseDeg: 0 }], 60);
    expect(r.thdPct).toBeCloseTo(5.83, 2);
    expect(r.naivePct).toBeCloseTo(8.0, 6);
    expect(r.rms).toBeCloseTo(220.4, 1);
    expect(r.rows[0].f).toBe(300);
  });
  it('EL14 풀이 ②: 40 A + 12·8·4 A → THD 37.4 %, 실효 42.7 A (함정 60 %)', () => {
    expect(thd(40, [12, 8, 4]) * 100).toBeCloseTo(37.4, 1);
    expect(rmsWithHarmonics(40, [12, 8, 4])).toBeCloseTo(42.7, 1);
    const r = harmonicReport(40, [{ h: 5, amp: 0.3, phaseDeg: 0 }, { h: 7, amp: 0.2, phaseDeg: 0 }, { h: 11, amp: 0.1, phaseDeg: 0 }], 60, 'A');
    expect(r.naivePct).toBeCloseTo(60, 6);
  });
  it('EL14: 전류 THD 80 % → 실효 1.281 배', () => {
    expect(rmsWithHarmonics(1, [0.8])).toBeCloseTo(1.281, 3);
  });
  it('MA21 네모파 계수 4/(πn): 1.27 · 0.42 · 0.25', () => {
    const c = squareCoeffs(3);
    expect(c.map((x) => x.n)).toEqual([1, 3, 5]);
    expect(c[0].c).toBeCloseTo(1.27, 2);
    expect(c[1].c).toBeCloseTo(0.42, 2);
    expect(c[2].c).toBeCloseTo(0.25, 2);
    expect(squarePartial(Math.PI / 2, 2000)).toBeCloseTo(1, 2);
  });
  it('깁스: 항을 늘려도 점프(2)의 약 9 % 튀어나옴이 남는다', () => {
    expect((squareOvershoot(50) - 1) / 2).toBeCloseTo(0.0895, 2);
  });
  it('synth: 기본파 + 3차', () => {
    expect(synth(Math.PI / 2, [{ h: 3, amp: 0.5, phaseDeg: 0 }])).toBeCloseTo(0.5, 10);
  });
});

describe('샘플링·맥놀이 (MA21·IN20)', () => {
  it('나이퀴스트: 40 Hz 를 50 Hz 로 찍으면 10 Hz 로 보인다, 80 Hz 를 넘겨 찍으면 그대로', () => {
    expect(nyquistOk(40, 50)).toBe(false);
    expect(aliasFreq(40, 50)).toBeCloseTo(10, 10);
    expect(nyquistOk(40, 80)).toBe(false);
    expect(nyquistOk(40, 81)).toBe(true);
    expect(aliasFreq(40, 101)).toBeCloseTo(40, 10);
    expect(aliasFreq(60, 60)).toBe(0);
  });
  it('MA21 풀이 ②: 2,400·2,370 rpm, 3.0·2.0 mm/s → 0.5 Hz, 2 s, 1.0 ~ 5.0 mm/s, 기록 ≥ 2 s', () => {
    const b = beat(2400, 2370, 3, 2);
    expect(b.f1).toBe(40);
    expect(b.f2).toBeCloseTo(39.5, 12);
    expect(b.fb).toBeCloseTo(0.5, 12);
    expect(b.Tb).toBeCloseTo(2, 12);
    expect(b.max).toBe(5);
    expect(b.min).toBe(1);
    expect(recordFor(0.5)).toBe(2);
    expect(fftResolution(2)).toBe(0.5);
  });
});
