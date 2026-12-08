// elec 숫자 검사 공용 — 레슨 전체 글자(카드·풀이·«왜?»·문항·보기·해설)를 한 덩어리로 모아 «그 숫자가 실제로 적혀 있나»를 본다.
import { expect } from 'vitest';
import type { Lesson, Why } from '../../../schema';
import { load } from '../../../checks/_lesson';

export function all(id: string): { lesson: Lesson; txt: string } {
  const lesson = load(id);
  const out: string[] = [];
  const walk = (w: Why) => { out.push(w.q, w.a); (w.more ?? []).forEach(walk); };
  for (const c of lesson.cards) { out.push(c.title, c.body, c.formula ?? '', ...(c.steps ?? []), c.answer ?? ''); (c.whys ?? []).forEach(walk); }
  for (const q of lesson.quiz) { out.push(q.question); for (const o of q.options) out.push(o.text, o.why); }
  return { lesson, txt: out.join('\n') };
}
export const has = (txt: string, s: string) => expect(txt.includes(s), `«${s}» 없음`).toBe(true);
/** 반올림해 고정 소수 자리 글자로 */
export const f = (x: number, d: number) => x.toFixed(d);
/** 천 단위 쉼표 */
export const fc = (x: number, d = 0) => { const [i, r] = x.toFixed(d).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (r ? '.' + r : ''); };
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
/** 6.24×10¹⁸ 꼴 */
export const sci = (x: number, d: number) => {
  let e = Math.floor(Math.log10(Math.abs(x)));
  let m = x / 10 ** e;
  if (Number(m.toFixed(d)) >= 10) { m /= 10; e += 1; }
  return `${m.toFixed(d)}×10${String(e).split('').map((c) => SUP[c]).join('')}`;
};
/** 문항 정답 보기·특정 보기 글자 */
export const ans = (l: Lesson, id: string) => { const q = l.quiz.find((x) => x.id === id)!; return q.options[q.answer].text; };
export const opt = (l: Lesson, id: string, part: string) => { const q = l.quiz.find((x) => x.id === id)!; const o = q.options.find((x) => x.text.includes(part)); expect(o, `${id}: 보기 «${part}» 없음`).toBeDefined(); return o!; };
/** 정답 보기에 s 가 들어 있고, s 를 담은 다른 보기는 없다(정답 위치를 바꿔도 따라간다) */
export const right = (l: Lesson, id: string, s: string) => expect(ans(l, id), `${id} 정답에 «${s}»`).toContain(s);
