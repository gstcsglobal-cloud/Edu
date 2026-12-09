// SE18 숫자 검산 — 습/건 환산 · ppm → mg/Sm³(22.414) · 배출량 = 농도 × 유량 · CO2 환산 = 질량 × GWP(AR6) · 불확도 제곱합 · 가동률
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE18');
const AW = { H: 1.008, C: 12.011, O: 15.999, F: 18.998 }; // IUPAC 2021 약식값
const HF = AW.H + AW.F; // 20.006
const CO2 = AW.C + 2 * AW.O; // 44.009
const VM0 = 22.414; // L/mol, 0 °C·1 atm
const GWP = { CF4: 7380, C2F6: 12400, NF3: 17400, SF6: 25200 }; // IPCC AR6 100년 — chem L28 과 같은 값
const dry = (wet: number, h2o: number) => wet / (1 - h2o);
const o2corr = (c: number, os: number, oa: number) => (c * (21 - os)) / (21 - oa);
const why = (id: string, i: number) => quiz(L, id).options[i].why;

describe('SE18 배출 측정·규제·온실가스 보고', () => {
  it('상수: HF 20.006 · CO2 44.009 · GWP 가 chem L28 과 같은 글자', () => {
    expect(HF.toFixed(3)).toBe('20.006');
    expect(CO2.toFixed(3)).toBe('44.009');
    const l28 = JSON.stringify(load('L28'));
    expect(l28).toContain('CF4 **7,380** · C2F6 **12,400** · NF3 **17,400** · SF6 **25,200**');
    expect(card(L, '배출량 = 농도 × 유량').body).toContain('CF4 7,380 · C2F6 12,400 · NF3 17,400 · SF6 25,200');
  });

  it('공식 카드: CF4 2.0 kg × 7,380 = 14.76 t · q2 (오답 NF3 34.8 t · 나눗셈 0.27 g)', () => {
    expect(2.0 * GWP.CF4).toBe(14760);
    expect(card(L, '배출량 = 농도 × 유량').body).toContain('2.0 × 7,380 = 14,760 kg = **14.76 t CO2-eq**');
    expect(correct(quiz(L, 'SE18-q2'))).toBe('14.76 t CO2-eq');
    expect((2.0 * GWP.NF3) / 1000).toBe(34.8);
    expect(((2.0 / GWP.CF4) * 1000).toFixed(2)).toBe('0.27'); // kg → g
  });

  it('습 → 건: 수분 10 % → 1 ÷ 0.9 ≈ 1.11 · q4 20.0 → 22.2 (오답 18.0·20.0) · 40 °C 포화 7.3 %', () => {
    expect((1 / 0.9).toFixed(2)).toBe('1.11');
    expect(dry(20, 0.1).toFixed(1)).toBe('22.2');
    expect((20 * 0.9).toFixed(1)).toBe('18.0');
    expect(correct(quiz(L, 'SE18-q4'))).toBe('22.2 ppm');
    expect(why('SE18-q4', 2)).toContain('20.0 ÷ (1 − 0.10) = 20.0 ÷ 0.90 ≈ 22.2 ppm');
    expect(((7.385 / 101.325) * 100).toFixed(1)).toBe('7.3');
    expect(JSON.stringify(load('L30'))).toContain('7.385 ÷ 101.325');
  });

  it('풀이 ①: 12.0 ppm(습)·7.3 % → 12.94 ppm → 11.55 mg/Sm³ · 1,390.5 Sm³/h → 16.07 g/h · 습×습 16.07', () => {
    const d = dry(12.0, 0.073);
    expect(d.toFixed(2)).toBe('12.94');
    expect(((12.94 * HF) / VM0).toFixed(2)).toBe('11.55');
    const qd = 1500 * 0.927;
    expect(qd).toBeCloseTo(1390.5, 9);
    expect(((11.55 * qd) / 1000).toFixed(2)).toBe('16.06'); // 반올림한 11.55 로 곱하면 16.06 — 본문은 반올림 전 값을 쓴다
    const mgExact = (d * HF) / VM0;
    expect(mgExact.toFixed(3)).toBe('11.554');
    expect(((mgExact * qd) / 1000).toFixed(2)).toBe('16.07');
    // 반올림 없이: 건×건 = 습×습
    const exactDry = ((d * HF) / VM0) * qd / 1000;
    const wetWet = ((12.0e-6 * 1500 * 1000) / VM0) * HF; // L/h → mol/h → g/h
    expect(exactDry).toBeCloseTo(wetWet, 9);
    expect(wetWet.toFixed(2)).toBe('16.07');
    expect((12.0e-6 * 1500).toFixed(3)).toBe('0.018');
    const t = text(card(L, '풀이 ①'));
    for (const s of ['12.0 ÷ (1 − 0.073) = 12.0 ÷ 0.927 ≈ 12.94 ppm', '12.94 × 20.006 ÷ 22.414 ≈ 11.55 mg/Sm³', '1,500 × 0.927 = 1,390.5 Sm³/h', '11.554 × 1,390.5 ÷ 1,000 ≈ 16.07 g/h', '18 ÷ 22.414 × 20.006 ≈ 16.07 g/h ✓'])
      expect(t).toContain(s);
    expect(t).not.toContain('반올림 차이');
  });

  it('풀이 ②: 240 kg·DRE 95 % → 12.0 kg·88.6 t · 228 kg·1,683 t · 메탄 20 SLM 1년 469,000 mol → 20.6 t CO2 · 1.2 % · 약 80배', () => {
    const out = 240 * (1 - 0.95);
    expect(out).toBeCloseTo(12.0, 9);
    expect(Math.round(out * GWP.CF4)).toBe(88560);
    expect(240 - 12).toBe(228);
    expect(228 * GWP.CF4).toBe(1682640);
    expect(365 * 24 * 60).toBe(525600);
    const mol = (20 * 525600) / VM0;
    expect(Math.round(mol / 1000)).toBe(469);
    const tCO2 = (mol * CO2) / 1e6;
    expect(tCO2.toFixed(1)).toBe('20.6');
    expect(((tCO2 / 1682.64) * 100).toFixed(1)).toBe('1.2');
    expect(Math.round(1682.64 / tCO2 / 10) * 10).toBe(80);
    expect((1683 / 20.6).toFixed(0)).toBe('82');
    const t = text(card(L, '풀이 ②'));
    for (const s of ['240 × (1 − 0.95) = 12.0 kg → 12.0 × 7,380 = 88,560 kg ≈ 88.6 t CO2-eq', '228 × 7,380 = 1,682,640 kg ≈ 1,683 t CO2-eq', '20 L/min × 525,600 min = 10,512,000 L → ÷ 22.414 ≈ 469,000 mol', '× 44.009 g/mol ≈ 20.6 t CO2', '약 1.2 %'])
      expect(t).toContain(s);
  });

  it('q5 O2 보정: 10.0 × 6 ÷ 3 = 20.0 (오답 5.0·11.7·10.0) · 폭주 배율 Oa 20 → 6, 20.5 → 12', () => {
    expect(o2corr(10, 15, 18)).toBe(20);
    expect((10 * (21 - 18)) / (21 - 15)).toBe(5);
    expect(((10 * 21) / 18).toFixed(1)).toBe('11.7');
    expect(correct(quiz(L, 'SE18-q5'))).toBe('20.0 mg/Sm³');
    expect(why('SE18-q5', 1)).toContain('10.0 × (21 − 15) ÷ (21 − 18) = 10.0 × 6 ÷ 3 = 20.0 mg/Sm³');
    // 분모 21 − 20 = 1, 21 − 20.5 = 0.5 → 0.5 %p 차이로 2배
    expect((21 - 15) / (21 - 20.5) / ((21 - 15) / (21 - 20))).toBe(2);
  });

  it('전문: √(5² + 8²) = √89 ≈ 9.4 % · DRE 99 % ± 출구 20 % → ±0.2 %p · 가동 98 % → 0.069 ÷ 0.05 = 1.38배 (q7 오답 1.02·0.98)', () => {
    expect(Math.sqrt(5 ** 2 + 8 ** 2).toFixed(1)).toBe('9.4');
    expect(5 ** 2 + 8 ** 2).toBe(89);
    expect((1 * 0.2).toFixed(1)).toBe('0.2'); // 통과 1 %p × 20 %
    const pass = 1 - 0.98 * 0.95;
    expect(pass.toFixed(3)).toBe('0.069');
    expect((pass / 0.05).toFixed(2)).toBe('1.38');
    expect((1 / 0.98).toFixed(2)).toBe('1.02');
    expect(card(L, '장부의 함정').body).toContain('1 − 0.98 × 0.95 = 0.069 — 늘 켜져 있을 때(0.05)의 1.38배');
    expect(card(L, '장부의 함정').body).toContain('(1 − 연결 비율 × 가동률 × DRE)');
    expect(card(L, '측정 프로토콜').body).toContain('√(5² + 8²) = √89 ≈ **±9.4 %**');
    expect(correct(quiz(L, 'SE18-q7'))).toContain('약 1.38배');
  });

  it('방향 검사: 공기로 묽히면 농도만 준다 · 건가스가 더 크다 · 같은 기준끼리 곱한다', () => {
    expect(correct(quiz(L, 'SE18-q1'))).toBe('HF 농도는 내려가고 배출량(g/h)은 그대로다');
    expect(correct(quiz(L, 'SE18-q3'))).toBe('건가스 기준이 더 크다');
    expect(correct(quiz(L, 'SE18-q6'))).toContain('건가스 농도 × 건가스 유량');
  });
});
