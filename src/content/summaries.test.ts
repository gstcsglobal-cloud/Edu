// 파트 요약 검사 — summaries/P*.json 을 fs 로 직접 읽는다(validate.test.ts 와 같은 방식).
// 요약은 «레슨을 옮겨 적은 것»이어야 한다: 숫자·식은 레슨 글자 그대로, 자격증 연결은 퀴즈 cert 에서 나온 그대로.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { normalizeGlossary, termsIn } from '../lib/glossary';
import type { Lesson, PartSummary } from './schema';

// validate.test.ts 의 CERTS 사본 — 테스트 파일을 import 하면 그쪽 describe 가 한 번 더 돌므로 복사하고,
// 아래 «사본 대조» 검사로 원본과 글자가 같은지 확인한다(한쪽만 고치면 붉게 뜬다).
const CERTS = [
  '위험물산업기사 · 일반화학', '가스산업기사 · 연소공학', '가스기사 · 연소공학', '에너지관리기사 · 연소공학',
  '대기환경기사 · 연소공학', '대기환경기사 · 대기오염방지기술', '대기환경기사 · 대기오염공정시험기준',
  '화공기사 · 공업합성/반응운전', '화공기사 · 단위공정관리', '화공기사 · 화공계측제어', '산업안전기사 · 화학설비 안전',
  '대기관리기술사', '가스기술사', '화공안전기술사',
];

const SUM_DIR = new URL('./summaries/', import.meta.url);
const LESSON_DIR = new URL('./lessons/', import.meta.url);
const GLOSSARY = new URL('./glossary.json', import.meta.url);
const PARTS_DIR = new URL('./glossary-parts/', import.meta.url);

const lessons: Lesson[] = existsSync(LESSON_DIR)
  ? readdirSync(LESSON_DIR).filter((f) => f.endsWith('.json')).sort()
      .map((f) => JSON.parse(readFileSync(new URL(f, LESSON_DIR), 'utf8')) as Lesson)
  : [];
const summaries: { file: string; data: PartSummary }[] = existsSync(SUM_DIR)
  ? readdirSync(SUM_DIR).filter((f) => /^P\d\.json$/.test(f)).sort()
      .map((file) => ({ file, data: JSON.parse(readFileSync(new URL(file, SUM_DIR), 'utf8')) as PartSummary }))
  : [];

const glossarySources = [
  ...(existsSync(GLOSSARY) ? [GLOSSARY] : []),
  ...(existsSync(PARTS_DIR) ? readdirSync(PARTS_DIR).filter((f) => f.endsWith('.json')).sort().map((f) => new URL(f, PARTS_DIR)) : []),
];
const glossaryTerms = new Set(glossarySources.flatMap((u) => normalizeGlossary(JSON.parse(readFileSync(u, 'utf8')))).map((g) => g.term));

/** 객체 안의 모든 문자열을 모은다(레슨 본문·풀이·퀴즈·출처 전부). */
function strings(v: unknown): string[] {
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap(strings);
  if (v && typeof v === 'object') return Object.values(v).flatMap(strings);
  return [];
}
/** 숫자·식 대조용 정규화: 공백(좁은 공백 포함)·천 단위 쉼표·마크다운 굵게(**)를 지운다. */
const norm = (s: string) => s.replace(/\*\*/g, '').replace(/[\s   ,]/g, '');

