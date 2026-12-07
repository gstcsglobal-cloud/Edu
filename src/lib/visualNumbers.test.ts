// 그림에 박힌 숫자가 맞는지 — 그림 주석에 적은 값과 대조.
import { describe, expect, it } from 'vitest';
import { pressureKPa } from '../components/visuals/GasPiston';
import { rateRatio } from '../components/visuals/Arrhenius';
import { lhvMJperM3, LHV_CH4_KJ_MOL, REF_NORMAL } from '../engine';

describe('visual numbers', () => {
  it('gas piston: 1 mol at 273.15 K and 22.414 L ≈ 101.3 kPa', () => {
    expect(pressureKPa(273.15, REF_NORMAL.vm)).toBeCloseTo(101.325, 1);
  });
  it('arrhenius 300→310 K ratios', () => {
    expect(rateRatio(50, 300, 310)).toBeCloseTo(1.91, 2);
    expect(rateRatio(100, 300, 310)).toBeCloseTo(3.64, 2);
  });
  it('energy diagram ΔH and mol bridge', () => {
    expect(LHV_CH4_KJ_MOL).toBeCloseTo(802.3, 1);
    expect(12.011 + 4 * 1.008).toBeCloseTo(16.04, 2);
    expect(lhvMJperM3()).toBeGreaterThan(35);
  });
  it('heat vs temp', () => {
    expect(1000 / (100 * 4.18)).toBeCloseTo(2.39, 2);
    expect(1000 / (100 * 0.45)).toBeCloseTo(22.2, 1);
  });
});

// Part 3 그림 숫자
import { LNG_HHV, LNG_LHV } from '../components/visuals/LngComposition';
import { AIR_PER_CH4, N2_PER_CH4 } from '../components/visuals/AirRequirement';
import { DILUTION_CASES } from '../components/visuals/Dilution';
import { STOICH_CH4_PCT } from '../components/visuals/Flammability';
import { GRI_MECH } from '../components/visuals/Mechanism';
import { thermalRateRatio } from '../components/visuals/NoxPaths';
import { PFC_EQUATIONS } from '../components/visuals/PfcDestruction';
import { LAMBDA_TICKS } from '../components/visuals/LambdaScale';
import { FLAMMABILITY, FLAMMABILITY_IEC, LOC, LNG_EXAMPLES } from '../engine';
import { isBalanced, parseEquation } from './balance';

describe('visual numbers — Part 3', () => {
  it('lng-composition: HHV 39.7 · LHV 35.8 MJ/Nm³, 예시 CH4 90–97 %', () => {
    expect(LNG_HHV).toBeCloseTo(39.7, 1);
    expect(LNG_LHV).toBeCloseTo(35.8, 1);
    for (const e of LNG_EXAMPLES) {
      expect(e.mix.CH4).toBeGreaterThanOrEqual(89);
      expect(e.mix.CH4).toBeLessThanOrEqual(97);
    }
  });
  it('air-requirement: 공기 9.52 = O2 2 + N2 7.52', () => {
    expect(AIR_PER_CH4).toBeCloseTo(9.52, 2);
    expect(N2_PER_CH4).toBeCloseTo(7.52, 2);
  });
  it('dilution: 2,325 K → ≈1,121 K (CH4 10 · CDA 95.24 · N2 200 LPM)', () => {
    expect(Math.round(DILUTION_CASES[0].K)).toBeGreaterThanOrEqual(2325);
    expect(Math.round(DILUTION_CASES[0].K)).toBeLessThanOrEqual(2326);
    expect(DILUTION_CASES[1].K).toBeCloseTo(1121, -1);
  });
  it('flammability: 5–15 vol%, IEC 4.4–17, 양론 9.5 %, LOC 12 %', () => {
    expect(FLAMMABILITY.CH4).toEqual({ lfl: 5, ufl: 15 });
    expect(FLAMMABILITY_IEC.CH4).toEqual({ lfl: 4.4, ufl: 17 });
    expect(STOICH_CH4_PCT).toBeCloseTo(9.5, 1);
    expect(LOC.CH4.n2).toBe(12);
  });
  it('mechanism: GRI-Mech 3.0 = 53 종 · 325 반응', () => {
    expect(GRI_MECH).toEqual({ species: 53, reactions: 325 });
  });
  it('nox-paths: 열적 NO 1,800 → 2,000 K 약 8.4 배', () => {
    expect(thermalRateRatio(1800, 2000)).toBeCloseTo(8.4, 1);
    // 그래프는 k(T)/k(2400 K): 낮은 온도일수록 0 에 가깝고 2,400 K 에서 1
    expect(thermalRateRatio(2400, 1400)).toBeLessThan(0.01);
    expect(thermalRateRatio(2400, 2400)).toBe(1);
  });
  it('pfc-destruction: 반응식 원자 수가 맞다', () => {
    for (const eq of PFC_EQUATIONS) {
      const { left, right } = parseEquation(eq);
      expect(isBalanced(left, right)).toBe(true);
    }
  });
  it('lambda-scale: 눈금 0.5–2, φ = 1/λ', () => {
    expect(LAMBDA_TICKS[0]).toBe(0.5);
    expect(LAMBDA_TICKS[LAMBDA_TICKS.length - 1]).toBe(2);
    expect(1 / 0.5).toBe(2);
  });
});

// Part 4 그림 숫자
import { MFC_CASES, MFC_SLM } from '../components/visuals/MfcUnits';
import { WET_DRY } from '../components/visuals/WetDry';
import { LFL_CH4, LFL_CH4_IEC, lelToVol, LEL_ALARMS_EXAMPLE } from '../components/visuals/LelMeter';
import { CASE_STEPS } from '../components/visuals/CaseTimeline';
import { REPORT_SECTIONS } from '../components/visuals/ReportTemplate';

describe('visual numbers — Part 4', () => {
  it('mfc-units: 10 SLM @0/20/25 °C = 10.00 / 9.32 / 9.16 NLPM (몰부피 비)', () => {
    expect(MFC_SLM).toBe(10);
    expect(MFC_CASES.map((c) => c.nlpm.toFixed(2))).toEqual(['10.00', '9.32', '9.16']);
    expect(10 * 22.414 / 24.055).toBeCloseTo(MFC_CASES[1].nlpm, 12);
  });
  it('wet-dry: 50 ppm wet @ H2O 18 % = 61.0 ppm dry', () => {
    expect(WET_DRY.dry.toFixed(1)).toBe('61.0');
  });
  it('lel-meter: 100 %LEL = 5.0 vol% (IEC 4.4), 20 %LEL = 1.0 vol% = 10,000 ppm', () => {
    expect(LFL_CH4).toBe(5);
    expect(LFL_CH4_IEC).toBe(4.4);
    expect(lelToVol(100)).toBe(5);
    expect(lelToVol(20) * 10000).toBeCloseTo(10000, 9);
    expect(lelToVol(10, LFL_CH4_IEC)).toBeCloseTo(0.44, 12);
    expect([...LEL_ALARMS_EXAMPLE]).toEqual([10, 25]);
  });
  it('case-timeline · report-template 순서', () => {
    expect(CASE_STEPS.map((s) => s.k)).toEqual(['증상', '데이터', '가설', '판별 측정', '원인', '조치', '검증']);
    expect(REPORT_SECTIONS.map((s) => s.h)).toEqual(['요약', '현상', '데이터(기준 명시)', '가설·판별', '근본 원인', '조치', '검증', '재발 방지']);
  });
});
