// DR05 기하 공차 — 좌표 공차 ↔ 위치도, 평면도 간이 판정, 보너스 공차 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR05');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR05 에 «${s}» 없음`).toBe(true);

describe('DR05 숫자 검산', () => {
  it('ISO 1101 특성 기호 14가지 = 4 + 3 + 3 + 2 + 2', () => {
    expect(4 + 3 + 3 + 2 + 2).toBe(14);
    has('4 + 3 + 3 + 2 + 2 = 14 가지(ISO 1101)');
  });

  it('데이텀 순서: 100 × tan 0.01° ≈ 0.017 mm', () => {
    expect((100 * Math.tan((0.01 * Math.PI) / 180)).toFixed(3)).toBe('0.017');
    has('100 × tan 0.01° ≈ 0.017 mm');
  });

  it('풀이 ①·q4: ±0.05 네모 → 모서리 0.0707 · φ0.141 · 넓이 π/2 ≈ 1.57', () => {
    const r = Math.hypot(0.05, 0.05);
    expect(r.toFixed(4)).toBe('0.0707');
    expect((2 * r).toFixed(3)).toBe('0.141');
    const sq = 0.1 * 0.1, ci = Math.PI * 0.0707 ** 2;
    expect(sq.toFixed(4)).toBe('0.0100'); expect(ci.toFixed(4)).toBe('0.0157');
    expect((ci / sq).toFixed(2)).toBe('1.57'); expect((Math.PI / 2).toFixed(2)).toBe('1.57');
    expect(Math.round((Math.PI / 2 - 1) * 100)).toBe(57);
    const ex = text(card(L, '풀이 ①'));
    for (const s of ['0.05 × 2 = 0.1 mm', '√(0.05² + 0.05²) = √0.005 ≈ 0.0707 mm', '2 × 0.0707 ≈ 0.141 mm', '0.1 × 0.1 = 0.0100 mm²', 'π × 0.0707² ≈ 0.0157 mm²', '0.0157 ÷ 0.0100 ≈ 1.57 (= π/2)', '약 57 % 넓다']) expect(ex).toContain(s);
    const q = quiz(L, 'DR05-q4');
    expect(correct(q)).toBe(`약 ${r.toFixed(3)} mm`);
    expect(q.options.map((o) => o.text)).toEqual(['0.05 mm', '약 0.071 mm', `${(0.05 + 0.05).toFixed(2)} mm`, `${(2 * r).toFixed(3)} mm`]);
  });

  it('풀이 ②·q6: 평면도 간이값 = 최고 − 최저 = 0.04 (오답 0.03 · 0.02 · 0.05)', () => {
    const rd = [0.0, 0.02, -0.01, 0.03, 0.01, 0.0];
    const fl = Math.max(...rd) - Math.min(...rd);
    expect(fl.toFixed(2)).toBe('0.04'); expect(fl).toBeLessThanOrEqual(0.05);
    expect(text(card(L, '풀이 ②'))).toContain('0.03 − (−0.01) = 0.04 mm');
    const q = quiz(L, 'DR05-q6');
    expect(correct(q)).toBe(`${fl.toFixed(2)} mm`);
    expect(q.options.map((o) => o.text)).toEqual([`${Math.max(...rd).toFixed(2)} mm`, `${(0.03 - 0.01).toFixed(2)} mm`, '0.05 mm', '0.04 mm']);
  });

  it('보너스 공차: 10.08 → φ0.28, 가상 조건 9.8 · q7: 10.06 → φ0.26 (오답 0.20 · 0.14 · 0.30)', () => {
    const MMC = 10.0, tol = 0.2;
    expect((10.08 - MMC).toFixed(2)).toBe('0.08');
    expect((tol + (10.08 - MMC)).toFixed(2)).toBe('0.28');
    expect((MMC - tol).toFixed(1)).toBe('9.8');
    for (const s of ['10.08 − 10.00 = 0.08', '0.2 + 0.08 = 0.28 → φ0.28', '10.0 − 0.2 = 9.8']) has(s);
    const q = quiz(L, 'DR05-q7');
    const b = 10.06 - MMC;
    expect(correct(q)).toBe(`φ${(tol + b).toFixed(2)}`);
    expect(q.options.map((o) => o.text)).toEqual([`φ${tol.toFixed(2)}`, 'φ0.26', `φ${(tol - b).toFixed(2)}`, `φ${(tol + 0.1).toFixed(2)}`]);
    has('10.06 − 10.00 = 0.06, 0.2 + 0.06 = 0.26');
  });
});
