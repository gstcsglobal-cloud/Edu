import { describe, expect, it } from 'vitest';
import { DIM_QUESTIONS, chainStack, checkNum, copyRatio, inchToMm, parseInch, type NumQ } from './dims';

describe('치수 읽기', () => {
  it('DR03 인치 예제 — Ø.250 6.35 · 1.500 38.1 · 3/8 9.525 · 2-1/8 53.975 mm', () => {
    expect(inchToMm(parseInch('Ø.250'))).toBeCloseTo(6.35, 9);
    expect(inchToMm(parseInch('1.500'))).toBeCloseTo(38.1, 9);
    expect(inchToMm(parseInch('3/8'))).toBeCloseTo(9.525, 9);
    expect(inchToMm(parseInch('2-1/8'))).toBeCloseTo(53.975, 9);
    expect(parseInch('abc')).toBeNaN();
  });
  it('직렬 20 ± 0.1 세 번 → 60 ± 0.3 (59.7 ~ 60.3)', () => {
    const s = chainStack(3, 20, 0.1);
    expect(s.nominal).toBe(60);
    expect(s.tol).toBeCloseTo(0.3, 12);
    expect(s.min).toBeCloseTo(59.7, 12);
    expect(s.max).toBeCloseTo(60.3, 12);
  });
  it('복사본 45 mm / 치수 88 / 1:2 → 원본 44 mm, 약 2.3 % 확대', () => {
    const c = copyRatio(45, 88, 1, 2);
    expect(c.shouldBe).toBe(44);
    expect((c.ratio - 1) * 100).toBeCloseTo(2.27, 2);
  });
  it('문제 묶음 — id 중복 없음, 숫자 문제 정답은 자기 채점을 통과', () => {
    const ids = DIM_QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    const nums = DIM_QUESTIONS.filter((q): q is NumQ => q.type === 'num');
    for (const q of nums) expect(checkNum(q, String(q.answer))).toBe(true);
    const q = nums.find((x) => x.id === 'in:Ø.250')!;
    expect(q.answer).toBe(6.35);
    expect(checkNum(q, '6')).toBe(false);
    expect(checkNum(q, '0.635')).toBe(false);
    expect(checkNum(q, '')).toBeNull();
    for (const c of DIM_QUESTIONS) if (c.type === 'choice') expect(c.answer).toBeLessThan(c.options.length);
  });
});
