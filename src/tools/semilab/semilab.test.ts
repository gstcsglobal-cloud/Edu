// 공정·배기 실험실 — 레슨 풀이의 숫자를 다시 낸다(SE01–SE18). 값이 바뀌면 레슨과 같이 본다.
import { describe, expect, it } from 'vitest';
import {
  M, burnerCo2Kg, caf2Daily, caf2Pure, caf2WithCa, chooseMethods, cleanLoad, cleanRate, doseBetween, dre, dreBand, dreTau,
  fFree, fracForPh, gwpOf, henderson, ipccEmit, lg, makeupScale, oxidizer, pfcMolar, powder, pressureMap, residence,
  series, slmToG, sludgeVol, stackEmit, surfaceLoad, titrPh, towerHeight, tracerDre, tradeLevels, trend, wetMass, KW_PER_LPM_CH4,
  SOURCES, RULES, CONDS, KNOBS,
} from './calc';

const ok = <T extends { ok: boolean }>(r: T | { ok: false; errors: string[] }) => {
  if (!r.ok) throw new Error((r as { errors: string[] }).errors.join(' '));
  return r as T & { ok: true };
};

describe('몰질량 — 레슨 글자', () => {
  it('SiO2 60.083 · HF 20.006 · CaF2 78.074 · Ca(OH)2 74.092 · CF4 88.003 · NF3 71.00', () => {
    expect(M.SiO2).toBeCloseTo(60.083, 3);
    expect(M.HF).toBeCloseTo(20.006, 3);
    expect(M.CaF2).toBeCloseTo(78.074, 3);
    expect(M.CaOH2).toBeCloseTo(74.092, 3);
    expect(pfcMolar('CF4')).toBeCloseTo(88.003, 3);
    expect(pfcMolar('NF3')).toBeCloseTo(71.0, 2);
  });
});

describe('파우더·산 생성량 (SE03·SE04·SE06·SE11)', () => {
  it('SE03: SiH4 1 SLM × 24 h → SiO2 약 3.86 kg(0 °C) · 3.60 kg(20 °C)', () => {
    const a = ok(powder([{ id: 'SiH4', flow: 1, unit: 'slm', minutes: 1440, reactPct: 100 }], 'c0'));
    expect(a.solidG).toBeCloseTo(3860, -1);
    const b = ok(powder([{ id: 'SiH4', flow: 1, unit: 'slm', minutes: 1440, reactPct: 100 }], 'c20'));
    expect(b.solidG).toBeCloseTo(3597, 0);
    expect(a.solidG - b.solidG).toBeCloseTo(263, 0);
  });
  it('SE03 풀이 ②: WF6 0.1 SLM × 1 h → HF 약 32.1 g', () => {
    const r = ok(powder([{ id: 'WF6', flow: 0.1, unit: 'slm', minutes: 60, reactPct: 100 }], 'c0'));
    expect(r.hfMol).toBeCloseTo(1.606, 3);
    expect(r.hfG).toBeCloseTo(32.1, 1);
  });
  it('SE04 풀이 ①: SiF4 0.05 SLM × 1 h → HF 10.7 g · SiO2 8.04 g', () => {
    const r = ok(powder([{ id: 'SiF4', flow: 0.05, unit: 'slm', minutes: 60, reactPct: 100 }], 'c0'));
    expect(r.hfG).toBeCloseTo(10.7, 1);
    expect(r.solidG).toBeCloseTo(8.04, 2);
  });
  it('SE11 풀이 ①: NF3 1.0 + CF4 0.20 SLM(DRE 95 %) × 1 h → HF 201.4 g · NaOH 402.6 g', () => {
    const r = ok(powder([
      { id: 'NF3', flow: 1.0, unit: 'slm', minutes: 60, reactPct: 100 },
      { id: 'CF4', flow: 0.2, unit: 'slm', minutes: 60, reactPct: 95 },
    ], 'c0'));
    expect(r.hfMol).toBeCloseTo(10.065, 3);
    expect(r.hfG).toBeCloseTo(201.4, 1);
    expect(r.naohG).toBeCloseTo(402.6, 1);
  });
  it('SE02 풀이 ②: BCl3 → HCl ×3, WF6 → HF ×6', () => {
    expect(SOURCES.find((s) => s.id === 'BCl3')!.acid!.n).toBe(3);
    expect(SOURCES.find((s) => s.id === 'WF6')!.acid!.n).toBe(6);
  });
  it('sccm 은 1/1000 SLM, 잘못된 비율은 거절', () => {
    const a = ok(powder([{ id: 'SiH4', flow: 1000, unit: 'sccm', minutes: 60, reactPct: 100 }], 'c0'));
    const b = ok(powder([{ id: 'SiH4', flow: 1, unit: 'slm', minutes: 60, reactPct: 100 }], 'c0'));
    expect(a.solidG).toBeCloseTo(b.solidG, 9);
    expect(powder([{ id: 'SiH4', flow: 1, unit: 'slm', minutes: 60, reactPct: 120 }], 'c0').ok).toBe(false);
  });
});

