import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL08');
const eps0 = 8.8541878188e-12;          // F/m (CODATA 2022)
const k = 1 / (4 * Math.PI * eps0);      // ≈ 8.99×10⁹
const mu0 = 4 * Math.PI * 1e-7;

describe('EL08 전기와 자기 — 숫자 검산', () => {
  it('상수: k ≈ 8.99×10⁹ · ε₀ 8.854×10⁻¹² · 진공 빛 속도 1/√(μ₀ε₀) ≈ 3×10⁸', () => {
    expect(f(k / 1e9, 2)).toBe('8.99');
    has(txt, 'k = 1/(4πε₀) ≈ 8.99×10⁹ N·m²/C²');
    has(txt, 'ε₀ ≈ 8.854×10⁻¹² F/m');
    expect(f(1 / Math.sqrt(mu0 * eps0) / 1e8, 2)).toBe('3.00');
    has(txt, '1/√(μ₀ε₀) ≈ 3×10⁸ m/s');
  });

  it('F = BIL: 0.5 × 10 × 0.2 = 1 N · e = Blv: 0.5 × 0.2 × 10 = 1 V (q3 오답 25 / 100 / 10.7)', () => {
    expect(0.5 * 10 * 0.2).toBeCloseTo(1, 12);
    has(txt, 'F = 0.5 × 10 × 0.2 = **1 N**');
    expect(0.5 * 0.2 * 10).toBeCloseTo(1, 12);
    has(txt, 'e = 0.5 × 0.2 × 10 = **1 V**');
    right(lesson, 'EL08-q3', '1 N');
    expect(0.5 * 10 / 0.2).toBeCloseTo(25, 12); opt(lesson, 'EL08-q3', '25 N');
    expect(10 / (0.5 * 0.2)).toBeCloseTo(100, 12); opt(lesson, 'EL08-q3', '100 N');
    expect(f(0.5 + 10 + 0.2, 1)).toBe('10.7'); opt(lesson, 'EL08-q3', '10.7 N');
  });

  it('평행판 전기장: 24 ÷ 0.001 = 24,000 V/m', () => {
    expect(Math.round(24 / 0.001)).toBe(24000);
    has(txt, 'E = 24 ÷ 0.001 = **24,000 V/m**');
  });

  it('앙페르: 2×10⁻⁷ × 100 ÷ 0.1 = 2×10⁻⁴ T (0.2 mT) — 지구 자기장(25~65 µT)의 몇 배', () => {
    expect(mu0 / (2 * Math.PI)).toBeCloseTo(2e-7, 20);
    const B = mu0 * 100 / (2 * Math.PI * 0.1);
    expect(B).toBeCloseTo(2e-4, 15);
    has(txt, 'B = 2×10⁻⁷ × 100 ÷ 0.1 = **2×10⁻⁴ T**(0.2 mT)');
    expect(B / 65e-6).toBeGreaterThan(3); expect(B / 25e-6).toBeLessThan(10); // «몇 배»
    has(txt, '약 25~65 µT');
  });

  it('풀이 ①·q5: 200 × 0.01 ÷ 0.1 = 20 V · 1.2 V · 2.4 N · 30° 1.2 N (q5 오답 0.1 / 2 / 0.2)', () => {
    expect(200 * 0.01 / 0.1).toBeCloseTo(20, 12);
    has(txt, '200 × 0.01 ÷ 0.1 = 20 V');
    expect(f(0.8 * 0.3 * 5, 1)).toBe('1.2'); has(txt, '0.8 × 0.3 × 5 = 1.2 V');
    expect(f(0.8 * 10 * 0.3, 1)).toBe('2.4'); has(txt, '0.8 × 10 × 0.3 = 2.4 N');
    expect(f(2.4 * Math.sin(Math.PI / 6), 1)).toBe('1.2'); has(txt, '2.4 × 0.5 = 1.2 N');
    right(lesson, 'EL08-q5', '20 V');
    expect(0.01 / 0.1).toBeCloseTo(0.1, 12); opt(lesson, 'EL08-q5', '0.1 V');
    expect(200 * 0.01).toBeCloseTo(2, 12); opt(lesson, 'EL08-q5', '2 V');
    expect(200 * 0.01 * 0.1).toBeCloseTo(0.2, 12); opt(lesson, 'EL08-q5', '0.2 V');
  });

  it('풀이 ②·q6 쿨롱: 0.899 N (k = 9×10⁹ → 0.9 N) · 0.2 m 0.225 N (q6 오답 0.09 / 9×10⁵)', () => {
    const F = k * 1e-6 * 1e-6 / 0.1 ** 2;
    expect(f(F, 3)).toBe('0.899');
    has(txt, '8.99×10⁻³ ÷ 0.01 ≈ 0.899 N (k = 9×10⁹로 풀면 0.9 N)');
    expect(f(9e9 * 1e-12 / 0.01, 1)).toBe('0.9');
    expect(f(F / 4, 3)).toBe('0.225');
    expect(f(k * 1e-12 / 0.2 ** 2, 3)).toBe('0.225');
    has(txt, '0.899 ÷ 4 ≈ 0.225 N');
    right(lesson, 'EL08-q6', '0.9 N, 미는 힘');
    expect(f(9e9 * 1e-12 / 0.1, 2)).toBe('0.09'); opt(lesson, 'EL08-q6', '0.09 N');
    expect(9e9 * 1e-6 / 0.01).toBeCloseTo(9e5, 6); opt(lesson, 'EL08-q6', '9×10⁵ N');
  });

  it('공기 절연 파괴 3 kV/mm = 3×10⁶ V/m · 와전류 두께 절반 → 1/4', () => {
    expect(3e3 / 1e-3).toBe(3e6);
    has(txt, '3 kV/mm(3×10⁶ V/m)');
    expect(0.5 ** 2).toBe(0.25);
    has(txt, '두께를 절반으로 하면 손실은 약 1/4');
    right(lesson, 'EL08-q8', '약 1/4');
  });

  it('판단 문항 정답', () => {
    right(lesson, 'EL08-q1', '오른나사 법칙');
    right(lesson, 'EL08-q2', '왼손 법칙 — 전동기');
    right(lesson, 'EL08-q4', '더 바짝 붙여');
    right(lesson, 'EL08-q7', '밀어내는 방향');
  });
});
