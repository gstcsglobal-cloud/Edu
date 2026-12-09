import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN13');
const all = allText(l);

describe('MN13 트러블슈팅 방법론 — 숫자 검산', () => {
  it('반분법: 16 → 4번(2⁴), 1,000 → 10번(2¹⁰ = 1,024), 하나씩이면 15 / 999 · log 1,000 ÷ log 2 ≈ 9.97', () => {
    const halv = (n: number) => Math.ceil(Math.log2(n));
    expect(halv(16)).toBe(4); expect(halv(1000)).toBe(10); expect(2 ** 10).toBe(1024);
    expect(16 - 1).toBe(15); expect(1000 - 1).toBe(999);
    expect(fmt(Math.log10(2), 3)).toBe('0.301'); expect(fmt(3 / 0.301, 2)).toBe('9.97');
    const f = text(card(l, 'log₂ N'));
    for (const s of ['**4번**(2⁴ = 16)', '**10번**이면 충분해요(2¹⁰ = 1,024 ≥ 1,000)', '16개 중 **15번**', '1,000개면 999번']) has(f, s);
    has(all, '3 ÷ 0.301 ≈ 9.97');
  });

  it('풀이 ①: 구간 압력 차 0.02 → 0.17 (8.5배), 0.05 → 0.03 두 구간 · 노즐 0.64 → √0.64 = 0.80 · 0.05 × 0.64 = 0.032', () => {
    const n = [0.37, 0.35, 0.30, 0.25]; const m = [0.39, 0.22, 0.19, 0.16];
    const d = (a: number[]) => [a[0] - a[1], a[1] - a[2], a[2] - a[3]].map((x) => fmt(x, 2));
    expect(d(n)).toEqual(['0.02', '0.05', '0.05']);
    expect(d(m)).toEqual(['0.17', '0.03', '0.03']);
    expect(fmt(0.17 / 0.02, 1)).toBe('8.5');
    expect(fmt(0.16 / 0.25, 2)).toBe('0.64'); expect(fmt(Math.sqrt(0.64), 2)).toBe('0.80');
    expect(fmt(0.05 * 0.64, 3)).toBe('0.032');
    const ex = text(card(l, '풀이 ①'));
    for (const s of ['평소 0.37 − 0.35 = 0.02 MPa → 지금 0.39 − 0.22 = **0.17 MPa** (0.17 ÷ 0.02 = **8.5배**)',
      '평소 0.35 − 0.30 = 0.05 → 지금 0.22 − 0.19 = 0.03', '평소 0.30 − 0.25 = 0.05 → 지금 0.19 − 0.16 = 0.03',
      '0.16 ÷ 0.25 = 0.64 → 유량 비 √0.64 = **0.80**']) has(ex, s);
    has(all, '0.05 × 0.64 = 0.032 ≈ 0.03');
  });

  it('풀이 ②: 기대 12 × 4 ÷ 24 = 2.0 · ±√2 ≈ 1.4 · 120 h / 600 h · 0.083 vs 0.0033 건/h → 25배', () => {
    expect(12 * 4 / 24).toBe(2); expect(fmt(Math.sqrt(2), 1)).toBe('1.4');
    expect(30 * 4).toBe(120); expect(30 * 20).toBe(600);
    expect(fmt(10 / 120, 3)).toBe('0.083'); expect(fmt(2 / 600, 4)).toBe('0.0033');
    expect((10 / 120) / (2 / 600)).toBeCloseTo(25, 10); expect(10 / 2).toBe(5);
    const ex = text(card(l, '풀이 ②'));
    for (const s of ['12 × 4 ÷ 24 = **2.0건**', '±√2 ≈ ±1.4건', '30 × 4 = 120 h, 그 밖 = 30 × 20 = 600 h',
      '10 ÷ 120 = **0.083 건/h** · 밖: 2 ÷ 600 = **0.0033 건/h**', '(10 ÷ 120) ÷ (2 ÷ 600) = **25배**', '10 대 2 = 5배']) has(ex, s);
  });

  it('풀이 ③: 30 ÷ 12 = 2.5일 · e^(−1.2) = 0.30 · 2.5 × ln 20 = 7.5일 · e^(−3) = 0.050 · ln 100 ≈ 4.6', () => {
    expect(30 / 12).toBe(2.5);
    expect(fmt(Math.exp(-3 / 2.5), 2)).toBe('0.30');
    expect(fmt(Math.log(20), 1)).toBe('3.0'); expect(fmt(2.5 * Math.log(20), 1)).toBe('7.5');
    expect(fmt(Math.exp(-3), 3)).toBe('0.050'); expect(fmt(Math.log(100), 1)).toBe('4.6');
    const ex = text(card(l, '풀이 ③'));
    for (const s of ['30일 ÷ 12건 = **2.5일**', 'e^(−3 ÷ 2.5) = e^(−1.2) = **0.30**', 't = 2.5 × ln 20 = 2.5 × 3.0 = **7.5일**', 'e^(−7.5 ÷ 2.5) = e^(−3) = 0.050']) has(ex, s);
    has(all, 'ln 100 ≈ 4.6');
  });

  it('q3: 32 → 5번 · 오답 16 / 31 / 32', () => {
    expect(Math.log2(32)).toBe(5); expect(32 / 2).toBe(16); expect(32 - 1).toBe(31);
    expect(correct(quiz(l, 'MN13-q3'))).toBe('5번');
  });

  it('q5: 안 6 ÷ 60 = 0.1, 밖 3 ÷ 420 = 0.0071 → 14배 · 오답 2 / 5.3 (전체 9 ÷ 480 = 0.019) / 0.07', () => {
    const inR = 6 / (20 * 3); const outR = 3 / (20 * 21); const all9 = 9 / (20 * 24);
    expect(inR).toBeCloseTo(0.1, 12); expect(fmt(outR, 4)).toBe('0.0071');
    expect(fmt(inR / outR, 1)).toBe('14.0'); expect(6 / 3).toBe(2);
    expect(fmt(all9, 3)).toBe('0.019'); expect(fmt(inR / all9, 1)).toBe('5.3'); expect(fmt(outR / inR, 2)).toBe('0.07');
    expect(correct(quiz(l, 'MN13-q5'))).toBe('14배');
    const ws = quiz(l, 'MN13-q5').options.map((o) => o.why).join('\n');
    for (const s of ['6 ÷ (20 × 3) = 0.1 건/h', '3 ÷ (20 × 21) = 0.0071 건/h', '9 ÷ 480 = 0.019 건/h']) has(ws, s);
  });

  it('q6: 2 × ln 20 ≈ 6일 · 오답 e^(−1) ≈ 37 %, e^(−2) ≈ 14 %, 2 × 20 = 40', () => {
    expect(fmt(2 * Math.log(20), 1)).toBe('6.0');
    expect(fmt(Math.exp(-1) * 100, 0)).toBe('37'); expect(fmt(Math.exp(-2) * 100, 0)).toBe('14');
    expect(2 * (1 / 0.05)).toBe(40);
    expect(correct(quiz(l, 'MN13-q6'))).toBe('6일');
  });

  it('왜?: 12개 이상 · 문항 8개 · 가상 사례 표시', () => {
    let n = 0; const walk = (w: { more?: unknown[] }) => { n++; ((w.more ?? []) as { more?: unknown[] }[]).forEach(walk); };
    for (const c of l.cards) (c.whys ?? []).forEach(walk);
    expect(n).toBeGreaterThanOrEqual(12);
    expect(l.quiz.length).toBe(8);
    has(all, '가상');
  });
});
