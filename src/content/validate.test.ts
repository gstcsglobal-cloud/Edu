// 콘텐츠 검사 — 레슨 JSON 을 fs 로 직접 읽는다(빌드 도구와 무관하게 «파일 그대로»를 본다).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { CARD_KINDS, VISUAL_IDS } from '../lib/kinds';
import { normalizeGlossary, termsIn } from '../lib/glossary';
import type { Lesson } from './schema';

const LESSON_DIR = new URL('./lessons/', import.meta.url);
const GLOSSARY = new URL('./glossary.json', import.meta.url);

const files = existsSync(LESSON_DIR) ? readdirSync(LESSON_DIR).filter((f) => f.endsWith('.json')).sort() : [];
const lessons: { file: string; data: Lesson }[] = files.map((file) => ({
  file,
  data: JSON.parse(readFileSync(new URL(file, LESSON_DIR), 'utf8')) as Lesson,
}));
const glossaryTerms = new Set(
  existsSync(GLOSSARY) ? normalizeGlossary(JSON.parse(readFileSync(GLOSSARY, 'utf8'))).map((g) => g.term) : [],
);

describe('lesson content', () => {
  it('finds lesson files (0 is allowed while content is arriving)', () => {
    if (lessons.length === 0) console.warn('[validate] 레슨 JSON 이 아직 없음 — 부분 검사');
    expect(Array.isArray(lessons)).toBe(true);
  });

  it('lesson ids and quiz ids are unique; file name matches id', () => {
    const ids = new Set<string>();
    const qids = new Set<string>();
    for (const { file, data } of lessons) {
      expect(ids.has(data.id), `중복 레슨 id ${data.id}`).toBe(false);
      ids.add(data.id);
      expect(file, `파일 이름과 id 불일치`).toBe(`${data.id}.json`);
      expect(data.id).toBe(`L${String(data.no).padStart(2, '0')}`);
      for (const q of data.quiz) {
        expect(qids.has(q.id), `중복 문항 id ${q.id}`).toBe(false);
        qids.add(q.id);
      }
    }
  });

  for (const { file, data } of lessons) {
    describe(file, () => {
      it('basic shape', () => {
        expect([1, 2, 3, 4]).toContain(data.part);
        expect(typeof data.title).toBe('string');
        expect(data.cards.length).toBeGreaterThan(0);
        expect(Array.isArray(data.newTerms)).toBe(true);
      });

      it('quiz has 3–5 questions, 3–4 options, answer in range, every why filled', () => {
        expect(data.quiz.length).toBeGreaterThanOrEqual(3);
        expect(data.quiz.length).toBeLessThanOrEqual(5);
        for (const q of data.quiz) {
          expect(q.options.length, q.id).toBeGreaterThanOrEqual(3);
          expect(q.options.length, q.id).toBeLessThanOrEqual(4);
          expect(Number.isInteger(q.answer), q.id).toBe(true);
          expect(q.answer, q.id).toBeGreaterThanOrEqual(0);
          expect(q.answer, q.id).toBeLessThan(q.options.length);
          for (const o of q.options) expect(o.why?.trim().length ?? 0, `${q.id} why`).toBeGreaterThan(0);
        }
      });

      it('card kinds and visual ids are valid', () => {
        for (const c of data.cards) {
          expect(CARD_KINDS as readonly string[], c.title).toContain(c.kind);
          if (c.visual !== undefined) expect(VISUAL_IDS as readonly string[], c.title).toContain(c.visual);
        }
      });

      it('every [[term]] in bodies exists in glossary.json', () => {
        const missing = data.cards.flatMap((c) => termsIn(c.body)).filter((t) => !glossaryTerms.has(t));
        expect([...new Set(missing)], `용어집에 없는 용어`).toEqual([]);
      });
    });
  }
});
