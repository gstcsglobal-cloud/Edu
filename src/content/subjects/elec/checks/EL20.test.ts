import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL20');

describe('EL20 반도체 소자 — 숫자 검산', () => {
  it('다이오드 열 0.7 × 10 = 7 W · EL18 인용 0.7 × 4.92 ≈ 3.44 W', () => {
    expect(f(0.7 * 10, 0)).toBe('7'); has(txt, '0.7 × 10 = **7 W**');
    expect(f(0.7 * 4.92, 2)).toBe('3.44'); has(txt, '0.7 × 4.92 ≈ 3.44 W');
  });

  it('LED 저항 (24 − 2) ÷ 0.01 = 2,200 Ω · 0.22 W · 함정 2,400 / 220 / 200 Ω (q2)', () => {
    expect((24 - 2) / 0.01).toBeCloseTo(2200, 9); has(txt, 'R = (24 − 2) ÷ 0.01 = **2,200 Ω**');
    expect(f(0.01 ** 2 * 2200, 2)).toBe('0.22'); has(txt, '0.01² × 2,200 = **0.22 W**');
    expect(24 / 0.01).toBeCloseTo(2400, 9); has(txt, '24 ÷ 0.01 = 2,400 Ω');
    expect((24 - 2) / 0.1).toBeCloseTo(220, 9); expect(2 / 0.01).toBeCloseTo(200, 9);
    right(lesson, 'EL20-q2', '2,200 Ω'); opt(lesson, 'EL20-q2', '2,400 Ω'); opt(lesson, 'EL20-q2', '220 Ω'); opt(lesson, 'EL20-q2', '200 Ω');
  });

  it('MOSFET I²R vs IGBT V × I: 10 A 5 / 18 W · 20 A 20 / 36 W · 같아지는 36 A · 함정 1 W / 720 W (q5)', () => {
    const mos = (I: number) => I ** 2 * 0.05, igbt = (I: number) => 1.8 * I;
    expect(f(mos(10), 0)).toBe('5'); expect(f(igbt(10), 0)).toBe('18'); has(txt, '10 A: MOSFET 10² × 0.05 = **5 W**, IGBT 1.8 × 10 = **18 W**');
    expect(f(mos(20), 0)).toBe('20'); expect(f(igbt(20), 0)).toBe('36'); has(txt, '20 A: MOSFET 20² × 0.05 = **20 W**, IGBT 1.8 × 20 = **36 W**');
    expect(1.8 / 0.05).toBeCloseTo(36, 9); expect(mos(36)).toBeCloseTo(igbt(36), 9); has(txt, '1.8 ÷ 0.05 = **36 A**');
    expect(f(20 * 0.05, 0)).toBe('1'); expect(f(20 ** 2 * 1.8, 0)).toBe('720');
    right(lesson, 'EL20-q5', 'MOSFET 20 W, IGBT 36 W'); opt(lesson, 'EL20-q5', 'MOSFET 1 W'); opt(lesson, 'EL20-q5', 'IGBT 720 W');
  });

  it('풀이 ① 18 + 16 = 34 W · 1.5 K/W · 91 °C · 16 kHz 32 W → 50 W → 115 °C · 함정 67 / 74 °C (q6)', () => {
    expect(f(1.8 * 20 * 0.5, 0)).toBe('18'); has(txt, '(가) 전도: 1.8 × 20 × 0.5 = 18 W');
    expect(f(0.002 * 8000, 0)).toBe('16'); has(txt, '(나) 스위칭: 2 mJ × 8,000 회/s = 0.002 × 8,000 = 16 W');
    const Rth = 0.5 + 0.2 + 0.8;
    expect(Rth).toBeCloseTo(1.5, 12);
    expect(40 + 34 * 1.5).toBe(91); has(txt, '(다) 합 18 + 16 = 34 W, 열저항 합 0.5 + 0.2 + 0.8 = 1.5 K/W → T_j = 40 + 34 × 1.5 = 40 + 51 = 91 °C');
    expect(f(0.002 * 16000, 0)).toBe('32'); expect(40 + 50 * 1.5).toBe(115);
    has(txt, '(라) 스위칭 0.002 × 16,000 = 32 W → 합 18 + 32 = 50 W → T_j = 40 + 50 × 1.5 = 40 + 75 = 115 °C');
    expect(40 + 18 * 1.5).toBe(67); has(txt, '40 + 18 × 1.5 = 67 °C');
    expect(40 + 34).toBe(74);
    right(lesson, 'EL20-q6', '91 °C'); opt(lesson, 'EL20-q6', '67 °C'); opt(lesson, 'EL20-q6', '74 °C'); opt(lesson, 'EL20-q6', '115 °C');
    // q8: 캐리어 2배 → 스위칭 손실 2배(2 mJ × 16 kHz = 32 W)
    has(txt, '2 mJ × 16 kHz = 32 W');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL20-q1', '0.6~0.7 V'); right(lesson, 'EL20-q3', '0 V 쪽으로'); right(lesson, 'EL20-q4', '유지 전류');
    right(lesson, 'EL20-q7', '단락'); right(lesson, 'EL20-q8', '스위칭 손실');
  });
});
