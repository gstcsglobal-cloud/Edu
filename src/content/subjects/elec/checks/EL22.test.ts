import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL22');

describe('EL22 타이머·카운터와 시퀀스 — 숫자 검산', () => {
  it('프리퍼지 4 × 150 ÷ 250 = 2.4 min = 144 s · e^(−4) ≈ 1.8 % · 함정 36 s / 2.4 s / 600 s (q3)', () => {
    const t = (4 * 150) / 250;
    expect(t).toBeCloseTo(2.4, 12); expect(t * 60).toBeCloseTo(144, 9);
    has(txt, 't = 4 × 150 ÷ 250 = **2.4 min = 144 s**');
    expect(f(Math.exp(-4) * 100, 1)).toBe('1.8'); has(txt, 'e^(−4) ≈ **1.8 %**');
    expect(f(5 * Math.exp(-4), 2)).toBe('0.09'); has(txt, '약 0.09 vol%');
    expect((150 / 250) * 60).toBeCloseTo(36, 9); has(txt, '150 ÷ 250 × 60 = 36 s');
    right(lesson, 'EL22-q3', '144 s'); opt(lesson, 'EL22-q3', '36 s'); opt(lesson, 'EL22-q3', '2.4 s'); opt(lesson, 'EL22-q3', '600 s');
  });

  it('순차 기동 120 · 360 · 160 · 44 % · 240 A (q5)', () => {
    const st = 20 * 6;
    expect(st).toBe(120); has(txt, '한 대의 기동 전류 = 20 × 6 = 120 A');
    expect(3 * st).toBe(360); has(txt, '(가) 동시: 3 × 120 = **360 A**');
    expect(st + 20 + 20).toBe(160); has(txt, '가장 큰 순간 = 3호기 기동 120 + 운전 중 20 + 20 = **160 A**');
    expect(f(160 / 360, 2)).toBe('0.44'); has(txt, '160 ÷ 360 ≈ 0.44');
    expect(st * 2).toBe(240); has(txt, '120 + 120 = **240 A**');
    right(lesson, 'EL22-q5', '160 A'); opt(lesson, 'EL22-q5', '120 A'); opt(lesson, 'EL22-q5', '240 A'); opt(lesson, 'EL22-q5', '360 A');
  });

  it('점화 순서 147 · 149.5 · 152.5 · 록아웃 152 · 끊김 뒤 254 s · 함정 157 s (q7)', () => {
    expect(3 + 144).toBe(147); has(txt, '(가) 퍼지 끝 = 3 + 144 = 147 s');
    expect(147 + 2.5).toBe(149.5); expect(149.5 + 3).toBe(152.5); has(txt, '화염 확인 = 147 + 2.5 = 149.5 s → 메인 열림 = 149.5 + 3 = **152.5 s**');
    expect(147 + 5).toBe(152); has(txt, '147 + 5 = **152 s** 록아웃');
    expect(110 + 144).toBe(254); has(txt, '퍼지 끝 = 110 + 144 = **254 s**');
    expect(100 - 3).toBe(97); has(txt, '끊기기 전 97 s 동안');
    expect(147 + 5 + 5).toBe(157);
    right(lesson, 'EL22-q7', '152 s'); opt(lesson, 'EL22-q7', '149.5 s'); opt(lesson, 'EL22-q7', '157 s');
  });

  it('미연소 연료 어림 0.417 L·0.28 vol% vs 16.7 L·11.1 vol% (5~15 % 안)', () => {
    const pil = (5 * 5) / 60, main = (100 * 10) / 60;
    expect(f(pil, 3)).toBe('0.417'); expect(f((pil / 150) * 100, 2)).toBe('0.28');
    has(txt, '5 × 5 ÷ 60 ≈ 0.417 L → 0.417 ÷ 150 ≈ **0.28 vol%**');
    expect(f(main, 1)).toBe('16.7'); expect(f((main / 150) * 100, 1)).toBe('11.1');
    has(txt, '100 × 10 ÷ 60 ≈ 16.7 L → 16.7 ÷ 150 ≈ **11.1 vol%**');
    expect((main / 150) * 100).toBeGreaterThan(5); expect((main / 150) * 100).toBeLessThan(15);
  });

  it('플리커 주기 0.5 + 0.5 = 1 s · 불 대수 진리표 2ⁿ', () => {
    expect(0.5 + 0.5).toBe(1); has(txt, '0.5 s + 0.5 s면 1 s 주기(1 Hz)');
    // 드모르간: NOT A AND NOT B == NOT (A OR B), 흡수: A + A·B = A
    for (const a of [false, true]) for (const b of [false, true]) { expect(!a && !b).toBe(!(a || b)); expect(a || (a && b)).toBe(a); }
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL22-q1', '설정 시간이 지나 동작하고, 꺼지면 바로'); right(lesson, 'EL22-q2', '꺼짐 지연');
    right(lesson, 'EL22-q4', '점화 시도 단계'); right(lesson, 'EL22-q6', '하나라도 누르면'); right(lesson, 'EL22-q8', '늘리지 않고');
  });
});
