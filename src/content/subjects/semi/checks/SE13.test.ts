// SE13 숫자 검산 — 중화 몰 계산(HF·H2SO4·KOH), 하루 HF 2 kg, 강산 적정 표(1,800배), HF 완충·당량점 pH, Ca(OH)2 비교
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE13');
const AW = { H: 1.008, O: 15.999, F: 18.998, Na: 22.99, K: 39.098, Ca: 40.078 }; // IUPAC 2021 약식값
const HF = AW.H + AW.F;
const NAOH = 40.0; // 39.997 → 40.00 (L17·SE11 과 같은 글자)
const CAOH2 = AW.Ca + 2 * (AW.O + AW.H);
const KA = 6.8e-4; // L17
const pKa = 3.17;
const why = (id: string, i: number) => quiz(L, id).options[i].why;

describe('SE13 pH 제어와 중화', () => {
  it('몰질량: HF 20.006 · NaOH 39.997(→ 40.00) · KOH 56.105 · Ca(OH)2 74.092', () => {
    expect(HF.toFixed(3)).toBe('20.006');
    expect((AW.Na + AW.O + AW.H).toFixed(3)).toBe('39.997');
    expect((AW.K + AW.O + AW.H).toFixed(3)).toBe('56.105');
    expect(CAOH2.toFixed(3)).toBe('74.092');
    const b = card(L, '몰 대 몰').body;
    expect(b).toContain('HF 20.006 g/mol, NaOH 40.00 g/mol(39.997, L17)');
    expect(b).toContain('H2SO4 + 2 NaOH → Na2SO4 + 2 H2O');
    expect(((AW.K + AW.O + AW.H) / NAOH).toFixed(1)).toBe('1.4');
    expect(JSON.stringify(card(L, '몰 대 몰').whys)).toContain('56.105 g/mol 로 더 무거워서 같은 일을 하려면 무게로는 약 1.4배(56.105 ÷ 40.00)');
  });

  it('반응식 원자 보존: H2SO4 + 2 NaOH · Ca(OH)2 + 2 HF', () => {
    type F = Record<string, number>;
    const sum = (xs: [number, F][]) => xs.reduce((a, [k, f]) => { for (const e in f) a[e] = (a[e] ?? 0) + k * f[e]; return a; }, {} as F);
    expect(sum([[1, { H: 2, S: 1, O: 4 }], [2, { Na: 1, O: 1, H: 1 }]])).toEqual(sum([[1, { Na: 2, S: 1, O: 4 }], [2, { H: 2, O: 1 }]]));
    expect(sum([[1, { Ca: 1, O: 2, H: 2 }], [2, { H: 1, F: 1 }]])).toEqual(sum([[1, { Ca: 1, F: 2 }], [2, { H: 2, O: 1 }]]));
  });

  it('하루 HF 2 kg → 99.97 mol → NaOH 3,999 g ≈ 4.0 kg · 25 % 액 16.0 kg/일 · 0.67 kg/h · Ca(OH)2 3,703 g', () => {
    const n = 2000 / HF;
    expect(n.toFixed(2)).toBe('99.97');
    expect((99.97 * NAOH).toFixed(0)).toBe('3999');
    expect((n * NAOH).toFixed(0)).toBe('3999');
    expect((4.0 / 0.25).toFixed(1)).toBe('16.0');
    expect((16.0 / 24).toFixed(2)).toBe('0.67');
    const ca = (2000 * CAOH2) / (2 * HF);
    expect(ca.toFixed(0)).toBe('3703');
    expect((ca / (n * NAOH) * 100).toFixed(0)).toBe('93');
    const f = card(L, '필요 NaOH').body;
    for (const s of ['2,000 ÷ 20.006 ≈ 99.97 mol', '99.97 × 1 × 40.00 ≈ 3,999 g ≈ **4.0 kg NaOH**', '4.0 ÷ 0.25 = **16.0 kg/일**']) expect(f).toContain(s);
    const t = text(card(L, '풀이 ①'));
    for (const s of ['HF 몰 = 2,000 ÷ 20.006 ≈ 99.97 mol', 'NaOH = 99.97 × 40.00 ≈ 3,999 g ≈ 4.0 kg/일', '25 % 액 = 4.0 ÷ 0.25 = 16.0 kg/일 → 16.0 ÷ 24 ≈ 0.67 kg/h', 'Ca(OH)2 = 2,000 × 74.092 ÷ (2 × 20.006) ≈ 3,703 g ≈ 3.70 kg/일'])
      expect(t).toContain(s);
    expect(JSON.stringify(card(L, '풀이 ①').whys)).toContain('약 93 %(3,703 ÷ 3,999)');
  });

  it('강산 적정 표: 10 mol · 90/99/99.9 % → pH 3/4/5 · 100.1/101 % → 9/10 · 360 g 대 0.80 g · 1,800배', () => {
    const c0 = 0.01, V = 1000, mol = c0 * V;
    expect(mol).toBe(10);
    const pHat = (frac: number) => {
      const left = c0 * (1 - frac);
      if (left > 0) return -Math.log10(left);
      return 14 + Math.log10(-left);
    };
    expect(pHat(0).toFixed(0)).toBe('2');
    expect(pHat(0.9).toFixed(0)).toBe('3');
    expect(pHat(0.99).toFixed(0)).toBe('4');
    expect(pHat(0.999).toFixed(0)).toBe('5');
    expect(pHat(1.001).toFixed(0)).toBe('9');
    expect(pHat(1.01).toFixed(0)).toBe('10');
    expect(9 * NAOH).toBe(360);
    expect((0.002 * mol).toFixed(2)).toBe('0.02');
    expect((0.02 * NAOH).toFixed(2)).toBe('0.80');
    expect((0.8 / 4).toFixed(1)).toBe('0.2');
    expect(360 / 0.2).toBeCloseTo(1800, 6);
    const b = card(L, '숫자로 보는 절벽').body;
    for (const s of ['90 % 중화: 남은 H⁺ 10⁻³ → pH 3', '99.9 %: 10⁻⁵ → pH 5', '100.1 %: 남는 OH⁻ 10⁻⁵ → pOH 5 → pH 9', 'NaOH 9 mol = 360 g', '겨우 0.02 mol = 0.80 g', '0.80 ÷ 4 = 0.2 g → 360 ÷ 0.2 = **1,800배**'])
      expect(b).toContain(s);
    expect(JSON.stringify(card(L, '시소 맞추기').whys)).toContain('약 1,800배');
    // q5: 99 % → pH 4
    expect(correct(quiz(L, 'SE13-q5'))).toBe('pH 4');
  });

  it('HF 완충: 0.01 mol/L pH 2.64(L17) · 50 % 3.17 · 90 % 4.12 · 99 % 5.17 · 99.9 % 6.17 · 당량점 약 7.6 · pH 5 에서 98.5 % F⁻ · pH 2 에서 약 6 %', () => {
    // 0.01 mol/L HF: x²/(0.01 − x) = Ka
    const x = (-KA + Math.sqrt(KA * KA + 4 * KA * 0.01)) / 2;
    expect((-Math.log10(x)).toFixed(2)).toBe('2.64');
    const hh = (f: number) => pKa + Math.log10(f / (1 - f));
    expect(hh(0.5).toFixed(2)).toBe('3.17');
    expect(hh(0.9).toFixed(2)).toBe('4.12');
    expect(hh(0.99).toFixed(2)).toBe('5.17');
    expect(hh(0.999).toFixed(2)).toBe('6.17');
    const Kb = 1e-14 / KA;
    const oh = Math.sqrt(Kb * 0.01 + 1e-14);
    expect((14 + Math.log10(oh)).toFixed(1)).toBe('7.6');
    expect((14 + Math.log10(Math.sqrt(Kb * 0.01))).toFixed(1)).toBe('7.6');
    const fF = (pH: number) => 1 / (1 + 10 ** (pKa - pH));
    expect((fF(5) * 100).toFixed(1)).toBe('98.5');
    const b = card(L, '약산 HF 의 곡선').body;
    for (const s of ['HCl 2.00, HF 약 2.64', '90 % → 3.17 + log 9 ≈ 4.12', '99 % → 3.17 + log 99 ≈ 5.17', '99.9 % → 약 6.17', '0.01 mol/L NaF 면 약 7.6']) expect(b).toContain(s);
    expect(JSON.stringify(card(L, '약산 HF 의 곡선').whys)).toContain('pH 5 만 돼도 약 98.5 % 가 F⁻');
    expect(JSON.stringify(load('L17'))).toContain('2.64');
    // q6 오답 값
    expect(why('SE13-q6', 3)).toContain('3.17 + log 99');
  });

  it('q4: HF 1.0 kg → NaOH 1,999 g ≈ 2.0 kg · 오답 500 g(뒤집음) · 4.0 kg(2 mol)', () => {
    const n = 1000 / HF;
    expect(n.toFixed(2)).toBe('49.99');
    expect((n * NAOH).toFixed(0)).toBe('1999');
    expect(((1000 * HF) / NAOH).toFixed(0)).toBe('500');
    expect((2 * n * NAOH / 1000).toFixed(1)).toBe('4.0');
    expect(correct(quiz(L, 'SE13-q4'))).toBe('약 2.0 kg');
    expect(why('SE13-q4', 3)).toContain('1,000 ÷ 20.006 ≈ 49.99 mol × 40.00 ≈ 1,999 g');
    expect(why('SE13-q4', 0)).toContain('1,000 × 20.006 ÷ 40.00 ≈ 500 g');
  });

  it('q2: H2SO4 0.5 mol → NaOH 1 mol · q8/전문: Ca(OH)2 1,852 g ≈ 1.85 kg · 오답 3.70(1:1)·0.93(반의 반)', () => {
    expect(0.5 * 2).toBe(1);
    expect(correct(quiz(L, 'SE13-q2'))).toBe('1 mol');
    const ca = (1000 * CAOH2) / (2 * HF);
    expect(ca.toFixed(0)).toBe('1852');
    expect(((1000 / HF) * CAOH2 / 1000).toFixed(2)).toBe('3.70');
    expect((ca / 2 / 1000).toFixed(2)).toBe('0.93');
    expect(correct(quiz(L, 'SE13-q8'))).toBe('약 1.85 kg');
    expect(why('SE13-q8', 1)).toContain('1,000 × 74.092 ÷ (2 × 20.006) ≈ 1,852 g');
    const w = JSON.stringify(card(L, 'NaOH 냐 소석회냐').whys);
    expect(w).toContain('1,000 × 74.092 ÷ (2 × 20.006) ≈ 1,852 g ≈ 1.85 kg');
    expect(w).toContain('49.99 × 40.00 ≈ 1,999 g ≈ 2.00 kg');
    const b = card(L, 'NaOH 냐 소석회냐').body;
    expect(b).toContain('HF 1 kg 당 이론 약 2.00 kg');
    expect(b).toContain('HF 1 kg 당 이론 약 1.85 kg');
  });

  it('부하 봉우리 12배는 SE06 과 같은 값 · pKa 3.17 은 L17 과 같은 글자', () => {
    expect(card(L, 'pH 제어가 어려운 세 가지').body).toContain('평균의 12배(SE06)');
    expect(JSON.stringify(load('SE06'))).toContain('60 ÷ 5 = 12배');
    expect(JSON.stringify(load('L17'))).toContain('3.17');
  });
});
