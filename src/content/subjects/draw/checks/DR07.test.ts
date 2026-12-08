// DR07 조립도·부품표 — 계층형 부품표 수량(위층 수량을 곱한다) 검산
import { describe, it, expect } from 'vitest';
import { load, card, quiz, correct, text } from '../../../checks/_lesson';
import type { Why } from '../../../schema';

const L = load('DR07');
const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');
const all = [...L.cards.map((c) => `${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`), ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n'))].join('\n');
const has = (s: string) => expect(all.includes(s), `DR07 에 «${s}» 없음`).toBe(true);

describe('DR07 숫자 검산', () => {
  it('풀이: 노즐 조립품 4 × O링 2 × 3대 = 24, 볼트 4 × 4 × 3 = 48', () => {
    const asm = 4, oring = 2, bolt = 4, units = 3;
    expect(asm * oring).toBe(8); expect(asm * oring * units).toBe(24);
    expect(asm * bolt).toBe(16); expect(asm * bolt * units).toBe(48);
    const ex = card(L, '정비 3대분');
    for (const s of ['4 × O링 2 = 8 개', '8 × 3 = 24 개', '4 × 4 = 16 개, 3대 = 16 × 3 = 48 개']) expect(text(ex)).toContain(s);
    expect(ex.answer).toBe(`O링 ${asm * oring * units} 개, 볼트 ${asm * bolt * units} 개`);
    has('(4 × 2 × 3 = 24)');
  });

  it('q4: 3 × 2 × 2 = 12 (오답 2 · 6 · 5)', () => {
    const q = quiz(L, 'DR07-q4');
    expect(correct(q)).toBe(`${3 * 2 * 2} 장`);
    expect(q.options.map((o) => o.text)).toEqual(['2 장', `${3 * 2} 장`, `${3 + 2} 장`, '12 장']);
    has('3 × 2 × 2 = 12 장');
  });
});
