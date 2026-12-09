import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { whyText, has, f } from './_inst';

const l = load('IN09');
const why = whyText(l);
const opt = (id: string, i: number) => quiz(l, id).options[i].text;
const G = 9.80665;            // 표준 중력 가속도(정의값)
const R = 8.314462618;        // CODATA/SI 2019
const h = (dp: number, rho: number) => dp / (rho * G);
const cSound = (tC: number) => Math.sqrt((1.4 * R * (tC + 273.15)) / 0.02896); // 건조 공기 이상 기체

describe('IN09 수위 측정 — 숫자 검산', () => {
  it('h = ΔP/(ρg): 14.7 kPa 물 → 1.50 m · 물 1 m ≈ 9.81 kPa', () => {
    expect(f(h(14700, 1000), 2)).toBe('1.50');
    expect(f(1000 * G * 1 / 1000, 2)).toBe('9.81');
    const c = text(card(l, '물기둥 높이'));
    has(c, 'h = 14,700 ÷ (1,000 × 9.80665) ≈ **1.50 m**'); has(c, '**물 1 m ≈ 9.81 kPa**');
  });

  it('q2: 11.0 kPa, 1,100 → 1.02 m · 오답 1.12(물 밀도)·10.0(g 빠짐)', () => {
    expect(f(h(11000, 1100), 2)).toBe('1.02');
    expect(f(h(11000, 1000), 2)).toBe('1.12');
    expect(f(11000 / 1100, 1)).toBe('10.0');
    expect(correct(quiz(l, 'IN09-q2'))).toBe('약 1.02 m');
    expect([0, 1].map((i) => opt('IN09-q2', i))).toEqual(['약 1.12 m', '약 10.0 m']);
  });

  it('풀이 ①·q5: 1,050 → 지시 1.050 · 0.80 → 0.762 · LL 0.30 → 0.286 (1.4 cm) · 오답 0.84', () => {
    const dp = 1050 * G * 1.0;
    expect(Math.round(dp)).toBe(10297);
    expect(f(dp / (1000 * G), 3)).toBe('1.050');
    expect(f(0.8 * 1000 / 1050, 3)).toBe('0.762');
    expect(f(0.3 * 1000 / 1050, 3)).toBe('0.286');
    expect(f((0.3 - 0.3 * 1000 / 1050) * 100, 1)).toBe('1.4');
    expect(f(0.8 * 1050 / 1000, 2)).toBe('0.84');
    const c = text(card(l, '풀이 ①'));
    for (const s of ['ΔP = 1,050 × 9.80665 × 1.00 = 10,297 Pa', '10,297 ÷ 9,806.65 = 1.050 m', '0.80 × 1,000 ÷ 1,050 = 0.762 m', '0.30 × 1,000 ÷ 1,050 = 0.286 m', '약 1.4 cm']) has(c, s);
    expect(correct(quiz(l, 'IN09-q5'))).toBe('약 0.76 m');
    expect(opt('IN09-q5', 0)).toBe('약 0.84 m');
    has(text(card(l, '정리')), '지시 0.80 → 실제 0.762 m');
  });

  it('낮은 쪽 관 응축 0.40 m ≈ 3.92 kPa', () => {
    expect(f(1000 * G * 0.4 / 1000, 2)).toBe('3.92');
    has(text(card(l, '닫힌 탱크')), '물이 0.40 m 차면, 그 물기둥(≈ 3.92 kPa)');
  });

  it('풀이 ②: 소리 20 °C 343.3 · 40 °C 354.8 m/s, 6.00 ms → 0.970 vs 0.936 m, 약 3.4 cm', () => {
    expect(f(cSound(20), 1)).toBe('343.3');
    expect(f(cSound(40), 1)).toBe('354.8');
    expect(Math.round(cSound(0))).toBe(331);
    const d20 = 343.3 * 0.006 / 2, d40 = 354.8 * 0.006 / 2;
    expect(f(d20, 3)).toBe('1.030'); expect(f(d40, 3)).toBe('1.064');
    expect(f(2 - d20, 3)).toBe('0.970'); expect(f(2 - d40, 3)).toBe('0.936');
    expect(f((0.970 - 0.936) * 100, 1)).toBe('3.4'); expect((d40 - d20) * 100).toBeCloseTo(3.45, 2);
    const c = text(card(l, '풀이 ②'));
    for (const s of ['343.3 × 0.00600 ÷ 2 = 1.030 m', '2.00 − 1.030 = 0.970 m', '354.8 × 0.00600 ÷ 2 = 1.064 m', '2.00 − 1.064 = 0.936 m', '≈ 3.4 cm']) has(c, s);
  });

  it('두 탭 밀도: 5.15 kPa / 0.50 m → 1,050 · q7 오답 525(1.0 m)·2,100(0.25 m)', () => {
    expect(Math.round(5150 / (G * 0.5))).toBe(1050);
    expect(Math.round(5150 / (G * 1.0))).toBe(525);
    expect(Math.round(5150 / (G * 0.25) / 100) * 100).toBe(2100);
    has(text(card(l, '이중화·투표')), 'ρ = 5,150 ÷ (9.80665 × 0.50) ≈ **1,050 kg/m³**');
    expect(correct(quiz(l, 'IN09-q7'))).toBe('약 1,050 kg/m³');
    expect([0, 1].map((i) => opt('IN09-q7', i))).toEqual(['약 525 kg/m³', '약 2,100 kg/m³']);
  });

  it('물 밀도 998 → 0.2 % (IN04 와 같은 글자)', () => {
    expect(f((1 - 998 / 1000) * 100, 1)).toBe('0.2');
    has(text(card(l, '함정 ①')), '약 998 kg/m³, IN04 — 차이 0.2 %');
    expect(why.length).toBeGreaterThan(0);
  });
});
