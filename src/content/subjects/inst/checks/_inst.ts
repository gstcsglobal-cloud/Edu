// inst 숫자 검사 공용 — «왜?» 글자 모으기와 «글자가 있나» 단언(과목 폴더 안에서만 쓴다).
import { expect } from 'vitest';
import type { Lesson, Why } from '../../../schema';

/** 레슨의 모든 «왜?» 질문·답 글자 */
export function whyText(l: Lesson): string {
  const out: string[] = [];
  const walk = (w: Why) => { out.push(w.q, w.a); (w.more ?? []).forEach(walk); };
  for (const c of l.cards) (c.whys ?? []).forEach(walk);
  return out.join('\n');
}
/** 문자열 s 안에 글자 needle 이 있어야 한다 */
export function has(s: string, needle: string, where = ''): void {
  expect(s.includes(needle), `${where} «${needle}» 없음`).toBe(true);
}
/** 소수 d 자리 고정 */
export const f = (v: number, d: number): string => v.toFixed(d);
