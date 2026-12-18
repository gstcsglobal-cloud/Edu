// 배관 프로파일·결로 — TH22 레슨 숫자와 대조, 핀 해석해와 수치해 대조
import { describe, it, expect } from 'vitest';
import { pipeLoss, condense, profile, pipeR, finMid } from './pipe';

const ok = <T extends { ok: boolean }>(r: T | { ok: false; errors: string[] }) => { if (!r.ok) throw new Error((r as { errors: string[] }).errors.join(' ')); return r as T; };

describe('TH22 열손실·결로', () => {
  it('풀이 ①: 맨 관 157.1 W/m · 30 mm 31.5 W/m·겉 35.0 °C · 8 m 252 W · 50 mm 24.0 W/m', () => {
    expect(ok(pipeLoss(0.02, 0, 0.04, 10, 150, 25, 0)).q.toFixed(1)).toBe('157.1');
    const a = ok(pipeLoss(0.02, 0.03, 0.04, 10, 150, 25, 8));
    expect(a.R.toFixed(3)).toBe('3.964');
    expect(a.q.toFixed(1)).toBe('31.5');
    expect(a.Ts.toFixed(1)).toBe('35.0');
    expect(Math.round(a.P)).toBe(252);
    expect(ok(pipeLoss(0.02, 0.05, 0.04, 10, 150, 25, 0)).q.toFixed(1)).toBe('24.0');
  });
  it('풀이 ②: 25 °C 60 % → 1.902 kPa · 이슬점 16.7 °C · 맨 관 결로 · 보온 10 mm 22.5 °C · 4.66 W/m', () => {
    const r = ok(condense(25, 60, 15, 0.02, 0.01, 0.04, 10));
    expect(r.pv.toFixed(3)).toBe('1.902');
    expect(r.td.toFixed(1)).toBe('16.7');
    expect(r.bareWet).toBe(true);
    expect(r.Ts.toFixed(1)).toBe('22.5');
    expect(r.wet).toBe(false);
    expect(r.q.toFixed(2)).toBe('4.66');
  });
});

describe('길이 방향 프로파일', () => {
  const R = pipeR(0.02, 0.03, 0.04, 10).R;
  const base = { seg: 1, Tset: 150, Ta: 25, R, kw: 14.9, ro: 0.02, tw: 0.002 };
  it('모두 켜면 어디나 설정 온도', () => {
    const r = ok(profile({ ...base, on: [true, true, true] }));
    expect(Math.max(...r.T.map((t) => Math.abs(t - 150)))).toBeLessThan(1e-9);
    expect(r.cold).toEqual([]);
  });
  it('가운데 구간이 꺼지면 그 가운데가 가장 차갑고, 핀 해석해 θ/cosh(mL/2) 와 맞다', () => {
    for (const seg of [0.2, 0.5, 1]) {
      const r = ok(profile({ ...base, seg, on: [true, false, true], n: 200 }));
      expect(r.cold).toHaveLength(1);
      expect(r.cold[0].x).toBeCloseTo(1.5 * seg, 6);
      const exact = finMid(150, 25, r.m, seg);
      expect(Math.abs(r.cold[0].T - exact)).toBeLessThan(0.05);
    }
    // 1 m 가 꺼지면 거의 주위 온도까지(이 단면에서 1/m ≈ 0.12 m)
    const r = ok(profile({ ...base, on: [true, false, true] }));
    expect(r.L1).toBeGreaterThan(0.1);
    expect(r.L1).toBeLessThan(0.15);
    expect(r.Tmin).toBeLessThan(30);
  });
  it('끝 구간이 꺼지면(끝은 단열) 끝이 가장 차갑고 해석해 θ/cosh(mL) 와 맞다', () => {
    const r = ok(profile({ ...base, seg: 0.3, on: [true, false], n: 300 }));
    expect(r.xMin).toBeCloseTo(0.6, 9);
    expect(Math.abs(r.Tmin - (25 + 125 / Math.cosh(r.m * 0.3)))).toBeLessThan(0.05);
  });
  it('벽 두께가 반지름 이상이면 거절', () => expect(profile({ ...base, tw: 0.03, on: [true] }).ok).toBe(false));
});
