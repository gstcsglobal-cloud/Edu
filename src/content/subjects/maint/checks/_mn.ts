// maint 검사 공용 — 레슨 전체 글자(본문·풀이·답·«왜?»·문항·보기·해설)를 한 덩어리로 모아 «이 숫자가 실제로 적혀 있나»를 본다.
import { expect } from 'vitest';
import type { Lesson, Why } from '../../../schema';

export function allText(l: Lesson): string {
  const out: string[] = [];
  const walk = (w: Why) => { out.push(w.q, w.a); (w.more ?? []).forEach(walk); };
  for (const c of l.cards) {
    out.push(c.title, c.body, c.formula ?? '', ...(c.steps ?? []), c.answer ?? '');
    (c.whys ?? []).forEach(walk);
  }
  for (const q of l.quiz) { out.push(q.question); for (const o of q.options) out.push(o.text, o.why); }
  return out.join('\n');
}
/** 소수 d 자리 반올림 + 천 단위 쉼표(선택) */
export function fmt(v: number, d: number, comma = false): string {
  const s = v.toFixed(d);
  if (!comma) return s;
  const [i, f] = s.split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
}
export function has(hay: string, needle: string): void {
  expect(hay.includes(needle), `«${needle}» 가 글에 없음`).toBe(true);
}
