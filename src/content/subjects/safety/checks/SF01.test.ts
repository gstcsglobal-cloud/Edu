import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF01');
/** 레슨 안의 모든 글자(카드·풀이·«왜?»·문항·보기·해설) */
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF01 에 «${s}» 없음`).toBe(true);
const r = (a: number, b: number) => a * b;

describe('SF01 위험성 평가 — 숫자 검산', () => {
  it('행렬: 3 × 4 = 12, 5 × 5 최대 25 · 현장 표 12 · 10 · 8 · 6', () => {
    expect(r(3, 4)).toBe(12); has('3 × 4 = **12**');
    expect(r(5, 5)).toBe(25); has('1부터 25까지');
    const f = text(card(l, '탱크 청소의 위험성 평가표'));
    expect(r(3, 4)).toBe(12); expect(f).toContain('3 × 중대성 4 = **12 높음**');
    expect(r(2, 5)).toBe(10); expect(f).toContain('2 × 5 = **10 높음**');
    expect(r(2, 4)).toBe(8); expect(f).toContain('2 × 4 = **8 보통**');
    expect(r(3, 2)).toBe(6); expect(f).toContain('3 × 2 = **6 보통**');
    has('1 × 5 = 5');
  });

  it('풀이 ①: 15 → 5 (66.7 % 감소), 교육만 10 (33.3 %)', () => {
    const t = text(card(l, '풀이 ①'));
    const before = r(3, 5), a = r(1, 5), b = r(2, 5);
    expect(before).toBe(15); expect(a).toBe(5); expect(b).toBe(10);
    expect(((before - a) / before * 100).toFixed(1)).toBe('66.7');
    expect(((before - b) / before * 100).toFixed(1)).toBe('33.3');
    expect(((before - a) / before).toFixed(3)).toBe('0.667');
    for (const s of ['3 × 5 = 15', '1 × 5 = 5', '(15 − 5) ÷ 15 = 0.667', '66.7 %', '2 × 5 = 10', '33.3 %']) expect(t).toContain(s);
  });

  it('풀이 ②: 가 10 · 나 8 · 다 12 · 라 5 → 다 > 가 > 나 > 라', () => {
    const t = text(card(l, '풀이 ②'));
    const s = { 가: r(2, 5), 나: r(4, 2), 다: r(3, 4), 라: r(5, 1) };
    expect(Object.entries(s).sort((x, y) => y[1] - x[1]).map(([k]) => k).join('')).toBe('다가나라');
    expect(t).toContain('가 2 × 5 = 10, 나 4 × 2 = 8, 다 3 × 4 = 12, 라 5 × 1 = 5');
    expect(t).toContain('다(12) → 가(10) → 나(8) → 라(5)');
  });

  it('q2: 4 × 3 = 12 · 오답 7(합) · 1.33(나눗셈) · 43', () => {
    const q = quiz(l, 'SF01-q2');
    expect(correct(q)).toBe(String(4 * 3));
    expect(q.options.map((o) => o.text)).toEqual(['7', '12', (4 / 3).toFixed(2), '43']);
    expect(4 + 3).toBe(7);
  });

  it('q5: 66.7 % · 오답 10 %(15 − 5) · 33.3 %(5 ÷ 15)', () => {
    const q = quiz(l, 'SF01-q5');
    expect(correct(q)).toBe(`${((15 - 5) / 15 * 100).toFixed(1)} %`);
    expect(q.options[0].text).toBe(`${15 - 5} %`);
    expect(q.options[1].text).toBe(`${(5 / 15 * 100).toFixed(1)} %`);
  });

  it('q8: 10⁻² × 0.1 × 0.5 = 5 × 10⁻⁴ — 10⁻³ 과 10⁻⁶ 사이(ALARP) · 오답 5 × 10⁻³(있을 확률 빠뜨림)', () => {
    const ir = 1e-2 * 0.1 * 0.5;
    expect(ir).toBeCloseTo(5e-4, 12);
    expect(ir < 1e-3 && ir > 1e-6).toBe(true);
    expect(1e-2 * 0.5).toBeCloseTo(5e-3, 12);
    expect(1e-2 * 0.05).toBeCloseTo(5e-4, 12);
    const q = quiz(l, 'SF01-q8');
    expect(correct(q)).toContain('5 × 10⁻⁴ /년 — ALARP');
    expect(q.options[1].text).toContain('5 × 10⁻³');
    has('10⁻³(1,000분의 1)'); has('10⁻⁶(100만분의 1)');
  });

  it('하인리히 1 : 29 : 300 (합 330) · 버드 1 : 10 : 30 : 600', () => {
    expect(1 + 29 + 300).toBe(330);
    has('1 : 29 : 300'); has('1 : 10 : 30 : 600'); has('1931년'); has('버드(1969)');
  });
});
