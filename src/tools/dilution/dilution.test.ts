// 레슨이 이미 쓴 숫자를 그대로 다시 낸다 — 도구와 레슨이 같은 답을 말해야 한다.
import { describe, it, expect } from 'vitest';
import {
  cycles, dilute, evapFromHeat, fmt, gasMix, gasNeed, lelToVol, loadBlowdown, mixStreams, neutralDose, spanBlend, wtMol,
  HFG, MOLAR, type DoseIn,
} from './dilution';

describe('① 가스 희석 — 섞으면 (MA03 · SE01 · SE05 · L30)', () => {
  it('MA03: NF3 1 SLM(100 %) + N2 100 SLM → 약 9,900 ppm (1 ÷ 101)', () => {
    const r = gasMix({ qs: 1, us: 'SLM', cs: 100, csU: 'pct', qd: 100, ud: 'SLM', cd: 0, cdU: 'ppm' });
    expect(r.ok).toBe(true);
    expect(r.frac * 1e6).toBeCloseTo(1e6 / 101, 6);
    expect(Math.round(r.frac * 1e6 / 100) * 100).toBe(9900);
    expect(r.ratio).toBeCloseTo(101, 9);
  });
  it('SE01: CF4 0.2 SLM + 퍼지 60 → 약 3,322 ppm, 희석 20 더 → 약 2,494 ppm', () => {
    const a = gasMix({ qs: 0.2, us: 'SLM', cs: 100, csU: 'pct', qd: 60, ud: 'SLM', cd: 0, cdU: 'ppm' });
    expect(Math.round(a.frac * 1e6)).toBe(3322);
    const b = gasMix({ qs: 0.2, us: 'SLM', cs: 100, csU: 'pct', qd: 80, ud: 'SLM', cd: 0, cdU: 'ppm' });
    expect(Math.round(b.frac * 1e6)).toBe(2494);
  });
  it('SE05: AsH3 5 sccm + N2 50 SLM → 약 100 ppm (단위 섞어 넣기)', () => {
    const r = gasMix({ qs: 5, us: 'sccm', cs: 100, csU: 'pct', qd: 50, ud: 'SLM', cd: 0, cdU: 'ppm' });
    expect(Math.round(r.frac * 1e6)).toBe(100);
    expect(r.notes.some((n) => n.startsWith('⚠'))).toBe(false); // 둘 다 표준 유량
  });
  it('L30: CO 50 ppm 100 LPM + N2 200 LPM → 16.7 ppm (3배 희석)', () => {
    const r = gasMix({ qs: 100, us: 'Lpm', cs: 50, csU: 'ppm', qd: 200, ud: 'Lpm', cd: 0, cdU: 'ppm' });
    expect(r.frac * 1e6).toBeCloseTo(16.667, 2);
    expect(r.ratio).toBeCloseTo(3, 9);
  });
  it('MA03: 1,000 ppm 1 L/min + 0 ppm 9 L/min → 100 ppm', () => {
    expect(gasMix({ qs: 1, us: 'Lpm', cs: 1000, csU: 'ppm', qd: 9, ud: 'Lpm', cd: 0, cdU: 'ppm' }).frac * 1e6).toBeCloseTo(100, 9);
  });
  it('%LEL 표시: H2 10 SLM + N2 990 → 1.0 vol% = 25 %LEL (LEL 4.0)', () => {
    const r = gasMix({ qs: 10, us: 'SLM', cs: 100, csU: 'pct', qd: 990, ud: 'SLM', cd: 0, cdU: 'ppm', lel: 4.0 });
    expect(r.pctLEL).toBeCloseTo(25, 9);
  });
  it('표준 유량과 실제 유량을 섞으면 경고', () => {
    const r = gasMix({ qs: 1, us: 'SLM', cs: 100, csU: 'pct', qd: 10, ud: 'Lpm', cd: 0, cdU: 'ppm' });
    expect(r.notes[0]).toMatch(/^⚠/);
  });
  it('잘못된 입력', () => {
    expect(gasMix({ qs: 0, us: 'SLM', cs: 100, csU: 'pct', qd: 1, ud: 'SLM', cd: 0, cdU: 'ppm' }).ok).toBe(false);
    expect(gasMix({ qs: 1, us: 'SLM', cs: 120, csU: 'pct', qd: 1, ud: 'SLM', cd: 0, cdU: 'ppm' }).ok).toBe(false);
    expect(gasMix({ qs: NaN, us: 'SLM', cs: 1, csU: 'pct', qd: 1, ud: 'SLM', cd: 0, cdU: 'ppm' }).ok).toBe(false);
  });
});

