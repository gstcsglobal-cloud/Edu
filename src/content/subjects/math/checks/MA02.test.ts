import { describe, it, expect } from 'vitest';
import { ma, fx } from './_ma';

const { has, inWhy, ans, opt } = ma('MA02');
// 정의값(NIST SP 811 · SI Brochure)
const FT = 0.3048, INCH = 25.4, LBF = 4.4482216152605, US_GAL = 3.785411784, IMP_GAL = 4.54609, T0 = 273.15;
const PSI_KPA = LBF / (INCH / 1000) ** 2 / 1000;
const F2C = (f: number) => (f - 32) / 1.8;

describe('MA02 SI 단위와 접두어 — 숫자 검산', () => {
  it('기본 변환: 1 m³ = 1,000 L · 2.5 kPa = 2,500 Pa · 100 LPM = 6 m³/h (오답 1.67·60·6,000)', () => {
    expect(10 * 10 * 10).toBe(1000);
    expect(2.5 * 1000).toBe(2500);
    expect(100 * 60 / 1000).toBe(6);
    expect(fx(100 / 60, 2)).toBe('1.67');
    has('**6 m³/h**'); has('2.5 kPa = 2,500 Pa');
    ans('MA02-q1', '1,000 L'); ans('MA02-q3', '2,500 Pa'); ans('MA02-q4', '6 m³/h');
    opt('MA02-q4', '1.67'); opt('MA02-q4', '60 m³/h'); opt('MA02-q4', '6,000');
  });

  it('M/m 는 10억 배: 10⁶ ÷ 10⁻³ = 10⁹', () => {
    expect(1e6 / 1e-3).toBeCloseTo(1e9, 0);
    has('**10억 배**');
  });

  it('inch: 1/4" = 6.35 mm · 1/2" = 12.7 mm', () => {
    expect(fx(INCH / 4, 2)).toBe('6.35');
    expect(fx(INCH / 2, 1)).toBe('12.7');
    has('25.4 ÷ 4 = **6.35 mm**'); has('1/2" = 12.7 mm');
  });

  it('kWh: 1 kWh = 3,600 kJ = 3.6 MJ · 2.2 kW × 10 h = 22 kWh = 79.2 MJ = 7,920만 J', () => {
    expect(1000 * 3600 / 1000).toBe(3600);
    expect(fx(2.2 * 10, 0)).toBe('22');
    expect(fx(22 * 3.6, 1)).toBe('79.2');
    expect(Math.round(22 * 3.6e6 / 1e4)).toBe(7920);
    has('**3,600 kJ = 3.6 MJ**'); inWhy('22 kWh'); inWhy('7,920만 J'); inWhy('3,600,000 J');
  });

  it('mmH2O: 1 mmH2O = 9.80665 Pa ≈ 9.81 · −15 mmH2O ≈ −147 Pa ≈ −150 Pa', () => {
    expect(fx(9.80665, 2)).toBe('9.81');
    expect(Math.round(15 * 9.80665)).toBe(147);
    inWhy('1 mmH2O ≈ 9.81 Pa'); inWhy('−15 mmH2O ≈ −150 Pa');
  });

  it('풀이 ①·q7: 100 SLM(20 °C) = 6 m³/h × 273.15/293.15 = 5.59 Nm³/h · 오답 6.44 / 0.0932 · 무시하면 약 7 % 크게', () => {
    const r = T0 / (T0 + 20);
    expect(fx(r, 4)).toBe('0.9318');
    expect(fx(6 * r, 2)).toBe('5.59');
    expect(fx(6 / r, 2)).toBe('6.44');
    expect(fx(100 / 1000 * r, 4)).toBe('0.0932');
    expect(Math.round((1 / r - 1) * 100)).toBe(7);
    has('273.15 K / 293.15 K = 0.9318');
    has('6 m³/h × 0.9318 = 5.59 Nm³/h'); has('100 L/min × 60 min/h = 6,000 L/h = 6 m³/h'); has('5.59 Nm³/h'); has('약 7 % 크게');
    ans('MA02-q7', '5.59'); opt('MA02-q7', '6.44'); opt('MA02-q7', '0.0932');
  });

  it('풀이 ②·q5: 1 ft³ = 28.317 L · 20 SCFH = 566.3 L/h = 9.44 L/min · 오답 0.57 / 566 / 33,980 · 1 SCFM ≈ 28.3 SLPM', () => {
    const ft3L = FT ** 3 * 1000;
    expect(fx(FT ** 3, 6)).toBe('0.028317');
    expect(fx(ft3L, 3)).toBe('28.317');
    expect(fx(20 * ft3L, 1)).toBe('566.3');
    expect(fx(20 * ft3L / 60, 2)).toBe('9.44');
    expect(fx(20 * ft3L / 1000, 2)).toBe('0.57');
    expect(Math.round(20 * ft3L * 60 / 10) * 10).toBe(33980);
    expect(fx(ft3L, 1)).toBe('28.3');
    has('566.3 L/h');
    has('20 ft³/h × 28.317 L/ft³ = 566.3 L/h'); has('566.3 L/h × (1 h / 60 min) = 9.44 L/min'); has('(0.3048 m)³ = 0.028317 m³ = 28.317 L'); has('9.44 L/min'); has('1 SCFM ≈ 28.3 SLPM');
    ans('MA02-q5', '9.44'); opt('MA02-q5', '0.57'); opt('MA02-q5', '566'); opt('MA02-q5', '33,980');
  });

  it('psi: 1 psi = 6.895 kPa · 30 psi = 206.8 kPa · 오답 4.35 / 2.07 / 308.2', () => {
    expect(fx(PSI_KPA, 3)).toBe('6.895');
    expect(fx(PSI_KPA, 6)).toBe('6.894757');
    expect(fx(30 * PSI_KPA, 1)).toBe('206.8');
    expect(fx(30 / 6.895, 2)).toBe('4.35');
    expect(fx(30 * PSI_KPA / 100, 2)).toBe('2.07');
    expect(fx(30 * PSI_KPA + 101.325, 1)).toBe('308.2');
    has('1 psi = **6.895 kPa**'); has('30 psi ≈ 206.8 kPa');
    ans('MA02-q6', '206.8 kPa'); opt('MA02-q6', '4.35'); opt('MA02-q6', '2.07'); opt('MA02-q6', '308.2');
  });

  it('°F: 25 °C = 77 °F · 10 °C 차이 = 18 °F 차이 · 60 °F = 15.56 °C = 288.71 K · 140 °F = 60 °C', () => {
    expect(25 * 1.8 + 32).toBe(77);
    expect(10 * 1.8).toBe(18);
    expect(fx(F2C(60), 2)).toBe('15.56');
    expect(fx(F2C(60), 1)).toBe('15.6');
    expect(fx(F2C(60) + T0, 2)).toBe('288.71');
    expect(fx(F2C(70), 1)).toBe('21.1');
    expect(fx(F2C(140), 0)).toBe('60');
    has('25 °C = 77 °F'); has('10 °C 차이 = 18 °F 차이'); has('60 °F = 15.56 °C = 288.71 K'); has('70 °F(21.1 °C)');
  });

  it('gal: US 3.785 L · imp 4.546 L · 비 1.20(약 20 %)', () => {
    expect(fx(US_GAL, 3)).toBe('3.785');
    expect(fx(IMP_GAL, 3)).toBe('4.546');
    expect(fx(IMP_GAL / US_GAL, 2)).toBe('1.20');
    expect(US_GAL).toBeCloseTo(231 * (INCH / 100) ** 3, 9); // 231 in³ (dm³ = L)
    has('US 갤런 3.785 L'); inWhy('4.546 ÷ 3.785 ≈ **1.20**');
  });

  it('표준 상태: 9.44 × 273.15/288.71 = 8.93 SLM(약 5 % 적다) · 20 °C/0 °C 1.073 · 60 °F/0 °C 1.057', () => {
    const scfh = 20 * FT ** 3 * 1000 / 60;
    const tF = F2C(60) + T0;
    expect(fx(scfh * T0 / tF, 2)).toBe('8.93');
    expect(Math.round((1 - T0 / tF) * 100)).toBe(5);
    expect(fx((T0 + 20) / T0, 3)).toBe('1.073');
    expect(fx(tF / T0, 3)).toBe('1.057');
    has('9.44 × 273.15 / 288.71 = **8.93 SLM**'); has('**약 5 % 적은**');
    inWhy('**1.073배**'); inWhy('**1.057배**');
    ans('MA02-q8', '8.93');
  });
});
