import { describe, it, expect } from 'vitest';
import { all, has, f, sci, right, opt } from './_el';

const { lesson, txt } = all('EL01');
const e = 1.602176634e-19;          // C, SI 2019 정의값
const NA = 6.02214076e23;           // /mol, SI 2019
const rhoCu = 8.96e3;               // kg/m³ (8.96 g/cm³, CRC)
const MCu = 63.546e-3;              // kg/mol (IUPAC)

describe('EL01 전하·전압·전류 — 숫자 검산', () => {
  it('전자 전하 1.602×10⁻¹⁹ C, 1 C = 6.24×10¹⁸개, 0.5 A → 3.12×10¹⁸개/s', () => {
    expect(sci(e, 3)).toBe('1.602×10⁻¹⁹');
    has(txt, '1.602×10⁻¹⁹ C');
    expect(sci(1 / e, 2)).toBe('6.24×10¹⁸');
    has(txt, '6.24×10¹⁸');
    expect(sci(0.5 / e, 2)).toBe('3.12×10¹⁸');
    has(txt, '3.12×10¹⁸');
  });

  it('풀이 ①: 0.5 A × 10 s = 5 C → 3.12×10¹⁹개', () => {
    expect(0.5 * 10).toBe(5);
    has(txt, '= 5 C');
    expect(sci(5 / e, 2)).toBe('3.12×10¹⁹');
    has(txt, '3.12×10¹⁹');
  });

  it('풀이 ②·q7: W = QV = 5 × 24 = 120 J, 12 W · 오답 0.21 / 4.8 / 29', () => {
    expect(5 * 24).toBe(120);
    expect(120 / 10).toBe(12);
    expect(24 * 0.5).toBe(12);
    has(txt, '120 J'); has(txt, '12 W');
    right(lesson, 'EL01-q7', '120 J');
    expect(f(5 / 24, 2)).toBe('0.21'); opt(lesson, 'EL01-q7', '0.21 J');
    expect(24 / 5).toBe(4.8); opt(lesson, 'EL01-q7', '4.8 J');
    expect(5 + 24).toBe(29); opt(lesson, 'EL01-q7', '29 J');
  });

  it('q4: 2 A × 30 s = 60 C · 오답 15 / 0.067 / 32', () => {
    expect(2 * 30).toBe(60);
    right(lesson, 'EL01-q4', '60 C');
    expect(30 / 2).toBe(15); opt(lesson, 'EL01-q4', '15 C');
    expect(f(2 / 30, 3)).toBe('0.067'); opt(lesson, 'EL01-q4', '0.067 C');
    expect(2 + 30).toBe(32); opt(lesson, 'EL01-q4', '32 C');
  });

  it('q5: 1 A → 6.24×10¹⁸개/s (오답: 아보가드로 수 6.022×10²³)', () => {
    right(lesson, 'EL01-q5', sci(1 / e, 2));
    expect(sci(NA, 3)).toBe('6.022×10²³');
    opt(lesson, 'EL01-q5', '6.022×10²³');
  });

  it('1 Ah = 3,600 C', () => {
    expect(1 * 3600).toBe(3600);
    has(txt, '1 Ah = 3,600 C');
  });

  it('구리 자유 전자 밀도 8.5×10²⁸ /m³ · 1.5 mm², 10 A 표류 속도 0.49 mm/s · 한 시간 1.8 m', () => {
    const n = rhoCu / MCu * NA;
    expect(sci(n, 1)).toBe('8.5×10²⁸');
    has(txt, '8.5×10²⁸ /m³');
    const v = 10 / (n * 1.5e-6 * e); // m/s
    expect(f(v * 1000, 2)).toBe('0.49');
    has(txt, '0.49 mm/s');
    expect(f(v * 3600, 1)).toBe('1.8');
    has(txt, '약 **1.8 m**');
  });

  it('60 Hz, 10 A(실효) 교류에서 전자 왕복 폭(진폭) 약 1.8 µm', () => {
    const n = rhoCu / MCu * NA;
    const vRms = 10 / (n * 1.5e-6 * e);
    const amp = Math.SQRT2 * vRms / (2 * Math.PI * 60); // m
    expect(f(amp * 1e6, 1)).toBe('1.8');
    has(txt, '약 **1.8 µm**');
    has(txt, '약 1.8 µm');
  });

  it('KEC 전압 구분: 저압 교류 1 kV·직류 1.5 kV 이하, 고압 7 kV 이하, 특고압 7 kV 초과', () => {
    for (const s of ['교류 **1 kV 이하**', '직류 **1.5 kV 이하**', '**7 kV 이하**', '**7 kV 초과**']) has(txt, s);
  });
});
