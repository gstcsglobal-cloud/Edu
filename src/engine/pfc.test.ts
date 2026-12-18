import { describe, expect, it } from 'vitest';
import {
  M_HF, OVERALL_EQ, PFC_GASES, molarMass, pfcFlowFromPpm, pfcInputError, pfcOf, pfcRequirement, pfcSensibleBound, pfcStoich,
  lpmToGPerH, type PfcInput,
} from './pfc';
import { combustion } from './calc';
import { adiabaticFlame } from './flame';
import { firingKW } from './heat';
import { R, sensibleH } from './thermo';
import { balanced } from '../content/checks/_p3c';

const base: PfcInput = { gas: 'CF4', n2Lpm: 100, ppm: 10000, targetC: 1400, oxidizer: 'cda', lambda: 1.2 };

describe('PFC 표 — 몰질량·GWP·참고 온도', () => {
  it('몰질량은 IUPAC 2021 원자량 손계산과 같다', () => {
    const want: Record<string, number> = {
      CF4: 12.011 + 4 * 18.998, // 88.003 (L28)
      C2F6: 2 * 12.011 + 6 * 18.998,
      C3F8: 3 * 12.011 + 8 * 18.998,
      'c-C4F8': 4 * 12.011 + 8 * 18.998,
      CHF3: 12.011 + 1.008 + 3 * 18.998,
      NF3: 14.007 + 3 * 18.998,
      SF6: 32.06 + 6 * 18.998,
    };
    for (const g of PFC_GASES) expect(molarMass(g.atoms), g.id).toBeCloseTo(want[g.id], 10);
    expect(molarMass(pfcOf('CF4').atoms).toFixed(3)).toBe('88.003');
    expect(M_HF).toBeCloseTo(20.006, 10);
  });

  it('GWP 는 L28 본문과 같은 AR6 값', () => {
    expect(pfcOf('CF4').gwp100).toBe(7380);
    expect(pfcOf('C2F6').gwp100).toBe(12400);
    expect(pfcOf('NF3').gwp100).toBe(17400);
    expect(pfcOf('SF6').gwp100).toBe(25200);
  });

  it('참고 범위 — 근거 있는 가스만 숫자, 없는 가스(C3F8 · c-C4F8)는 지어내지 않는다', () => {
    expect(pfcOf('CF4').refRangeC).toEqual([1200, 1400]);
    expect(pfcOf('C2F6').refRangeC).toEqual([1000, 1100]);
    expect(pfcOf('CHF3').refRangeC).toEqual([750, 1100]);
    expect(pfcOf('NF3').refRangeC).toEqual([800, 1000]);
    expect(pfcOf('SF6').refRangeC).toEqual([1230, 1400]);
    for (const id of ['C3F8', 'c-C4F8'] as const) {
      expect(pfcOf(id).refRangeC, id).toBeNull();
      expect(pfcOf(id).targetNote, id).toContain('참고 · 장비 사양 확인');
      expect(pfcOf(id).defaultTargetC, id).toBe(1400);
    }
    for (const g of PFC_GASES) {
      expect(g.refSources.length, g.id).toBeGreaterThan(0);
      expect(g.targetNote, g.id).toMatch(/장비 사양 확인|장비·체류 시간/);
      // 기본값은 범위 안(상단) — 범위가 있는 가스는 연료를 모자라게 잡지 않는다
      if (g.refRangeC) {
        expect(g.defaultTargetC, g.id).toBeGreaterThanOrEqual(g.refRangeC[0]);
        expect(g.defaultTargetC, g.id).toBeLessThanOrEqual(g.refRangeC[1]);
      }
    }
    // 가장 깨기 어려운 CF4 보다 높은 기본값은 두지 않는다
    for (const g of PFC_GASES) expect(g.defaultTargetC, g.id).toBeLessThanOrEqual(pfcOf('CF4').defaultTargetC);
  });
});