describe('summaries', () => {
  it('CERTS copy matches validate.test.ts', () => {
    const src = readFileSync(new URL('./validate.test.ts', import.meta.url), 'utf8');
    const block = /const CERTS = \[([\s\S]*?)\];/.exec(src)?.[1] ?? '';
    const original = [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(original.length, 'validate.test.ts 에서 CERTS 를 못 찾음').toBeGreaterThan(0);
    expect(CERTS).toEqual(original);
  });

  it('finds summary files (0 is allowed while content is arriving)', () => {
    if (summaries.length === 0) console.warn('[summaries] 요약 JSON 이 아직 없음 — 부분 검사');
    expect(Array.isArray(summaries)).toBe(true);
  });

  for (const { file, data } of summaries) {
    describe(file, () => {
      const partLessons = lessons.filter((l) => l.part === data.part).sort((a, b) => a.no - b.no);
      const hay = norm(strings(partLessons).join('\n'));

      it('shape follows PartSummary', () => {
        expect([1, 2, 3, 4]).toContain(data.part);
        expect(file).toBe(`P${data.part}.json`);
        for (const k of ['title', 'oneLine'] as const) expect(typeof data[k] === 'string' && data[k].trim().length > 0, k).toBe(true);
        expect(Array.isArray(data.lessons)).toBe(true);
        for (const l of data.lessons) {
          expect(typeof l.id, 'lesson id').toBe('string');
          expect(typeof l.title, `${l.id} title`).toBe('string');
          expect(l.points.length, `${l.id} points 2–4`).toBeGreaterThanOrEqual(2);
          expect(l.points.length, `${l.id} points 2–4`).toBeLessThanOrEqual(4);
          for (const p of l.points) expect(typeof p === 'string' && p.trim().length > 0, `${l.id} point`).toBe(true);
        }
        expect(data.formulas.length).toBeGreaterThan(0);
        for (const f of data.formulas) expect(f.formula.trim() && f.meaning.trim(), JSON.stringify(f)).toBeTruthy();
        expect(data.numbers.length).toBeGreaterThan(0);
        for (const n of data.numbers) {
          expect(n.label.trim() && n.value.trim(), JSON.stringify(n)).toBeTruthy();
          if (n.note !== undefined) expect(typeof n.note).toBe('string');
        }
        expect(data.pitfalls.length, 'pitfalls 6–12').toBeGreaterThanOrEqual(6);
        expect(data.pitfalls.length, 'pitfalls 6–12').toBeLessThanOrEqual(12);
        expect(Array.isArray(data.exam)).toBe(true);
      });

      it('lessons[] covers exactly the existing lessons of this part, in order, with their titles', () => {
        expect(data.lessons.map((l) => l.id)).toEqual(partLessons.map((l) => l.id));
        for (const l of data.lessons) expect(l.title, l.id).toBe(partLessons.find((p) => p.id === l.id)?.title);
      });

      it('every [[term]] exists in the glossary', () => {
        const missing = strings(data).flatMap(termsIn).filter((t) => !glossaryTerms.has(t));
        expect([...new Set(missing)], '용어집에 없는 용어').toEqual([]);
      });

      it('every numbers[].value appears verbatim in this part’s lessons', () => {
        const missing = data.numbers.filter((n) => !hay.includes(norm(n.value))).map((n) => `${n.label}: ${n.value}`);
        expect(missing, '레슨에 없는 숫자(레슨 글자 그대로 옮길 것)').toEqual([]);
      });

      it('every formula appears verbatim in this part’s lessons', () => {
        const missing = data.formulas.filter((f) => !hay.includes(norm(f.formula))).map((f) => f.formula);
        expect(missing, '레슨에 없는 식').toEqual([]);
      });

      it('exam labels are allowed and each lesson really carries that cert in a quiz', () => {
        const ids = new Set(partLessons.map((l) => l.id));
        for (const e of data.exam) {
          expect(CERTS, e.cert).toContain(e.cert);
          expect(e.lessons.length, e.cert).toBeGreaterThan(0);
          for (const id of e.lessons) {
            expect(ids.has(id), `${e.cert}: ${id} 는 이 파트 레슨이 아님`).toBe(true);
            const carries = partLessons.find((l) => l.id === id)?.quiz.some((q) => (q.cert ?? []).includes(e.cert));
            expect(carries, `${e.cert}: ${id} 퀴즈에 이 cert 가 없음`).toBe(true);
          }
        }
        expect(new Set(data.exam.map((e) => e.cert)).size, '같은 cert 가 두 줄').toBe(data.exam.length);
      });

      it('exam mapping is complete (every cert used in this part’s quizzes is listed with all its lessons)', () => {
        const want = new Map<string, Set<string>>();
        for (const l of partLessons) for (const q of l.quiz) for (const c of q.cert ?? []) {
          if (!want.has(c)) want.set(c, new Set());
          want.get(c)!.add(l.id);
        }
        const got = new Map(data.exam.map((e) => [e.cert, new Set(e.lessons)]));
        const diff = [...want].filter(([c, s]) => [...s].some((id) => !got.get(c)?.has(id))).map(([c, s]) => `${c}: ${[...s].join(',')}`);
        expect(diff, '퀴즈에는 있는데 요약 exam 에 빠진 연결').toEqual([]);
      });
    });
  }
});
