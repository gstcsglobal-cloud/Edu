import { describe, expect, it } from 'vitest';
import { convert, DEFAULT_CONVERT, gramsPerHour, sanitizeConvert, toNm3h, gasOf, type ConvertInput } from './convert';
import { ppmToMgNm3, MOLAR_MASS } from '../engine';

const base: ConvertInput = { ...DEFAULT_CONVERT, o2On: false, flowOn: false, basis: 'dry', unit: 'ppm', refT: 0 };

describe('convert — 단위', () => {
  it('CO 1 ppm = 1.250 mg/Nm³ (28.010 ÷ 22.414)', () => {
    const r = convert({ ...base, gas: 'CO', value: 1 });
    expect(r.mgDry.toFixed(3)).toBe('1.250');
  });
  it('NO2 1 ppm ≈ 2.05 mg/Nm³ — 22.414 로 2.053, 시험 관례 22.4 로 2.054', () => {
    const r = convert({ ...base, gas: 'NO2', value: 1 });
    expect(r.mgDry).toBeCloseTo(2.054, 2);
    expect(r.mgDry.toFixed(4)).toBe('2.0526');
    expect(ppmToMgNm3(1, MOLAR_MASS.NO2, 22.4).toFixed(3)).toBe('2.054');
  });
  it('mg 입력은 같은 기준 온도의 몰부피로 ppm 이 된다(왕복 일치)', () => {
    const r = convert({ ...base, gas: 'SO2', unit: 'mg', value: 100, refT: 20 });
    expect(r.mgDryRefT).toBeCloseTo(100, 9);
    expect(r.ppmDry).toBeCloseTo(100 * 24.055 / MOLAR_MASS.SO2, 9);
    // 같은 ppm 을 0 °C 로 보면 mg 값이 더 크다(같은 몰수가 더 작은 부피)
    expect(r.mgDry).toBeGreaterThan(100);
  });
  it('CO2·O2 몰질량은 IUPAC 원자량으로', () => {
    expect(gasOf('CO2').M).toBeCloseTo(12.011 + 2 * 15.999, 3);
    expect(gasOf('O2').M).toBeCloseTo(2 * 15.999, 3);
  });
});

describe('convert — wet/dry', () => {
  it('wet 50 ppm @ H2O 18 % → 61.0 ppm dry', () => {
    const r = convert({ ...base, basis: 'wet', value: 50, h2oPct: 18 });
    expect(r.ppmDry.toFixed(1)).toBe('61.0');
    expect(r.ppmWet).toBe(50);
  });
  it('dry 입력은 그대로, wet 은 ×(1−h)', () => {
    const r = convert({ ...base, basis: 'dry', value: 61, h2oPct: 18 });
    expect(r.ppmDry).toBe(61);
    expect(r.ppmWet).toBeCloseTo(50.02, 2);
  });
  it('수분 100 % 이상은 오류', () => {
    expect(convert({ ...base, h2oPct: 100 }).ok).toBe(false);
  });
});

describe('convert — 표준산소 보정', () => {
  it('40 ppm @15 % O2 → 4 % 기준: 113.3 (21) / 114.6 (20.9)', () => {
    const kr = convert({ ...base, value: 40, o2On: true, o2Meas: 15, o2Ref: 4, air: 21 });
    const us = convert({ ...base, value: 40, o2On: true, o2Meas: 15, o2Ref: 4, air: 20.9 });
    expect(kr.ppmDryO2.toFixed(1)).toBe('113.3');
    expect(us.ppmDryO2.toFixed(1)).toBe('114.6');
    expect(kr.o2Factor).toBeCloseTo(17 / 6, 12);
    expect(kr.o2Status).toBe('ok');
  });
  it('O2 ≥ 19 % 는 경고, ≥ 공기 값은 계산 거부', () => {
    const hi = convert({ ...base, value: 40, o2On: true, o2Meas: 19.5, o2Ref: 4, air: 21 });
    expect(hi.o2Status).toBe('high');
    expect(hi.o2Factor).toBeCloseTo(17 / 1.5, 9);
    expect(hi.warnings.join(' ')).toMatch(/폭발적/);
    const bad = convert({ ...base, value: 40, o2On: true, o2Meas: 21, o2Ref: 4, air: 21 });
    expect(bad.o2Status).toBe('invalid');
    expect(Number.isNaN(bad.ppmDryO2)).toBe(true);
    // 20.9 기준이면 20.95 도 무효
    expect(convert({ ...base, o2On: true, o2Meas: 20.95, o2Ref: 4, air: 20.9 }).o2Status).toBe('invalid');
  });
  it('계산 과정은 wet → dry → O2 → mg 순서', () => {
    const r = convert({ ...base, basis: 'wet', value: 50, h2oPct: 18, o2On: true, o2Meas: 15, o2Ref: 4, flowOn: true });
    const idx = ['②', '③', '④', '⑤'].map((k) => r.steps.findIndex((s) => s.includes(k)));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });
});

describe('convert — 절대량', () => {
  it('CO 100 ppm dry × 100 Nm³/h dry = 12.5 g/h', () => {
    const r = convert({ ...base, gas: 'CO', value: 100, flowOn: true, flow: 100, flowUnit: 'Nm3h', flowBasis: 'dry' });
    expect(r.gPerH.toFixed(1)).toBe('12.5');
    expect(r.kgPerDay).toBeCloseTo(12.5 * 24 / 1000, 2);
  });
  it('희석해도 절대량은 그대로: 농도 ½ × 유량 2배', () => {
    expect(gramsPerHour(50, 200, 28.01)).toBeCloseTo(gramsPerHour(100, 100, 28.01), 12);
  });
  it('wet 유량·wet 농도로 넣어도 같은 g/h', () => {
    const dry = convert({ ...base, gas: 'CO', value: 100, h2oPct: 18, flowOn: true, flow: 100, flowBasis: 'dry' });
    const wet = convert({ ...base, gas: 'CO', basis: 'wet', value: 82, h2oPct: 18, flowOn: true, flow: 100 / 0.82, flowBasis: 'wet' });
    expect(wet.gPerH).toBeCloseTo(dry.gPerH, 9);
  });
  it('O2 보정은 절대량을 바꾸지 않는다', () => {
    const a = convert({ ...base, value: 100, flowOn: true, flow: 100 });
    const b = convert({ ...base, value: 100, flowOn: true, flow: 100, o2On: true, o2Meas: 15, o2Ref: 4 });
    expect(b.gPerH).toBe(a.gPerH);
  });
  it('LPM → Nm³/h', () => {
    expect(toNm3h(1000, 'LPM')).toBeCloseTo(60, 12);
  });
});

describe('convert — 입력 기억', () => {
  it('깨진 값은 기본값으로', () => {
    expect(sanitizeConvert(null)).toEqual(DEFAULT_CONVERT);
    const s = sanitizeConvert({ gas: 'XX', value: -3, h2oPct: 150, air: 20.9, basis: 'wet' });
    expect(s.gas).toBe(DEFAULT_CONVERT.gas);
    expect(s.value).toBe(DEFAULT_CONVERT.value);
    expect(s.h2oPct).toBe(DEFAULT_CONVERT.h2oPct);
    expect(s.air).toBe(20.9);
    expect(s.basis).toBe('wet');
  });
  it('기본 공기 O2 는 21 (한국)', () => {
    expect(DEFAULT_CONVERT.air).toBe(21);
  });
});
