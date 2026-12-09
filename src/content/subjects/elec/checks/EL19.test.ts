import { describe, it, expect } from 'vitest';
import { all, has, f, right, opt } from './_el';

const { lesson, txt } = all('EL19');
const S3 = Math.sqrt(3);
/** 저항 부하 단상 위상 제어 출력 비 */
const phase = (deg: number) => { const a = (deg * Math.PI) / 180; return 1 - a / Math.PI + Math.sin(2 * a) / (2 * Math.PI); };

describe('EL19 히터와 전력 제어 — 숫자 검산', () => {
  it('듀티비 0.8 ÷ 2 = 0.4 · 3 × 0.4 = 1.2 kW · 220²/3,000 ≈ 16.13 Ω (q1)', () => {
    expect(0.8 / 2).toBe(0.4); has(txt, '듀티비 = 0.8 ÷ 2 = 0.4 = **40 %**');
    expect(f(3 * 0.4, 1)).toBe('1.2'); has(txt, '평균 출력 = 3 × 0.4 = **1.2 kW**');
    expect(f(220 ** 2 / 3000, 2)).toBe('16.13'); has(txt, 'R = V² ÷ P = 220² ÷ 3,000 ≈ **16.13 Ω**');
    right(lesson, 'EL19-q1', '1.2 kW'); opt(lesson, 'EL19-q1', '1.8 kW'); opt(lesson, 'EL19-q1', '7.5 kW');
    expect(f(3 * 0.6, 1)).toBe('1.8'); expect(f(3 / 0.4, 1)).toBe('7.5');
    // IN14 인용: 10 s 주기 → 8,640 회/일 → 1,000,000 회 ÷ 8,640 ≈ 116 일
    expect(86400 / 10).toBe(8640); expect(Math.round(1e6 / 8640)).toBe(116); has(txt, '하루 8,640회 → 100만 회 수명이 약 116일');
    expect(f(1.2 * 20, 0)).toBe('24'); has(txt, '1.2 V × 20 A = **24 W**');
  });

  it('풀이 ① 72.2 Ω · 5.263 A · 9.116 A · Y 219.4 V → 666.7 W → 2 kW · 사이클 2.4 kW · 함정 3.46 kW (q4)', () => {
    const R = 380 ** 2 / 2000;
    expect(R).toBe(72.2); has(txt, '(가) R = V² ÷ P = 380² ÷ 2,000 = 144,400 ÷ 2,000 = 72.2 Ω');
    const Ip = 380 / R, IL = S3 * Ip;
    expect(f(Ip, 3)).toBe('5.263'); expect(f(IL, 3)).toBe('9.116'); expect(f(6000 / (S3 * 380), 3)).toBe('9.116');
    has(txt, '선전류 = √3 × 5.263 ≈ 9.116 A  (확인: 6,000 ÷ (√3 × 380) ≈ 9.116 A)');
    const Vy = 380 / S3;
    expect(f(Vy, 1)).toBe('219.4'); expect(f(Vy ** 2 / R, 1)).toBe('666.7'); expect(Math.round(3 * Vy ** 2 / R)).toBe(2000);
    has(txt, '(다) Y면 소자 전압 380 ÷ √3 ≈ 219.4 V → 소자 출력 219.4² ÷ 72.2 ≈ 666.7 W → 3 × 666.7 ≈ 2,000 W = 2 kW (Δ의 1/3)');
    expect(f(6 * 0.4, 1)).toBe('2.4'); has(txt, '(라) 듀티 4 ÷ 10 = 0.4 → 6 × 0.4 = 2.4 kW');
    expect(f(6 / 1.732, 2)).toBe('3.46'); has(txt, '6 ÷ 1.732 ≈ 3.46 kW');
    right(lesson, 'EL19-q4', '2 kW'); opt(lesson, 'EL19-q4', '3.46 kW'); opt(lesson, 'EL19-q4', '18 kW');
  });

  it('위상 제어: 90° 50 % · 60° 80.4 % · 함정 66.7 % / 52.9 % · 역률 √k: 0.707 (q5)', () => {
    expect(phase(90)).toBeCloseTo(0.5, 12);
    expect(f(phase(60) * 100, 1)).toBe('80.4'); expect(f(Math.sin((120 * Math.PI) / 180) / (2 * Math.PI), 3)).toBe('0.138');
    has(txt, 'α = 60°: 1 − 1/3 + sin 120° ÷ 2π ≈ 0.667 + 0.138 ≈ **80.4 %**');
    expect(f((1 - 60 / 180) * 100, 1)).toBe('66.7'); has(txt, '1 − 60/180 = 66.7 %');
    expect(f((2 / 3 - 0.13783) * 100, 1)).toBe('52.9');
    right(lesson, 'EL19-q5', '80.4 %'); opt(lesson, 'EL19-q5', '66.7 %'); opt(lesson, 'EL19-q5', '52.9 %');
    expect(f(Math.sqrt(0.5), 3)).toBe('0.707'); has(txt, '역률 = √0.5 ≈ **0.707**');
    // α = 90° 저항 부하(Vm/R = 1): 기본파 a1 = −1/π, b1 = 1/2, Irms = 0.5 → 변위 몫 ≈ 0.844 · 일그러짐 몫 ≈ 0.838 → 곱 0.707
    const a1 = -1 / Math.PI, b1 = 0.5, I1 = Math.hypot(a1, b1);
    const disp = b1 / I1, dist = I1 / Math.SQRT2 / 0.5;
    expect(f(disp, 2)).toBe('0.84'); expect(f(dist, 2)).toBe('0.84'); expect(disp * dist).toBeCloseTo(Math.sqrt(0.5), 9);
    has(txt, '기본파가 늦는 몫(α 90°에서 약 0.84)과 파형 일그러짐 몫(약 0.84)의 곱');
  });

  it('단선 감지: 두 선 5.263 A(42.3 % 감소) · 한 선 9.116 A 그대로 · 출력 4 kW (q6)', () => {
    // L1–L2 소자 개방: I1 = −I31, I2 = I23, I3 = I31 − I23 (120° 어긋남)
    const Ip = 380 / 72.2;
    const ph = (deg: number) => [Ip * Math.cos((deg * Math.PI) / 180), Ip * Math.sin((deg * Math.PI) / 180)];
    const I23 = ph(-120), I31 = ph(120);
    const mag = (v: number[]) => Math.hypot(v[0], v[1]);
    expect(f(mag(I31), 3)).toBe('5.263'); expect(f(mag(I23), 3)).toBe('5.263');
    expect(f(mag([I31[0] - I23[0], I31[1] - I23[1]]), 3)).toBe('9.116');
    expect(f((1 - 5.263 / 9.116) * 100, 1)).toBe('42.3'); has(txt, 'L1·L2 선전류는 남은 소자 하나씩만 흘러 **5.263 A**(약 42.3 % 감소)');
    has(txt, 'L3 선전류는 남은 두 소자가 그대로라 **9.116 A — 변하지 않는다**');
    expect(f(5.263 / 9.116, 3)).toBe('0.577');
    right(lesson, 'EL19-q6', 'L3 전류는 그대로');
  });

  it('표면 부하: π × 1.0 × 10 ≈ 31.42 cm² → 12.7 W/cm² · 과전압 484 W → 15.4 · 함정 40 / 25.5 / 1.27 (q7)', () => {
    const A = Math.PI * 1.0 * 10;
    expect(f(A, 2)).toBe('31.42'); expect(f(400 / A, 1)).toBe('12.7');
    has(txt, '표면 부하 = 400 ÷ 31.42 ≈ **12.7 W/cm²**');
    expect(f(400 * 1.1 ** 2, 0)).toBe('484'); expect(f(484 / A, 1)).toBe('15.4'); has(txt, '484 ÷ 31.42 ≈ **15.4 W/cm²**');
    expect(400 / 10).toBe(40); expect(f(Math.PI * 0.5 * 10, 2)).toBe('15.71'); expect(f(400 / (Math.PI * 0.5 * 10), 1)).toBe('25.5');
    expect(f(Math.PI * 100, 1)).toBe('314.2'); expect(f(400 / (Math.PI * 100), 2)).toBe('1.27');
    right(lesson, 'EL19-q7', '12.7 W/cm²'); opt(lesson, 'EL19-q7', '40 W/cm²'); opt(lesson, 'EL19-q7', '25.5 W/cm²'); opt(lesson, 'EL19-q7', '1.27 W/cm²');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL19-q2', '닳는 접점이 없어'); right(lesson, 'EL19-q3', 'SSR 단락'); right(lesson, 'EL19-q8', '제로 크로스로 충분');
  });
});
