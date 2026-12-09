import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL12');
const S3 = Math.sqrt(3);

describe('EL12 3상 교류 — 숫자 검산', () => {
  it('√3 × 220 ≈ 381 ≈ 380 · √3 1.732 (q1 오답 440 / 127 / 660)', () => {
    expect(f(S3, 3)).toBe('1.732'); expect(Math.round(220 * S3)).toBe(381);
    has(txt, '220 × 1.732 ≈ 381 ≈ 380 V');
    has(txt, '√3 × 220 ≈ 1.732 × 220 ≈ 381 ≈ 380 V');
    right(lesson, 'EL12-q1', '380 V');
    expect(Math.round(220 / S3)).toBe(127); opt(lesson, 'EL12-q1', '127 V');
    opt(lesson, 'EL12-q1', '440 V'); opt(lesson, 'EL12-q1', '660 V');
    expect(f(2 * Math.sin(Math.PI / 3), 3)).toBe('1.732');
  });

  it('12.5 kVA: 3상 380 V 19.0 A · 단상 220 V 56.8 A (q5 오답 32.9 / 11.0 / 15.2)', () => {
    expect(f(12500 / (S3 * 380), 1)).toBe('19.0'); expect(f(12500 / 220, 1)).toBe('56.8');
    has(txt, 'I_L = 12,500 ÷ (1.732 × 380) ≈ **19.0 A**'); has(txt, '12,500 ÷ 220 ≈ 56.8 A');
    right(lesson, 'EL12-q5', '19.0 A');
    expect(f(12500 / 380, 1)).toBe('32.9'); opt(lesson, 'EL12-q5', '32.9 A');
    expect(f(12500 / (3 * 380), 1)).toBe('11.0'); opt(lesson, 'EL12-q5', '11.0 A');
    expect(f(10000 / (S3 * 380), 1)).toBe('15.2'); opt(lesson, 'EL12-q5', '15.2 A');
  });

  it('풀이 ① 히터 20 Ω: Y 219.4 V · 10.97 A · 7,220 W / Δ 19 A · 32.9 A · 21,660 W · 3배 (q6)', () => {
    expect(f(380 / S3, 1)).toBe('219.4'); expect(f(380 / S3 / 20, 2)).toBe('10.97');
    has(txt, 'V_P = 380 ÷ √3 ≈ 219.4 V → I_P = I_L = 219.4 ÷ 20 ≈ 10.97 A');
    expect(380 ** 2).toBe(144400); expect(380 ** 2 / 20).toBe(7220);
    has(txt, 'P = 3 × V_P² ÷ R = 380² ÷ 20 = 144,400 ÷ 20 = 7,220 W');
    expect(fc(S3 * 380 * (380 / S3 / 20))).toBe('7,220'); has(txt, '√3 × 380 × 10.97 × 1 ≈ 7,220 W');
    expect(380 / 20).toBe(19); expect(f(S3 * 19, 1)).toBe('32.9');
    has(txt, 'I_P = 380 ÷ 20 = 19 A → I_L = √3 × 19 ≈ 32.9 A');
    expect(3 * 380 ** 2 / 20).toBe(21660); has(txt, 'P = 3 × 380² ÷ 20 = 21,660 W');
    expect(21660 / 7220).toBe(3); expect(f((S3 * 19) / (380 / S3 / 20), 6)).toBe('3.000000');
    has(txt, '21,660 ÷ 7,220 = 3배'); has(txt, '32.9 ÷ 10.97 = 3배');
    right(lesson, 'EL12-q6', '3배');
    opt(lesson, 'EL12-q6', '√3배'); opt(lesson, 'EL12-q6', '1/3배');
  });

  it('풀이 ② 15 kW·0.85: 17.65 kVA · 559.4 · 26.8 A · 0.527 · 9.30 kvar · 함정 46.4 / 22.8 (q7 오답 15.5)', () => {
    expect(f(15 / 0.85, 2)).toBe('17.65'); has(txt, 'S = P ÷ cos θ = 15 ÷ 0.85 ≈ 17.65 kVA');
    expect(f(1.732 * 380 * 0.85, 1)).toBe('559.4'); expect(f(15000 / (S3 * 380 * 0.85), 1)).toBe('26.8');
    has(txt, '15,000 ÷ (1.732 × 380 × 0.85) ≈ 15,000 ÷ 559.4 ≈ 26.8 A');
    const s = Math.sqrt(1 - 0.85 ** 2);
    expect(f(s, 3)).toBe('0.527'); expect(f(15 / 0.85 * s, 2)).toBe('9.30');
    has(txt, 'sin θ = √(1 − 0.85²) ≈ 0.527 → Q = 17.65 × 0.527 ≈ 9.30 kvar');
    expect(f(15000 / (380 * 0.85), 1)).toBe('46.4'); expect(f(15000 / (S3 * 380), 1)).toBe('22.8');
    has(txt, '√3을 빼면 46.4 A, 역률을 빼면 22.8 A');
    right(lesson, 'EL12-q7', '26.8 A');
    opt(lesson, 'EL12-q7', '46.4 A'); opt(lesson, 'EL12-q7', '22.8 A');
    expect(f(15000 / (3 * 380 * 0.85), 1)).toBe('15.5'); opt(lesson, 'EL12-q7', '15.5 A');
  });

  it('회전 자계 2극 60 Hz 3,600 rpm · 4극 1,800 rpm', () => {
    expect(120 * 60 / 2).toBe(3600); has(txt, '**3,600 rpm**');
    expect(120 * 60 / 4).toBe(1800); has(txt, '4극은 1,800 rpm');
  });

  it('불평형 380·375·392 → 평균 382.3 · 9.67 V · 2.53 % · 온도 12.8 %', () => {
    const v = [380, 375, 392]; const a = (v[0] + v[1] + v[2]) / 3;
    const d = Math.max(...v.map((x) => Math.abs(x - a)));
    expect(f(a, 1)).toBe('382.3'); expect(f(d, 2)).toBe('9.67'); expect(f(d / a * 100, 2)).toBe('2.53');
    has(txt, '평균 382.3 V, 평균에서 가장 먼 차이 9.67 V → 불평형 ≈ **2.53 %**');
    expect(f(2 * (d / a * 100) ** 2, 1)).toBe('12.8');
    has(txt, '2 × 2.53² ≈ **12.8 %**');
  });

  it('3배수 고조파 120° × 3 = 360° · 5차 600° = 360° + 240° · 7차 840° = 720° + 120° · 구리 75 %', () => {
    expect(120 * 3).toBe(360); has(txt, '120° × 3 = 360°');
    expect(120 * 5).toBe(600); expect(600 - 360).toBe(240); has(txt, '120° × 5 = 600° = 360° + 240°');
    expect(120 * 7).toBe(840); expect(840 - 720).toBe(120); has(txt, '120° × 7 = 840° = 720° + 120°');
    // 같은 P·V·손실: 단상 2선 손실 2I₁²R₁, 3상 3선 3I₃²R₃ = P²R₃/V² → R₃ = 2R₁ → 단면적 절반
    const P = 1, V = 1, R1 = 1;
    const loss1 = 2 * (P / V) ** 2 * R1;
    const R3 = loss1 / (3 * (P / (S3 * V)) ** 2);
    expect(R3).toBeCloseTo(2 * R1, 12);
    expect((3 * (R1 / R3)) / (2 * 1)).toBeCloseTo(0.75, 12);
    has(txt, '1.5 ÷ 2 = 75 %');
    right(lesson, 'EL12-q8', '3배수 고조파');
    right(lesson, 'EL12-q2', 'V_L = V_P, I_L = √3 × I_P');
    right(lesson, 'EL12-q3', '아무 두 상'); right(lesson, 'EL12-q4', '결상');
  });
});
