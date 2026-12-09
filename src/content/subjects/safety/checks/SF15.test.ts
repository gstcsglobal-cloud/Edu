import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';

const l = load('SF15');
const all = (() => { const out: string[] = []; const walk = (v: unknown) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(l); return out.join('\n'); })();
const has = (s: string) => expect(all.includes(s), `SF15 에 «${s}» 없음`).toBe(true);
const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
const pois = (k: number, m: number) => (Math.exp(-m) * m ** k) / fact(k);
const min = (h: number, m: number) => h * 60 + m;

describe('SF15 사고 조사와 근본 원인 — 숫자 검산', () => {
  it('풀이 ①: 장비 시계 7분 빠름 → 차단 02:17 · 22:10 → 02:15 = 4시간 5분', () => {
    const t = text(card(l, '풀이 ①'));
    const off = min(2, 22) - min(2, 15);
    expect(off).toBe(7);
    expect(min(2, 24) - off).toBe(min(2, 17));
    expect(min(2, 17) - min(2, 15)).toBe(2);
    const a = min(24, 0) - min(22, 10), b = min(2, 15);
    expect(a).toBe(110); expect(b).toBe(135); expect(a + b).toBe(min(4, 5));
    for (const s of ['장비 02:22 − 방재 02:15 = 7분', '02:24 − 7분 = 02:17', '22:10 → 24:00 = 1시간 50분, 24:00 → 02:15 = 2시간 15분', '1시간 50분 + 2시간 15분 = 4시간 5분']) expect(t).toContain(s);
    has('차단이 9분 늦은 것으로'); expect(min(2, 24) - min(2, 15)).toBe(9);
    has('약 4시간 만에');
  });

  it('풀이 ③: e^(−6) = 0.00248 · 6e^(−6) = 0.01487 · 7e^(−6) = 0.01735(1.7 %) · e^(−3) = 0.0498(5.0 %)', () => {
    const t = text(card(l, '풀이 ③'));
    expect(pois(0, 6).toFixed(5)).toBe('0.00248');
    expect(pois(1, 6).toFixed(5)).toBe('0.01487');
    const le1 = pois(0, 6) + pois(1, 6);
    expect(le1).toBeCloseTo(7 * Math.exp(-6), 12);
    expect(le1.toFixed(5)).toBe('0.01735'); expect((le1 * 100).toFixed(1)).toBe('1.7');
    expect(pois(0, 3).toFixed(4)).toBe('0.0498'); expect((pois(0, 3) * 100).toFixed(1)).toBe('5.0');
    for (const s of ['P(0) = e^(−6) = 0.00248', 'P(1) = 6 × e^(−6) = 0.01487', 'P(0) + P(1) = 7 × e^(−6) = 0.01735 → 약 1.7 %', 'P(0) = e^(−3) = 0.0498 → 약 5.0 %']) expect(t).toContain(s);
  });

  it('q7: P(≤1 | m 6) = 1.7 % · 오답 0.25 %(P0) · 1.5 %(P1) · 16.7 %(1/6)', () => {
    const q = quiz(l, 'SF15-q7');
    expect(correct(q)).toBe('약 1.7 %');
    expect(q.options[2].why).toContain('(1 + 6) × e^(−6) = 7 × e^(−6) = 0.01735');
    expect((pois(0, 6) * 100).toFixed(2)).toBe('0.25'); expect(q.options[0].text).toBe('약 0.25 %');
    expect((pois(1, 6) * 100).toFixed(1)).toBe('1.5'); expect(q.options[1].text).toBe('약 1.5 %');
    expect(((1 / 6) * 100).toFixed(1)).toBe('16.7'); expect(q.options[3].text).toBe('약 16.7 %');
    expect(q.question).toContain('e^(−6) = 0.00248');
  });

  it('정리 카드가 본문 숫자와 같다', () => {
    const t = text(card(l, '정리'));
    for (const s of ['장비 시계 7분 빠름 → 차단 02:17, 정비 후 4시간 5분', '우연일 확률 1.7 %, 6개월 0건은 5.0 %']) expect(t).toContain(s);
  });
});
