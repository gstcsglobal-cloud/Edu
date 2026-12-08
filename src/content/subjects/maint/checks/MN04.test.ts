import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import { allText, fmt, has } from './_mn';

const l = load('MN04');
const all = allText(l);

describe('MN04 FMEA·RCM·FTA — 숫자 검산', () => {
  it('현장 FMEA: 105 · 96 · 168 · 20, 최댓값은 공회전', () => {
    const rows: [string, number, number, number, number][] = [
      ['누설', 7, 5, 3, 105], ['베어링', 6, 4, 4, 96], ['공회전', 8, 3, 7, 168], ['모터', 5, 2, 2, 20],
    ];
    const f = text(card(l, '현장'));
    for (const [, s, o, d, rpn] of rows) {
      expect(s * o * d).toBe(rpn);
      has(f, `S ${s} · O ${o} · D ${d} → **RPN ${rpn}**`);
    }
    expect(Math.max(...rows.map((r) => r[4]))).toBe(168);
  });

  it('풀이 ②·q5: 168 → 48, 감소 71 % · 오답 29 / 5 / 120', () => {
    expect(8 * 3 * 7).toBe(168);
    expect(8 * 3 * 2).toBe(48);
    expect(Math.round((168 - 48) / 168 * 100)).toBe(71);
    expect(Math.round(48 / 168 * 100)).toBe(29);
    const ex = text(card(l, '풀이 ②'));
    for (const s of ['**168**', '**48**', '**71 %**']) has(ex, s);
    const q = quiz(l, 'MN04-q5');
    expect(correct(q)).toBe('약 71 %');
    expect(q.options.map((o) => o.text)).toEqual(['약 29 %', '약 71 %', '5 %', '120 %']);
  });

  it('풀이 ①·q4: AND 0.04, OR 1 − 0.95·0.96·0.99 = 0.09712, 더하기 0.10 · 오답 0.00002 / 0.903', () => {
    const and = 0.2 * 0.2;
    expect(fmt(and, 2)).toBe('0.04');
    expect(fmt(0.95 * 0.96, 3)).toBe('0.912');
    const none = 0.95 * 0.96 * 0.99;
    expect(fmt(none, 5)).toBe('0.90288');
    expect(fmt(1 - none, 5)).toBe('0.09712');
    expect(fmt(0.05 + 0.04 + 0.01, 2)).toBe('0.10');
    const ex = text(card(l, '풀이 ①'));
    for (const s of ['**0.04**', '0.90288', '**0.09712**', '**0.10**']) has(ex, s);
    expect(fmt(0.05 * 0.04 * 0.01, 5)).toBe('0.00002');
    const q = quiz(l, 'MN04-q4');
    expect(correct(q)).toBe('약 0.097');
    has(q.options[3].text, '0.903');
    has(all, '0.100 vs 0.097');
  });

  it('RPN 한계: 10·1·1 = 10 vs 3·6·6 = 108, 1~10 세 수 곱의 서로 다른 값 120가지, 11·13·17 은 안 나온다', () => {
    expect(10 * 1 * 1).toBe(10);
    expect(3 * 6 * 6).toBe(108);
    const vals = new Set<number>();
    for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) for (let c = 1; c <= 10; c++) vals.add(a * b * c);
    expect(vals.size).toBe(120);
    for (const v of [11, 13, 17]) expect(vals.has(v)).toBe(false);
    expect(Math.max(...vals)).toBe(1000);
    has(all, '**120가지**'); has(all, 'S 10 · O 1 · D 1 = **10**'); has(all, 'S 3 · O 6 · D 6 = **108**');
  });

  it('PFDavg ≈ λT/2: 0.02 × 1 / 2 = 0.01, 6개월 0.005 · q7 오답 0.02 / 0.04 / 0.0002', () => {
    expect(fmt(0.02 * 1 / 2, 3)).toBe('0.010');
    expect(fmt(0.02 * 0.5 / 2, 3)).toBe('0.005');
    has(all, 'PFDavg ≈ **0.01**'); has(all, '→ **0.005**');
    const q = quiz(l, 'MN04-q7');
    expect(correct(q)).toBe('0.01');
    expect(0.02 * 1 * 2).toBe(0.04);
    expect(fmt(0.02 ** 2 / 2, 4)).toBe('0.0002');
  });
});
