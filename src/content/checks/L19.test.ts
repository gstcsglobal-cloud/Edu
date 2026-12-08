import { describe, it, expect } from 'vitest';
import { load, fmt, shows, answerHas, optionHas, exampleHas } from './_p2b';
import { LHV_CH4_KJ_MOL, HHV_CH4_KJ_MOL, lhvMJperM3, hhvMJperM3, firingKW, DHF, REF_NORMAL, REF_25C } from '../../engine';

const { lesson, text } = load('L19');

// 엔진은 CH4 만 다룬다 — 다른 탄화수소는 여기서 생성 엔탈피로 직접 계산한다(과제 지정값).
const AW = { H: 1.008, C: 12.011, N: 14.007 };
const HF: Record<string, [number, number, number]> = { // x, y, ΔHf [kJ/mol]
  CH4: [1, 4, -74.87], C2H6: [2, 6, -83.85], C3H8: [3, 8, -104.68], C4H10: [4, 10, -125.79],
};
const VM = REF_NORMAL.vm;
const M_AIR = 28.96;
const lhv = (k: string) => { const [x, y, h] = HF[k]; return -(x * DHF.CO2 + (y / 2) * DHF.H2O_g - h); };
const hhv = (k: string) => { const [x, y, h] = HF[k]; return -(x * DHF.CO2 + (y / 2) * DHF.H2O_l - h); };
const mm = (k: string) => { const [x, y] = HF[k]; return x * AW.C + y * AW.H; };
const MIX: Record<string, number> = { CH4: 0.9, C2H6: 0.06, C3H8: 0.025, C4H10: 0.01 }; // + N2 0.005
const mixOf = (f: (k: string) => number) => Object.entries(MIX).reduce((s, [k, x]) => s + x * f(k), 0);