describe('① 가스 희석 — 묽힐 유량 (SE05)', () => {
  it('H2 10 SLM 을 25 %LEL(LEL 4.0 vol%)까지 → N2 990 SLM', () => {
    expect(lelToVol(4.0, 25)).toBeCloseTo(1.0, 9);
    const r = gasNeed({ qs: 10, us: 'SLM', cs: 100, csU: 'pct', target: 25, targetU: 'lel', lel: 4.0, cd: 0, cdU: 'ppm', outU: 'SLM' });
    expect(r.ok).toBe(true);
    expect(r.qd).toBeCloseTo(990, 9);
    expect(r.total).toBeCloseTo(1000, 9);
  });
  it('vol% 로 넣어도 같다 · Nm³/h 로 받기', () => {
    const r = gasNeed({ qs: 10, us: 'SLM', cs: 100, csU: 'pct', target: 1, targetU: 'pct', lel: NaN, cd: 0, cdU: 'ppm', outU: 'Nm3h' });
    expect(r.qd).toBeCloseTo(990 * 60 / 1000, 9);
  });
  it('L30 거꾸로: CO 50 ppm 100 LPM 을 16.67 ppm 으로 → 200 LPM', () => {
    const r = gasNeed({ qs: 100, us: 'Lpm', cs: 50, csU: 'ppm', target: 50 / 3, targetU: 'ppm', lel: NaN, cd: 0, cdU: 'ppm', outU: 'Lpm' });
    expect(r.qd).toBeCloseTo(200, 6);
  });
  it('희석 가스에도 농도가 있으면 Q₂ = Q₁(C₁ − C)/(C − C₂)', () => {
    // 1,000 ppm 1 L/min 을 100 ppm 이 섞인 가스로 400 ppm 까지: 1 × 600 ÷ 300 = 2 L/min
    const r = gasNeed({ qs: 1, us: 'Lpm', cs: 1000, csU: 'ppm', target: 400, targetU: 'ppm', lel: NaN, cd: 100, cdU: 'ppm', outU: 'Lpm' });
    expect(r.qd).toBeCloseTo(2, 9);
  });
  it('목표가 처음보다 높거나 희석 가스보다 낮으면 거절', () => {
    expect(gasNeed({ qs: 1, us: 'Lpm', cs: 50, csU: 'ppm', target: 60, targetU: 'ppm', lel: NaN, cd: 0, cdU: 'ppm', outU: 'Lpm' }).ok).toBe(false);
    expect(gasNeed({ qs: 1, us: 'Lpm', cs: 50, csU: 'ppm', target: 5, targetU: 'ppm', lel: NaN, cd: 10, cdU: 'ppm', outU: 'Lpm' }).ok).toBe(false);
  });
});

describe('① 스팬 가스 — 두 MFC (MA03 풀이 ①)', () => {
  it('1,000 ppm 용기로 50 ppm 2.0 L/min → 표준 가스 0.10 + N2 1.90, 20배', () => {
    const r = spanBlend({ cs: 1000, csU: 'ppm', target: 50, targetU: 'ppm', qt: 2.0, u: 'Lpm' });
    expect(r.qs).toBeCloseTo(0.1, 9);
    expect(r.qd).toBeCloseTo(1.9, 9);
    expect(r.ratio).toBeCloseTo(20, 9);
  });
  it('유량 차이가 50배를 넘으면 MFC 범위 경고', () => {
    const r = spanBlend({ cs: 1, csU: 'pct', target: 50, targetU: 'ppm', qt: 2, u: 'SLM' }); // 200배
    expect(r.notes[0]).toMatch(/^⚠/);
  });
});

