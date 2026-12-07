// L08–L12 검산 공용 — 레슨 JSON 을 «파일 그대로» 읽어, 계산한 숫자가 본문·풀이·퀴즈 정답에 실제로 적혀 있는지 본다.
import { readFileSync } from 'node:fs';
import { expect } from 'vitest';
import type { Lesson } from '../schema';

export const AW = { H: 1.008, C: 12.011, N: 14.007, O: 15.999 } as const; // IUPAC 2021 관례값
export const M = {
  CH4: AW.C + 4 * AW.H,
  O2: 2 * AW.O,
  CO2: AW.C + 2 * AW.O,
  H2O: 2 * AW.H + AW.O,
  H2: 2 * AW.H,
};
export const NA = 6.02214076e23;

export function load(id: string): { lesson: Lesson; text: string } {
  const raw = readFileSync(new URL(`../lessons/${id}.json`, import.meta.url), 'utf8');
  return { lesson: JSON.parse(raw) as Lesson, text: raw };
}

/** 숫자를 한국식 천 단위 쉼표 포함 고정 소수로. */
export function fmt(x: number, digits: number, comma = false): string {
  const s = x.toFixed(digits);
  if (!comma) return s;
  const [i, f] = s.split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f !== undefined ? '.' + f : '');
}

/** 계산값을 반올림한 글자가 레슨 JSON 어딘가에 있는지. */
export function shows(text: string, x: number, digits: number, comma = false) {
  const s = fmt(x, digits, comma);
  expect(text.includes(s), `JSON 에 ${s} 가 없음`).toBe(true);
}

/** 퀴즈 정답 보기 글자에 기대한 숫자가 들어 있는지. */
export function answerHas(lesson: Lesson, qid: string, s: string) {
  const q = lesson.quiz.find((x) => x.id === qid);
  expect(q, qid).toBeTruthy();
  const t = q!.options[q!.answer].text;
  expect(t.includes(s), `${qid} 정답 «${t}» 에 ${s} 없음`).toBe(true);
}

/** 예제 카드(제목 일부로 찾음)의 steps+answer 에 숫자가 있는지. */
export function exampleHas(lesson: Lesson, titlePart: string, s: string) {
  const c = lesson.cards.find((x) => x.kind === 'example' && x.title.includes(titlePart));
  expect(c, titlePart).toBeTruthy();
  const all = [c!.body, ...(c!.steps ?? []), c!.answer ?? ''].join('\n');
  expect(all.includes(s), `예제 «${titlePart}» 에 ${s} 없음`).toBe(true);
}
