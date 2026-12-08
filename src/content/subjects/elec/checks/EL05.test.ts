import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL05');
// 풀이 ①·②·중첩 공통 회로: 24 V + R₁ 2 Ω · R₃ 4 Ω · 12 V + R₂ 4 Ω — 마디 A 와 0 V 사이에 나란히
const E1 = 24, E2 = 12, R1 = 2, R2 = 4, R3 = 4;
const par = (a: number, b: number) => (a * b) / (a + b);
// 마디 해석: (E1 − V)/R1 + (E2 − V)/R2 = V/R3
const VA = (E1 / R1 + E2 / R2) / (1 / R1 + 1 / R2 + 1 / R3);

describe('EL05 키르히호프 법칙과 회로 해석 — 숫자 검산', () => {
  it('KCL 예: 0.5 + 0.3 + 0.2 = 1.0 A · 2 + 3 − 4 = 1 A 나감 (q1 오답 9 / 5)', () => {
    expect(f(0.5 + 0.3 + 0.2, 1)).toBe('1.0');
    has(txt, '0.5 + 0.3 + 0.2 = **1.0 A**');
    expect(2 + 3 - 4).toBe(1);
    has(txt, '2 + 3 − 4 = **1 A가 나간다**');
    right(lesson, 'EL05-q1', '1 A, 마디에서 나간다');
    expect(2 + 3 + 4).toBe(9); opt(lesson, 'EL05-q1', '9 A');
    expect(2 + 3).toBe(5); opt(lesson, 'EL05-q1', '5 A');
  });

  it('KVL 예: 4 + 8 + 12 = 24 V (EL03 직렬 0.4 A) · 24 − 5 − 7 = 12 V (q2 오답 36 / 2 / 17)', () => {
    const I = 24 / (10 + 20 + 30);
    expect(I).toBeCloseTo(0.4, 12);
    expect([10, 20, 30].map((r) => +(r * I).toFixed(6))).toEqual([4, 8, 12]);
    has(txt, '4 + 8 + 12 = **24 V**');
    expect(24 - 5 - 7).toBe(12);
    has(txt, '24 − 5 − 7 = **12 V**');
    right(lesson, 'EL05-q2', '12 V');
    expect(24 + 5 + 7).toBe(36); opt(lesson, 'EL05-q2', '36 V');
    expect(7 - 5).toBe(2); opt(lesson, 'EL05-q2', '2 V');
    expect(24 - 7).toBe(17); opt(lesson, 'EL05-q2', '17 V');
  });

  it('공통선: 0.5 × 3 = 1.5 A · 1.5 × 0.4 = 0.6 V · 0–10 V 의 6 % (q3·q8, q3 오답 0.17)', () => {
    expect(0.5 * 3).toBe(1.5);
    has(txt, '0.5 × 3 = **1.5 A**');
    expect(f(1.5 * 0.4, 1)).toBe('0.6');
    has(txt, '1.5 A × 0.4 Ω = **0.6 V**');
    expect(f(0.6 / 10 * 100, 0)).toBe('6');
    has(txt, '**6 %**');
    right(lesson, 'EL05-q3', '1.5 A');
    expect(f(0.5 / 3, 2)).toBe('0.17'); opt(lesson, 'EL05-q3', '0.17 A');
    right(lesson, 'EL05-q8', '1.5 A × 0.4 Ω = 0.6 V');
    right(lesson, 'EL05-q8', '높게');
  });

  it('풀이 ① 마디 해석: V_A = 15 V · 4.5 A · 3.75 A · −0.75 A · KCL 확인 (q5 오답 18 / 12 / 36)', () => {
    expect(VA).toBeCloseTo(15, 12);
    expect(48 + 12).toBe(60); expect(60 / 4).toBe(15);
    has(txt, '48 − 2V_A + 12 − V_A = V_A → 60 = 4V_A → V_A = 15 V');
    expect((E1 - VA) / R1).toBeCloseTo(4.5, 12);
    expect(VA / R3).toBeCloseTo(3.75, 12);
    expect((E2 - VA) / R2).toBeCloseTo(-0.75, 12);
    has(txt, '(24 − 15) ÷ 2 = 4.5 A'); has(txt, '15 ÷ 4 = 3.75 A'); has(txt, '(12 − 15) ÷ 4 = −0.75 A');
    has(txt, '4.5 − 0.75 = 3.75 A ✔');
    right(lesson, 'EL05-q5', '15 V');
    expect((E1 + E2) / 2).toBe(18); opt(lesson, 'EL05-q5', '18 V');
    opt(lesson, 'EL05-q5', '12 V');
    expect(E1 + E2).toBe(36); opt(lesson, 'EL05-q5', '36 V');
    right(lesson, 'EL05-q6', '0.75 A가 마디 A에서 12 V 전원의 + 단자로');
  });

  it('풀이 ② 망 해석: 6I_a − 4I_b = 24 · −4I_a + 8I_b = −12 → 4.5 A · 0.75 A', () => {
    // 왼쪽 망: 24 = R1·Ia + R3·(Ia − Ib) · 오른쪽 망: 0 = R2·Ib + 12 + R3·(Ib − Ia)
    const [a, b, c, d, e, g] = [R1 + R3, -R3, E1, -R3, R2 + R3, -E2];
    const det = a * e - b * d;
    const Ia = (c * e - b * g) / det, Ib = (a * g - c * d) / det;
    expect([a, b, c, d, e, g]).toEqual([6, -4, 24, -4, 8, -12]);
    expect(Ia).toBeCloseTo(4.5, 12); expect(Ib).toBeCloseTo(0.75, 12);
    has(txt, '6I_a − 4I_b = 24'); has(txt, '−4I_a + 8I_b = −12');
    expect(12 * 4.5 - 8 * 0.75).toBe(48);
    has(txt, '8I_a = 36 → I_a = 4.5 A');
    expect(-4 * 4.5).toBe(-18); expect((-12 + 18) / 8).toBe(0.75);
    has(txt, '−18 + 8I_b = −12 → I_b = 0.75 A');
    expect((Ia - Ib) * R3).toBeCloseTo(VA, 12);
    has(txt, '4.5 − 0.75 = 3.75 A(아래로) → V_A = 3.75 × 4 = 15 V ✔');
  });

  it('중첩: 24 V만 12 V · 12 V만 3 V · 합 15 V · 전력 38.25 W ✘ vs 56.25 W (q7)', () => {
    expect(par(R2, R3)).toBe(2);
    const v1 = E1 * par(R2, R3) / (R1 + par(R2, R3));
    expect(v1).toBe(12);
    has(txt, 'R₂ ∥ R₃ = 4 × 4 ÷ (4 + 4) = 2 Ω → V_A\' = 24 × 2 ÷ (2 + 2) = **12 V**');
    expect(par(R1, R3)).toBeCloseTo(4 / 3, 12);
    const v2 = E2 * par(R1, R3) / (R2 + par(R1, R3));
    expect(v2).toBeCloseTo(3, 12);
    expect((4 / 3) / (4 + 4 / 3)).toBeCloseTo(0.25, 12);
    has(txt, '12 × (4/3) ÷ (4 + 4/3) = 12 × 0.25 = **3 V**');
    expect(v1 + v2).toBeCloseTo(VA, 12);
    has(txt, '12 + 3 = **15 V** ✔');
    const i1 = v1 / R3, i2 = v2 / R3;
    expect(i1).toBe(3); expect(i2).toBeCloseTo(0.75, 12);
    const wrong = i1 ** 2 * R3 + i2 ** 2 * R3, real = (i1 + i2) ** 2 * R3;
    expect(wrong).toBeCloseTo(38.25, 12); expect(real).toBeCloseTo(56.25, 12);
    has(txt, '3² × 4 + 0.75² × 4 = 36 + 2.25 = 38.25 W ✘');
    has(txt, '3.75² × 4 = **56.25 W**');
    right(lesson, 'EL05-q7', '전력은 더하면 안 된다');
    expect(opt(lesson, 'EL05-q7', '전력을 더하면').why).toContain('38.25 W ≠ 실제 56.25 W');
  });

  it('행렬 꼴: (1/2 + 1/4 + 1/4)·V_A = 24/2 + 12/4 → 15 V · 식 수 (마디 1개 · 망 3 − 2 + 1 = 2개)', () => {
    expect(1 / 2 + 1 / 4 + 1 / 4).toBe(1);
    expect(24 / 2 + 12 / 4).toBe(15);
    has(txt, '(1/2 + 1/4 + 1/4) · V_A = 24/2 + 12/4 → 1 × V_A = 15 → **V_A = 15 V**');
    const b = 3, n = 2;
    expect(n - 1).toBe(1); expect(b - n + 1).toBe(2);
    has(txt, '가지 3·마디 2 → 마디 해석 1개, 망 해석 2개');
  });

  it('누전 차단기 30 mA·0.03초 (KEC) 그대로', () => {
    has(txt, '**30 mA 이하**, 0.03초 이하');
  });
});
