// matl 레슨 검사 공용 — 레슨 전체 글자(카드·풀이·식·«왜?»·퀴즈)를 한 덩어리로 모아 «이 숫자가 실제로 적혀 있나»를 본다.
import { expect } from 'vitest';
import { load, text } from '../../../checks/_lesson';
import type { Lesson, Why } from '../../../schema';

const whyText = (ws: Why[] = []): string => ws.map((w) => `${w.q}\n${w.a}\n${whyText(w.more)}`).join('\n');

export function lessonText(id: string): { L: Lesson; all: string; has: (s: string) => void } {
  const L = load(id);
  const all = [
    ...L.cards.map((c) => `${c.title}\n${text(c)}\n${c.formula ?? ''}\n${whyText(c.whys)}`),
    ...L.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n')),
  ].join('\n');
  const has = (s: string) => expect(all.includes(s), `${id} 에 «${s}» 없음`).toBe(true);
  return { L, all, has };
}

/** 소수 d 자리 + 천 단위 쉼표 */
export const fc = (v: number, d = 0): string => {
  const [i, f] = v.toFixed(d).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
};

export const NA = 6.02214076e23; // SI 2019 정의값
export const AW = { Fe: 55.845, C: 12.011 } as const; // IUPAC 2021
