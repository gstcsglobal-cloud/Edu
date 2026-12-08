// 레슨 숫자 검사 공용 — JSON 을 파일 그대로 읽고, 카드·문항을 «제목/ id»로 찾는다(순서가 바뀌어도 검사가 따라간다).
import { readFileSync } from 'node:fs';
import type { Card, Lesson, Quiz } from '../schema';
import { subjectOfLesson } from '../subjects';

export const AW = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, Ar: 39.95 } as const; // IUPAC 2021 약식값

/** 레슨 JSON 을 id 로 읽는다 — 머리글자로 과목 폴더를 찾는다(L = 옛 자리 lessons/, 그 밖 = subjects/<id>/lessons/).
 *  다른 과목 검사(subjects/<id>/checks/<ID>.test.ts)는 `import { load, card, quiz } from '../../../checks/_lesson'` 로 쓴다. */
export function load(id: string): Lesson {
  const s = subjectOfLesson(id);
  if (!s) throw new Error(`모르는 레슨 머리글자: ${id}`);
  const path = s.id === 'chem' ? `../lessons/${id}.json` : `../subjects/${s.id}/lessons/${id}.json`;
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as Lesson;
}
export function card(l: Lesson, titlePart: string): Card {
  const c = l.cards.find((x) => x.title.includes(titlePart));
  if (!c) throw new Error(`${l.id}: 카드 없음 «${titlePart}»`);
  return c;
}
export function quiz(l: Lesson, id: string): Quiz {
  const q = l.quiz.find((x) => x.id === id);
  if (!q) throw new Error(`없는 문항 ${id}`);
  return q;
}
/** 문항의 정답 보기 글자 */
export function correct(q: Quiz): string { return q.options[q.answer].text; }
/** 카드 본문·풀이·답 전체 글자 */
export function text(c: Card): string { return [c.body, ...(c.steps ?? []), c.answer ?? ''].join('\n'); }
/** 소수 자리 d 로 반올림해 한국식 천 단위 쉼표 없이/있이 둘 다 찾아본다 */
export function shows(s: string, v: number, d: number): boolean {
  const a = v.toFixed(d);
  const [i, f] = a.split('.');
  const withComma = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
  return s.includes(a) || s.includes(withComma);
}