describe('세정 주기 HF 부하 (SE06)', () => {
  const r = ok(cleanLoad({ nf3: 2, cleanMin: 5, periodMin: 60, toHfPct: 100, basis: 'c0' }));
  it('NF3 2 SLM × 5분 → HF 26.8 g · NaOH 53.5 g', () => {
    expect(r.hfG).toBeCloseTo(26.8, 1);
    expect(r.naohG).toBeCloseTo(53.5, 1);
  });
  it('60분 주기: 평균 0.446 · 봉우리 5.36 g/min · 12배', () => {
    expect(r.avg).toBeCloseTo(0.446, 3);
    expect(r.peak).toBeCloseTo(5.36, 2);
    expect(r.ratio).toBe(12);
  });
  it('H 장부 최소 CH4 = NF3 2 SLM × 3/4 = 1.5 SLM', () => expect(r.ch4Min).toBeCloseTo(1.5, 9));
  it('곡선: 주기 앞 5분만 봉우리', () => {
    expect(cleanRate(2, { cleanMin: 5, periodMin: 60, peak: r.peak })).toBe(r.peak);
    expect(cleanRate(30, { cleanMin: 5, periodMin: 60, peak: r.peak })).toBe(0);
    expect(cleanRate(62, { cleanMin: 5, periodMin: 60, peak: r.peak })).toBe(r.peak);
  });
});

describe('방식 선택 (SE07)', () => {
  it('PFC + 산성 가스 → 습식은 안 맞음, 연소·플라스마가 맞음(위쪽)', () => {
    const s = chooseMethods(['pfc', 'acid']);
    expect(s.find((x) => x.id === 'wet')!.verdict).toBe('bad');
    expect(s.find((x) => x.id === 'plasma')!.verdict).not.toBe('bad');
    expect(['burn', 'plasma']).toContain(s[0].id);
  });
  it('연료 제약이면 연소식이 안 맞음, 플라스마·히터가 후보', () => {
    const s = chooseMethods(['pfc', 'nofuel']);
    expect(s.find((x) => x.id === 'burn')!.verdict).toBe('bad');
    expect(s[0].id).toBe('plasma');
  });
  it('저유량 독성 수소화물 → 흡착 맞음, 습식 안 맞음', () => {
    const s = chooseMethods(['hydride']);
    expect(s[0].id).toBe('adsorb');
    expect(s.find((x) => x.id === 'wet')!.verdict).toBe('bad');
  });
  it('모든 조건에 판정이 하나 이상 있다', () => {
    for (const c of CONDS) expect(Object.keys(RULES[c.id]).length).toBeGreaterThan(0);
  });
  it('이어 붙이기: 95 % + 90 % → 99.5 %, 2,000 ppm → 10 ppm(틀린 곱 85.5 %)', () => {
    const r = series(95, 90, 2000);
    expect(r.eta).toBeCloseTo(99.5, 9);
    expect(r.outPpm).toBeCloseTo(10, 9);
    expect(r.wrong).toBeCloseTo(85.5, 9);
  });
  it('메탄 30 LPM ≈ 17.9 kW', () => expect(30 * KW_PER_LPM_CH4).toBeCloseTo(17.9, 1));
});

describe('단면도 계산 (SE08)', () => {
  it('20 L · 300 SLM · 1,200 °C → τ 약 0.74 s(안 고치면 4.0 s)', () => {
    const r = ok(residence(20, 300, 1200));
    expect(r.actual).toBeCloseTo(1618.0, 0);
    expect(r.tau).toBeCloseTo(0.74, 2);
    expect(r.wrong).toBeCloseTo(4.0, 9);
  });
  it('메탄 20 SLM: O2 40 · CDA 약 190.5 · N2 약 150.5 SLM', () => {
    const r = oxidizer(20);
    expect(r.o2).toBe(40);
    expect(r.cda).toBeCloseTo(190.5, 1);
    expect(r.n2).toBeCloseTo(150.5, 1);
  });
});

