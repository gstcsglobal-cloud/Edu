import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL14');

describe('EL14 전원 품질 — 숫자 검산', () => {
  it('사이클 16.7 ms · 반 사이클 8.3 ms · 5차 300 Hz (q3 오답 65 / 12 / 360)', () => {
    expect(f(1000 / 60, 1)).toBe('16.7'); expect(f(1000 / 120, 1)).toBe('8.3');
    has(txt, '한 사이클은 16.7 ms'); has(txt, '반 사이클(8.3 ms)');
    expect(60 * 5).toBe(300); expect(60 * 3).toBe(180); expect(60 * 7).toBe(420);
    has(txt, '3차 180 Hz, 5차 300 Hz, 7차 420 Hz');
    right(lesson, 'EL14-q3', '300 Hz'); opt(lesson, 'EL14-q3', '65 Hz'); opt(lesson, 'EL14-q3', '12 Hz'); opt(lesson, 'EL14-q3', '360 Hz');
  });

  it('THD √(11² + 6.6²) ÷ 220 = 5.83 % · 단순합 8.0 % · 220.4 V · 전류 THD 80 % → 1.281배 (q4)', () => {
    expect(11 / 220).toBe(0.05); expect(f(6.6 / 220, 2)).toBe('0.03');
    expect(f(11 ** 2 + 6.6 ** 2, 2)).toBe('164.56'); expect(f(Math.sqrt(164.56), 2)).toBe('12.83');
    const thd = Math.sqrt(164.56) / 220;
    expect(f(thd * 100, 2)).toBe('5.83'); expect(f(Math.sqrt(34), 2)).toBe('5.83');
    has(txt, 'THD = √(11² + 6.6²) ÷ 220 = √164.56 ÷ 220 ≈ 12.83 ÷ 220 ≈ **5.83 %**');
    expect(f((11 + 6.6) / 220 * 100, 1)).toBe('8.0'); has(txt, '17.6 ÷ 220 = 8.0 % ✗');
    expect(f(220 * Math.sqrt(1 + thd ** 2), 1)).toBe('220.4'); has(txt, '220 × √(1 + 0.0583²) ≈ **220.4 V**');
    expect(f(Math.sqrt(1.64), 3)).toBe('1.281'); has(txt, '√(1 + 0.8²) = √1.64 ≈ **1.281배**');
    expect(f(10 * Math.sqrt(1.64), 1)).toBe('12.8'); has(txt, '실효 약 12.8 A');
    right(lesson, 'EL14-q4', '5.83 %'); opt(lesson, 'EL14-q4', '8.0 %'); opt(lesson, 'EL14-q4', '5.0 %'); opt(lesson, 'EL14-q4', '34 %');
  });

  it('풀이 ① UPS 1,500 VA · 2,400 → 1,920 → 1,728 Wh · 1.44 h ≈ 86 분 (q5 오답 120 / 96 / 108)', () => {
    expect(1200 / 0.8).toBe(1500); has(txt, 'S = P ÷ 역률 = 1,200 ÷ 0.8 = 1,500 VA');
    expect(48 * 50).toBe(2400); expect(2400 * 0.8).toBe(1920); expect(f(1920 * 0.9, 0)).toBe('1728');
    has(txt, '배터리 에너지 = 48 × 50 = 2,400 Wh → 쓸 수 있는 몫 2,400 × 0.8 = 1,920 Wh');
    expect(f(1728 / 1200, 2)).toBe('1.44'); expect(f(1.44 * 60, 0)).toBe('86');
    has(txt, '부하에 가는 에너지 = 1,920 × 0.9 = 1,728 Wh → t = 1,728 ÷ 1,200 = 1.44 h ≈ 86 분');
    expect(2400 / 1200).toBe(2); expect(1920 / 1200).toBe(1.6); expect(f(2400 * 0.9 / 1200, 1)).toBe('1.8');
    has(txt, '2,400 ÷ 1,200 = 2 h(120 분)'); has(txt, '1,920 ÷ 1,200 = 1.6 h(96 분)');
    right(lesson, 'EL14-q5', '86 분'); opt(lesson, 'EL14-q5', '120 분'); opt(lesson, 'EL14-q5', '96 분'); opt(lesson, 'EL14-q5', '108 분');
    has(txt, '2,160 ÷ 1,200 = 1.8 h');
  });

  it('풀이 ② 전류 THD 37.4 % · 42.7 A · 1.07배 · 열 1.14배 · 단순합 60 % (q7 오답 64 / 40 / 54.97)', () => {
    expect(12 ** 2 + 8 ** 2 + 4 ** 2).toBe(224); expect(f(Math.sqrt(224), 2)).toBe('14.97');
    expect(f(Math.sqrt(224) / 40 * 100, 1)).toBe('37.4');
    has(txt, 'THD = √(12² + 8² + 4²) ÷ 40 = √(144 + 64 + 16) ÷ 40 = √224 ÷ 40 ≈ 14.97 ÷ 40 ≈ 37.4 %');
    expect(40 ** 2 + 224).toBe(1824); expect(f(Math.sqrt(1824), 1)).toBe('42.7'); expect(f(40 * Math.sqrt(1 + 0.374 ** 2), 1)).toBe('42.7');
    has(txt, 'I_rms = √(40² + 224) = √1,824 ≈ 42.7 A');
    expect(f(Math.sqrt(1824) / 40, 2)).toBe('1.07'); expect(f(1824 / 1600, 2)).toBe('1.14');
    has(txt, '42.7 ÷ 40 ≈ 1.07배 → 열(I²)은 약 1.14배');
    expect((12 + 8 + 4) / 40).toBe(0.6); has(txt, '(12 + 8 + 4) ÷ 40 = 60 %');
    right(lesson, 'EL14-q7', '42.7 A');
    expect(40 + 12 + 8 + 4).toBe(64); opt(lesson, 'EL14-q7', '64 A');
    expect(f(40 + Math.sqrt(224), 2)).toBe('54.97'); opt(lesson, 'EL14-q7', '54.97 A');
  });

  it('SEMI F⁠47 점 · 380 V 60 % = 228 V · 100 ms = 6 사이클 · 6k ± 1', () => {
    has(txt, '**50 %**로 떨어져 **0.2초**까지'); has(txt, '**70 %**로 **0.5초**까지'); has(txt, '**80 %**로 **1초**까지');
    expect(380 * 0.6).toBe(228); expect(f(0.1 * 60, 0)).toBe('6');
    has(txt, '380 V 계통에서 60 %(228 V)로 100 ms(60 Hz로 6 사이클)');
    expect([1, 2].flatMap((k) => [6 * k - 1, 6 * k + 1])).toEqual([5, 7, 11, 13]);
    right(lesson, 'EL14-q6', '6k ± 1'); right(lesson, 'EL14-q8', 'F⁠47 곡선 안쪽');
    right(lesson, 'EL14-q1', '전환 공백이 없다'); right(lesson, 'EL14-q2', '이벤트 로그');
  });
});
