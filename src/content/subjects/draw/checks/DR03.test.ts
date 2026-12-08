// DR03 치수 기입과 척도 — 인치 환산·척도·공차 누적 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR03');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR03 에 «${s}» 없음`).toBe(true);
const IN = 25.4;
const r = (v: number, d: number) => Number(v.toFixed(d));

describe('DR03 숫자 검산', () => {
  it('풀이 ①: .250 → 6.35 · 1.500 → 38.1 · 3/8 → 9.525 · 2-1/8 → 53.975 mm', () => {
    expect(r(0.25 * IN, 4)).toBe(6.35);
    expect(r(1.5 * IN, 4)).toBe(38.1);
    expect(r((3 / 8) * IN, 4)).toBe(9.525);
    expect(r((2 + 1 / 8) * IN, 4)).toBe(53.975);
    const ex = text(card(L, '인치 치수를 mm'));
    for (const s of ['0.25 in × 25.4 mm/in = 6.35 mm', '1.500 in × 25.4 mm/in = 38.1 mm', '0.375 × 25.4 = 9.525 mm', '2.125 × 25.4 = 53.975 mm']) expect(ex).toContain(s);
    has('0.25 × 25.4 = **6.35 mm**');
    has('0.35 mm 차이');
    expect(r(6.35 - 6, 2)).toBe(0.35);
  });

  it('q4: 정답 6.35 · 오답 0.635(×2.54) · 63.5(2.50 in) · 9.525(3/8)', () => {
    const q = quiz(L, 'DR03-q4');
    expect(correct(q)).toBe(`${r(0.25 * IN, 3)} mm`);
    expect(q.options.map((o) => o.text)).toEqual([`${r(0.25 * 2.54, 3)} mm`, '6.35 mm', `${r(2.5 * IN, 2)} mm`, `${r(0.375 * IN, 3)} mm`]);
  });

  it('척도: 1 : 5 도면 «200» → 실물 200 (오답 40 · 1,000)', () => {
    const q = quiz(L, 'DR03-q3');
    expect(correct(q)).toBe('200 mm');
    expect(q.options.map((o) => o.text)).toEqual([`${200 / 5} mm`, `${(200 * 5).toLocaleString('en-US')} mm`, '200 mm']);
  });

  it('풀이 ②: 1 : 2 복사본 45 mm vs 숫자 88 → 90, 44, 배율 1.023(약 2.3 %)', () => {
    const ex = text(card(L, '자로 잰 값과'));
    expect(45 * 2).toBe(90); expect(88 / 2).toBe(44);
    expect((45 / 44).toFixed(3)).toBe('1.023');
    expect(((45 / 44 - 1) * 100).toFixed(1)).toBe('2.3');
    for (const s of ['45 mm × 2 = 90 mm', '88 ÷ 2 = 44 mm', '45 ÷ 44 ≈ 1.023', '약 2.3 % 확대']) expect(ex).toContain(s);
    has('원본 44 mm 가 45 mm 로 잡히면 약 2.3 % 확대');
  });

  it('공차 누적: 20 ± 0.1 × 3 → 60 ± 0.3(59.7 ~ 60.3), RSS √3 × 0.1 ≈ 0.17', () => {
    expect(20 * 3).toBe(60);
    expect(r(0.1 * 3, 3)).toBe(0.3);
    expect(r(60 - 0.3, 3)).toBe(59.7); expect(r(60 + 0.3, 3)).toBe(60.3);
    expect((Math.sqrt(3) * 0.1).toFixed(2)).toBe('0.17');
    has('± (0.1 + 0.1 + 0.1) = **± 0.3 mm** → 59.7 ~ 60.3 mm');
    has('√3 × 0.1 ≈ 0.17 mm');
    const q = quiz(L, 'DR03-q7');
    expect(correct(q)).toBe('59.7 ~ 60.3 mm');
    expect(q.options[2].text).toBe(`${r(60 - Math.sqrt(3) * 0.1, 2)} ~ ${r(60 + Math.sqrt(3) * 0.1, 2)} mm`);
    expect(q.options[3].text).toBe(`${r(60 - 0.2 * 3, 1)} ~ ${r(60 + 0.2 * 3, 1)} mm`);
  });

  it('이중 치수 반올림: .250 in → 6.4 mm 로 적으면 0.05 mm 어긋남 · 옛 미국 인치 ≈ 25.40005 mm', () => {
    expect(r(6.4 - 0.25 * IN, 2)).toBe(0.05);
    has('6.4 mm 로 적었다면 이미 0.05 mm 가 어긋났고');
    expect((1000 / 39.37).toFixed(5)).toBe('25.40005');
    has('약 25.40005 mm');
  });
});
