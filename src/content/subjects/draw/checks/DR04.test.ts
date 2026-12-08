// DR04 공차·끼워맞춤·표면 거칠기 — ISO 286 한계·틈새·죔새, ISO 2768-m 일반 공차 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR04');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR04 에 «${s}» 없음`).toBe(true);

// ISO 286-2, 18 초과 30 이하 구간(µm 정수로 계산해 소수 오차를 없앤다)
const IT = { 6: 13, 7: 21, 8: 33 } as const;
const um = (n: number) => (n / 1000).toFixed(3);
const D = 25_000; // µm
const H7 = { lo: D, hi: D + IT[7] };
const g6 = { hi: D - 7, lo: D - 7 - IT[6] };
const k6 = { lo: D + 2, hi: D + 2 + IT[6] };
const p6 = { lo: D + 22, hi: D + 22 + IT[6] };

describe('DR04 숫자 검산', () => {
  it('φ25 H7 = 25.000 ~ 25.021, IT6 0.013 · IT7 0.021 · IT8 0.033', () => {
    expect(um(H7.lo)).toBe('25.000'); expect(um(H7.hi)).toBe('25.021');
    has('**φ25 H7 = 25.000 ~ 25.021 mm**');
    const fm = card(L, '핵심 숫자').formula ?? '';
    expect(fm).toContain('25.000 ~ 25.000 + 0.021 = 25.021 mm');
    has('IT6 은 0.013 mm, IT7 은 0.021 mm, IT8 은 0.033 mm');
    expect([um(IT[6]), um(IT[7]), um(IT[8])]).toEqual(['0.013', '0.021', '0.033']);
  });

  it('g6 · k6 · p6 한계', () => {
    expect(`${um(g6.lo)} ~ ${um(g6.hi)}`).toBe('24.980 ~ 24.993');
    expect(`${um(k6.lo)} ~ ${um(k6.hi)}`).toBe('25.002 ~ 25.015');
    expect(`${um(p6.lo)} ~ ${um(p6.hi)}`).toBe('25.022 ~ 25.035');
    for (const s of ['g6** 축(24.980 ~ 24.993)', 'k6** 축(25.002 ~ 25.015)', 'p6** 축(25.022 ~ 25.035)']) has(s);
  });

  it('풀이 ①·q4: H7/g6 최대 틈새 0.041 · 최소 0.007 (오답 0.034 · 0.028)', () => {
    const maxC = H7.hi - g6.lo, minC = H7.lo - g6.hi;
    expect(um(maxC)).toBe('0.041'); expect(um(minC)).toBe('0.007');
    const ex = text(card(L, 'H7/g6 의 틈새'));
    for (const s of ['25 − 0.007 = 24.993 mm', '24.993 − 0.013(IT6) = 24.980 mm', '25.021 − 24.980 = 0.041 mm', '25.000 − 24.993 = 0.007 mm']) expect(ex).toContain(s);
    const q = quiz(L, 'DR04-q4');
    expect(correct(q)).toBe(`${um(maxC)} mm`);
    expect(q.options.map((o) => o.text)).toEqual([`${um(minC)} mm`, `${um(IT[7] + IT[6])} mm`, '0.041 mm', `${um(IT[7] + 7)} mm`]);
    expect(um(maxC - minC)).toBe(um(IT[7] + IT[6]));
    has('0.041 − 0.007 = 0.034');
  });

  it('q5: H7/p6 억지 — 최소 죔새 0.001 · 최대 0.035', () => {
    expect(p6.lo).toBeGreaterThan(H7.hi);
    expect(um(p6.lo - H7.hi)).toBe('0.001'); expect(um(p6.hi - H7.lo)).toBe('0.035');
    has('25.022 − 25.021 = 0.001 mm'); has('25.035 − 25.000 = 0.035 mm');
    expect(correct(quiz(L, 'DR04-q5'))).toContain('억지');
    // k6 은 범위가 겹친다 → 중간
    expect(k6.lo < H7.hi && k6.hi > H7.lo).toBe(true);
  });

  it('일반 공차 ISO 2768-m: 80 → ±0.3 · 12 → ±0.2 · 150 → ±0.5', () => {
    const m = (x: number) => (x <= 6 ? 0.1 : x <= 30 ? 0.2 : x <= 120 ? 0.3 : 0.5);
    const lim = (x: number) => `${(x - m(x)).toFixed(1)} ~ ${(x + m(x)).toFixed(1)}`;
    expect(lim(80)).toBe('79.7 ~ 80.3'); expect(lim(12)).toBe('11.8 ~ 12.2'); expect(lim(150)).toBe('149.5 ~ 150.5');
    const ex = card(L, '일반 공차');
    expect(ex.answer).toBe(`80 → ${lim(80)} · 12 → ${lim(12)} · 150 → ${lim(150)} mm`);
    const q = quiz(L, 'DR04-q6');
    expect(correct(q)).toBe(`${lim(80)} mm`);
    expect(q.options[0].text).toBe(`${(80 - 0.2).toFixed(1)} ~ ${(80 + 0.2).toFixed(1)} mm`);
    expect(q.options[1].text).toBe(`${(80 - 0.5).toFixed(1)} ~ ${(80 + 0.5).toFixed(1)} mm`);
  });

  it('± 표기: 50 ± 0.1 → 49.9 ~ 50.1(폭 0.2) · +0.1/−0.05 → 49.95 ~ 50.1(폭 0.15)', () => {
    expect((50 - 0.1).toFixed(1)).toBe('49.9'); expect((0.1 * 2).toFixed(1)).toBe('0.2');
    expect((50 - 0.05).toFixed(2)).toBe('49.95'); expect((0.1 + 0.05).toFixed(2)).toBe('0.15');
    has('**49.9 ~ 50.1 mm**. 공차(범위의 폭) = 0.2 mm'); has('**49.95 ~ 50.1 mm**. 공차 = 0.15 mm');
    expect(correct(quiz(L, 'DR04-q1'))).toBe('49.9 ~ 50.1 mm');
  });

  it('열팽창: 12 × 10⁻⁶ /K × 1 m × 1 K ≈ 0.012 mm, φ25 × 100 K ≈ 0.03 mm', () => {
    expect((12e-6 * 1000).toFixed(3)).toBe('0.012');
    expect((12e-6 * 25 * 100).toFixed(2)).toBe('0.03');
    has('100 °C 올려도 0.03 mm 정도');
  });

  it('Ra 계열은 대략 2배씩', () => {
    const ra = [0.2, 0.4, 0.8, 1.6, 3.2, 6.3, 12.5, 25];
    for (let i = 1; i < ra.length; i++) expect(Math.abs(ra[i] / ra[i - 1] - 2)).toBeLessThan(0.05);
    has('**0.2 · 0.4 · 0.8 · 1.6 · 3.2 · 6.3 · 12.5 · 25** µm');
  });
});
