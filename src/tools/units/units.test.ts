import { describe, expect, it } from 'vitest';
import { convertUnits, DEFAULT_UNITS, fmt, withCategory, PSI, TORR, type UnitsInput, type CatId } from './units';

const run = (over: Partial<UnitsInput>) => convertUnits({ ...DEFAULT_UNITS, ...over });
const lin = (cat: CatId, from: string, to: string, value: number) => run({ cat, from, to, value }).value;

describe('units — 선형(MA02 의 숫자)', () => {
  it('1/4 inch = 6.35 mm, 1/2 inch = 12.7 mm', () => {
    expect(lin('length', 'in', 'mm', 0.25)).toBeCloseTo(6.35, 10);
    expect(lin('length', 'in', 'mm', 0.5)).toBeCloseTo(12.7, 10);
  });
  it('1 ft³ = 28.317 L · 1 US gal = 3.785 L · 영국 갤런 약 20 % 큼', () => {
    expect(lin('volume', 'ft3', 'L', 1)).toBeCloseTo(28.316846592, 9);
    expect(lin('volume', 'usgal', 'L', 1)).toBeCloseTo(3.785411784, 9);
    expect(lin('volume', 'impgal', 'usgal', 1)).toBeCloseTo(1.20095, 4);
  });
  it('1 cm² = 100 mm²', () => { expect(lin('area', 'cm2', 'mm2', 1)).toBeCloseTo(100, 10); });
  it('1 lb = 0.45359237 kg', () => { expect(lin('mass', 'lb', 'kg', 1)).toBeCloseTo(0.45359237, 12); });
  it('1 kWh = 3.6 MJ = 3,600 kJ', () => {
    expect(lin('energy', 'kWh', 'kJ', 1)).toBeCloseTo(3600, 9);
    expect(lin('energy', 'kWh', 'MJ', 1)).toBeCloseTo(3.6, 12);
  });
  it('kcal(IT) 4.1868 kJ · 200 kcal ≈ 837 kJ · 1 Btu ≈ 1,055.06 J', () => {
    expect(lin('energy', 'kcal', 'kJ', 1)).toBeCloseTo(4.1868, 12);
    expect(Math.round(lin('energy', 'kcal', 'kJ', 200))).toBe(837);
    expect(lin('energy', 'Btu', 'J', 1)).toBeCloseTo(1055.06, 2);
  });
  it('1 kW ≈ 860 kcal/h · 1 hp ≈ 745.7 W · 1 PS = 735.5 W · 1 USRT ≈ 3.517 kW', () => {
    expect(Math.round(lin('power', 'kW', 'kcalh', 1))).toBe(860);
    expect(lin('power', 'hp', 'W', 1)).toBeCloseTo(745.7, 1);
    expect(lin('power', 'PS', 'W', 1)).toBeCloseTo(735.49875, 9);
    expect(lin('power', 'USRT', 'kW', 1)).toBeCloseTo(3.517, 3);
  });
  it('사다리: 기준 단위를 거치는 두 칸 + 한 번에', () => {
    const r = run({ cat: 'pressure', from: 'bar', to: 'psi', value: 2.5, pFrom: 'g', pTo: 'g' });
    expect(r.steps).toHaveLength(2);
    expect(r.steps[0]).toContain('100,000 Pa / 1 bar');
    expect(r.steps[0]).toContain('250,000 Pa');
    expect(r.steps[1]).toContain('6,894.757 Pa');
    expect(r.value).toBeCloseTo(36.2594, 3);
  });
});

describe('units — 압력(MA19·MA02·FL23)', () => {
  it('1 psi = 6.895 kPa · 30 psi ≈ 206.8 kPa', () => {
    expect(PSI / 1000).toBeCloseTo(6.895, 3);
    expect(lin('pressure', 'psi', 'kPa', 30)).toBeCloseTo(206.8, 1);
  });
  it('1 Torr = 101,325 ÷ 760 ≈ 133.3 Pa · 75 mTorr ≈ 10 Pa', () => {
    expect(TORR).toBeCloseTo(133.3, 1);
    expect(lin('pressure', 'Torr', 'Pa', 0.075)).toBeCloseTo(10, 0);
  });
  it('1 mmH2O = 9.80665 Pa · −150 Pa ≈ −15.3 mmH2O · 1 kgf/cm² = 98.0665 kPa', () => {
    expect(lin('pressure', 'mmH2O', 'Pa', 1)).toBeCloseTo(9.80665, 12);
    expect(lin('pressure', 'Pa', 'mmH2O', -150)).toBeCloseTo(-15.3, 1);
    expect(lin('pressure', 'kgfcm2', 'kPa', 1)).toBeCloseTo(98.0665, 10);
  });
  it('게이지 300 kPa → 절대 401.325 kPa(MA19 «300 + 101.3»)', () => {
    const r = run({ cat: 'pressure', from: 'kPa', to: 'kPa', value: 300, pFrom: 'g', pTo: 'a', atmKPa: 101.325 });
    expect(r.value).toBeCloseTo(401.325, 9);
    expect(r.steps.some((s) => s.includes('대기압'))).toBe(true);
  });
  it('덕트 −150 Pa(g) → 101,175 Pa(abs) · 대기압을 바꾸면 따라 바뀐다', () => {
    expect(run({ cat: 'pressure', from: 'Pa', to: 'Pa', value: -150, pFrom: 'g', pTo: 'a', atmKPa: 101.325 }).value).toBeCloseTo(101175, 9);
    expect(run({ cat: 'pressure', from: 'Pa', to: 'Pa', value: -150, pFrom: 'g', pTo: 'a', atmKPa: 95 }).value).toBeCloseTo(94850, 9);
  });
  it('psig ↔ psia: 0 psig = 14.696 psia', () => {
    expect(run({ cat: 'pressure', from: 'psi', to: 'psi', value: 0, pFrom: 'g', pTo: 'a', atmKPa: 101.325 }).value).toBeCloseTo(14.696, 3);
  });
  it('절대 0 아래는 경고', () => {
    const r = run({ cat: 'pressure', from: 'kPa', to: 'kPa', value: -120, pFrom: 'g', pTo: 'a' });
    expect(r.warnings.length).toBeGreaterThan(0);
  });
});

