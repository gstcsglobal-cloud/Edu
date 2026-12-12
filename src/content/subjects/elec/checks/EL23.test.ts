import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL23');

describe('EL23 PLC 구조와 입출력 — 숫자 검산', () => {
  it('최악 응답 10 + 2 × 20 + 10 = 60 ms · 50 Hz 켜짐 10 ms · 25 Hz', () => {
    expect(10 + 2 * 20 + 10).toBe(60); has(txt, '최악 응답 ≈ 10 + 2 × 20 + 10 = **60 ms**'); has(txt, '(다) 10 + 2 × 20 + 10 = **60 ms**');
    expect(1 / 50).toBeCloseTo(0.02, 12); has(txt, '(가) 주기 = 1 ÷ 50 = 0.02 s = 20 ms → 켜짐 = 20 ÷ 2 = **10 ms**');
    expect(2 * 20).toBe(40); expect(1 / 0.04).toBeCloseTo(25, 9); has(txt, '주기 ≥ 2 × 20 = 40 ms → 1 ÷ 0.04 = **25 Hz** 이하');
    right(lesson, 'EL23-q6', '스캔 20 ms라 놓칠');
  });

  it('A/D 2¹² = 4,096 · 2¹⁶ = 65,536 · 16 ÷ 4,096 ≈ 3.9 µA · 2.4 Pa · 함정 4.9 / 62.5 / 0.24 µA (q4)', () => {
    expect(2 ** 12).toBe(4096); expect(2 ** 16).toBe(65536);
    has(txt, '12 bit = 2¹² = **4,096** 칸, 16 bit = 2¹⁶ = **65,536** 칸');
    expect(f((16 / 4096) * 1000, 1)).toBe('3.9'); has(txt, '16 ÷ 4,096 ≈ **3.9 µA**');
    expect(f(10 / 4096, 4)).toBe('0.0024'); expect(f((10 / 4096) * 1000, 1)).toBe('2.4'); has(txt, '10 ÷ 4,096 ≈ **0.0024 kPa(2.4 Pa)**');
    expect(f((20 / 4096) * 1000, 1)).toBe('4.9'); expect(f((16 / 256) * 1000, 1)).toBe('62.5'); expect(f((16 / 65536) * 1000, 2)).toBe('0.24');
    right(lesson, 'EL23-q4', '3.9 µA'); opt(lesson, 'EL23-q4', '4.9 µA'); opt(lesson, 'EL23-q4', '62.5 µA'); opt(lesson, 'EL23-q4', '0.24 µA');
  });

  it('원시값 2,400 → 13.6 mA → 90 °C · 120 °C = 3,200 · 0.0375 °C · 함정 102 / 72 °C (q5)', () => {
    const r = 2400 / 4000;
    expect(r).toBeCloseTo(0.6, 12); has(txt, '(가) 비율 = 2,400 ÷ 4,000 = 0.6');
    expect(4 + 16 * r).toBeCloseTo(13.6, 12); has(txt, '전류 = 4 + 16 × 0.6 = 4 + 9.6 = **13.6 mA**');
    expect(150 * r).toBeCloseTo(90, 12); has(txt, '온도 = 150 × 0.6 = **90 °C**');
    expect((4000 * 120) / 150).toBe(3200); has(txt, '(나) 원시값 = 4,000 × 120 ÷ 150 = **3,200**');
    expect(150 / 4000).toBeCloseTo(0.0375, 12); has(txt, '(다) 150 ÷ 4,000 = **0.0375 °C/칸**');
    expect((13.6 / 20) * 150).toBeCloseTo(102, 9); has(txt, '13.6 ÷ 20 × 150 = 102 °C');
    expect(((13.6 - 4) / 20) * 150).toBeCloseTo(72, 9); has(txt, '(13.6 − 4) ÷ 20 × 150 = 72');
    expect(((13.6 - 4) / 16) * 150).toBeCloseTo(90, 9); has(txt, '(13.6 − 4) ÷ 16 = 0.6 → 90 °C');
    right(lesson, 'EL23-q5', '90 °C'); opt(lesson, 'EL23-q5', '102 °C'); opt(lesson, 'EL23-q5', '72 °C');
  });

  it('입력 전류 24 ÷ 4,700 ≈ 5.1 mA · 누설 1.5 mA × 4.7 kΩ = 7.05 V · 함정 0.32 / 0.705 V (q7)', () => {
    expect(f((24 / 4700) * 1000, 1)).toBe('5.1'); has(txt, '24 ÷ 4,700 ≈ **5.1 mA**');
    expect(1.5 * 4.7).toBeCloseTo(7.05, 12); has(txt, '1.5 mA × 4.7 kΩ = **7.05 V**');
    expect(7.05).toBeGreaterThan(5);
    expect(f(1.5 / 4.7, 2)).toBe('0.32');
    right(lesson, 'EL23-q7', '7.05 V'); opt(lesson, 'EL23-q7', '0.32 V'); opt(lesson, 'EL23-q7', '0.705 V');
  });

  it('릴레이 출력 1초마다: 86,400회/일, 100,000회면 2일 못 감', () => {
    expect(100000 / 86400).toBeLessThan(2); has(txt, '1초에 한 번씩 켜고 끄면 하루 86,400회');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL23-q1', '입력 읽기 → 프로그램 실행 → 출력 쓰기'); right(lesson, 'EL23-q2', '4–20 mA');
    right(lesson, 'EL23-q3', '0 V'); right(lesson, 'EL23-q8', '출력마다 위험성 평가');
  });
});
