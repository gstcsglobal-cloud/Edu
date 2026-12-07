import { describe, it, expect } from 'vitest';
import { load, M, fmt, answerHas, exampleHas } from './_p2a';
import { o2PerFuel, o2PerFuelCxHy, theoreticalAir, productsRich, REF_NORMAL } from '../../engine';

const { lesson, text } = load('L11');

describe('L11 화학량론 — 숫자 검산', () => {
  it('샌드위치: 빵 10, 햄 8 → 5개, 햄 3 남음', () => {
    const k = Math.min(10 / 2, 8 / 1);
    expect(k).toBe(5);
    expect(8 - k).toBe(3);
    answerHas(lesson, 'L11-q1', '5개');
  });

  it('1 Nm³ CH4 → O2 2 Nm³ · CH4 3 mol → H2O 6 mol · 질량 16+64 = 44+36', () => {
    expect(o2PerFuel()).toBe(2);
    answerHas(lesson, 'L11-q2', '2 Sm³');
    expect(3 * 2).toBe(6);
    answerHas(lesson, 'L11-q3', '6 mol');
    expect(16 + 64).toBe(44 + 36);
    expect(fmt(theoreticalAir(), 2)).toBe('9.52'); // q2 오답(공기량) 예고 값
  });

  it('예제 1·q4: 메탄 1 kg → CO2 2.743 kg (정수 원자량 2.75, 차 0.3 %)', () => {
    const n = 1000 / M.CH4;
    const co2 = n * M.CO2;
    exampleHas(lesson, 'CO2 질량', fmt(n, 2));
    exampleHas(lesson, 'CO2 질량', fmt(co2, 0, true));
    exampleHas(lesson, 'CO2 질량', fmt(co2 / 1000, 3));
    expect(44 / 16).toBe(2.75);
    expect(fmt((2.75 - co2 / 1000) / (co2 / 1000) * 100, 2)).toBe('0.25');
    answerHas(lesson, 'L11-q4', '2.75');
    expect(text).toContain('2.74 kg');
    expect(fmt(16 / 44, 2)).toBe('0.36');
  });

  it('예제 2·q5: 메탄 1 kg → O2 124.66 mol, 2.794 Nm³ (≈2.8), 3.989 kg (≈4)', () => {
    const nO2 = 2 * 1000 / M.CH4;
    exampleHas(lesson, '이론 산소량', fmt(nO2, 2));
    exampleHas(lesson, '이론 산소량', fmt(nO2 * REF_NORMAL.vm, 0, true));
    exampleHas(lesson, '이론 산소량', fmt(nO2 * REF_NORMAL.vm / 1000, 3));
    exampleHas(lesson, '이론 산소량', fmt(nO2 * M.O2, 0, true));
    exampleHas(lesson, '이론 산소량', fmt(nO2 * M.O2 / 1000, 3));
    expect(fmt(2 * 22.4 / 16, 1)).toBe('2.8');
    expect(64 / 16).toBe(4);
    answerHas(lesson, 'L11-q5', '2.8');
    expect(fmt(22.4 / 16, 1)).toBe('1.4');
  });

  it('예제 3: H2 4.0 g + O2 16.0 g → O2 한계, 물 18.0 g, H2 1.98 g 남음', () => {
    const nH2 = 4.0 / M.H2;
    const nO2 = 16.0 / M.O2;
    exampleHas(lesson, '한계 반응물', fmt(nH2, 3));
    exampleHas(lesson, '한계 반응물', fmt(nO2, 4));
    expect(nO2 / 1).toBeLessThan(nH2 / 2);
    exampleHas(lesson, '한계 반응물', fmt(nH2 / 2, 3));
    const water = 2 * nO2 * M.H2O;
    expect(fmt(water, 1)).toBe('18.0');
    const left = 4.0 - 2 * nO2 * M.H2;
    expect(fmt(left, 2)).toBe('1.98');
    exampleHas(lesson, '한계 반응물', '1.98 g');
    expect(water + left).toBeCloseTo(20.0, 6); // 질량 보존
  });

  it('LPM 한계 반응물: CH4 10, O2 15 → O2 (7.5 < 10)', () => {
    expect(15 / 2).toBeLessThan(10 / 1);
    answerHas(lesson, 'L11-q6', '산소가 한계');
  });

  it('전문: CxHy x + y/4 · 가상 혼합 2.15 (+7.5 %) · 그을음 영역 λ < 0.75', () => {
    expect(o2PerFuelCxHy(3, 8)).toBe(5);
    const mix = 0.9 * o2PerFuelCxHy(1, 4) + 0.1 * o2PerFuelCxHy(2, 6);
    expect(fmt(mix, 2)).toBe('2.15');
    expect(fmt((mix / 2 - 1) * 100, 1)).toBe('7.5');
    answerHas(lesson, 'L11-q7', '2.15');
    expect(fmt(0.9 * 2 + 0.1 * 5.5, 2)).toBe('2.35');
    // 엔진: O2 가 양론의 75 % 미만이면 null(모른다), 그 이상은 값
    expect(productsRich({ fuel: 1, o2: 2 * 0.74 })).toBeNull();
    expect(productsRich({ fuel: 1, o2: 2 * 0.76 })).not.toBeNull();
    expect(text).toContain('75 % 미만');
  });
});