describe('units — 온도(MA02·MA20)', () => {
  it('25 °C = 77 °F = 298.15 K, 60 °F = 15.56 °C', () => {
    expect(lin('temp', 'C', 'F', 25)).toBeCloseTo(77, 10);
    expect(lin('temp', 'C', 'K', 25)).toBeCloseTo(298.15, 10);
    expect(lin('temp', 'F', 'C', 60)).toBeCloseTo(15.556, 3);
    expect(lin('temp', 'F', 'K', 32)).toBeCloseTo(273.15, 10);
  });
  it('차이: 10 °C 차이 = 10 K = 18 °F (32 를 더하지 않는다)', () => {
    expect(run({ cat: 'temp', tMode: 'diff', from: 'C', to: 'F', value: 10 }).value).toBeCloseTo(18, 10);
    expect(run({ cat: 'temp', tMode: 'diff', from: 'C', to: 'K', value: 10 }).value).toBeCloseTo(10, 10);
    expect(run({ cat: 'temp', tMode: 'diff', from: 'F', to: 'C', value: 18 }).value).toBeCloseTo(10, 10);
  });
  it('0 K 아래는 경고', () => {
    expect(run({ cat: 'temp', from: 'C', to: 'K', value: -300 }).warnings.length).toBeGreaterThan(0);
  });
});

describe('units — 유량(MA02·L29·IN07)', () => {
  const flow = (over: Partial<UnitsInput>) => run({ cat: 'flow', ...over });
  it('100 L/min = 6 m³/h (같은 상태)', () => {
    expect(flow({ from: 'Lmin', to: 'm3h', value: 100 }).value).toBeCloseTo(6, 10);
  });
  it('MA02 풀이 ①: 100 SLM(20 °C) → 5.59 Nm³/h', () => {
    const r = flow({ from: 'SLM', to: 'Nm3h', value: 100, stdFromC: 20 });
    expect(r.value).toBeCloseTo(5.5907, 3);
  });
  it('L29: 20 °C 기준 10 SLM → 0 °C 기준 9.32, 25 °C 기준 → 9.16', () => {
    expect(flow({ from: 'SLM', to: 'SLM', value: 10, stdFromC: 20, stdToC: 0 }).value.toFixed(2)).toBe('9.32');
    expect(flow({ from: 'SLM', to: 'SLM', value: 10, stdFromC: 25, stdToC: 0 }).value.toFixed(2)).toBe('9.16');
  });
  it('MA02 풀이 ②: 20 SCFH = 9.44 SLM(같은 기준), 60 °F 기준 → 0 °C 기준 8.93', () => {
    expect(flow({ from: 'SCFH', to: 'SLM', value: 20, stdFromC: 0, stdToC: 0 }).value.toFixed(2)).toBe('9.44');
    expect(flow({ from: 'SCFH', to: 'SLM', value: 20, stdFromC: (60 - 32) / 1.8, stdToC: 0 }).value.toFixed(2)).toBe('8.93');
  });
  it('1 SLM = 1,000 sccm · 1 SCFM ≈ 28.3 SLM', () => {
    expect(flow({ from: 'SLM', to: 'sccm', value: 1, stdFromC: 0, stdToC: 0 }).value).toBeCloseTo(1000, 9);
    expect(flow({ from: 'SCFM', to: 'SLM', value: 1, stdFromC: 0, stdToC: 0 }).value).toBeCloseTo(28.3, 1);
  });
  it('실제 ↔ 표준: 0 °C·1 atm 실제 L/min = 0 °C 기준 SLM', () => {
    const r = flow({ from: 'Lmin', to: 'SLM', value: 50, gasC: 0, gasKPa: 101.325, gasPMode: 'a', stdToC: 0 });
    expect(r.value).toBeCloseTo(50, 9);
  });
  it('IN07: 게이지 200 kPa 라인의 실제 50 L/min(20 °C) → 20 °C 표준으로 × 301.325/101.325 ≈ 148.7 SLM', () => {
    const r = flow({ from: 'Lmin', to: 'SLM', value: 50, gasC: 20, gasKPa: 200, gasPMode: 'g', atmKPa: 101.325, stdToC: 20 });
    expect(r.value).toBeCloseTo((50 * 301.325) / 101.325, 9);
    expect(r.steps.some((s) => s.includes('압력'))).toBe(true);
    expect(r.steps.some((s) => s.includes('온도'))).toBe(false); // 20 °C → 20 °C
  });
  it('왕복: SLM → 실제 → SLM 이 제자리', () => {
    const a = flow({ from: 'SLM', to: 'm3h', value: 37, gasC: 45, gasKPa: 50, gasPMode: 'g', stdFromC: 25 }).value;
    const b = flow({ from: 'm3h', to: 'SLM', value: a, gasC: 45, gasKPa: 50, gasPMode: 'g', stdToC: 25 }).value;
    expect(b).toBeCloseTo(37, 9);
  });
  it('gpm: 40 gpm ≈ 151 L/min(FL 유량 계수 예), 기체 표준으로 바꾸면 경고', () => {
    expect(Math.round(flow({ from: 'gpm', to: 'Lmin', value: 40 }).value)).toBe(151);
    expect(flow({ from: 'gpm', to: 'SLM', value: 1 }).warnings.length).toBeGreaterThan(0);
  });
});

