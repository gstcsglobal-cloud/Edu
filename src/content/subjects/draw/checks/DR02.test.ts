// DR02 단면도와 보조 투상 — 숫자 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR02');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR02 에 «${s}» 없음`).toBe(true);
const cosd = (deg: number) => Math.cos((deg * Math.PI) / 180);

describe('DR02 숫자 검산', () => {
  it('풀이 ①·q6: φ60/φ50 관 벽 5 mm (오답 10 · 55 · 25)', () => {
    const ex = text(card(L, '벽 두께'));
    expect(60 - 50).toBe(10); expect((60 - 50) / 2).toBe(5);
    expect(ex).toContain('60 − 50 = 10 mm'); expect(ex).toContain('10 ÷ 2 = 5 mm');
    const q = quiz(L, 'DR02-q6');
    expect(correct(q)).toBe('5 mm');
    expect(q.options.map((o) => o.text)).toEqual([`${60 - 50} mm`, `${(60 + 50) / 2} mm`, `${50 / 2} mm`, `${(60 - 50) / 2} mm`]);
    has('(60 − 50) ÷ 2 = 5 mm');
  });

  it('풀이 ②·q7: 50 mm 경사면(45°) → 35.36 ≈ 35.4 mm, φ10 → 7.07 · 오답 70.7 · 25(cos 60°)', () => {
    expect(cosd(45).toFixed(4)).toBe('0.7071');
    expect((50 * cosd(45)).toFixed(2)).toBe('35.36');
    expect((50 * cosd(45)).toFixed(1)).toBe('35.4');
    expect((10 * cosd(45)).toFixed(2)).toBe('7.07');
    const ex = text(card(L, '얼마나 짧아'));
    for (const s of ['≈ 0.7071', '50 mm × 0.7071 ≈ 35.36 mm', '약 35.4 mm', '10 × 0.7071 ≈ 7.07 mm', '약 10 × 7.1 mm']) expect(ex).toContain(s);
    const q = quiz(L, 'DR02-q7');
    expect(correct(q)).toBe(`약 ${(50 * cosd(45)).toFixed(1)} mm`);
    expect((50 * Math.SQRT2).toFixed(1)).toBe('70.7');
    expect((50 * cosd(60)).toFixed(0)).toBe('25');
    expect(q.options.map((o) => o.text)).toEqual(['약 35.4 mm', '50 mm', '25 mm', '약 70.7 mm']);
    has('cos 45° ≈ 0.707배, 60° 기울면 0.5배');
  });

  it('정답 확인: q4 볼트 · q5 한쪽 단면도 · q3 1점 쇄선', () => {
    expect(correct(quiz(L, 'DR02-q4'))).toBe('볼트');
    expect(correct(quiz(L, 'DR02-q5'))).toBe('한쪽 단면도(반단면도)');
    expect(correct(quiz(L, 'DR02-q3'))).toContain('1점 쇄선');
  });
});