describe('L19 발열량·LNG 조성 — 숫자 검산', () => {
  it('메탄: 엔진과 같은 식 — 802.3/890.3 kJ/mol, 35.8/39.7 MJ/Nm³, 50.0/55.5 MJ/kg', () => {
    expect(lhv('CH4')).toBeCloseTo(LHV_CH4_KJ_MOL, 9);
    expect(hhv('CH4')).toBeCloseTo(HHV_CH4_KJ_MOL, 9);
    expect(fmt(lhvMJperM3(), 1)).toBe('35.8');
    expect(fmt(hhvMJperM3(), 1)).toBe('39.7');
    expect(fmt(lhv('CH4') / mm('CH4'), 1)).toBe('50.0');
    expect(fmt(hhv('CH4') / mm('CH4'), 1)).toBe('55.5');
    for (const s of ['LHV **802.3 kJ**', 'HHV **890.3 kJ**', 'LHV **35.8 MJ**', 'HHV **39.7 MJ**', 'LHV **50.0 MJ**', 'HHV **55.5 MJ**', '16.043']) shows(text, s);
    expect(fmt(mm('CH4'), 3)).toBe('16.043');
  });

  it('성분 표(kJ/mol · MJ/Nm³ · MJ/kg) — 본문 값과 일치', () => {
    for (const k of ['C2H6', 'C3H8', 'C4H10']) {
      shows(text, `${fmt(lhv(k), 1, true)} / ${fmt(hhv(k), 1, true)}`);
    }
    shows(text, `CH4: ${fmt(lhv('CH4'), 1)} / ${fmt(hhv('CH4'), 1)}`);
    const tbl: [string, string][] = [['CH4', '메탄 CH4'], ['C2H6', '에탄 C2H6'], ['C3H8', '프로판 C3H8'], ['C4H10', '부탄 C4H10']];
    for (const [k] of tbl) {
      shows(text, `**${fmt(lhv(k) / VM, 1)} MJ/Nm³** · ${fmt(lhv(k) / mm(k), 1)} MJ/kg`);
    }
    // kg 당은 45~50, Nm³ 당은 3 배 넘게
    expect(lhv('C4H10') / VM / (lhv('CH4') / VM)).toBeGreaterThan(3);
    for (const k of Object.keys(HF)) { const v = lhv(k) / mm(k); expect(v).toBeGreaterThan(45); expect(v).toBeLessThan(50.1); }
    // HHV − LHV = (y/2) × 44.0
    expect(fmt(DHF.H2O_g - DHF.H2O_l, 1)).toBe('44.0');
    for (const k of Object.keys(HF)) expect(hhv(k) - lhv(k)).toBeCloseTo((HF[k][1] / 2) * 44.0, 9);
  });

  it('예제 1·q4: 프로판 2,043.17 / 2,219.17 kJ/mol · 91.16 / 99.01 MJ/Nm³ · 44.097 · 46.33 / 50.32 MJ/kg', () => {
    const L = lhv('C3H8'), H = hhv('C3H8'), M = mm('C3H8');
    for (const s of [fmt(L, 2, true), fmt(H, 2, true), fmt(3 * 393.51, 2, true), fmt(4 * 241.83, 2), fmt(4 * 44.0, 1),
      fmt(L / VM, 2), fmt(H / VM, 2), fmt(M, 3), fmt(L / M, 2), fmt(H / M, 2)]) exampleHas(lesson, '프로판의 발열량', s);
    exampleHas(lesson, '프로판의 발열량', `${fmt(L / VM, 1)} MJ/Nm³ = ${fmt(L / M, 1)} MJ/kg`);
    exampleHas(lesson, '프로판의 발열량', `${fmt(H / VM, 1)} MJ/Nm³ = ${fmt(H / M, 1)} MJ/kg`);
    answerHas(lesson, 'L19-q4', fmt(L / VM, 1));
    optionHas(lesson, 'L19-q4', 0, fmt(H / VM, 1));
    optionHas(lesson, 'L19-q4', 1, fmt(L / REF_25C.vm, 1));
    optionHas(lesson, 'L19-q4', 3, fmt(L / M, 1));
  });

  it('혼합(예시 LNG): LHV 39.50 · HHV 43.69 MJ/Nm³ · 0.658 kW/LPM · +10 % (1.104)', () => {
    const L = mixOf((k) => lhv(k) / VM), H = mixOf((k) => hhv(k) / VM);
    expect(0.9 + 0.06 + 0.025 + 0.01 + 0.005).toBeCloseTo(1, 12);
    for (const k of ['C2H6', 'C3H8', 'C4H10']) {
      exampleHas(lesson, '혼합 LNG', fmt(lhv(k) / VM, 2));
      exampleHas(lesson, '혼합 LNG', fmt(hhv(k) / VM, 2));
    }
    exampleHas(lesson, '혼합 LNG', fmt(lhv('CH4') / VM, 2));
    exampleHas(lesson, '혼합 LNG', fmt(hhv('CH4') / VM, 2));
    exampleHas(lesson, '혼합 LNG', fmt(L, 2) + ' MJ/Nm³');
    exampleHas(lesson, '혼합 LNG', fmt(H, 2) + ' MJ/Nm³');
    exampleHas(lesson, '혼합 LNG', fmt(L / 60, 3) + ' kW');
    exampleHas(lesson, '혼합 LNG', fmt(L / (lhv('CH4') / VM), 3));
    shows(text, `**${fmt(L, 1)} MJ/Nm³**`);
    shows(text, `**${fmt(L / 60, 3)} kW**`);
    expect(fmt(firingKW(1), 3)).toBe('0.597');
    shows(text, '**0.597 kW**');
    expect(Math.round((L / (lhv('CH4') / VM) - 1) * 100)).toBe(10);
    expect(Math.round((H / (hhv('CH4') / VM) - 1) * 100)).toBe(10);
    // 본문 공식 카드의 계수값
    shows(text, `0.900 × ${fmt(lhv('CH4') / VM, 2)} + 0.060 × ${fmt(lhv('C2H6') / VM, 2)} + 0.025 × ${fmt(lhv('C3H8') / VM, 2)} + 0.010 × ${fmt(lhv('C4H10') / VM, 2)}`);
  });

  it('q3: 메탄 90 · 프로판 10 → 41.3 (오답 63.5·85.6·35.8)', () => {
    answerHas(lesson, 'L19-q3', fmt(0.9 * 35.8 + 0.1 * 91.2, 1));
    optionHas(lesson, 'L19-q3', 1, fmt((35.8 + 91.2) / 2, 1));
    optionHas(lesson, 'L19-q3', 2, fmt(0.1 * 35.8 + 0.9 * 91.2, 1));
    // 정밀값으로도 41.3
    expect(fmt(0.9 * lhv('CH4') / VM + 0.1 * lhv('C3H8') / VM, 1)).toBe('41.3');
  });

  it('예제 3·q5: Hl = Hh − 600(9H + W) — 9,849 kcal/kg (41.2 MJ/kg), q5 9,448 (오답 9,928·9,460·10,552)', () => {
    const w = 9 * 0.12 + 0.005;
    expect(fmt(w, 3)).toBe('1.085');
    const hl = 10500 - 600 * w;
    expect(hl).toBeCloseTo(9849, 9);
    exampleHas(lesson, '시험식', '1.085');
    exampleHas(lesson, '시험식', '651');
    exampleHas(lesson, '시험식', '9,849');
    exampleHas(lesson, '시험식', fmt(hl * 4.184, 0, true));
    exampleHas(lesson, '시험식', fmt(hl * 4.184 / 1000, 1));
    expect(fmt(600 * 4.184, 0)).toBe('2510'); // «약 2,500 kJ/kg»
    const q5 = 10000 - 600 * (9 * 0.10 + 0.02);
    answerHas(lesson, 'L19-q5', fmt(q5, 0, true));
    optionHas(lesson, 'L19-q5', 0, fmt(10000 - 600 * (0.10 + 0.02), 0, true));
    optionHas(lesson, 'L19-q5', 2, fmt(10000 - 600 * 0.9, 0, true));
    optionHas(lesson, 'L19-q5', 3, fmt(10000 + 600 * 0.92, 0, true));
  });

  it('효율: LHV 95 % = HHV 85.6 %, 상한 111 %, 오답 105.4 · 25 °C 잠열 2,442 kJ/kg · 480 = 600×18/22.4', () => {
    const r = LHV_CH4_KJ_MOL / HHV_CH4_KJ_MOL;
    shows(text, `**${fmt(95 * r, 1)} %**`);
    answerHas(lesson, 'L19-q6', fmt(95 * r, 1));
    optionHas(lesson, 'L19-q6', 0, fmt(95 / r, 1));
    expect(Math.round(100 / r)).toBe(111);
    shows(text, '**111 %**');
    expect(fmt(44.0 / (2 * AW.H + 15.999) * 1000, 0)).toBe('2442');
    shows(text, '2,442 kJ/kg');
    expect(Math.round(600 * 18 / 22.4)).toBe(482); // «480» 은 시험 관례 반올림
  });

  it('웨버 지수: 메탄 d 0.554 · W 53.4, 예시 LNG M 18.07 · d 0.624 · W 55.3 (+3.6 %), q7 오답 29.6·71.7·48.1', () => {
    const d = mm('CH4') / M_AIR;
    const W = (hhv('CH4') / VM) / Math.sqrt(d);
    expect(fmt(d, 3)).toBe('0.554');
    shows(text, `W(HHV) = ${fmt(hhv('CH4') / VM, 2)} ÷ √${fmt(d, 3)} = **${fmt(W, 1)} MJ/Nm³**`);
    const Mmix = mixOf(mm) + 0.005 * 2 * AW.N;
    const dm = Mmix / M_AIR;
    const Hm = mixOf((k) => hhv(k) / VM);
    const Wm = Hm / Math.sqrt(dm);
    shows(text, `M = ${fmt(Mmix, 2)}, d = ${fmt(dm, 3)}, W = ${fmt(Hm, 2)} ÷ √${fmt(dm, 3)} = **${fmt(Wm, 1)} MJ/Nm³**`);
    shows(text, `**${fmt((Wm / W - 1) * 100, 1)} %**`);
    answerHas(lesson, 'L19-q7', fmt(39.72 / Math.sqrt(d), 1));
    optionHas(lesson, 'L19-q7', 0, fmt(39.72 * Math.sqrt(d), 1));
    optionHas(lesson, 'L19-q7', 2, fmt(39.72 / d, 1));
    optionHas(lesson, 'L19-q7', 3, fmt(35.8 / Math.sqrt(d), 1));
    // 용어집 «약 53.4»
    expect(fmt(W, 1)).toBe('53.4');
  });

  it('MFC 버너: 예시 LNG 이론 O2 2.20 (+10 %), 공기비 1.15 → 1.05', () => {
    const o0 = mixOf((k) => HF[k][0] + HF[k][1] / 4);
    expect(fmt(o0, 2)).toBe('2.20');
    shows(text, '**2.20 Nm³/Nm³** (+10 %)');
    shows(text, `1.15 × 2.00 ÷ 2.20 ≈ **${fmt(1.15 * 2 / o0, 2)}**`);
  });
});