describe('units — 리크(FL22)', () => {
  it('1 Pa·m³/s = 10 mbar·L/s ≈ 592 sccm · 1 mbar·L/s ≈ 59.2 sccm', () => {
    expect(lin('leak', 'Pam3s', 'mbarLs', 1)).toBeCloseTo(10, 10);
    expect(Math.round(lin('leak', 'Pam3s', 'sccm', 1))).toBe(592);
    expect(lin('leak', 'mbarLs', 'sccm', 1)).toBeCloseTo(59.2, 1);
  });
  it('FL22 예: 0.0167 Pa·m³/s = 0.167 mbar·L/s ≈ 9.9 sccm', () => {
    const q = (0.02 * 500) / 600;
    expect(lin('leak', 'Pam3s', 'mbarLs', q)).toBeCloseTo(0.1667, 4);
    expect(lin('leak', 'Pam3s', 'sccm', q).toFixed(1)).toBe('9.9');
  });
});

describe('units — 접두어(MA02)', () => {
  it('2.5 MPa = 2,500 kPa · M ↔ m 은 10억 배', () => {
    expect(run({ cat: 'prefix', value: 2.5, preFrom: 6, preTo: 3, preUnit: 'Pa' }).value).toBeCloseTo(2500, 9);
    expect(run({ cat: 'prefix', value: 1, preFrom: 6, preTo: -3, preUnit: 'W' }).value).toBeCloseTo(1e9, 3);
  });
  it('대문자 K 로 시작하는 단위는 경고', () => {
    expect(run({ cat: 'prefix', value: 1, preFrom: 0, preTo: 3, preUnit: 'Kg' }).warnings.length).toBeGreaterThan(0);
  });
});

describe('units — 표기·기타', () => {
  it('fmt: 쉼표·유효숫자·지수', () => {
    expect(fmt(250000)).toBe('250,000');
    expect(fmt(0.1 + 0.2)).toBe('0.3');
    expect(fmt(6.35)).toBe('6.35');
    expect(fmt(1.5e-6)).toBe('1.5×10⁻⁶');
    expect(fmt(-15.296)).toBe('−15.296');
    expect(fmt(-2.5e-7)).toBe('−2.5×10⁻⁷');
  });
  it('범주를 바꾸면 그 범주 기본값', () => {
    const r = withCategory(DEFAULT_UNITS, 'leak');
    expect(r.from).toBe('Pam3s');
    expect(convertUnits(r).ok).toBe(true);
  });
  it('모든 범주의 기본값이 계산된다', () => {
    for (const c of ['length', 'area', 'volume', 'mass', 'pressure', 'temp', 'flow', 'energy', 'power', 'leak', 'prefix'] as CatId[]) {
      const r = convertUnits(withCategory(DEFAULT_UNITS, c));
      expect(r.ok, c).toBe(true);
      expect(Number.isFinite(r.value), c).toBe(true);
      expect(r.steps.length, c).toBeGreaterThan(0);
    }
  });
  it('숫자가 아니면 오류', () => { expect(run({ value: NaN }).ok).toBe(false); });
});
