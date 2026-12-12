// FL22 가스 공급 계통과 리크 테스트: 단위 다리(592 sccm), 리크 레이트, 온도 0.3 %, 온도 보정 압력 유지 시험, 분해능 한계, 퍼지 사이클을 다시 계산해 대조.
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('FL22');
const f = (v: number, d: number) => v.toFixed(d);
const opt = (id: string, i: number) => quiz(L, id).options[i];
const whyText = (w: Why): string => [w.q, w.a, ...(w.more ?? []).map(whyText)].join('\n');
const all = L.cards.map((c) => text(c) + '\n' + (c.whys ?? []).map(whyText).join('\n')).join('\n');

const ATM = 101_325;
const SCCM = (1 / ATM) * 1e6 * 60; // 1 Pa·m³/s → sccm (같은 온도 0 °C 기준 표준 부피)
const leak = (V: number, dP: number, dt: number) => (V * dP) / dt;

describe('FL22 숫자 검산', () => {
  it('1 Pa·m³/s = 10 mbar·L/s ≈ 592 sccm, 1 mbar·L/s ≈ 59.2 sccm, 9.87 cm³/s', () => {
    expect(0.01 * 1000).toBe(10);
    expect(f(SCCM, 0)).toBe('592');
    expect(f(SCCM / 10, 1)).toBe('59.2');
    expect(f(1e6 / ATM, 2)).toBe('9.87');
    // 이상 기체로도: n = PV/RT, 표준 몰부피(0 °C·1 atm)로 바꾸면 같은 값
    const R = 8.314462618, T = 273.15;
    expect(f((1 / (R * T)) * (R * T / ATM) * 1e6 * 60, 0)).toBe('592');
    expect(text(card(L, '리크 레이트 — 압력 변화'))).toContain('1 Pa·m³/s = **10 mbar·L/s** ≈ **592 [[sccm]]**');
    expect(all).toContain('1 ÷ 101,325 m³/s = 9.87 cm³/s');
  });

  it('기초 예: 20 L·0.5 kPa·10분 → 0.0167 Pa·m³/s = 0.167 mbar·L/s ≈ 9.9 sccm', () => {
    const q = leak(0.020, 500, 600);
    expect(f(q, 4)).toBe('0.0167');
    expect(f(q * 10, 3)).toBe('0.167');
    expect(f(0.0167 * 592, 1)).toBe('9.9');
    expect(f(q * SCCM, 1)).toBe('9.9');
    const c = text(card(L, '리크 레이트 — 압력 변화'));
    for (const s of ['Q = 0.020 × 500 ÷ 600 = **0.0167 Pa·m³/s**', '**0.167 mbar·L/s** ≈ 0.0167 × 592 = **약 9.9 sccm**']) expect(c).toContain(s);
  });

  it('0.3 % ≈ 0.88 K(293.15 K), 게이지 100 kPa면 1 K → 0.69 kPa', () => {
    expect(f(0.003 * 293.15, 2)).toBe('0.88');
    expect(f(201.3 / 293.15, 2)).toBe('0.69');
    expect(text(card(L, '10분에 0.3 % 떨어졌다'))).toContain('0.003 × 293.15 = **약 0.88 K**');
    expect(all).toContain('201.3 ÷ 293.15 ≈ 0.69 kPa');
  });

  it('풀이 ①: 온도 보정 — 0.82 kPa 온도, 399.62 kPa, 382 Pa, 0.0127 Pa·m³/s ≈ 7.5 sccm, 보정 없으면 0.040·23.7', () => {
    const P1 = 400.0, P2 = 398.8, T1 = 293.15, T2 = 292.55;
    expect(f(P1 - P2, 1)).toBe('1.2');
    expect(f(P1 * (1 - T2 / T1), 2)).toBe('0.82');
    const P2c = (P2 * T1) / T2;
    expect(f(P2c, 2)).toBe('399.62');
    expect(f(P1 - P2c, 2)).toBe('0.38');
    expect(f((P1 - P2c) * 1000, 0)).toBe('382');
    const q = leak(0.020, 382, 600);
    expect(f(q, 4)).toBe('0.0127');
    expect(f(q * 10, 3)).toBe('0.127');
    expect(f(0.0127 * 592, 1)).toBe('7.5');
    expect(f(leak(0.020, 1200, 600), 3)).toBe('0.040');
    expect(f(leak(0.020, 1200, 600) * SCCM, 1)).toBe('23.7');
    expect(leak(0.020, 1200, 600) / q).toBeGreaterThan(3);
    const c = text(card(L, '풀이 ① — 온도를 보정한'));
    for (const s of ['400.0 − 398.8 = 1.2 kPa', '400.0 × (1 − 292.55 ÷ 293.15) = 0.82 kPa', '398.8 × 293.15 ÷ 292.55 = 399.62 kPa', '400.0 − 399.62 = 0.38 kPa = 382 Pa', 'Q = 0.020 m³ × 382 Pa ÷ 600 s = 0.0127 Pa·m³/s = 0.127 mbar·L/s', '0.0127 × 592 ≈ 7.5 sccm', '0.020 × 1,200 ÷ 600 = 0.040 Pa·m³/s(약 23.7 sccm)']) expect(c).toContain(s);
  });

  it('분해능 한계: 0.0033 Pa·m³/s ≈ 2.0 sccm, 0.1 K → 0.14 kPa', () => {
    const q = leak(0.020, 100, 600);
    expect(f(q, 4)).toBe('0.0033');
    expect(f(q * SCCM, 1)).toBe('2.0');
    expect(f((400 * 0.1) / 293.15, 2)).toBe('0.14');
    const c = text(card(L, '판정 기준 세우기'));
    for (const s of ['Q_min = 0.020 × 100 ÷ 600 = **0.0033 Pa·m³/s ≈ 2.0 sccm**', '400 × 0.1 ÷ 293.15 = **0.14 kPa**']) expect(c).toContain(s);
  });

  it('퍼지 사이클: 0.2, 0.2⁵ = 3.2e-4 = 320 ppm, 진공 퍼지 0.01³ = 1 ppm', () => {
    expect(100 / 500).toBe(0.2);
    expect(f(0.2 ** 5 * 1e4, 1)).toBe('3.2');
    expect(Math.round(0.2 ** 5 * 1e6)).toBe(320);
    expect(Math.round(0.01 ** 3 * 1e6)).toBe(1);
    const c = text(card(L, '이중 격리와 퍼지 순서'));
    for (const s of ['100 ÷ 500 = **0.2**', '0.2⁵ = **3.2 × 10⁻⁴**', '약 **320 ppm**', '**10⁻⁶(1 ppm)**']) expect(c).toContain(s);
  });

  it('문항 q3·q5·q7 보기 산술', () => {
    expect(correct(quiz(L, 'FL22-q3'))).toBe(`${0.05 * 10} mbar·L/s`);
    expect(opt('FL22-q3', 0).text).toBe(`${f(0.05 / 10, 3)} mbar·L/s`);
    expect(opt('FL22-q3', 1).text).toBe(`${f(0.05 * 100, 0)} mbar·L/s`);
    expect(opt('FL22-q3', 2).text).toBe(`${f(0.05 * 1000, 0)} mbar·L/s`);
    const q5 = leak(0.050, 600, 600);
    expect(q5).toBeCloseTo(0.05, 12);
    expect(correct(quiz(L, 'FL22-q5'))).toBe(`${f(q5 * 10, 1)} mbar·L/s`);
    expect(f(q5 * SCCM, 1)).toBe('29.6');
    expect(opt('FL22-q5', 3).text).toBe(`${f(leak(0.050, 600, 10) * 10, 0)} mbar·L/s`);
    expect(f(leak(0.050, 600, 10), 0)).toBe('3');
    expect(correct(quiz(L, 'FL22-q7'))).toBe(`${f(0.2 ** 3 * 100, 1)} %`);
    expect(opt('FL22-q7', 1).text).toBe(`${f(0.2 * 3 * 100, 0)} %`);
    expect(opt('FL22-q7', 2).text).toBe(`${f(0.2 * 100, 0)} %`);
    expect(opt('FL22-q7', 3).text).toBe(`${f(0.2 ** 4 * 100, 2)} %`);
  });
});
