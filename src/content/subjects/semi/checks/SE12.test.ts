// SE12 숫자 검산 — L/G(실제 가스 부피), 헨리 법칙 O2, NTU = ln(입구/출구)·탑 높이, 오답 산수
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const L = load('SE12');

describe('SE12 흡수', () => {
  it('L/G 예: 60 L/min ÷ 10 m³/min = 6 L/m³ · q4 30 ÷ 1.5 = 20 (오답 0.05·45)', () => {
    expect(60 / 10).toBe(6);
    expect(card(L, 'L/G').body).toContain('물 60 L/min, 가스 10 m³/min → L/G = 6 L/m³');
    expect(30 / 1.5).toBe(20);
    expect((1.5 / 30).toFixed(2)).toBe('0.05');
    expect(30 * 1.5).toBe(45);
    expect(correct(quiz(L, 'SE12-q4'))).toBe('20 L/m³');
  });
  it('헨리: 1.3×10⁻³ × 0.21 ≈ 2.7×10⁻⁴ mol/L × 32.00 ≈ 8.7 mg/L · 오답 41.6·0.27', () => {
    const c = 1.3e-3 * 0.21;
    expect(c.toExponential(1)).toBe('2.7e-4');
    expect((2 * 15.999).toFixed(2)).toBe('32.00');
    expect((c * 32.0 * 1000).toFixed(1)).toBe('8.7');
    expect((1.3e-3 * 32.0 * 1000).toFixed(1)).toBe('41.6');
    expect((c * 1000).toFixed(2)).toBe('0.27');
    const b = card(L, '헨리 법칙').body;
    expect(b).toContain('C = 1.3×10⁻³ × 0.21 ≈ 2.7×10⁻⁴ mol/L');
    expect(b).toContain('× 32.00 g/mol ≈ 8.7 mg/L');
    expect(correct(quiz(L, 'SE12-q6'))).toBe('약 8.7 mg/L');
  });
  it('풀이 ①: 1,000 × 313.15 ÷ 273.15 ≈ 1,146.4 L/min → L/G ≈ 34.9 → 설계 45.9 L/min, 약 87 %', () => {
    const q = (1000 * 313.15) / 273.15;
    expect(q.toFixed(1)).toBe('1146.4');
    const g = 1.1464;
    expect((40 / g).toFixed(1)).toBe('34.9');
    expect((40 / (q / 1000)).toFixed(1)).toBe('34.9');
    expect((40 * g).toFixed(1)).toBe('45.9');
    expect((40 / 45.9).toFixed(2)).toBe('0.87');
    const t = text(card(L, '풀이 ①'));
    for (const s of ['1,000 × 313.15 ÷ 273.15 ≈ 1,146.4 L/min = 1.1464 m³/min', '40 ÷ 1.1464 ≈ 34.9 L/m³', '40 L/m³ × 1.1464 m³/min ≈ 45.9 L/min', '40 ÷ 45.9 ≈ 0.87'])
      expect(t).toContain(s);
  });
  it('풀이 ②: NTU ln 100 ≈ 4.61 → 1.38 m · ln 1,000 ≈ 6.91 → 2.07 m · ln 10 ≈ 2.30, 0.69 m', () => {
    expect(Math.log(100).toFixed(2)).toBe('4.61');
    expect((0.3 * Math.log(100)).toFixed(2)).toBe('1.38');
    expect(Math.log(1000).toFixed(2)).toBe('6.91');
    expect((0.3 * Math.log(1000)).toFixed(2)).toBe('2.07');
    expect(Math.log(10).toFixed(2)).toBe('2.30');
    expect((0.3 * Math.log(10)).toFixed(2)).toBe('0.69');
    const t = text(card(L, '풀이 ②'));
    for (const s of ['NTU = ln 100 ≈ 4.61', 'Z = 0.3 × 4.61 ≈ 1.38 m', 'NTU = ln 1,000 ≈ 6.91', 'Z = 0.3 × 6.91 ≈ 2.07 m', 'ln 10 ≈ 2.30']) expect(t).toContain(s);
  });
  it('q5: HTU 0.4 m × ln 100 ≈ 1.84 m · 오답 0.8(log10)·40·0.40', () => {
    expect((0.4 * Math.log(100)).toFixed(2)).toBe('1.84');
    expect((0.4 * Math.log10(100)).toFixed(1)).toBe('0.8');
    expect(0.4 * 100).toBe(40);
    const q = quiz(L, 'SE12-q5');
    expect(correct(q)).toBe('약 1.84 m');
    expect(q.options[q.answer].why).toContain('Z = 0.4 × 4.61 ≈ 1.84 m');
  });
  it('반응식 원자 보존: Cl2 + 2 NaOH → NaCl + NaOCl + H2O · HF + NaOH → NaF + H2O', () => {
    type F = Record<string, number>;
    const sum = (xs: [number, F][]) => xs.reduce((a, [k, f]) => { for (const e in f) a[e] = (a[e] ?? 0) + k * f[e]; return a; }, {} as F);
    expect(sum([[1, { Cl: 2 }], [2, { Na: 1, O: 1, H: 1 }]])).toEqual(sum([[1, { Na: 1, Cl: 1 }], [1, { Na: 1, O: 1, Cl: 1 }], [1, { H: 2, O: 1 }]]));
    const b = card(L, '반응 흡수와 pH').body;
    expect(b).toContain('Cl2 + 2 NaOH → NaCl + NaOCl + H2O');
    expect(b).toContain('HF + NaOH → NaF + H2O');
    expect(b).toContain('pKa 3.17');
    expect(JSON.stringify(load('L17'))).toContain('3.17');
  });
  it('봉우리: 세정 5분/1시간 → 평균의 12배 (SE06 풀이 ② 와 같은 값)', () => {
    expect(60 / 5).toBe(12);
    expect(JSON.stringify(card(L, '효율이 떨어지는 조건'))).toContain('평균의 12배');
    expect(JSON.stringify(load('SE06'))).toContain('60 ÷ 5 = 12배');
  });
});
