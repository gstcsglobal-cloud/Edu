import { describe, it, expect } from 'vitest';
import { all, has, f, fc, right, opt } from './_el';

const { lesson, txt } = all('EL15');
const Ns = (fr: number, p: number) => (120 * fr) / p;

describe('EL15 유도 전동기 — 숫자 검산', () => {
  it('동기 속도 3,600 · 1,800 · 1,200 / 50 Hz 3,000 · 1,500 · 1,000 (q1 오답 900 / 1,500 / 3,600)', () => {
    expect(Ns(60, 2)).toBe(3600); expect(Ns(60, 4)).toBe(1800); expect(Ns(60, 6)).toBe(1200);
    expect(Ns(50, 2)).toBe(3000); expect(Ns(50, 4)).toBe(1500); expect(Ns(50, 6)).toBe(1000);
    has(txt, '2극: 120 × 60 ÷ 2 = **3,600 rpm** / 50 Hz 3,000 rpm');
    has(txt, '4극: 120 × 60 ÷ 4 = **1,800 rpm** / 120 × 50 ÷ 4 = **1,500 rpm**');
    has(txt, '6극: 120 × 60 ÷ 6 = **1,200 rpm** / 50 Hz 1,000 rpm');
    right(lesson, 'EL15-q1', '1,800 rpm');
    expect((60 * 60) / 4).toBe(900); opt(lesson, 'EL15-q1', '900 rpm'); opt(lesson, 'EL15-q1', '1,500 rpm'); opt(lesson, 'EL15-q1', '3,600 rpm');
    expect(f((60 * 1000) / (2 * Math.PI), 0)).toBe('9549');
  });

  it('슬립 1,740 → 3.33 % · f₂ 2.0 Hz (q4 오답 3.45 / 96.7 / 0.033)', () => {
    const s = (1800 - 1740) / 1800;
    expect(f(s, 4)).toBe('0.0333'); expect(f(s * 100, 2)).toBe('3.33');
    has(txt, 's = (1,800 − 1,740) ÷ 1,800 = 60 ÷ 1,800 ≈ **0.0333 = 3.33 %**');
    expect(f(s * 60, 1)).toBe('2.0'); has(txt, 'f₂ = s × f = 0.0333 × 60 ≈ 2.0 Hz');
    expect(120 * 60 / 1800).toBe(4); has(txt, 'P = 120 × 60 ÷ 1,800 = 4극');
    right(lesson, 'EL15-q4', '3.33 %');
    expect(f(60 / 1740 * 100, 2)).toBe('3.45'); opt(lesson, 'EL15-q4', '3.45 %');
    expect(f(1740 / 1800 * 100, 1)).toBe('96.7'); opt(lesson, 'EL15-q4', '96.7 %'); opt(lesson, 'EL15-q4', '0.033 %');
  });

  it('토크 41.2 N·m · ω 182.2 · 오답 4.31 / 39.8 / 0.686 (q5)', () => {
    const w = (2 * Math.PI * 1740) / 60;
    expect(f(w, 1)).toBe('182.2'); expect(f(7500 / w, 1)).toBe('41.2'); expect(f((9550 * 7.5) / 1740, 1)).toBe('41.2');
    has(txt, 'ω = 2π × 1,740 ÷ 60 ≈ 182.2 rad/s → T = 7,500 ÷ 182.2 ≈ 41.2 N·m (9,550 × 7.5 ÷ 1,740 ≈ 41.2 N·m)');
    expect(f(7500 / 1740, 2)).toBe('4.31'); expect(f((2 * Math.PI * 1800) / 60, 1)).toBe('188.5');
    expect(f(7500 / ((2 * Math.PI * 1800) / 60), 1)).toBe('39.8');
    has(txt, '7,500 ÷ 1,740 ≈ 4.31, 동기 속도로 계산하면 7,500 ÷ 188.5 ≈ 39.8 N·m');
    expect(f(7500 / (2 * Math.PI * 1740), 3)).toBe('0.686');
    right(lesson, 'EL15-q5', '41.2 N·m'); opt(lesson, 'EL15-q5', '4.31 N·m'); opt(lesson, 'EL15-q5', '39.8 N·m'); opt(lesson, 'EL15-q5', '0.686 N·m');
  });

  it('입력 8.333 kW · 14.9 A · 오답 13.4 / 25.8 / 12.7 (q7)', () => {
    const Pin = 7500 / 0.9;
    expect(f(Pin / 1000, 3)).toBe('8.333'); expect(f(1.732 * 380 * 0.85, 1)).toBe('559.4');
    expect(f(Pin / (Math.sqrt(3) * 380 * 0.85), 1)).toBe('14.9');
    has(txt, 'I = 8,333 ÷ (1.732 × 380 × 0.85) ≈ 8,333 ÷ 559.4 ≈ 14.9 A');
    expect(f(7500 / (Math.sqrt(3) * 380 * 0.85), 1)).toBe('13.4');
    expect(f(Pin / (380 * 0.85), 1)).toBe('25.8'); expect(f(Pin / (Math.sqrt(3) * 380), 1)).toBe('12.7');
    has(txt, '7,500 ÷ 559.4 ≈ 13.4 A'); has(txt, '8,333 ÷ (380 × 0.85) ≈ 25.8 A'); has(txt, '8,333 ÷ (1.732 × 380) ≈ 12.7 A');
    right(lesson, 'EL15-q7', '14.9 A'); opt(lesson, 'EL15-q7', '13.4 A'); opt(lesson, 'EL15-q7', '25.8 A'); opt(lesson, 'EL15-q7', '12.7 A');
    has(txt, '7.5 ÷ 0.90 ≈ 8.33 kW');
  });

  it('토크 ∝ V²: 0.81 (q6 오답 0.9 / 0.729 / 1.11) · V/f 8.0 · 7.67', () => {
    expect(f(0.9 ** 2, 2)).toBe('0.81'); has(txt, '0.9² = **0.81배**');
    expect(f(0.9 ** 3, 3)).toBe('0.729'); expect(f(1 / 0.9, 2)).toBe('1.11');
    right(lesson, 'EL15-q6', '0.81배'); opt(lesson, 'EL15-q6', '0.729배'); opt(lesson, 'EL15-q6', '1.11배');
    expect(400 / 50).toBe(8); expect(f(460 / 60, 2)).toBe('7.67'); has(txt, 'V/f가 8.0과 약 7.67로 비슷해요');
  });

  it('손실 분리 300 W · 8,700 W · 효율 90 → 92 % 1,449 kWh/년', () => {
    expect(f(9000 * 0.0333, 1)).toBe('299.7'); expect(f(9000 * (60 / 1800), 1)).toBe('300.0');
    has(txt, '회전자 동손 = 9,000 × 0.0333 ≈ **300 W**, 기계적 동력 ≈ 9,000 − 300 = **8,700 W**');
    has(txt, '(9 kW·3.33 % → 약 300 W)');
    const d = 7.5 / 0.9 - 7.5 / 0.92;
    expect(f(d, 3)).toBe('0.181'); expect(fc(d * 8000)).toBe('1,449');
    has(txt, '7.5 ÷ 0.90 − 7.5 ÷ 0.92 ≈ 0.181 kW 절감 → **약 1,449 kWh/년**');
    right(lesson, 'EL15-q2', '속도 차이'); right(lesson, 'EL15-q3', '불평형'); right(lesson, 'EL15-q8', '실제 부하율');
  });
});