describe('양론 — 손으로 셀 수 있는 값', () => {
  it('CF4: HF 4, 최소 CH4 1, O2 추가 0 → CF4 + CH4 + 2 O2 → 2 CO2 + 4 HF', () => {
    const s = pfcStoich(pfcOf('CF4').atoms);
    expect(s).toMatchObject({ hf: 4, hNeed: 4, ch4Min: 1, o2Delta: 0, co2: 1, n2: 0, so2: 0 });
  });

  it('NF3·SF6 는 스스로 산화력이 있어 O2 요구가 줄어든다(음수)', () => {
    expect(pfcStoich(pfcOf('NF3').atoms).o2Delta).toBe(-0.75);
    expect(pfcStoich(pfcOf('SF6').atoms).o2Delta).toBe(-0.5);
    expect(pfcStoich(pfcOf('C2F6').atoms).o2Delta).toBe(0.5); // C +3 → +4 산화(L28)
    expect(pfcStoich(pfcOf('CHF3').atoms)).toMatchObject({ hNeed: 2, ch4Min: 0.5, o2Delta: 0.5 });
  });

  it('전체 반응식은 원자 수지가 맞고, 계수비가 pfcStoich 와 같다', () => {
    for (const g of PFC_GASES) {
      const eq = OVERALL_EQ[g.id];
      expect(balanced(eq), eq).toBe(true);
      // 계수 읽기: «k PFC + m CH4 + o O2 → …»
      const [lhs] = eq.split('→');
      const terms = lhs.split(' + ').map((t) => t.trim().match(/^(\d*)\s*(.+)$/)!);
      const coef = (name: string) => { const t = terms.find((m) => m[2] === name)!; return t[1] ? +t[1] : 1; };
      const k = coef(g.id), m = coef('CH4'), o = coef('O2');
      const s = pfcStoich(g.atoms);
      expect(m / k, g.id).toBeCloseTo(s.ch4Min, 12);
      expect(o / k, g.id).toBeCloseTo(2 * s.ch4Min + s.o2Delta, 12);
      expect(eq).toContain(`${s.hf * k} HF`);
    }
  });

  it('ppm 은 «N2 + PFC» 전체 기준 — L28 풀이 ①(N2 100 + CF4 0.2 → 1,996 ppm)과 같은 정의', () => {
    const ppm = (0.2 / 100.2) * 1e6;
    expect(pfcFlowFromPpm(100, ppm)).toBeCloseTo(0.2, 12);
    expect(pfcFlowFromPpm(100, 10000)).toBeCloseTo(100 / 99, 12); // 1.0101 LPM
    expect(pfcFlowFromPpm(100, 10000) / (100 * 0.01)).toBeCloseTo(1 / 0.99, 12); // 어림 N2×ppm 보다 1 % 많다
  });

  it('LPM → g/h: CF4 1 LPM = 60/22.414 × 88.003 ≈ 235.6 g/h', () => {
    expect(lpmToGPerH(1, 88.003)).toBeCloseTo((60 / 22.414) * 88.003, 10);
    expect(lpmToGPerH(1, 88.003).toFixed(1)).toBe('235.6');
  });
});