describe('② 두 흐름 섞기 (MA20 · TH01 · MA03)', () => {
  it('MA20 (가): 30 °C 200 kg + 10 °C 50 kg → 26 °C', () => {
    expect(mixStreams({ m: 200, t: 30 }, { m: 50, t: 10 }).temp).toBeCloseTo(26, 9);
  });
  it('MA20 (나): 쇠 5 kg(0.45) 200 °C + 물 20 kg 20 °C → 약 24.7 °C · 질량 평균 56 °C 는 틀림', () => {
    const r = mixStreams({ m: 5, t: 200, cp: 0.45 }, { m: 20, t: 20, cp: 4.18 });
    expect(r.temp!.toFixed(1)).toBe('24.7');
    expect(r.naiveTemp).toBeCloseTo(56, 9);
  });
  it('TH01: 20 °C 3 kg + 80 °C 1 kg → 35 °C', () => {
    expect(mixStreams({ m: 3, t: 20 }, { m: 1, t: 80 }).temp).toBeCloseTo(35, 9);
  });
  it('농도: 1,000 ppm 1 + 0 ppm 9 → 100 · 농도와 온도를 같이', () => {
    const r = mixStreams({ m: 1, c: 1000, t: 40 }, { m: 9, c: 0, t: 20 });
    expect(r.conc).toBeCloseTo(100, 9);
    expect(r.temp).toBeCloseTo(22, 9);
  });
  it('농도·온도가 둘 다 없으면 거절', () => {
    expect(mixStreams({ m: 1 }, { m: 2 }).ok).toBe(false);
  });
});

describe('③ 수용액 (SE13 · L17)', () => {
  it('몰질량은 IUPAC 2021 합', () => {
    expect(MOLAR.NaOH).toBeCloseTo(22.990 + 15.999 + 1.008, 3);
    expect(MOLAR.HCl).toBeCloseTo(1.008 + 35.45, 3);
    expect(MOLAR.H2SO4).toBeCloseTo(2 * 1.008 + 32.06 + 4 * 15.999, 3);
    expect(MOLAR.CaOH2).toBeCloseTo(40.078 + 2 * (15.999 + 1.008), 3);
  });
  it('50 wt% NaOH(밀도 1.525) ≈ 19.1 mol/L · 되돌리면 50 %', () => {
    const a = wtMol('wt2mol', 50, 1.525, MOLAR.NaOH, 'NaOH');
    expect(a.molL).toBeCloseTo(19.06, 2);
    const b = wtMol('mol2wt', a.molL, 1.525, MOLAR.NaOH, 'NaOH');
    expect(b.wt).toBeCloseTo(50, 9);
  });
  it('묽은 용액(밀도 1): 0.001 mol/L NaOH = 0.040 g/L (L17)', () => {
    expect(wtMol('mol2wt', 0.001, 1, MOLAR.NaOH, 'NaOH').gL).toBeCloseTo(0.040, 3);
  });
  it('C₁V₁ = C₂V₂: 50 % → 25 % 10 kg = 원액 5 kg + 물 5 kg · 1 → 0.1 mol/L 1 L = 원액 0.1 L', () => {
    const a = dilute(50, 25, 10, 'wt');
    expect([a.stock, a.water]).toEqual([5, 5]);
    const b = dilute(1, 0.1, 1, 'mol');
    expect(b.stock).toBeCloseTo(0.1, 9);
    expect(dilute(25, 30, 1, 'wt').ok).toBe(false);
  });
  const base: DoseIn = { acid: 'HF', base: 'NaOH', mode: 'kg', acidKg: 2, molL: NaN, liters: NaN, period: 'day', solWt: 25, solRho: NaN };
  it('SE13 풀이 ①: HF 2 kg/일 → NaOH 약 4.0 kg · 25 % 액 16.0 kg/일 · 0.67 kg/h', () => {
    const r = neutralDose(base);
    expect(r.acidMol).toBeCloseTo(99.97, 2);
    expect(r.baseKg.toFixed(1)).toBe('4.0');
    expect(Math.round(r.baseKg * 1000)).toBeGreaterThanOrEqual(3998); // 레슨 «3,999 g»(40.00 반올림) 와 1 g 안
    expect(r.solKg.toFixed(1)).toBe('16.0');
    expect(r.perHourKg!.toFixed(2)).toBe('0.67');
  });
  it('SE13: 같은 HF 를 Ca(OH)2 로 → 약 3.70 kg · HF 1 kg → 1.85 kg', () => {
    expect(neutralDose({ ...base, base: 'CaOH2', solWt: 100 }).baseKg.toFixed(2)).toBe('3.70');
    expect(neutralDose({ ...base, acidKg: 1, base: 'CaOH2', solWt: 100 }).baseKg.toFixed(2)).toBe('1.85');
  });
  it('L17 풀이 ①: HCl 0.01 mol/L × 1,000 L → NaOH 약 400 g · 25 wt% 약 1.6 kg', () => {
    const r = neutralDose({ ...base, acid: 'HCl', mode: 'molL', molL: 0.01, liters: 1000, period: 'batch' });
    expect(r.acidMol).toBeCloseTo(10, 9);
    expect(r.baseKg * 1000).toBeCloseTo(399.97, 2);
    expect(r.solKg).toBeCloseTo(1.6, 2);
    expect(r.perHourKg).toBeUndefined();
  });
  it('H2SO4 는 H⁺ 두 개 → NaOH 2 mol', () => {
    const r = neutralDose({ ...base, acid: 'H2SO4', mode: 'molL', molL: 1, liters: 1, period: 'batch', solWt: 100 });
    expect(r.baseKg * 1000).toBeCloseTo(2 * MOLAR.NaOH, 9);
  });
  it('밀도를 넣으면 L 로도', () => {
    const r = neutralDose({ ...base, solWt: 50, solRho: 1.525 });
    expect(r.solL).toBeCloseTo(r.solKg / 1.525, 9);
    expect(r.perHourL).toBeCloseTo(r.solL! / 24, 9);
  });
});

