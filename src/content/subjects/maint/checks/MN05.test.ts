import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN05');
const all = allText(l);
const w = (f: number) => 2 * Math.PI * f;

describe('MN05 진동 진단 — 숫자 검산', () => {
  it('1× = rpm ÷ 60: 1,800 → 30 Hz, 날개 6장 → 180 Hz, q1 3,600 → 60 Hz(오답 30·120·3,600)', () => {
    expect(1800 / 60).toBe(30); expect(6 * 30).toBe(180);
    has(all, '1,800 ÷ 60 = **30바퀴**'); has(all, '6 × 30 = **180 Hz**');
    const q = quiz(l, 'MN05-q1');
    expect(correct(q)).toBe('60 Hz'); expect(3600 / 60).toBe(60); expect(2 * 60).toBe(120);
  });

  it('불평형 힘 m·e·ω²: 0.01 kg × 0.2 m × 188.5² ≈ 71 N(약 7 kg), 2배 회전 → 약 284 N', () => {
    const F = 0.01 * 0.2 * w(30) ** 2;
    expect(fmt(w(30), 1)).toBe('188.5');
    expect(Math.round(F)).toBe(71);
    expect(Math.round(F / 9.80665)).toBe(7);
    expect(Math.round(0.01 * 0.2 * w(60) ** 2)).toBe(284);
    has(all, '0.01 × 0.2 × 188.5² ≈ **71 N**'); has(all, '(약 284 N)');
  });

  it('구역 예시 0.71 / 1.8 / 4.5 — 현장 1.2(B) → 3.6(C) 3배, q4 2.5 → C', () => {
    const zone = (v: number) => (v <= 0.71 ? 'A' : v <= 1.8 ? 'B' : v <= 4.5 ? 'C' : 'D');
    expect(zone(1.2)).toBe('B'); expect(zone(3.6)).toBe('C'); expect(zone(2.5)).toBe('C');
    expect(3.6 / 1.2).toBeCloseTo(3, 10);
    has(all, '**0.71 mm/s** · B/C 경계 **1.8 mm/s** · C/D 경계 **4.5 mm/s**');
    expect(correct(quiz(l, 'MN05-q4'))).toBe('구역 C');
  });

  it('풀이 ①: 4.5 mm/s rms @30 Hz → peak 6.364, 변위 33.8 µm pk / 67.5 pk-pk, 가속 0.848 m/s² ≈ 0.086 g; 3,000 Hz → 84.8 m/s² ≈ 8.65 g, 0.34 µm', () => {
    const vpk = 4.5 * Math.SQRT2;
    expect(fmt(vpk, 3)).toBe('6.364');
    const dpk = vpk / w(30); // mm
    expect(fmt(dpk, 5)).toBe('0.03376');
    expect(fmt(dpk * 1000, 1)).toBe('33.8');
    expect(fmt(2 * dpk * 1000, 1)).toBe('67.5');
    const a = w(30) * 4.5; // mm/s²
    expect(Math.round(a)).toBe(848);
    expect(fmt(a / 1000 / 9.80665, 3)).toBe('0.086');
    const a3 = w(3000) * 4.5;
    expect(Math.round(a3)).toBe(84823);
    expect(fmt(a3 / 1000, 1)).toBe('84.8');
    expect(fmt(a3 / 1000 / 9.80665, 2)).toBe('8.65');
    expect(fmt(vpk / w(3000) * 1000, 2)).toBe('0.34');
    const ex = text(card(l, '풀이 ①'));
    for (const s of ['1,800 ÷ 60 = **30 Hz**', '4.5 × √2 ≈ 6.364 mm/s', '6.364 ÷ 188.5 ≈ 0.03376 mm = 33.8 µm', '2 × 33.76 ≈ **67.5 µm**',
      '188.5 × 4.5 ≈ 848 mm/s² = **0.848 m/s²** ≈ 0.086 g', '2π × 3,000 × 4.5 ≈ 84,823 mm/s² = **84.8 m/s²** ≈ 8.65 g', '0.34 µm']) has(ex, s);
  });

  it('q7: 변위 pk-pk 67.5 µm · 오답 23.9(rms) / 33.8(peak) / 47.7(rms×2)', () => {
    const drms = 4.5 / w(30) * 1000;
    expect(fmt(drms, 1)).toBe('23.9');
    expect(fmt(2 * drms, 1)).toBe('47.7');
    const q = quiz(l, 'MN05-q7');
    expect(correct(q)).toBe('약 67.5 µm');
    has(q.options[0].text, '23.9'); has(q.options[1].text, '33.8'); has(q.options[2].text, '47.7');
  });

  it('풀이 ②: n 9, d/D 0.2, 30 Hz → BPFO 108 · BPFI 162 · FTF 12 · BSF 72 (3.6× · 5.4×)', () => {
    const n = 9, r = 8 / 40, fr = 30;
    expect(r).toBe(0.2);
    const bpfo = (n / 2) * fr * (1 - r), bpfi = (n / 2) * fr * (1 + r);
    expect(bpfo).toBeCloseTo(108, 9); expect(bpfi).toBeCloseTo(162, 9);
    expect((fr / 2) * (1 - r)).toBeCloseTo(12, 9);
    expect((1 / (2 * r)) * fr * (1 - r * r)).toBeCloseTo(72, 9);
    expect(bpfo / fr).toBeCloseTo(3.6, 9); expect(bpfi / fr).toBeCloseTo(5.4, 9);
    expect(0.4 * 9 * 30).toBeCloseTo(108, 9);
    const ex = text(card(l, '풀이 ②'));
    for (const s of ['4.5 × 30 × 0.8 = **108 Hz**', '4.5 × 30 × 1.2 = **162 Hz**', '15 × 0.8 = **12 Hz**', '2.5 × 30 × 0.96 = **72 Hz**', '0.4 × 9 × 30 = 108']) has(ex, s);
  });

  it('q5: 8개, 0.25, 1,500 rpm → BPFO 75 Hz · 오답 100 / 125 / 200', () => {
    const fr = 1500 / 60;
    expect(fr).toBe(25);
    expect(4 * fr * 0.75).toBe(75); expect(4 * fr).toBe(100); expect(4 * fr * 1.25).toBe(125); expect(8 * fr).toBe(200);
    const q = quiz(l, 'MN05-q5');
    expect(correct(q)).toBe('75 Hz');
    has(q.options[0].why, '4 × 25 × 0.75 = 75 Hz');
  });

  it('전기적 진동 60 Hz 전원 → 120 Hz', () => { expect(2 * 60).toBe(120); has(all, '120 Hz'); });
});
