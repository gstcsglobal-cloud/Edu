import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL16');
const S3 = Math.sqrt(3);

describe('EL16 전동기 기동과 보호 — 숫자 검산', () => {
  it('Y–Δ 1/3: 1/√3 × 1/√3 · 380 → 219 V', () => {
    const V = 380, Z = 1;
    const yLine = V / S3 / Z, dLine = (S3 * V) / Z;
    expect(yLine / dLine).toBeCloseTo(1 / 3, 12);
    expect((1 / S3) ** 2).toBeCloseTo(1 / 3, 12);
    expect(Math.round(380 / S3)).toBe(219); has(txt, '380 → 약 219 V');
  });

  it('풀이 ① 168 A · 56 A · 66.7 % · 100.8 A · 3.6배 · 72 % · 함정 97.0 A / 120 % (q4·q5·q7)', () => {
    expect(28 * 6).toBe(168); has(txt, '직입 기동: 28 × 6 = **168 A**'); has(txt, '(가) 직입: I = 28 × 6 = 168 A, 토크 200 %');
    expect(168 / 3).toBe(56); has(txt, 'Y–Δ 기동: 168 ÷ 3 = **56 A**'); has(txt, '(나) Y–Δ: I = 168 ÷ 3 = 56 A, 토크 = 200 ÷ 3 ≈ 66.7 %');
    expect(f(200 / 3, 1)).toBe('66.7');
    expect(f(168 * 0.6, 1)).toBe('100.8'); expect(f(6 * 0.6, 1)).toBe('3.6'); expect(f(200 * 0.36, 0)).toBe('72');
    has(txt, 'I ≈ 168 × 0.6 = 100.8 A(정격의 3.6배), 토크 ≈ 200 × 0.6² = 200 × 0.36 = 72 %');
    has(txt, '60 %면 전류 6 × 0.6 = **3.6배**, 토크 200 % × 0.6² = **72 %**');
    expect(f(168 / 1.732, 1)).toBe('97.0'); expect(f(200 * 0.6, 0)).toBe('120');
    has(txt, '168 ÷ 1.732 ≈ 97.0 A'); has(txt, '200 × 0.6 = 120 %');
    right(lesson, 'EL16-q4', '56 A'); opt(lesson, 'EL16-q4', '97.0 A'); opt(lesson, 'EL16-q4', '504 A');
    expect(168 * 3).toBe(504);
    right(lesson, 'EL16-q5', '66.7 %'); expect(f(200 / 1.732, 1)).toBe('115.5'); opt(lesson, 'EL16-q5', '115.5 %'); opt(lesson, 'EL16-q5', '600 %');
    right(lesson, 'EL16-q7', '72 %'); opt(lesson, 'EL16-q7', '120 %');
    expect(f(200 * 0.6 ** 3, 1)).toBe('43.2'); opt(lesson, 'EL16-q7', '43.2 %');
  });

  it('기동 열 6² = 36배 · 36 × 5 = 180 → 3분 · 트립 등급 7.2배 · 1.05 / 1.2', () => {
    expect(6 ** 2).toBe(36); has(txt, '6² = **36배**');
    expect(36 * 5).toBe(180); expect(180 / 60).toBe(3); has(txt, '36 × 5 = **180** → 정격 운전 **180초(3분)**');
    has(txt, '**설정 전류의 7.2배**'); has(txt, '설정의 **1.05배는 2시간 안에 끊지 않고, 1.2배는 2시간 안에 끊는다.**');
    right(lesson, 'EL16-q8', '기동 횟수');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL16-q1', '5~7배'); right(lesson, 'EL16-q2', '권선 과열');
    right(lesson, 'EL16-q3', '트립 기록·설정값'); right(lesson, 'EL16-q6', '두 상 단락');
  });
});
