// c_p(T) — TH05 전문 층 숫자와 대조(같은 chem 엔진)
import { describe, it, expect } from 'vitest';
import { cpAt, heatUp, cpCurve } from './cpt';

const ok = <T extends { ok: boolean }>(r: T | { ok: false; errors: string[] }) => { if (!r.ok) throw new Error((r as { errors: string[] }).errors.join(' ')); return r as T; };

describe('TH05 c_p(T)', () => {
  it('N2 29.12 · 32.68 · 36.01 J/(mol·K) · k(298) 1.40 · k(1000 K) 1.34', () => {
    expect(cpAt('N2', 298.15).mol.toFixed(2)).toBe('29.12');
    expect(cpAt('N2', 1000).mol.toFixed(2)).toBe('32.68');
    expect(cpAt('N2', 2000).mol.toFixed(2)).toBe('36.01');
    expect(cpAt('N2', 298.15).k.toFixed(2)).toBe('1.40');
    expect(cpAt('N2', 1000).k.toFixed(2)).toBe('1.34');
  });
  it('기체마다 다른 k: Ar 20.79 → 1.67 · CO2 37.14 → 1.29 · O2 29.38', () => {
    expect(cpAt('Ar', 298.15).mol.toFixed(2)).toBe('20.79');
    expect(cpAt('Ar', 298.15).k.toFixed(2)).toBe('1.67');
    expect(cpAt('CO2', 298.15).mol.toFixed(2)).toBe('37.14');
    expect(cpAt('CO2', 298.15).k.toFixed(2)).toBe('1.29');
    expect(cpAt('O2', 298.15).mol.toFixed(2)).toBe('29.38');
    expect(cpAt('Ar', 298.15).inFit).toBe(true); // 기준 상태는 외삽 표시 안 함
  });
  it('25 → 300 °C: 다항식 288.8 vs 상수 1.04 → 286.0 kJ/kg (약 1 %)', () => {
    const r = ok(heatUp('N2', 25, 300, 1.04));
    expect(r.qPoly.toFixed(1)).toBe('288.8');
    expect(r.qConst.toFixed(1)).toBe('286.0');
    expect(Math.round(r.err * 100)).toBe(1);
  });
  it('25 → 1,000 °C: 1,091 vs 1,014 kJ/kg (7.1 %) · 평균 비열 1.119', () => {
    const r = ok(heatUp('N2', 25, 1000, 1.04));
    expect(Math.round(r.qPoly)).toBe(1091);
    expect(Math.round(r.qConst)).toBe(1014);
    expect((r.err * 100).toFixed(1)).toBe('7.1');
    expect(r.cpMean.toFixed(3)).toBe('1.119');
    expect(r.outOfFit).toBe(false);
  });
  it('곡선은 N2 에서 오르기만 · 범위 밖·거꾸로 거절', () => {
    const c = cpCurve('N2');
    for (let i = 1; i < c.length; i++) expect(c[i][1]).toBeGreaterThanOrEqual(c[i - 1][1] - 1e-9);
    expect(heatUp('N2', 300, 25, 1.04).ok).toBe(false);
    expect(heatUp('N2', 25, 4000, 1.04).ok).toBe(false);
  });
});
