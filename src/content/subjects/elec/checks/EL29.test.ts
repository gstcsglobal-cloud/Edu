import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL29');

describe('EL29 감전·아크 플래시·전기 작업 안전 — 숫자 검산', () => {
  it('몸 전류 220 ÷ 1,000 = 220 mA · 심장 상당 176 / 88 mA · 88 > 6 × 15', () => {
    expect(220 / 1000).toBeCloseTo(0.22, 12); has(txt, '(가) I = 220 ÷ 1,000 = 0.22 A = **220 mA**');
    expect(f(220 * 0.8, 0)).toBe('176'); has(txt, '(가) 오른손→발(0.8): 220 × 0.8 = **176 mA**');
    expect(f(220 * 0.4, 0)).toBe('88'); has(txt, '(가) 손→손(0.4): 220 × 0.4 = **88 mA**');
    has(txt, '오른손→발(0.8): 220 × 0.8 = **176 mA**'); has(txt, '손→손(0.4): 220 × 0.4 = **88 mA**');
    expect(f(88 / 15, 1)).toBe('5.9'); expect(f(88 / 10, 1)).toBe('8.8'); has(txt, '이탈 불능(10~15 mA)의 약 6~9배');
  });

  it('심장 전류 계수 q4: 100 × 0.4 = 40 mA · 함정 250 / 80 / 100', () => {
    expect(100 * 0.4).toBeCloseTo(40, 12); has(txt, '100 × 0.4 = 40 mA');
    expect(100 / 0.4).toBeCloseTo(250, 9); expect(100 * 0.8).toBeCloseTo(80, 12); expect(1 / 0.4).toBeCloseTo(2.5, 12);
    has(txt, '전류가 2.5배 필요하다');
    right(lesson, 'EL29-q4', '40 mA'); opt(lesson, 'EL29-q4', '250 mA'); opt(lesson, 'EL29-q4', '80 mA'); opt(lesson, 'EL29-q4', '100 mA');
  });

  it('DC 링크 380 × √2 ≈ 537 V · ½ × 0.0033 × 537² ≈ 476 J · 476 ÷ 9.81 ≈ 48.5 m (q5)', () => {
    expect(f(380 * Math.SQRT2, 0)).toBe('537'); has(txt, '약 380 × √2 = **537 V**');
    const E = 0.5 * 0.0033 * 537 ** 2;
    expect(f(E, 0)).toBe('476'); has(txt, '½ × 0.0033 × 537² ≈ **476 J**'); has(txt, '(나) E = ½ × C × V² = 0.5 × 0.0033 × 537² = **476 J**');
    expect(f(E / 9.81, 1)).toBe('48.5'); has(txt, '476 ÷ 9.81 ≈ 48.5');
    expect(f(0.0033 * 537 ** 2, 0)).toBe('952'); expect(f(0.5 * 0.0033 * 537, 2)).toBe('0.89'); expect(f(0.0033 * 537, 2)).toBe('1.77');
    has(txt, '0.0033 × 537² ≈ 952 J'); has(txt, '½ × 0.0033 × 537 ≈ 0.89'); has(txt, '0.0033 × 537 ≈ 1.77 C');
    right(lesson, 'EL29-q5', '476 J'); opt(lesson, 'EL29-q5', '952 J'); opt(lesson, 'EL29-q5', '0.89 J'); opt(lesson, 'EL29-q5', '1.77 J');
  });

  it('RC 방전 τ = 68,000 × 0.0033 = 224.4 s · ln(537/60) = 2.192 · 492 s ≈ 8.2분', () => {
    const tau = 68000 * 0.0033;
    expect(f(tau, 1)).toBe('224.4'); has(txt, '(나) τ = R × C = 68,000 × 0.0033 = **224.4 s**');
    const L = Math.log(537 / 60);
    expect(f(L, 3)).toBe('2.192');
    const t = tau * L;
    expect(f(t, 0)).toBe('492'); expect(f(t / 60, 1)).toBe('8.2');
    has(txt, '(나) t = τ × ln(V₀ ÷ V) = 224.4 × ln(537 ÷ 60) = 224.4 × 2.192 = **492 s ≈ 8.2분**');
    expect(t / 60).toBeLessThan(10); // «10분» 표지는 여유를 둔 값
  });

  it('아크 입사 에너지 2.0 × 0.3 ÷ 0.05 = 12 cal/cm² · 약 50 J/cm² · 1.2 cal ≈ 5.0 J · CAT 3 · 거리 2.30배 → 27.6 (q6)', () => {
    const E2 = (2.0 * 0.3) / 0.05;
    expect(f(E2, 0)).toBe('12'); has(txt, '(가) E₂ = E₁ × t₂ ÷ t₁ = 2.0 × 0.3 ÷ 0.05 = **12 cal/cm²**');
    expect(f(E2 * 4.184, 0)).toBe('50'); has(txt, '12 × 4.184 = 약 50 J/cm²');
    expect(f(1.2 * 4.184, 1)).toBe('5.0'); expect(E2 / 1.2).toBeCloseTo(10, 9); has(txt, '1.2 cal/cm²(약 5.0 J/cm², SF05)의 10배');
    expect(E2 > 8 && E2 <= 25).toBe(true); has(txt, '(나) 12 > 8 (CAT 2 부족) → **CAT 3(25 cal/cm²) 이상**');
    const k = (455 / 300) ** 2;
    expect(f(k, 2)).toBe('2.30'); expect(f(E2 * k, 1)).toBe('27.6'); expect(E2 * k).toBeGreaterThan(25);
    has(txt, '(다) 거리 비 = (455 ÷ 300)² = **2.30배** → 12 × 2.30 ≈ **27.6 cal/cm²**');
    expect(f((2.0 * 0.05) / 0.3, 2)).toBe('0.33'); has(txt, '2.0 × 0.05 ÷ 0.3');
    has(txt, 'CAT 1 = 4, CAT 2 = 8, CAT 3 = 25, CAT 4 = 40 cal/cm²');
    right(lesson, 'EL29-q6', 'CAT 3 이상'); opt(lesson, 'EL29-q6', 'CAT 2 로 충분'); opt(lesson, 'EL29-q6', '0.33');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL29-q1', '전류의 크기 · 경로 · 시간'); right(lesson, 'EL29-q2', '대기 시간을 지킨 뒤 계기로');
    right(lesson, 'EL29-q3', '고장 나'); right(lesson, 'EL29-q7', '정전 작업이 기본');
  });
});
