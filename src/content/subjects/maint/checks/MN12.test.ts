import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN12');
const all = allText(l);

describe('MN12 데이터 기반 보전 — 숫자 검산', () => {
  it('대당: A 60 ÷ 40 = 1.5, B 20 ÷ 10 = 2.0 · MTBF 5,840 / 4,380 h · 8,760 ÷ 1.5', () => {
    expect(60 / 40).toBe(1.5); expect(20 / 10).toBe(2);
    expect(40 * 8760 / 60).toBe(5840); expect(10 * 8760 / 20).toBe(4380); expect(8760 / 1.5).toBe(5840);
    const f = text(card(l, '대당·기간당'));
    for (const s of ['60 ÷ (40 × 1) = **1.5 건/대·년**', '20 ÷ (10 × 1) = **2.0 건/대·년**', '40 × 8,760 ÷ 60 = **5,840 h**', '10 × 8,760 ÷ 20 = **4,380 h**']) has(f, s);
    has(all, '8,760 ÷ 1.5 = 5,840 h');
  });

  it('풀이 ①: 건수 누적 35.0 / 60.0 / 75.0 / 85.0 / 93.3 · 정지 시간 277 h, 펌프 52.0 %', () => {
    const n = [42, 30, 18, 12, 10, 8]; const h = [1, 0.5, 8, 4, 2, 1];
    const tot = n.reduce((a, b) => a + b); expect(tot).toBe(120);
    let acc = 0; expect(n.map((x) => { acc += x; return fmt(acc / tot * 100, 1); })).toEqual(['35.0', '60.0', '75.0', '85.0', '93.3', '100.0']);
    const dt = n.map((x, i) => x * h[i]); expect(dt).toEqual([42, 15, 144, 48, 20, 8]);
    const dtot = dt.reduce((a, b) => a + b); expect(dtot).toBe(277);
    expect(Math.max(...dt)).toBe(144); expect(fmt(144 / 277 * 100, 1)).toBe('52.0');
    const ex = text(card(l, '풀이 ①'));
    for (const s of ['42 ÷ 120 = **35.0 %** · 72 → **60.0 %** · 90 → 75.0 % · 102 → 85.0 % · 112 → 93.3 %', '18 × 8 = **144 h**', '42 + 15 + 144 + 48 + 20 + 8 = **277 h**', '144 ÷ 277 = **52.0 %**']) has(ex, s);
  });

  it('풀이 ②: 35 대·년 · 2.0 vs 1.75 (12.5 %) · MTBF 4,380 h · PM 준수율 85.0 %', () => {
    expect(30 * 1 + 10 * 0.5).toBe(35); expect(70 / 35).toBe(2); expect(70 / 40).toBe(1.75);
    expect((2.0 - 1.75) / 2.0 * 100).toBe(12.5); expect(35 * 8760 / 70).toBe(4380);
    expect(fmt(119 / 140 * 100, 1)).toBe('85.0');
    const ex = text(card(l, '풀이 ②'));
    for (const s of ['30 + 5 = **35 대·년**', '70 ÷ 35 = **2.0 건/대·년**', '(2.0 − 1.75) ÷ 2.0 = **12.5 %**', '35 × 8,760 ÷ 70 = **4,380 h**', '119 ÷ 140 × 100 = **85.0 %**']) has(ex, s);
  });

  it('우연 흔들림: ±√60 = 7.7 (0.19) · ±√20 = 4.5 (0.45) · 차이 흔들림 0.49 → 약 1배 · 1/√n', () => {
    expect(fmt(Math.sqrt(60), 1)).toBe('7.7'); expect(fmt(Math.sqrt(60) / 40, 2)).toBe('0.19');
    expect(fmt(Math.sqrt(20), 1)).toBe('4.5'); expect(fmt(Math.sqrt(20) / 10, 2)).toBe('0.45');
    const s = Math.sqrt(0.19 ** 2 + 0.45 ** 2); expect(fmt(s, 2)).toBe('0.49');
    expect(fmt(Math.sqrt((Math.sqrt(60) / 40) ** 2 + (Math.sqrt(20) / 10) ** 2), 2)).toBe('0.49');
    expect(Math.round(0.5 / s)).toBe(1);
    expect(1 / Math.sqrt(100)).toBe(0.1); expect(1 / Math.sqrt(25)).toBe(0.2);
    for (const t of ['±√60 = ±7.7건 → 대당 1.5 ± 0.19', '±√20 = ±4.5건 → 대당 2.0 ± 0.45', '√(0.19² + 0.45²) ≈ 0.49']) has(all, t);
  });

  it('q2: X 50 ÷ 25 = 2.0, Y 20 ÷ 8 = 2.5 · 오답 0.5 / 0.4', () => {
    expect(50 / 25).toBe(2); expect(20 / 8).toBe(2.5); expect(25 / 50).toBe(0.5); expect(8 / 20).toBe(0.4);
    expect(correct(quiz(l, 'MN12-q2'))).toContain('Y 2.5');
  });

  it('q4: 68 ÷ 80 = 85 % · 오답 95 / 5 / 89.5', () => {
    expect(68 / 80 * 100).toBe(85); expect((68 + 8) / 80 * 100).toBe(95); expect(4 / 80 * 100).toBe(5);
    expect(fmt(68 / 76 * 100, 1)).toBe('89.5');
    expect(correct(quiz(l, 'MN12-q4'))).toBe('85 %');
  });

  it('q5: 대·년 22 → 1.5 · 오답 1.375 / 1.65 / 0.67', () => {
    expect(20 + 4 * 0.5).toBe(22); expect(33 / 22).toBe(1.5);
    expect(33 / 24).toBe(1.375); expect(33 / 20).toBe(1.65); expect(fmt(22 / 33, 2)).toBe('0.67');
    expect(correct(quiz(l, 'MN12-q5'))).toBe('1.5 건/대·년');
  });
});