describe('압력 추세 (SE10)', () => {
  it('정비 직후 −320, 10일차 −260, 경보 −80, 여유 7일 → 30일 남음 · 40일차 · 33일차', () => {
    const r = ok(trend({ d0: 0, p0: -320, d1: 10, p1: -260, alarm: -80, margin: 7 }));
    expect(r.slope).toBe(6);
    expect(r.days).toBe(30);
    expect(r.alarmDay).toBe(40);
    expect(r.dueDay).toBe(33);
  });
  it('기본 카드: −250 → −50 Pa, 하루 +10 Pa → 20일', () => {
    const r = ok(trend({ d0: -1, p0: -260, d1: 0, p1: -250, alarm: -50, margin: 0 }));
    expect(r.days).toBeCloseTo(20, 9);
  });
  it('오르지 않으면 예측하지 않는다', () => expect(trend({ d0: 0, p0: -300, d1: 10, p1: -320, alarm: -80, margin: 0 }).ok).toBe(false));
  it('압력 지도: P2→P3 구간이 300 → 650 Pa', () => {
    const r = ok(pressureMap([-400, -600, -900, -1100], [-170, -350, -1000, -1150]));
    expect(r.seg.map((s) => s.now)).toEqual([180, 650, 150]);
    expect(r.worst.k).toBe(1);
  });
});

describe('DRE (SE09)', () => {
  it('추적자: 0.20 SLM ÷ 200 ppm = 1,000 SLM → DRE 95.0 %(농도만 99.0 %)', () => {
    const r = ok(tracerDre({ gasIn: 1.0, totalIn: 200, tracer: 0.2, tracerPpm: 200, gasPpm: 50 }));
    expect(r.qOut).toBeCloseTo(1000, 6);
    expect(r.gasOut).toBeCloseTo(0.05, 9);
    expect(r.dre).toBeCloseTo(95.0, 6);
    expect(r.concOnly).toBeCloseTo(99.0, 6);
  });
  it('체류 시간 반: 0.5 s 90 % → 0.25 s 약 68.4 % · 2배면 99 %', () => {
    const a = ok(dreTau(0.5, 90, 0.25));
    expect(a.k).toBeCloseTo(4.61, 2);
    expect(a.dre2).toBeCloseTo(68.4, 1);
    expect(ok(dreTau(0.5, 90, 1.0)).dre2).toBeCloseTo(99, 6);
  });
  it('부산물 CF4: 0.10 → 0.12 SLM 이면 −20 %', () => expect(dre(0.1, 0.12)).toBeCloseTo(-20, 9));
  it('불확도 ±20 %, DRE 99 % → 98.8 ~ 99.2 %', () => {
    const b = dreBand(99, 20);
    expect(b.lo).toBeCloseTo(98.8, 9);
    expect(b.hi).toBeCloseTo(99.2, 9);
  });
});

describe('상충 지도 (SE11) — 방향만', () => {
  it('온도 ↑: DRE ↑ · NOx ↑ · CO ↓ · HF 그대로', () => {
    expect(tradeLevels('temp', 1)).toEqual({ dre: 1, nox: 1, co: -1, hf: 0 });
  });
  it('희석 ↑: DRE ↓ · NOx ↓ · CO ↑', () => {
    const l = tradeLevels('dilute', 2);
    expect(l.dre).toBeLessThan(0); expect(l.nox).toBeLessThan(0); expect(l.co).toBeGreaterThan(0);
  });
  it('세정수 pH·순환 ↓ → 출구 HF ↑, 버너 지표는 0', () => {
    const l = tradeLevels('water', -2);
    expect(l.hf).toBe(2); expect(l.dre).toBe(0); expect(l.nox).toBe(0);
  });
  it('산소 부족은 한쪽 손잡이(음수는 0)', () => expect(tradeLevels('o2low', -2).co).toBe(0));
  it('손잡이 다섯 개', () => expect(KNOBS).toHaveLength(5));
});

