import { describe, expect, it } from 'vitest';
import { combustion, DISSOCIATION_NOTE } from '../engine';
import { extraNotes, fmt, fmtLambda, OUT_OF_RANGE, parseLpm, PRESETS, stoichLines, verdict } from './calcView';

const run = (i: { fuel: number; o2: number; cda: number; n2: number }) => combustion({ fuelLpm: i.fuel, o2Lpm: i.o2, cdaLpm: i.cda, n2Lpm: i.n2 });

describe('calcView', () => {
  it('NaN/Infinity never render as numbers', () => {
    expect(fmt(NaN)).toBe(OUT_OF_RANGE);
    expect(fmt(Infinity)).toBe(OUT_OF_RANGE);
    expect(fmt(2325.4, 0)).toBe('2,325');
  });
  it('soot region (λ<0.75) flame → 계산 범위 밖', () => {
    const r = run({ fuel: 10, o2: 0, cda: 60, n2: 0 });
    expect(r.lambda).toBeLessThan(0.75);
    expect(fmt(r.flameK, 0)).toBe(OUT_OF_RANGE);
    expect(fmt(r.exhaustLpm, 1)).toBe(OUT_OF_RANGE);
    expect(verdict(r.lambda).tone).toBe('rich');
  });
  it('presets: methane-air stoich ≈ λ 1.000, 5.97 kW, ≈2325 K; N2 dilution is cooler', () => {
    const [air, oxy, dil] = PRESETS.map((p) => run(p.inputs));
    expect(fmtLambda(air.lambda)).toBe('1.000');
    expect(verdict(air.lambda).tone).toBe('stoich');
    expect(air.kW).toBeCloseTo(5.97, 2);
    expect(Math.abs(air.flameK - 2325)).toBeLessThan(5);
    expect(oxy.lambda).toBeCloseTo(1, 10);
    expect(oxy.flameK).toBeGreaterThan(air.flameK);
    expect(dil.flameK).toBeLessThan(air.flameK);
  });
  it('verdicts', () => {
    expect(verdict(Infinity).tone).toBe('none');
    expect(verdict(1.2).tone).toBe('lean');
    expect(verdict(0.9).tone).toBe('rich');
  });
  it('dissociation note is separated; stoich lines mention 2 × CH4', () => {
    const inp = PRESETS[0].inputs;
    const r = run(inp);
    expect(r.notes).toContain(DISSOCIATION_NOTE);
    expect(extraNotes(r)).not.toContain(DISSOCIATION_NOTE);
    const lines = stoichLines(inp, r);
    expect(lines.some((l) => l.includes('필요 O2 = 2 × CH4 = 2 × 10 = 20 LPM'))).toBe(true);
  });
  it('parseLpm', () => {
    expect(parseLpm('12.5')).toBe(12.5);
    expect(parseLpm('-3')).toBe(0);
    expect(parseLpm('abc')).toBe(0);
    expect(parseLpm('1,000')).toBe(1000);
  });
});
