import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL02');
const rhoCu = 1.7241e-8;   // Ω·m, IEC 60028 (20 °C)
const aCu = 0.00393;       // /K, IEC 60028
const rhoAg = 1.59e-8, rhoAl = 2.65e-8; // Ω·m, CRC (20 °C 부근)

describe('EL02 저항과 옴의 법칙 — 숫자 검산', () => {
  it('옴의 법칙·q1: 24 V ÷ 48 Ω = 0.5 A · 오답 2 / 1,152 / 72', () => {
    expect(24 / 48).toBe(0.5);
    has(txt, 'I = 24 ÷ 48 = **0.5 A**');
    right(lesson, 'EL02-q1', '0.5 A');
    expect(48 / 24).toBe(2); opt(lesson, 'EL02-q1', '2 A');
    expect(fc(24 * 48)).toBe('1,152'); opt(lesson, 'EL02-q1', '1,152 A');
    expect(24 + 48).toBe(72); opt(lesson, 'EL02-q1', '72 A');
  });

  it('히터 220 V·13.6 A(3 kW) → 약 16 Ω · q4 오답 0.06 / 2,992 / 234', () => {
    expect(f(3000 / 220, 1)).toBe('13.6');
    expect(Math.round(220 / 13.6)).toBe(16);
    has(txt, '220 ÷ 13.6 ≈ **16 Ω**');
    right(lesson, 'EL02-q4', '16 Ω');
    expect(f(13.6 / 220, 2)).toBe('0.06'); opt(lesson, 'EL02-q4', '0.06 Ω');
    expect(fc(220 * 13.6)).toBe('2,992'); opt(lesson, 'EL02-q4', '2,992 Ω');
    expect(Math.round(220 + 13.6)).toBe(234); opt(lesson, 'EL02-q4', '234 Ω');
  });

  it('인체: 220 V ÷ 2,000 Ω = 110 mA — 30 mA 기준의 3배 넘음', () => {
    expect(220 / 2000 * 1000).toBe(110);
    has(txt, '**110 mA**');
    expect(110 / 30).toBeGreaterThan(3);
    expect(110 / 30).toBeLessThan(4);
    has(txt, '**30 mA 이하**'); has(txt, '**0.03초 이하**');
  });

  it('저항률: 구리 1.7241×10⁻⁸ = 0.017241 Ω·mm²/m · 은은 구리보다 약 8 % · 알루미늄 약 1.5배', () => {
    expect(f(rhoCu * 1e6, 6)).toBe('0.017241');
    has(txt, '1.7241×10⁻⁸ Ω·m'); has(txt, '0.017241 Ω·mm²/m');
    expect(Math.round((rhoCu / rhoAg - 1) * 100)).toBe(8);
    has(txt, '8 % 정도');
    expect(f(rhoAl / rhoCu, 1)).toBe('1.5');
    has(txt, '약 1.5배');
  });

  it('풀이 ①·q5: 50 m 왕복 100 m, 2.5 mm² → 0.69 Ω, 13.6 A × → 9.4 V(4.3 %) · 오답 0.34 / 1.15 / 1.38', () => {
    const R = (L: number, A: number) => rhoCu * L / (A * 1e-6);
    expect(f(R(100, 2.5), 3)).toBe('0.690');
    has(txt, '≈ 0.690 Ω');
    expect(f(13.6 * 0.690, 1)).toBe('9.4');
    has(txt, '≈ 9.4 V');
    expect(f(13.6 * R(100, 2.5) / 220 * 100, 1)).toBe('4.3');
    has(txt, '≈ 4.3 %');
    right(lesson, 'EL02-q5', '0.69 Ω');
    expect(f(R(50, 2.5), 2)).toBe('0.34'); opt(lesson, 'EL02-q5', '0.34 Ω');
    expect(f(R(100, 1.5), 2)).toBe('1.15'); opt(lesson, 'EL02-q5', '1.15 Ω');
    expect(f(R(200, 2.5), 2)).toBe('1.38'); opt(lesson, 'EL02-q5', '1.38 Ω');
  });

  it('온도계수: 1 °C에 약 0.4 % · 20→70 °C 약 20 % · q6 10 Ω → 11.965 ≈ 12.0 Ω · 오답 8.0 / 1.97', () => {
    expect(f(aCu * 100, 1)).toBe('0.4');
    expect(Math.round(aCu * 50 * 100)).toBe(20);
    has(txt, '약 **20 %**');
    expect(f(10 * (1 + aCu * 50), 3)).toBe('11.965');
    expect(f(10 * (1 + aCu * 50), 1)).toBe('12.0');
    right(lesson, 'EL02-q6', '12.0 Ω');
    has(txt, '= 11.965 ≈ 12.0 Ω');
    expect(f(10 * (1 - aCu * 50), 1)).toBe('8.0'); opt(lesson, 'EL02-q6', '8.0 Ω');
    expect(f(10 * aCu * 50, 2)).toBe('1.97'); has(txt, '1.97 Ω');
  });

  it('풀이 ②: 2.00 → 2.40 Ω → ΔT 50.9 K → 약 71 °C', () => {
    const dT = (2.40 / 2.00 - 1) / aCu;
    expect(f(dT, 1)).toBe('50.9');
    has(txt, '≈ 50.9 K');
    expect(Math.round(20 + dT)).toBe(71);
    has(txt, '약 71 °C');
    expect(Math.round(dT)).toBe(51);
    has(txt, '약 51 K');
  });

  it('접촉 저항 0.05 Ω, 13.6 A → 0.68 V, 9.2 W', () => {
    expect(f(13.6 * 0.05, 2)).toBe('0.68');
    expect(f(13.6 ** 2 * 0.05, 1)).toBe('9.2');
    has(txt, '≈ **0.68 V**'); has(txt, '≈ **9.2 W**');
    right(lesson, 'EL02-q8', '0.68 V'); right(lesson, 'EL02-q8', '9.2 W');
  });
});