describe('필요 연료 풀이', () => {
  it('목표 온도에 0.01 K 안으로 닿는다(CDA·O2)', () => {
    for (const oxidizer of ['cda', 'o2'] as const) {
      const r = pfcRequirement({ ...base, oxidizer });
      expect(r.ok).toBe(true);
      expect(Math.abs(r.mixC - 1400)).toBeLessThan(0.01);
    }
  });

  it('같은 유량을 연소 계산기·adiabaticFlame 에 넣으면 같은 화염 온도(PFC 는 N2 로 봄)', () => {
    for (const oxidizer of ['cda', 'o2'] as const) {
      const r = pfcRequirement({ ...base, oxidizer });
      const feed = {
        fuelLpm: r.ch4Lpm, o2Lpm: oxidizer === 'o2' ? r.oxLpm : 0, cdaLpm: oxidizer === 'cda' ? r.oxLpm : 0, n2Lpm: 100 + r.pfcLpm,
      };
      const c = combustion(feed);
      expect(c.flameC).toBe(r.mixC);
      expect(c.kW).toBe(r.kW);
      const a = adiabaticFlame({ fuel: feed.fuelLpm, o2: feed.o2Lpm, cda: feed.cdaLpm, n2: feed.n2Lpm });
      expect(a.T - 273.15).toBe(r.mixC);
      expect(Math.abs(c.flameK - (1400 + 273.15))).toBeLessThan(1);
      // CF4 는 O2 요구가 CH4 와 같다 → λ 도 연소 계산기와 같다
      expect(c.lambda).toBeCloseTo(1.2, 10);
    }
  });

  it('화력은 heat.firingKW(LHV 802.3 kJ/mol) 그대로', () => {
    const r = pfcRequirement(base);
    expect(r.kW).toBe(firingKW(r.ch4Lpm));
  });

  it('N2 가 늘면 연료가 늘고, 단열 모델에서는 정확히 비례한다', () => {
    const flows = [50, 100, 150, 200, 300, 400, 500];
    const rs = flows.map((n2Lpm) => pfcRequirement({ ...base, n2Lpm }));
    for (let i = 1; i < rs.length; i++) expect(rs[i].ch4Lpm).toBeGreaterThan(rs[i - 1].ch4Lpm);
    expect(rs[3].ch4Lpm / rs[1].ch4Lpm).toBeCloseTo(2, 6);
  });

  it('순수 O2 는 CDA 보다 연료가 적게 든다(데울 N2 가 없다)', () => {
    const cda = pfcRequirement({ ...base, oxidizer: 'cda' });
    const o2 = pfcRequirement({ ...base, oxidizer: 'o2' });
    expect(o2.ch4Lpm).toBeLessThan(cda.ch4Lpm);
  });

  it('목표 온도가 높을수록, λ 가 클수록 연료가 더 든다', () => {
    expect(pfcRequirement({ ...base, targetC: 1300 }).ch4Lpm).toBeLessThan(pfcRequirement(base).ch4Lpm);
    expect(pfcRequirement({ ...base, lambda: 1.5 }).ch4Lpm).toBeGreaterThan(pfcRequirement(base).ch4Lpm);
  });

  it('HF·배기·O2 는 원자 수지로 다시 센 값과 같다(CF4, CDA)', () => {
    const r = pfcRequirement(base);
    const F = r.ch4Lpm, P = r.pfcLpm, cda = r.oxLpm;
    expect(r.hfLpm).toBeCloseTo(4 * P, 12);
    expect(r.hfGPerH).toBeCloseTo(4 * P * 60 / 22.414 * 20.006, 9);
    expect(r.hfKgDay).toBeCloseTo(r.hfGPerH * 24 / 1000, 12);
    const o2In = 0.21 * cda;
    expect(o2In).toBeCloseTo(1.2 * 2 * F, 9); // CF4 는 O2 추가 0
    const co2 = F + P, h2o = (4 * F - 4 * P) / 2, o2Left = o2In - 2 * F, n2 = 100 + 0.79 * cda;
    const wet = co2 + h2o + 4 * P + o2Left + n2;
    expect(r.exhaustLpm).toBeCloseTo(wet, 9);
    expect(r.o2DryPct).toBeCloseTo((o2Left / (wet - h2o)) * 100, 9);
    // 질량 보존: 들어간 F 원자 = 나간 HF
    expect(r.hfLpm / r.pfcLpm).toBe(4);
  });

  it('H 공급 하한: 연료 최소 CH4 ≥ F/4 × PFC', () => {
    const r = pfcRequirement(base);
    expect(r.ch4MinH).toBeCloseTo(r.pfcLpm, 12);
    expect(r.ch4Lpm).toBeGreaterThan(r.ch4MinH);
    expect(r.hLimited).toBe(false);
  });

  it('현열 근사 상한: CF4 는 13R 고전 극한 · 10,000 ppm 에서 연료 열의 몇 % 안쪽', () => {
    const T = 1673.15;
    const b = pfcSensibleBound(pfcOf('CF4').atoms, T);
    expect(b).toBeCloseTo(13 * R * (T - 298.15) - sensibleH('N2', T), 9);
    const r = pfcRequirement(base);
    expect(r.sensibleBoundPct).toBeGreaterThan(0);
    expect(r.sensibleBoundPct).toBeLessThan(3);
  });
});

describe('음성 대조 — 못 푸는 것은 못 푼다고 말한다', () => {
  it('λ<1 은 거절하고 안전 문구를 준다', () => {
    const r = pfcRequirement({ ...base, lambda: 0.9 });
    expect(r.ok).toBe(false);
    expect(r.error).toContain('λ<1');
    expect(Number.isNaN(r.ch4Lpm)).toBe(true);
    expect(pfcInputError({ ...base, lambda: 1 })).toBeNull();
  });

  it('CDA λ 2.0 의 맨 화염(약 1,208 °C)보다 높은 1,400 °C 는 닿을 수 없다', () => {
    const r = pfcRequirement({ ...base, lambda: 2 });
    expect(r.ok).toBe(false);
    expect(r.error).toContain('1,208 °C');
    // 같은 λ 에서 1,100 °C 는 닿는다
    expect(pfcRequirement({ ...base, lambda: 2, targetC: 1100 }).ok).toBe(true);
  });

  it('잘못된 입력: N2 0 · ppm 0 · 목표 범위 밖 · 모르는 가스', () => {
    expect(pfcRequirement({ ...base, n2Lpm: 0 }).ok).toBe(false);
    expect(pfcRequirement({ ...base, ppm: 0 }).ok).toBe(false);
    expect(pfcRequirement({ ...base, ppm: 200000 }).ok).toBe(false);
    expect(pfcRequirement({ ...base, targetC: 3000 }).ok).toBe(false);
    expect(pfcRequirement({ ...base, gas: 'XX' as never }).ok).toBe(false);
  });

  it('정답을 바꾸면 검산이 붉어진다(풀이가 목표를 맞히는지 대조하는 검사가 살아 있다)', () => {
    const r = pfcRequirement(base);
    const off = combustion({ fuelLpm: r.ch4Lpm * 0.9, o2Lpm: 0, cdaLpm: r.oxLpm, n2Lpm: 100 + r.pfcLpm });
    expect(Math.abs(off.flameC - 1400)).toBeGreaterThan(1);
  });
});