describe('흡수 (SE12)', () => {
  it('1,000 SLM · 40 °C · 순환 40 L/min → L/G 34.9, 설계 40 이면 45.9 L/min(87 %)', () => {
    const r = ok(lg(40, 1000, 40, 40));
    expect(r.gas).toBeCloseTo(1.1464, 4);
    expect(r.ratio).toBeCloseTo(34.9, 1);
    expect(r.need).toBeCloseTo(45.9, 1);
    expect(r.frac).toBeCloseTo(0.87, 2);
  });
  it('NTU = ln(입구/출구): 99 % 4.61 → 1.38 m, 99.9 % 6.91 → 2.07 m (HTU 0.3)', () => {
    const a = ok(towerHeight(99, 0.3)), b = ok(towerHeight(99.9, 0.3));
    expect(a.ntu).toBeCloseTo(4.61, 2); expect(a.z).toBeCloseTo(1.38, 2);
    expect(b.ntu).toBeCloseTo(6.91, 2); expect(b.z).toBeCloseTo(2.07, 2);
  });
});

describe('적정 곡선 (SE13)', () => {
  it('HCl 0.01 mol/L: 0·90·99·99.9 % → pH 2·3·4·5, 당량점 7, 100.1 % → 9, 101 % → 10', () => {
    const p = (fr: number) => titrPh('HCl', 0.01, fr);
    expect(p(0)).toBeCloseTo(2, 2);
    expect(p(0.9)).toBeCloseTo(3, 2);
    expect(p(0.99)).toBeCloseTo(4, 2);
    expect(p(0.999)).toBeCloseTo(5, 2);
    expect(p(1)).toBeCloseTo(7, 2);
    expect(p(1.001)).toBeCloseTo(9, 2);
    expect(p(1.01)).toBeCloseTo(10, 2);
  });
  it('1,000 L: pH 2 → 3 에 NaOH 360 g, pH 5 → 9 에 0.80 g (1,800배는 pH 1 당 0.2 g 와 비교)', () => {
    expect(doseBetween('HCl', 0.01, 1000, 2, 3).g).toBeCloseTo(360, -1);
    expect(doseBetween('HCl', 0.01, 1000, 5, 9).g).toBeCloseTo(0.8, 1);
  });
  it('HF 0.01 mol/L: 시작 약 2.64, 당량점 약 7.6, 100.1 % 약 9', () => {
    expect(titrPh('HF', 0.01, 0)).toBeCloseTo(2.64, 2);
    expect(titrPh('HF', 0.01, 1)).toBeCloseTo(7.6, 1);
    expect(titrPh('HF', 0.01, 1.001)).toBeCloseTo(9, 1);
  });
  it('헨더슨 어림: 50 % 3.17 · 90 % 4.12 · 99 % 5.17 · 99.9 % 6.17', () => {
    expect(henderson(50)).toBeCloseTo(3.17, 9);
    expect(henderson(90)).toBeCloseTo(4.12, 2);
    expect(henderson(99)).toBeCloseTo(5.17, 2);
    expect(henderson(99.9)).toBeCloseTo(6.17, 2);
  });
  it('역함수가 맞물린다', () => {
    for (const ph of [3, 4.5, 6, 8, 10]) expect(titrPh('HF', 0.01, fracForPh('HF', 0.01, ph))).toBeCloseTo(ph, 6);
  });
  it('SE13 풀이 ①: HF 2 kg/일 → NaOH 약 4.0 kg', () => expect((2000 / M.HF) * M.NaOH).toBeCloseTo(3999, -1));
});

describe('CaF2 침전 (SE14·SE16)', () => {
  it('순수 포화 잔류 F 약 7.8 mg/L', () => {
    const r = caf2Pure();
    expect(r.s).toBeCloseTo(2.05e-4, 6);
    expect(r.fMgL).toBeCloseTo(7.8, 1);
  });
  it('공통 이온: Ca 0.001 → F 3.5, 0.01 → 1.1 mg/L', () => {
    expect(caf2WithCa(0.001).fMgL).toBeCloseTo(3.5, 1);
    expect(caf2WithCa(0.01).fMgL).toBeCloseTo(1.1, 1);
  });
  it('pH 2 면 F⁻ 약 6 %, pH 5 면 약 98.5 %', () => {
    expect(fFree(2) * 100).toBeCloseTo(6, 0);
    expect(fFree(5) * 100).toBeCloseTo(98.5, 1);
  });
  it('SE14 풀이 ②: 10 m³ × 500 mg/L → F 5.0 · Ca 5.27 · Ca(OH)2 9.75 · CaF2 10.27 kg', () => {
    const r = ok(caf2Daily(10, 500));
    expect(r.F).toBeCloseTo(5.0, 9);
    expect(r.Ca).toBeCloseTo(5.27, 2);
    expect(r.CaOH2).toBeCloseTo(9.75, 2);
    expect(r.CaF2).toBeCloseTo(10.27, 2);
  });
  it('F 1 g 당 Ca 약 1.05 · Ca(OH)2 1.95 · CaCl2 2.92 g', () => {
    const r = ok(caf2Daily(1, 1000));
    expect(r.Ca).toBeCloseTo(1.05, 2); expect(r.CaOH2).toBeCloseTo(1.95, 2); expect(r.CaCl2).toBeCloseTo(2.92, 2);
  });
  it('SE16: 보충수 Ca 20 mg/L × 125 L/h → CaF2 4.87 g/h ≈ 117 g/일', () => {
    const r = makeupScale(20, 125);
    expect(r.caGh).toBeCloseTo(2.5, 9);
    expect(r.caf2Gh).toBeCloseTo(4.87, 2);
    expect(r.caf2Gd).toBeCloseTo(117, 0);
  });
});