// «왜?» 꼬리물기에 새로 쓴 숫자 검산 (CONTENT_GUIDE §7)
describe('L19 «왜?» 숫자', () => {
  const W = JSON.stringify(lesson.cards.map((c) => c.whys ?? []));
  it('메탄 HHV − LHV = 2 × 44.0 = 88.0 · HHV/LHV 약 11 %', () => {
    expect(fmt(HHV_CH4_KJ_MOL - LHV_CH4_KJ_MOL, 1)).toBe('88.0');
    expect(fmt(2 * (DHF.H2O_g - DHF.H2O_l), 1)).toBe('88.0');
    expect(Math.round((HHV_CH4_KJ_MOL / LHV_CH4_KJ_MOL - 1) * 100)).toBe(11);
    for (const s of ['2 × 44.0 = 88.0', '890.3 − 802.3 = 88.0', '약 11 %']) shows(W, s);
  });
  it('수소 LHV 241.8 kJ/mol · HHV 가 약 18 % 큼 · 약 120 MJ/kg · 약 10.8 MJ/Nm³ · 탄소 약 32.8 MJ/kg', () => {
    const lhvH2 = -DHF.H2O_g, hhvH2 = -DHF.H2O_l;
    expect(fmt(lhvH2, 1)).toBe('241.8');
    expect(Math.round((hhvH2 / lhvH2 - 1) * 100)).toBe(18);
    expect(Math.round(lhvH2 / (2 * AW.H))).toBe(120);
    expect(fmt(lhvH2 / VM, 1)).toBe('10.8');
    expect(fmt(-DHF.CO2 / AW.C, 1)).toBe('32.8');
    for (const s of ['241.8 kJ/mol', '약 18 %', '약 120 MJ', '약 10.8 MJ', '약 32.8 MJ']) shows(W, s);
  });
  it('100 °C 물 1 g → 1기압 수증기 약 1.7 L', () => {
    const molarMassH2O = 2 * AW.H + 15.999;
    const L = (1 / molarMassH2O) * VM * (373.15 / 273.15);
    expect(fmt(L, 1)).toBe('1.7');
    shows(W, '약 1.7 L');
  });
});
