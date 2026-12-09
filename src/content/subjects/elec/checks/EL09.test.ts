import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL09');
const R2 = Math.SQRT2;

describe('EL09 교류 기초 — 숫자 검산', () => {
  it('주기: 60 Hz 16.7 ms · 50 Hz 20 ms (q2 오답 60 s / 20 ms / 377)', () => {
    expect(f(1000 / 60, 1)).toBe('16.7'); expect(1000 / 50).toBe(20);
    has(txt, '1 ÷ 60 ≈ **16.7 ms**'); has(txt, '1 ÷ 50 = **20 ms**');
    has(txt, '60 Hz → T = 1 ÷ 60 ≈ 0.0167 s = **16.7 ms**');
    right(lesson, 'EL09-q2', '16.7 ms');
    opt(lesson, 'EL09-q2', '20 ms'); opt(lesson, 'EL09-q2', '377 ms');
  });

  it('최댓값 220 → 311 · 380 → 537 · 피크–피크 622 · 10 A → 14.1 A (q1 오답 156 / 440 / 198)', () => {
    expect(f(220 * R2, 1)).toBe('311.1'); expect(Math.round(380 * R2)).toBe(537);
    has(txt, '220 × 1.414 ≈ 311 V'); has(txt, '380 V → Vm = 1.414 × 380 ≈ **537 V**'); has(txt, '220 V → Vm = 1.414 × 220 ≈ **311 V**');
    expect(f(2 * 220 * R2, 1)).toBe('622.3'); has(txt, '피크–피크 = 2 × 311.1 ≈ 622.3 V');
    expect(f(10 * R2, 1)).toBe('14.1'); has(txt, '약 14.1 A');
    right(lesson, 'EL09-q1', '311 V');
    expect(f(220 / R2, 0)).toBe('156'); opt(lesson, 'EL09-q1', '156 V');
    opt(lesson, 'EL09-q1', '440 V'); opt(lesson, 'EL09-q1', '198 V');
  });

  it('실효값 = 같은 열: 220 V·100 Ω → 484 W, 순간 최대 968 W = 2배', () => {
    expect(220 ** 2 / 100).toBe(484); has(txt, '똑같이 484 W가 나와요');
    expect(Math.round((220 * R2) ** 2 / 100)).toBe(968);
  });

  it('평균값 198 · 파고율 1.414 · 파형률 1.111 · 세모파 0.577 (q5·q7)', () => {
    const vm = 220 * R2;
    expect(f(2 / Math.PI, 3)).toBe('0.637'); expect(f(2 * vm / Math.PI, 1)).toBe('198.1');
    has(txt, 'Vavg = 2 × 311.1 ÷ π = 0.637 × 311.1 ≈ 198.1 V');
    has(txt, '0.637 × 311 ≈ **198 V**');
    expect(f(Math.PI / (2 * R2), 3)).toBe('1.111'); expect(f(220 / (2 * vm / Math.PI), 3)).toBe('1.111');
    has(txt, '파형률 = 220 ÷ 198.1 ≈ 1.111');
    expect(f(1 / Math.sqrt(3), 3)).toBe('0.577'); has(txt, 'Vm/√3 ≈ 0.577 Vm');
    right(lesson, 'EL09-q5', '198 V');
    expect(f(220 * 1.111, 0)).toBe('244'); opt(lesson, 'EL09-q5', '244 V');
    right(lesson, 'EL09-q7', '파고율 약 1.414 · 파형률 약 1.111');
  });

  it('각주파수 377 / 314 rad/s · 30° 순간값 155.6 V · t = 1/720 s (q6)', () => {
    expect(f(2 * Math.PI * 60, 1)).toBe('377.0'); expect(Math.round(2 * Math.PI * 50)).toBe(314);
    has(txt, 'ω = 2π × 60 ≈ 377.0 rad/s'); has(txt, '2π × 50 ≈ **314 rad/s**');
    expect(360 * 60 / 720).toBe(30);
    has(txt, '360° × 60 × (1/720) = 30°');
    expect(f(220 * R2 * Math.sin(Math.PI / 6), 1)).toBe('155.6');
    has(txt, 'v = 311.1 × sin 30° = 311.1 × 0.5 ≈ 155.6 V');
    right(lesson, 'EL09-q6', '314 rad/s'); opt(lesson, 'EL09-q6', '377 rad/s');
    expect(1 / 50).toBe(0.02); opt(lesson, 'EL09-q6', '0.02 rad/s');
  });

  it('50 Hz 펌프: 1,800 → 1,500 rpm · 0.833 · 83.3 m³/h · 0.694 · 20.8 m · 0.579 · 30.6 % · 42.1 % (q4)', () => {
    expect(120 * 60 / 4).toBe(1800); expect(120 * 50 / 4).toBe(1500);
    has(txt, '120 × 60 ÷ 4 = 1,800 rpm, 50 Hz: 120 × 50 ÷ 4 = 1,500 rpm');
    const r = 50 / 60;
    expect(f(r, 3)).toBe('0.833'); expect(f(100 * r, 1)).toBe('83.3'); expect(f((1 - r) * 100, 1)).toBe('16.7');
    has(txt, '100 × 0.833 ≈ 83.3 m³/h (약 16.7 % 감소)');
    expect(f(r ** 2, 3)).toBe('0.694'); expect(f(30 * r ** 2, 1)).toBe('20.8'); expect(f((1 - r ** 2) * 100, 1)).toBe('30.6');
    has(txt, '30 × 0.694 ≈ 20.8 m (약 30.6 % 감소)');
    expect(f(r ** 3, 3)).toBe('0.579'); expect(f((1 - r ** 3) * 100, 1)).toBe('42.1');
    has(txt, '(5/6)³ ≈ 0.579 (약 42.1 % 감소)');
    expect(f(60 / 50, 1)).toBe('1.2'); has(txt, '60/50 = **1.2배**');
    expect(f((6 / 5) ** 3, 2)).toBe('1.73'); has(txt, '(6/5)³ ≈ 1.73배');
    expect(120 * 60 / 2).toBe(3600);
    right(lesson, 'EL09-q4', '17 % 줄어든다'); opt(lesson, 'EL09-q4', '42 % 줄어든다');
  });

  it('평균값 응답형: 네모파 100 V → 111 V · 반감 아님 · 정답 위치', () => {
    expect(f(100 * Math.PI / (2 * R2), 0)).toBe('111');
    has(txt, '100 × 1.111 ≈ **111 V**(약 11 % 높게)');
    right(lesson, 'EL09-q3', '실효값'); right(lesson, 'EL09-q8', '1.111');
    expect(fc(1800)).toBe('1,800');
  });
});
