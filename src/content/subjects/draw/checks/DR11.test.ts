// DR11 단선 결선도 — √3 관계와 3상 전류 I = S ÷ (√3 × V) 를 다시 계산해 JSON 의 계산 줄·정답과 대조
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR11');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR11 에 «${s}» 없음`).toBe(true);
const R3 = 1.732; // 본문이 쓰는 √3 어림
const kr = (v: number, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const i3 = (va: number, v: number) => va / (R3 * v);

describe('DR11 선간 전압 = √3 × 상전압', () => {
  it('220 V × √3 = 381 V ≈ 380 V, 2 × 220 × sin 60° 와 같다', () => {
    expect(Math.round(220 * Math.sqrt(3))).toBe(381);
    expect(2 * 220 * Math.sin(Math.PI / 3)).toBeCloseTo(220 * Math.sqrt(3), 9);
    has('220 V × √3 = 381 V ≈ 380 V');
  });
  it('q5: 230 V → 약 398 V (오답 460 · 133 · 690)', () => {
    expect(Math.round(230 * R3)).toBe(398);
    expect(correct(quiz(L, 'DR11-q5'))).toBe(`약 ${Math.round(230 * R3)} V ≈ 400 V`);
    expect([230 * 2, Math.round(230 / Math.sqrt(3)), 230 * 3]).toEqual([460, 133, 690]);
  });
});

describe('DR11 3상 전류', () => {
  it('풀이 ①: 1,000 kVA — 2차 380 V ≈ 1,519 A, 1차 22.9 kV ≈ 25.2 A, 비 60.3', () => {
    const d2 = R3 * 380, d1 = R3 * 22900;
    const i2 = 1e6 / d2, i1 = 1e6 / d1;
    expect([d2.toFixed(1), kr(d1), kr(i2), i1.toFixed(1)]).toEqual(['658.2', '39,663', '1,519', '25.2']);
    expect((22900 / 380).toFixed(1)).toBe('60.3');
    expect((Math.round(i2) / Number(i1.toFixed(1))).toFixed(1)).toBe('60.3');
    // 정확한 √3 으로도 같은 반올림
    expect([Math.round(1e6 / (Math.sqrt(3) * 380)), (1e6 / (Math.sqrt(3) * 22900)).toFixed(1)]).toEqual([1519, '25.2']);
    const c = text(card(L, '풀이 ①'));
    for (const s of ['1.732 × 380 V = 658.2 V', '1,000,000 VA ÷ 658.2 V ≈ 1,519 A', '1.732 × 22,900 V = 39,663 V', '1,000,000 VA ÷ 39,663 V ≈ 25.2 A', '22,900 ÷ 380 ≈ 60.3', '1,519 ÷ 25.2 ≈ 60.3']) expect(c).toContain(s);
  });
  it('풀이 ②: 40 kVA·380 V ≈ 60.8 A, 75 AT 여유 1.23 배', () => {
    const i = i3(40000, 380);
    expect([i.toFixed(1), (75 / i).toFixed(2)]).toEqual(['60.8', '1.23']);
    expect(75).toBeGreaterThan(i);
    const c = text(card(L, '풀이 ②'));
    for (const s of ['40,000 VA ÷ (1.732 × 380 V) = 40,000 ÷ 658.2 ≈ 60.8 A', '75 ÷ 60.8 ≈ 1.23 배']) expect(c).toContain(s);
  });
  it('q6: 30 kVA·400 V ≈ 43.3 A (오답 75 · 130 · 25)', () => {
    expect((R3 * 400).toFixed(1)).toBe('692.8');
    expect(correct(quiz(L, 'DR11-q6'))).toBe(`약 ${i3(30000, 400).toFixed(1)} A`);
    expect([30000 / 400, Math.round((30000 * R3) / 400), 30000 / 1200]).toEqual([75, 130, 25]);
    has('30,000 ÷ (1.732 × 400) = 30,000 ÷ 692.8 ≈ 43.3 A');
  });
  it('q3: 100AF/75AT → 끊는 기준 75 A', () => {
    expect(correct(quiz(L, 'DR11-q3'))).toBe('75 A');
  });
});
