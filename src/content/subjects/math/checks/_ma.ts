// math 과목 검사 공용 — 레슨 전체 글자(카드·풀이·«왜?»·문항)를 모아 «숫자가 글에 그대로 있나»를 본다.
import { expect } from 'vitest';
import { load, quiz, correct } from '../../../checks/_lesson';
import type { Lesson, Why } from '../../../schema';

export function ma(id: string) {
  const l: Lesson = load(id);
  const whys: string[] = [];
  const walk = (w: Why) => { whys.push(w.q, w.a); (w.more ?? []).forEach(walk); };
  for (const c of l.cards) (c.whys ?? []).forEach(walk);
  const cards = l.cards.map((c) => [c.title, c.body, c.formula ?? '', ...(c.steps ?? []), c.answer ?? ''].join('\n')).join('\n');
  const qs = l.quiz.map((q) => [q.question, ...q.options.flatMap((o) => [o.text, o.why])].join('\n')).join('\n');
  const all = [cards, whys.join('\n'), qs].join('\n');
  return {
    l,
    /** 레슨 어딘가에 이 글자가 있다 */
    has: (s: string) => expect(all.includes(s), `${id}: «${s}» 없음`).toBe(true),
    /** «왜?» 안에 이 글자가 있다 */
    inWhy: (s: string) => expect(whys.join('\n').includes(s), `${id} «왜?»: «${s}» 없음`).toBe(true),
    /** 문항의 정답 보기에 이 글자가 있다 */
    ans: (qid: string, s: string) => expect(correct(quiz(l, qid)), `${qid} 정답`).toContain(s),
    /** 이 글자가 든 «오답» 보기가 있다(정답 위치는 섞여 있으니 자리 대신 글자로 찾는다) */
    opt: (qid: string, s: string) => {
      const q = quiz(l, qid);
      const i = q.options.findIndex((o) => o.text.includes(s));
      expect(i, `${qid}: «${s}» 보기 없음`).toBeGreaterThanOrEqual(0);
      expect(i, `${qid}: «${s}» 는 오답이어야 함`).not.toBe(q.answer);
    },
  };
}
/** 소수 d 자리 고정 + 선택적 천 단위 쉼표 */
export const fx = (v: number, d: number, comma = false) => {
  const s = v.toFixed(d);
  if (!comma) return s;
  const [i, f] = s.split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
};
