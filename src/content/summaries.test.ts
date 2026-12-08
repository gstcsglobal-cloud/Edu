// 파트 요약 검사 — 모든 과목의 summaries/P*.json 을 fs 로 직접 읽는다(validate.test.ts 와 같은 방식).
// 요약은 «레슨을 옮겨 적은 것»이어야 한다: 숫자·식은 레슨 글자 그대로, 자격증 연결은 퀴즈 cert 에서 나온 그대로.
// 자리: 연소·화학 src/content/summaries/P<n>.json · 그 밖의 과목 src/content/subjects/<id>/summaries/P<n>.json
import { describe, it, expect } from 'vitest';
import { termsIn } from '../lib/glossary';
import { CERTS } from './certs';
import { SUBJECTS } from './subjects';
import { allGlossary, lessonFiles, summaryFiles } from './contentFiles';

const glossaryTerms = new Set(allGlossary().map((g) => g.term));

/** 객체 안의 모든 문자열을 모은다(레슨 본문·풀이·퀴즈·출처 전부). */
function strings(v: unknown): string[] {
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap(strings);
  if (v && typeof v === 'object') return Object.values(v).flatMap(strings);
  return [];
}
/** 숫자·식 대조용 정규화: 공백(좁은 공백 포함)·천 단위 쉼표·마크다운 굵게(**)를 지운다. */
const norm = (s: string) => s.replace(/\*\*/g, '').replace(/[\s   ,]/g, '');

const summaries = SUBJECTS.flatMap((s) => summaryFiles(s.id).map((f) => ({ ...f, subj: s })));

describe('summaries', () => {
  it('finds summary files (0 is allowed while content is arriving)', () => {
    if (summaries.length === 0) console.warn('[summaries] 요약 JSON 이 아직 없음 — 부분 검사');
    expect(Array.isArray(summaries)).toBe(true);
  });

  for (const { subj, file, data } of summaries) {
    const lessons = lessonFiles(subj.id).map((f) => f.data);
    describe(subj.id === 'chem' ? file : `subjects/${subj.id}/summaries/${file}`, () => {
      const partLessons = lessons.filter((l) => l.part === data.part).sort((a, b) => a.no - b.no);
      const hay = norm(strings(partLessons).join('\n'));

      it('shape follows PartSummary', () => {
        expect(subj.parts.map((p) => p.no), `part ${data.part} 가 subjects.ts 의 ${subj.id} parts 에 없음`).toContain(data.part);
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
          expect(subj.certs, `${e.cert}: ${subj.id} 과목 certs 에 없음`).toContain(e.cert);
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