describe('④ 농축 배수 · 블로우다운 (TH11 · SE16)', () => {
  it('TH11 풀이 ②: E 21, D 1, N 4 → M 28, B 6 · N 8 → M 24', () => {
    const r = cycles({ E: 21, D: 1, N: 4 });
    expect(r.M).toBeCloseTo(28, 9);
    expect(r.B).toBeCloseTo(6, 9);
    expect(cycles({ E: 21, D: 1, N: 8 }).M).toBeCloseTo(24, 9);
  });
  it('TH11 퀴즈 · SE16 풀이 ①: E 30, N 3 → M 45, B 15 · N 5 → 37.5, 7.5 · N 10 → 33.33, 3.33', () => {
    expect([cycles({ E: 30, D: 0, N: 3 }).M, cycles({ E: 30, D: 0, N: 3 }).B]).toEqual([45, 15]);
    expect([cycles({ E: 30, D: 0, N: 5 }).M, cycles({ E: 30, D: 0, N: 5 }).B]).toEqual([37.5, 7.5]);
    expect(cycles({ E: 30, D: 0, N: 10 }).B).toBeCloseTo(3.333, 3);
    // 하루: 45 × 24 − 37.5 × 24 = 180 L/일 절약
    expect((cycles({ E: 30, D: 0, N: 3 }).M - cycles({ E: 30, D: 0, N: 5 }).M) * 24).toBeCloseTo(180, 9);
  });
  it('N ≤ 1 이나 비산이 너무 크면 거절', () => {
    expect(cycles({ E: 30, D: 0, N: 1 }).ok).toBe(false);
    expect(cycles({ E: 21, D: 10, N: 4 }).ok).toBe(false); // B + D = 7 < D
  });
  it('TH11: 10 kW 를 40 °C 잠열 2,406.0 으로 → 약 15.0 kg/h', () => {
    expect(HFG.find((h) => h.c === 40)!.h).toBe(2406.0);
    expect(evapFromHeat(10, 2406.0).kgh.toFixed(1)).toBe('15.0');
  });
  it('SE16 풀이 ②: HF 100 g/h, F 1.0 g/L, E 30 → B 약 95, M 약 125, N 약 1.3', () => {
    const r = loadBlowdown({ loadGh: 100, asHF: true, limitGL: 1.0, E: 30, D: 0 });
    expect(r.loadF).toBeCloseTo(94.96, 2);
    expect(Math.round(r.B)).toBe(95);
    expect(Math.round(r.M)).toBe(125);
    expect(r.N.toFixed(1)).toBe('1.3');
  });
});

describe('숫자 표시', () => {
  it('유효숫자 4 · 쉼표 · 음수 기호', () => {
    expect(fmt(9900.990099)).toBe('9,901');
    expect(fmt(0.00416)).toBe('0.00416');
    expect(fmt(28)).toBe('28');
    expect(fmt(-1.5)).toBe('−1.5');
  });
});
