// L13–L17 검산 공용 — 레슨 JSON 을 «파일 그대로» 읽어, 계산한 숫자가 본문·풀이·퀴즈 정답에 실제로 적혀 있는지 본다.
import { readFileSync } from 'node:fs';
import { expect } from 'vitest';
import { NASA, R, type Species } from '../../engine';
import type { Lesson } from '../schema';

export function load(id: string): { lesson: Lesson; text: string } {
  const raw = readFileSync(new URL(`../lessons/${id}.json`, import.meta.url), 'utf8');
  return { lesson: JSON.parse(raw) as Lesson, text: raw };
}

/** 고정 소수, 선택적으로 천 단위 쉼표. */
export function fmt(x: number, digits: number, comma = false): string {
  const s = x.toFixed(digits);
  if (!comma) return s;
  const [i, f] = s.split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f !== undefined ? '.' + f : '');
}

export function shows(text: string, s: string) {
  expect(text.includes(s), `JSON 에 «${s}» 가 없음`).toBe(true);
}

export function answerHas(lesson: Lesson, qid: string, s: string) {
  const q = lesson.quiz.find((x) => x.id === qid);
  expect(q, qid).toBeTruthy();
  const t = q!.options[q!.answer].text;
  expect(t.includes(s), `${qid} 정답 «${t}» 에 ${s} 없음`).toBe(true);
}

/** 오답 보기 글자(그 보기를 만든 «틀린 계산»을 검산할 때). */
export function optionHas(lesson: Lesson, qid: string, idx: number, s: string) {
  const q = lesson.quiz.find((x) => x.id === qid)!;
  expect(q.options[idx].text.includes(s), `${qid}[${idx}] «${q.options[idx].text}» 에 ${s} 없음`).toBe(true);
}

export function exampleHas(lesson: Lesson, titlePart: string, s: string) {
  const c = lesson.cards.find((x) => x.kind === 'example' && x.title.includes(titlePart));
  expect(c, titlePart).toBeTruthy();
  const all = [c!.body, ...(c!.steps ?? []), c!.answer ?? ''].join('\n');
  expect(all.includes(s), `예제 «${titlePart}» 에 ${s} 없음`).toBe(true);
}

/** 무차원 엔트로피 s°/R — 엔진에 없어서 NASA 7계수 정의식(a1 lnT + a2T + a3T²/2 + a4T³/3 + a5T⁴/4 + a7)으로 계산. */
export function sR(sp: Species, T: number): number {
  const d = NASA[sp];
  const a = T < d.tMid ? d.low : d.high;
  return a[0] * Math.log(T) + a[1] * T + (a[2] / 2) * T * T + (a[3] / 3) * T ** 3 + (a[4] / 4) * T ** 4 + a[6];
}
export const Rg = R;
