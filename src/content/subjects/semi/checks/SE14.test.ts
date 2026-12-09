// SE14 숫자 검산 — CaF2 화학량(1.05·1.95·2.92), Ksp 3.45×10⁻¹¹ 포화 7.8 mg/L, 공통 이온 3.5·1.1 mg/L, pH 별 F⁻ 몫, 하루 처리량
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE14');
const AW = { H: 1.008, O: 15.999, F: 18.998, Cl: 35.45, Ca: 40.078 }; // IUPAC 2021 약식값
const KSP = 3.45e-11; // CaF2, 25 °C, CRC 핸드북
const pKa = 3.17;
const F2 = 2 * AW.F;
const CAOH2 = AW.Ca + 2 * (AW.O + AW.H);
const CACL2 = AW.Ca + 2 * AW.Cl;
const CAF2 = AW.Ca + F2;
const why = (id: string, i: number) => quiz(L, id).options[i].why;

describe('SE14 불소 폐수 처리 — CaF2 침전', () => {
  it('화학량: F 2 mol 37.996 g ↔ Ca 40.078 g · F 1 g 당 Ca 1.05 · Ca(OH)2 1.95 · CaCl2 2.92', () => {
    expect(F2.toFixed(3)).toBe('37.996');
    expect(CAOH2.toFixed(3)).toBe('74.092');
    expect(CACL2.toFixed(2)).toBe('110.98');
    expect(CAF2.toFixed(3)).toBe('78.074');
    expect((AW.Ca / F2).toFixed(2)).toBe('1.05');
    expect((CAOH2 / F2).toFixed(2)).toBe('1.95');
    expect((CACL2 / F2).toFixed(2)).toBe('2.92');
    const b = card(L, '칼슘 하나에 불소 둘').body;
    for (const s of ['F 2 mol(2 × 18.998 = 37.996 g) 당 Ca 1 mol(40.078 g)', 'F 1 g 당 Ca 약 1.05 g (40.078 ÷ 37.996)', 'F 1 g 당 약 1.95 g', 'F 1 g 당 약 2.92 g']) expect(b).toContain(s);
    const w = JSON.stringify(card(L, '칼슘 하나에 불소 둘').whys);
    expect(w).toContain('74.092 ÷ 37.996 ≈ 1.95');
    expect(w).toContain('110.98 ÷ 37.996 ≈ 2.92');
  });

  it('q3: F 1.0 kg → Ca 1.05 kg · 오답 2.11(1:1)·0.95(뒤집음)·0.53(반 한 번 더)', () => {
    expect((AW.Ca / F2).toFixed(2)).toBe('1.05');
    expect((AW.Ca / AW.F).toFixed(2)).toBe('2.11');
    expect((F2 / AW.Ca).toFixed(2)).toBe('0.95');
    expect((AW.Ca / (2 * F2)).toFixed(2)).toBe('0.53');
    expect(correct(quiz(L, 'SE14-q3'))).toBe('약 1.05 kg');
    expect(why('SE14-q3', 3)).toContain('1.0 × 40.078 ÷ 37.996 ≈ 1.05 kg');
  });

  it('풀이 ①: 4s³ = Ksp → s³ 8.625×10⁻¹² · s 2.05×10⁻⁴ · [F⁻] 4.10×10⁻⁴ mol/L · 7.8 mg/L (q4 오답 3.9·8.2·0.11)', () => {
    expect((KSP / 4).toExponential(3)).toBe('8.625e-12');
    const s = Math.cbrt(KSP / 4);
    expect(s.toExponential(2)).toBe('2.05e-4');
    expect((2 * s).toExponential(2)).toBe('4.10e-4');
    expect((2 * s * AW.F * 1000).toFixed(1)).toBe('7.8');
    expect((2.05 ** 3).toFixed(1)).toBe('8.6');
    expect((s * AW.F * 1000).toFixed(1)).toBe('3.9');
    expect((s * AW.Ca * 1000).toFixed(1)).toBe('8.2');
    expect((Math.sqrt(KSP) * AW.F * 1000).toFixed(2)).toBe('0.11');
    const t = text(card(L, '풀이 ①'));
    for (const s2 of ['Ksp = s × (2s)² = 4s³ = 3.45×10⁻¹¹', 's³ = 8.625×10⁻¹² → s ≈ 2.05×10⁻⁴ mol/L', '[F⁻] = 2s ≈ 4.10×10⁻⁴ mol/L', '× 18.998 g/mol ≈ 7.8×10⁻³ g/L ≈ 7.8 mg/L']) expect(t).toContain(s2);
    expect(card(L, '용해도곱').body).toContain('**Ksp ≈ 3.45×10⁻¹¹ (25 °C)**');
    expect(card(L, '용해도곱').body).toContain('약 7.8 mg/L');
    expect(correct(quiz(L, 'SE14-q4'))).toBe('약 7.8 mg/L');
    expect(why('SE14-q4', 1)).toContain('s ≈ 2.05×10⁻⁴, [F⁻] = 2s ≈ 4.10×10⁻⁴ mol/L × 18.998 ≈ 7.8 mg/L');
  });

  it('공통 이온: Ca 0.001 → F 3.5 mg/L · Ca 0.01 → 1.1 mg/L · 1/√10 ≈ 0.32 · (q5 오답 2.2 · 0.000066)', () => {
    const f = (ca: number) => Math.sqrt(KSP / ca) * AW.F * 1000;
    expect(f(1e-3).toFixed(1)).toBe('3.5');
    expect(f(1e-2).toFixed(1)).toBe('1.1');
    expect((1e-3 * AW.Ca * 1000).toFixed(0)).toBe('40');
    expect((1e-2 * AW.Ca * 1000).toFixed(0)).toBe('401'); // 본문은 «약 400 mg/L»
    expect((f(1e-2) / f(1e-3)).toFixed(2)).toBe((1 / Math.sqrt(10)).toFixed(2));
    expect((1 / Math.sqrt(10)).toFixed(2)).toBe('0.32');
    expect(Math.sqrt(KSP / 1e-2).toExponential(2)).toBe('5.87e-5');
    expect((2 * f(1e-2)).toFixed(1)).toBe('2.2');
    expect(((KSP / 1e-2) * AW.F * 1000).toExponential(1)).toBe('6.6e-5');
    const b = card(L, '공통 이온 효과').body;
    expect(b).toContain('남은 Ca²⁺ 0.001 mol/L(약 40 mg/L) → F⁻ ≈ 3.5 mg/L');
    expect(b).toContain('남은 Ca²⁺ 0.01 mol/L(약 400 mg/L) → F⁻ ≈ 1.1 mg/L');
    expect(b).toContain('1/3(= 1/√10)');
    expect(correct(quiz(L, 'SE14-q5'))).toBe('약 1.1 mg/L');
    expect(why('SE14-q5', 2)).toContain('[F⁻] = √(3.45×10⁻¹¹ ÷ 0.01) ≈ 5.87×10⁻⁵ mol/L × 18.998 ≈ 1.1 mg/L');
    expect(why('SE14-q5', 3)).toContain('3.45×10⁻⁹');
  });

  it('pH 별 F⁻ 몫: pH 2 약 6 % · pH 5 약 98.5 % (pKa 3.17)', () => {
    const fF = (pH: number) => 1 / (1 + 10 ** (pKa - pH));
    expect((fF(2) * 100).toFixed(0)).toBe('6');
    expect((fF(5) * 100).toFixed(1)).toBe('98.5');
    const b = card(L, '실제 공정').body;
    expect(b).toContain('pH 2 면 불소의 약 6 % 만 F⁻ 이고, pH 5 면 약 98.5 % 가 F⁻');
    expect(why('SE14-q6', 1)).toContain('약 6 % 만 F⁻');
  });

  it('풀이 ②: 10 m³ × 500 g/m³ = 5.0 kg/일 → Ca 5.27 · Ca(OH)2 9.75 · CaF2 10.27 kg/일 (SE15 가 이어 씀)', () => {
    const F = (10 * 500) / 1000;
    expect(F).toBe(5);
    expect((F * AW.Ca / F2).toFixed(2)).toBe('5.27');
    expect((F * CAOH2 / F2).toFixed(2)).toBe('9.75');
    expect((F * CAF2 / F2).toFixed(2)).toBe('10.27');
    const t = text(card(L, '풀이 ②'));
    for (const s of ['F = 10 m³ × 500 g/m³ = 5,000 g = 5.0 kg/일', 'Ca = 5.0 × 40.078 ÷ 37.996 ≈ 5.27 kg/일', 'Ca(OH)2 = 5.0 × 74.092 ÷ 37.996 ≈ 9.75 kg/일', 'CaF2 = 5.0 × 78.074 ÷ 37.996 ≈ 10.27 kg/일'])
      expect(t).toContain(s);
    expect(JSON.stringify(load('SE15'))).toContain('10.27');
  });

  it('반응식 원자·전하 보존: Ca²⁺ + 2F⁻ → CaF2', () => {
    expect(2 + 2 * -1).toBe(0);
    expect(card(L, '칼슘 하나에 불소 둘').formula).toBe('Ca²⁺ + 2 F⁻ → CaF2↓');
  });

  it('방류 기준은 숫자 대신 허가 조건으로 — 본문에 «mg/L 이하» 기준값을 싣지 않는다', () => {
    const b = card(L, '실제 잔류가 이론보다 높은 이유').body;
    expect(b).toContain('허가 조건과 최신 법령');
    expect(b).not.toMatch(/기준[^\n]{0,20}\d+ ?mg\/L/);
  });
});