describe('슬러지 (SE15)', () => {
  it('10 m³ 98 % → 80 % 1.0 m³, → 60 % 0.5 m³', () => {
    expect(ok(sludgeVol(10, 98, 80)).v2).toBeCloseTo(1.0, 9);
    expect(ok(sludgeVol(10, 98, 60)).v2).toBeCloseTo(0.5, 9);
  });
  it('CaF2 10.27 kg/일 → 슬러지 513.5 kg(98 %) → 케이크 25.7 kg(60 %), 30일 약 771 kg', () => {
    expect(wetMass(10.27, 98)).toBeCloseTo(513.5, 1);
    expect(wetMass(10.27, 60)).toBeCloseTo(25.7, 1);
    expect(wetMass(10.27, 60) * 30).toBeCloseTo(770, -1);
  });
  it('표면 부하율 120 ÷ 10 = 12 m/일 = 0.5 m/h, 0.2 m/h 는 40 %', () => {
    const r = surfaceLoad(120, 10, 0.2);
    expect(r.q).toBe(12); expect(r.qh).toBe(0.5); expect(r.capture).toBeCloseTo(0.4, 9);
  });
});

describe('CO2 환산 (SE04·SE06·SE18)', () => {
  it('GWP 는 AR6(L28 과 같은 글자)', () => {
    expect(gwpOf('CF4')).toBe(7380); expect(gwpOf('NF3')).toBe(17400); expect(gwpOf('SF6')).toBe(25200); expect(gwpOf('CHF3')).toBe(14600);
  });
  it('SE18: CF4 2.0 kg → 14.76 t CO2-eq', () => expect(2.0 * gwpOf('CF4') / 1000).toBeCloseTo(14.76, 9));
  it('SE04 풀이 ②: CF4 0.1 SLM × 1 h → 23.56 g → 173.9 kg · DRE 90 % 면 17.4 kg', () => {
    const gm = slmToG(0.1, 60, pfcMolar('CF4'));
    expect(gm).toBeCloseTo(23.56, 2);
    expect(gm * 7380 / 1000).toBeCloseTo(173.9, 1);
    expect(gm * 0.1 * 7380 / 1000).toBeCloseTo(17.4, 1);
  });
  it('SE06: NF3 10 L, 사용률 95 %, DRE 95 % → 0.0792 g → 1.38 kg CO2-eq', () => {
    const inG = slmToG(10, 1, 71.0);
    expect(inG).toBeCloseTo(31.68, 2);
    const r = ipccEmit(inG, 95, 100, 100, 95);
    expect(r.out).toBeCloseTo(0.0792, 4);
    expect(r.out * 17400 / 1000).toBeCloseTo(1.378, 2);
  });
  it('SE18: 연결·가동 98 %, DRE 95 % → 통과 몫 0.069 = 1.38배', () => {
    const r = ipccEmit(1, 0, 98, 100, 95);
    expect(r.pass).toBeCloseTo(0.069, 9);
    expect(r.pass / 0.05).toBeCloseTo(1.38, 9);
  });
  it('SE18 풀이 ②: 메탄 20 SLM 1년 → CO2 약 20.6 t', () => expect(burnerCo2Kg(20, 525600) / 1000).toBeCloseTo(20.6, 1));
  it('SE18 풀이 ①: HF 12.0 ppm(습)·수분 7.3 %·1,500 Sm³/h → 12.94 ppm · 11.55 mg/Sm³ · 16.07 g/h', () => {
    const r = stackEmit(12.0, 7.3, 1500, M.HF);
    expect(r.dry).toBeCloseTo(12.94, 2);
    expect(r.mg).toBeCloseTo(11.55, 2);
    expect(r.gh).toBeCloseTo(16.07, 2);
  });
});
