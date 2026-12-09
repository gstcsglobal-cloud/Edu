import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL10');
const w = (hz: number) => 2 * Math.PI * hz;

describe('EL10 임피던스·리액턴스·페이저 — 숫자 검산', () => {
  it('X_L 0.1 H: 60 Hz 37.7 · 50 Hz 31.4 Ω (q1 오답 6 / 0.0265 / 31.4)', () => {
    expect(f(w(60) * 0.1, 1)).toBe('37.7'); expect(f(w(50) * 0.1, 1)).toBe('31.4');
    has(txt, '2π × 60 × 0.1 ≈ **37.7 Ω**, 50 Hz에서 ≈ 31.4 Ω');
    right(lesson, 'EL10-q1', '37.7 Ω');
    expect(60 * 0.1).toBe(6); opt(lesson, 'EL10-q1', '6 Ω');
    expect(f(1 / (w(60) * 0.1), 4)).toBe('0.0265'); opt(lesson, 'EL10-q1', '0.0265 Ω');
    opt(lesson, 'EL10-q1', '31.4 Ω');
  });

  it('X_C 100 µF: 60 Hz 26.5 · 50 Hz 31.8 Ω (q5 오답 0.0377 / 0.0000265)', () => {
    expect(f(1 / (w(60) * 100e-6), 1)).toBe('26.5'); expect(f(1 / (w(50) * 100e-6), 1)).toBe('31.8');
    has(txt, '1 ÷ (2π × 60 × 0.0001) ≈ **26.5 Ω**, 50 Hz에서 ≈ 31.8 Ω');
    right(lesson, 'EL10-q5', '26.5 Ω');
    expect(f(w(60) * 100e-6, 4)).toBe('0.0377'); opt(lesson, 'EL10-q5', '0.0377 Ω');
    expect(f(1 / (w(60) * 100) * 1e5, 2)).toBe('2.65'); opt(lesson, 'EL10-q5', '0.0000265 Ω');
  });

  it('90° = 4분의 1 주기: 4.17 ms / 5 ms', () => {
    expect(f(1000 / 60 / 4, 2)).toBe('4.17'); has(txt, '16.7 ms ÷ 4 ≈ **4.17 ms**');
    expect(1000 / 50 / 4).toBe(5);
  });

  it('풀이 ① R–L: Z 50 · I 4.4 · 53.13° · 132 / 176 V · 화살표 합 220 · L 106 mH (q4)', () => {
    expect(Math.hypot(30, 40)).toBe(50);
    has(txt, 'Z = √(30² + 40²) = √(900 + 1,600) = √2,500 = 50 Ω');
    has(txt, 'Z = √(900 + 1,600) = **50 Ω**');
    expect(220 / 50).toBe(4.4); has(txt, 'I = 220 ÷ 50 = 4.4 A');
    expect(f(Math.atan(40 / 30) * 180 / Math.PI, 2)).toBe('53.13'); has(txt, 'θ = tan⁻¹(40 ÷ 30) ≈ 53.13°');
    expect(f(4.4 * 30, 0)).toBe('132'); expect(f(4.4 * 40, 0)).toBe('176');
    has(txt, 'V_R = 4.4 × 30 = 132 V, V_L = 4.4 × 40 = 176 V');
    expect(Math.hypot(132, 176)).toBeCloseTo(220, 9); expect(132 + 176).toBe(308);
    has(txt, '132 + 176 = 308 V로 220 V보다 크지만, 화살표 합 √(132² + 176²) = 220 V');
    expect(f(40 / w(60), 4)).toBe('0.1061'); has(txt, 'L = X_L ÷ (2πf) = 40 ÷ 377.0 ≈ 0.1061 H ≈ 106 mH');
    right(lesson, 'EL10-q4', '50 Ω');
    opt(lesson, 'EL10-q4', '70 Ω'); opt(lesson, 'EL10-q4', '10 Ω'); opt(lesson, 'EL10-q4', '2,500 Ω');
  });

  it('풀이 ② 공진: 1 mH·10 µF → 1,591.5 Hz · 10 Ω · 5 A · 50 V · Q 5 (q6 오답 10,000 / 15.9 MHz / 159 Hz)', () => {
    const L = 1e-3, C = 10e-6;
    const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
    expect(f(f0, 1)).toBe('1591.5'); expect(fc(f0, 1)).toBe('1,591.5');
    has(txt, '1 ÷ (2π × 0.0001) ≈ 1,591.5 Hz ≈ 1.59 kHz');
    expect(f(w(f0) * L, 6)).toBe('10.000000'); expect(f(1 / (w(f0) * C), 6)).toBe('10.000000');
    has(txt, 'I = 10 ÷ 2 = 5 A'); has(txt, 'V_L = 5 × 10 = 50 V');
    has(txt, 'Q = X_L ÷ R = 10 ÷ 2 = 5');
    right(lesson, 'EL10-q6', '1.59 kHz');
    expect(Math.round(1 / Math.sqrt(L * C))).toBe(10000); opt(lesson, 'EL10-q6', '10,000 Hz');
    expect(f(1 / (2 * Math.PI * L * C) / 1e6, 1)).toBe('15.9'); opt(lesson, 'EL10-q6', '15.9 MHz');
    expect(Math.round(1 / (2 * Math.PI * Math.sqrt(1e-3 * 1e-3)))).toBe(159); opt(lesson, 'EL10-q6', '159 Hz');
  });

  it('현장 코일: Z 41.2 · 0.58 A · 3.4 W · 직류 2.4 A · 57.6 W · 약 17배 (q7 오답 4배)', () => {
    const Z = Math.hypot(10, 40);
    expect(f(Z, 1)).toBe('41.2'); has(txt, 'Z = √(10² + 40²) ≈ 41.2 Ω');
    const Iac = 24 / Z, Pac = Iac ** 2 * 10;
    expect(f(Iac, 2)).toBe('0.58'); expect(f(Pac, 1)).toBe('3.4'); expect(f(Pac, 2)).toBe('3.39');
    has(txt, 'I ≈ 24 ÷ 41.2 ≈ **0.58 A**, 열 I²R ≈ **3.4 W**');
    expect(24 / 10).toBe(2.4); expect(f(2.4 ** 2 * 10, 1)).toBe('57.6');
    has(txt, '열 = 2.4² × 10 = **57.6 W** — 약 17배');
    expect(Math.round(57.6 / Pac)).toBe(17); expect(f(2.4 / Iac, 1)).toBe('4.1');
    right(lesson, 'EL10-q7', '17배'); opt(lesson, 'EL10-q7', '4배');
  });

  it('병렬 공진 차수 √(10,000/400) = 5 → 300 Hz · 디튠 7 % → 3.78차 (q8)', () => {
    expect(Math.sqrt(10000 / 400)).toBe(5); expect(5 * 60).toBe(300);
    has(txt, 'h ≈ √25 = **5** → 60 Hz의 5배, **300 Hz**');
    expect(f(1 / Math.sqrt(0.07), 2)).toBe('3.78'); has(txt, 'p = 7 %면 약 **3.78차**');
    right(lesson, 'EL10-q8', '병렬 공진');
    right(lesson, 'EL10-q2', 'X_L은 커지고 X_C는 작아진다');
    right(lesson, 'EL10-q3', '90° 늦다');
  });
});
