import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL17');

describe('EL17 인버터(VFD) — 숫자 검산', () => {
  it('DC 링크 √2 × 380 ≈ 537 V · 1.35 × 380 ≈ 513 V', () => {
    expect(Math.round(Math.SQRT2 * 380)).toBe(537); has(txt, '√2 × 380 ≈ **537 V**');
    // 3상 전파 정류 평균 = (3√2/π) × V_L ≈ 1.35 × V_L
    expect((3 * Math.SQRT2) / Math.PI).toBeCloseTo(1.35, 2);
    expect(Math.round(1.35 * 380)).toBe(513); has(txt, '1.35 × 380 ≈ **513 V**');
  });

  it('V/f 6.33 V/Hz · 30 Hz 190 V · 45 Hz 285 V (q2)', () => {
    expect(f(380 / 60, 2)).toBe('6.33'); has(txt, '380 ÷ 60 ≈ **6.33 V/Hz**');
    expect((380 * 30) / 60).toBe(190); has(txt, '380 × 30 ÷ 60 = **190 V**');
    expect((380 * 45) / 60).toBe(285); has(txt, '(가) V = 380 × 45 ÷ 60 = 285 V');
    right(lesson, 'EL17-q2', '190 V');
    expect(f(380 * 0.25, 0)).toBe('95'); opt(lesson, 'EL17-q2', '약 95 V');
    expect(f(380 / Math.SQRT2, 0)).toBe('269'); opt(lesson, 'EL17-q2', '약 269 V');
  });

  it('45 Hz: 1,350 rpm · 0.75³ = 0.421875 · 15 kW → 6.33 kW · 69,400 kWh · 함정 11.25 / 8.44 (q4)', () => {
    expect((120 * 45) / 4).toBe(1350); has(txt, '(나) Nₛ = 120 × 45 ÷ 4 = 1,350 rpm');
    expect(0.75 ** 3).toBe(0.421875); has(txt, '동력 0.75³ = 0.421875 ≈ 0.422');
    expect(f(15 * 0.422, 2)).toBe('6.33'); expect(f(15 * 0.421875, 2)).toBe('6.33');
    has(txt, '15 × 0.422 ≈ 6.33 kW');
    expect(f(15 - 6.33, 2)).toBe('8.67');
    expect(Math.round((8.67 * 8000) / 100) * 100).toBe(69400);
    has(txt, '(라) 줄어든 동력 15 − 6.33 = 8.67 kW → 8.67 × 8,000 ≈ 69,400 kWh/년');
    expect(15 * 0.75).toBe(11.25); expect(f(15 * 0.5625, 2)).toBe('8.44');
    has(txt, '15 × 0.75 = 11.25 kW'); has(txt, '15 × 0.5625 ≈ 8.44 kW');
    right(lesson, 'EL17-q4', '6.33 kW'); opt(lesson, 'EL17-q4', '11.25 kW'); opt(lesson, 'EL17-q4', '8.44 kW');
    // q8: 0.75³ 계산의 «58 % 절감»
    expect(Math.round((1 - 0.421875) * 100)).toBe(58);
  });

  it('회생 ½Jω²: 188.5 rad/s · 35.5 kJ · DC 링크 348.4 J(약 1 %) · 3.55 kW · 함정 3,240 kJ / 71.1 kJ / 0.19 kJ (q6)', () => {
    const w = (2 * Math.PI * 1800) / 60;
    expect(f(w, 1)).toBe('188.5');
    const E = 0.5 * 2 * w ** 2;
    expect(Math.round(E / 10) * 10).toBe(35530); expect(f(E / 1000, 1)).toBe('35.5');
    has(txt, 'E = ½ × J × ω² = ½ × 2 × 188.5² ≈ 35,530 J ≈ 35.5 kJ');
    const dE = 0.5 * 0.002 * (800 ** 2 - 540 ** 2);
    expect(800 ** 2).toBe(640000); expect(540 ** 2).toBe(291600); expect(f(dE, 1)).toBe('348.4');
    has(txt, '½ × 0.002 × (640,000 − 291,600) = 0.001 × 348,400 = 348.4 J');
    expect(f((348.4 / 35530) * 100, 2)).toBe('0.98'); has(txt, '348.4 ÷ 35,530 ≈ 0.98 %');
    expect(f(35.5 / 10, 2)).toBe('3.55'); has(txt, '35.5 kJ ÷ 10 s ≈ 3.55 kW');
    expect(0.5 * 2 * 1800 ** 2).toBe(3240000); has(txt, '½ × 2 × 1,800² = 3,240,000 J(3,240 kJ)');
    expect(f((2 * w ** 2) / 1000, 1)).toBe('71.1'); expect(f((0.5 * 2 * 188.5) / 1000, 2)).toBe('0.19');
    right(lesson, 'EL17-q6', '35.5 kJ'); opt(lesson, 'EL17-q6', '3,240 kJ'); opt(lesson, 'EL17-q6', '71.1 kJ'); opt(lesson, 'EL17-q6', '0.19 kJ');
    expect(fc(35530)).toBe('35,530');
  });

  it('정성 문항 정답', () => {
    right(lesson, 'EL17-q1', '주파수'); right(lesson, 'EL17-q3', '정류부 → DC 링크');
    right(lesson, 'EL17-q5', '회생'); right(lesson, 'EL17-q7', '전식'); right(lesson, 'EL17-q8', '실측');
  });
});
