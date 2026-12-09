import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN14');
const all = allText(l);

describe('MN14 보전 보고와 기술 전수 — 숫자 검산', () => {
  it('회수 기간 식 카드: 42 − 12 = 30 · 30 × 30 = 900 · 1,800 ÷ 900 = 2.0년', () => {
    expect(42 - 12).toBe(30); expect(30 * 30).toBe(900); expect(1800 / 900).toBe(2);
    const f = text(card(l, '회수 기간'));
    for (const s of ['42 − 12 = 30건', '30 × 30 = **900만원/년**', '1,800 ÷ 900 = **2.0년**']) has(f, s);
  });

  it('현장 제안서: 42 × 30 = 1,260만원/년 · 시범 7 → 2건', () => {
    expect(42 * 30).toBe(1260);
    const f = text(card(l, '개선 제안서 한 장'));
    for (const s of ['건당 30만원 → 1,260만원/년', '7 → 2건 → 전체 42 → 12건', '투자 1,800만원, 회수 2.0년']) has(f, s);
  });

  it('풀이 ①: 42 × 2 ÷ 7 = 12 · 900 / 2.0년 · 효과 절반 15건 → 450 → 4.0년 · ±√2 ≈ 1.4', () => {
    expect(42 * 2 / 7).toBe(12);
    expect(30 / 2).toBe(15); expect(15 * 30).toBe(450); expect(1800 / 450).toBe(4);
    expect(fmt(Math.sqrt(2), 1)).toBe('1.4');
    const ex = text(card(l, '풀이 ①'));
    for (const s of ['42 × 2 ÷ 7 = **12건/년**', '절감 30 × 30 = **900만원/년** → 회수 1,800 ÷ 900 = **2.0년**',
      '30 ÷ 2 = 15건 → 절감 15 × 30 = **450만원/년** → 회수 1,800 ÷ 450 = **4.0년**', '±√2 ≈ ±1.4건']) has(ex, s);
  });

  it('풀이 ②: 30 ÷ 12 = 2.5일 · e^(−14 ÷ 2.5) = e^(−5.6) = 0.0037 ≈ 0.4 % · 판정 기간 2.5 × ln 20 = 7.5일 < 14일 · 시간당 25배', () => {
    expect(30 / 12).toBe(2.5); expect(14 / 2.5).toBeCloseTo(5.6, 12);
    expect(fmt(Math.exp(-5.6), 4)).toBe('0.0037'); expect(fmt(Math.exp(-5.6) * 100, 1)).toBe('0.4');
    expect(fmt(2.5 * Math.log(20), 1)).toBe('7.5'); expect(7.5).toBeLessThan(14);
    expect((10 / 120) / (2 / 600)).toBeCloseTo(25, 10);
    const ex = text(card(l, '풀이 ②'));
    for (const s of ['평균 간격 = 30 ÷ 12 = 2.5일', 'e^(−14 ÷ 2.5) = e^(−5.6) = **0.0037** → 약 **0.4 %**', '판정 기간 7.5일', '시간당 25배']) has(ex, s);
  });

  it('q4: (50 − 20) × 40 = 1,200 → 2,400 ÷ 1,200 = 2.0 · 오답 1.2 / 3.0 / 0.5', () => {
    expect((50 - 20) * 40).toBe(1200); expect(2400 / 1200).toBe(2);
    expect(2400 / (50 * 40)).toBe(1.2); expect(2400 / (20 * 40)).toBe(3); expect(1200 / 2400).toBe(0.5);
    expect(correct(quiz(l, 'MN14-q4'))).toBe('2.0년');
  });

  it('q6: 효과 절반 15건 × 40 = 600 → 4.0년 · 오답 1.0 / 2.0 / 2,400 ÷ (35 × 40) ≈ 1.7', () => {
    expect(30 / 2 * 40).toBe(600); expect(2400 / 600).toBe(4);
    expect(50 - 15).toBe(35); expect(fmt(2400 / (35 * 40), 1)).toBe('1.7'); expect(2.0 / 2).toBe(1);
    expect(correct(quiz(l, 'MN14-q6'))).toBe('4.0년');
    const ws = quiz(l, 'MN14-q6').options.map((o) => o.why).join('\n');
    for (const s of ['30 ÷ 2 = 15건, 절감 15 × 40 = 600만원/년, 2,400 ÷ 600 = 4.0년', '2,400 ÷ (35 × 40) ≈ 1.7']) has(ws, s);
  });

  it('요약 숫자가 본문과 같다 · 왜? 12개 이상 · 가상 표시', () => {
    for (const s of ['30 × 30 = 900만원/년', '1,800 ÷ 900 = 2.0년', '4.0년']) has(text(card(l, '정리')), s);
    let n = 0; const walk = (w: { more?: unknown[] }) => { n++; ((w.more ?? []) as { more?: unknown[] }[]).forEach(walk); };
    for (const c of l.cards) (c.whys ?? []).forEach(walk);
    expect(n).toBeGreaterThanOrEqual(12);
    has(all, '가상');
  });
});
