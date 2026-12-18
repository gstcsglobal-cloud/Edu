// 퀜치 — TH21 레슨 숫자와 대조
import { describe, it, expect } from 'vitest';
import { quenchNeed, quenchOut, waterTakes, type QuenchIn } from './quench';

const ok = <T extends { ok: boolean }>(r: T | { ok: false; errors: string[] }) => { if (!r.ok) throw new Error((r as { errors: string[] }).errors.join(' ')); return r as T; };
const P: QuenchIn = { mg: 0.010, cpg: 1.15, Mg: 28.96, Tin: 1000, Tw: 25, P: 101.325 };

describe('TH21 퀜치', () => {
  it('물 1 kg 2,770.5 kJ', () => expect(waterTakes(25, 200)).toBeCloseTo(2770.5, 9));
  it('풀이 ①: 9.2 kW · 0.00332 kg/s · 11.95 kg/h · 0.20 L/min · 몰분율 0.348 · 이슬점 72.9 °C', () => {
    const r = ok(quenchNeed(P, 200));
    expect(r.Q).toBeCloseTo(9.2, 9);
    expect(r.mw.toFixed(5)).toBe('0.00332');
    expect(r.kgh.toFixed(2)).toBe('11.95');
    expect(r.lpm.toFixed(2)).toBe('0.20');
    expect(r.y.toFixed(3)).toBe('0.348');
    expect(r.Td.toFixed(1)).toBe('72.9');
  });
  it('배기 1 kg 비교: 0.33 kg · 데우기만 2.93 kg(8.8배) · 공기 5.2 kg · 부피 0.37·0.57배', () => {
    const r = ok(quenchNeed({ ...P, mg: 1 }, 200));
    expect(r.mw.toFixed(2)).toBe('0.33');
    expect(r.sensOnly.toFixed(2)).toBe('2.93');
    expect((r.sensOnly / r.mw).toFixed(1)).toBe('8.8');
    expect(r.airKg.toFixed(1)).toBe('5.2');
    expect(r.volRatio.toFixed(2)).toBe('0.37');
    expect(ok(quenchNeed(P, 200)).volRatioWet.toFixed(2)).toBe('0.57');
  });
  it('풀이 ②: 물 0.10 L/min → 출구 약 509 °C · 5.65 kW', () => {
    const r = ok(quenchOut(P, 0.1));
    expect(Math.round(r.Tout)).toBe(509);
    expect(r.Q.toFixed(2)).toBe('5.65');
    expect(r.valid).toBe(true);
  });
  it('q4: 0.020 kg/s 900 → 200 °C → 20.9 kg/h', () => {
    expect(ok(quenchNeed({ ...P, mg: 0.02, Tin: 900 }, 200)).kgh.toFixed(1)).toBe('20.9');
  });
  it('물이 너무 많으면 장부가 맞지 않는다고 밝힌다', () => {
    expect(ok(quenchOut(P, 1)).valid).toBe(false);
    expect(quenchNeed(P, 90).ok).toBe(false);
  });
});
