import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL21');

describe('EL21 릴레이·접점·자기유지·인터록 — 숫자 검산', () => {
  it('코일 24 ÷ 1,152 = 20.8 mA · 0.5 W · 함정 48 mA / 2.08 mA / 0.5 A (q5)', () => {
    const I = 24 / 1152;
    expect(f(I, 4)).toBe('0.0208'); expect(f(I * 1000, 1)).toBe('20.8');
    has(txt, '(가) I = V ÷ R = 24 ÷ 1,152 = 0.0208 A ≈ **20.8 mA**');
    expect(24 ** 2 / 1152).toBeCloseTo(0.5, 12); expect(f(24 * 0.0208, 1)).toBe('0.5');
    has(txt, 'P = V × I = 24 × 0.0208 ≈ **0.5 W** (또는 24² ÷ 1,152 = 576 ÷ 1,152 = 0.5 W)');
    expect(1152 / 24).toBe(48); expect(f(I * 1000 / 10, 2)).toBe('2.08');
    right(lesson, 'EL21-q5', '20.8 mA'); opt(lesson, 'EL21-q5', '48 mA'); opt(lesson, 'EL21-q5', '2.08 mA'); opt(lesson, 'EL21-q5', '0.5 A');
  });

  it('접점 수명 100,000 ÷ 2,880 ≈ 34.7일 · 10분마다 694일 · 함정 17.4 / 833 / 1.16 (q6)', () => {
    expect(86400 / 30).toBe(2880); has(txt, '(나) 하루 횟수 = 86,400 s ÷ 30 s = **2,880회/일**');
    expect(f(100000 / 2880, 1)).toBe('34.7'); has(txt, '수명 = 100,000 ÷ 2,880 ≈ **34.7일**');
    expect(86400 / 600).toBe(144); expect(f(100000 / 144, 0)).toBe('694'); expect(f(100000 / 144 / 365, 1)).toBe('1.9');
    has(txt, '(다) 하루 횟수 = 86,400 ÷ 600 = 144회/일 → 100,000 ÷ 144 ≈ **694일**(약 1.9년)');
    expect(f(100000 / 5760, 1)).toBe('17.4');
    expect(f((100000 * 30) / 3600, 0)).toBe('833'); has(txt, '100,000 × 30 s = 3,000,000 s를 3,600으로 나눈 833');
    expect(f(100000 / 86400, 2)).toBe('1.16');
    right(lesson, 'EL21-q6', '34.7일'); opt(lesson, 'EL21-q6', '17.4일'); opt(lesson, 'EL21-q6', '833일'); opt(lesson, 'EL21-q6', '1.16일');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL21-q1', '열린다'); right(lesson, 'EL21-q2', '자기 릴레이의 a 접점'); right(lesson, 'EL21-q3', '선이 끊겨도');
    right(lesson, 'EL21-q4', '상대 접촉기의 b 접점'); right(lesson, 'EL21-q7', '0을 지나지 않아'); right(lesson, 'EL21-q8', '용착·단락은 숨으므로');
  });
});
