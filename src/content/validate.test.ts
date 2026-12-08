// 콘텐츠 검사 — 레슨 JSON 을 fs 로 직접 읽는다(빌드 도구와 무관하게 «파일 그대로»를 본다).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { CARD_KINDS, VISUAL_IDS } from '../lib/kinds';

// CONTENT_GUIDE.md §3 의 목록과 같은 글자 — 시험 이름이 제각각 적히면 «자격증별 모아 보기»가 갈라진다.
const CERTS = [
  '위험물산업기사 · 일반화학', '가스산업기사 · 연소공학', '가스기사 · 연소공학', '에너지관리기사 · 연소공학',
  '대기환경기사 · 연소공학', '대기환경기사 · 대기오염방지기술', '대기환경기사 · 대기오염공정시험기준', // 화공기사 옛 과목명 «반응공학» 은 2022 개편으로 «반응운전» — 쓰지 않는다
  '화공기사 · 공업합성/반응운전', '화공기사 · 단위공정관리', '화공기사 · 화공계측제어', '산업안전기사 · 화학설비 안전',
  '대기관리기술사', '가스기술사', '화공안전기술사',
];
import { normalizeGlossary, termsIn } from '../lib/glossary';
import type { Lesson, Why } from './schema';

const LESSON_DIR = new URL('./lessons/', import.meta.url);
const GLOSSARY = new URL('./glossary.json', import.meta.url);

const files = existsSync(LESSON_DIR) ? readdirSync(LESSON_DIR).filter((f) => f.endsWith('.json')).sort() : [];
const lessons: { file: string; data: Lesson }[] = files.map((file) => ({
  file,
  data: JSON.parse(readFileSync(new URL(file, LESSON_DIR), 'utf8')) as Lesson,
}));
// 용어집 = glossary.json + glossary-parts/*.json (여러 작성자가 한 파일을 동시에 고쳐 서로 덮어쓰지 않게 나눠 쓴다)
const PARTS_DIR = new URL('./glossary-parts/', import.meta.url);
const glossarySources = [
  ...(existsSync(GLOSSARY) ? [GLOSSARY] : []),
  ...(existsSync(PARTS_DIR) ? readdirSync(PARTS_DIR).filter((f) => f.endsWith('.json')).sort().map((f) => new URL(f, PARTS_DIR)) : []),
];
const glossaryAll = glossarySources.flatMap((u) => normalizeGlossary(JSON.parse(readFileSync(u, 'utf8'))));
const glossaryTerms = new Set(glossaryAll.map((g) => g.term));

describe('glossary', () => {
  it('no term is defined twice across glossary files', () => {
    const seen = new Map<string, number>();
    for (const g of glossaryAll) seen.set(g.term, (seen.get(g.term) ?? 0) + 1);
    expect([...seen].filter(([, n]) => n > 1).map(([t]) => t), '중복 용어').toEqual([]);
  });
});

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

      it('quiz has 3–8 questions, 3–4 options, answer in range, every why filled', () => {
        expect(data.quiz.length).toBeGreaterThanOrEqual(3);
        expect(data.quiz.length).toBeLessThanOrEqual(8);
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

      it('levels, worked examples and cert labels follow CONTENT_GUIDE', () => {
        const LV = ['basic', 'deep', 'expert'];
        for (const c of data.cards) {
          if (c.level !== undefined) expect(LV, c.title).toContain(c.level);
          if (c.kind === 'example') {
            expect(Array.isArray(c.steps) && c.steps.length > 0, `${c.title}: steps`).toBe(true);
            expect(typeof c.answer === 'string' && c.answer.trim().length > 0, `${c.title}: answer`).toBe(true);
          }
        }
        for (const q of data.quiz) {
          if (q.level !== undefined) expect(LV, q.id).toContain(q.level);
          for (const c of q.cert ?? []) expect(CERTS, q.id).toContain(c);
        }
        // 심화·전문 층이 있는 레슨(Part 2부터)은 퀴즈도 층마다 있어야 한다 — 계단이 끊기지 않게.
        if (data.cards.some((c) => c.level === 'deep' || c.level === 'expert')) {
          const n = (l: string) => data.quiz.filter((q) => (q.level ?? 'basic') === l).length;
          expect(n('basic'), 'basic 퀴즈').toBeGreaterThanOrEqual(3);
          expect(n('deep'), 'deep 퀴즈').toBeGreaterThanOrEqual(2);
          expect(n('expert'), 'expert 퀴즈').toBeGreaterThanOrEqual(1);
        }
      });

      it('«왜?» 꼬리물기: 형식·깊이·분량 (CONTENT_GUIDE §7)', () => {
        const LV = ['basic', 'deep', 'expert'];
        let nodes = 0, deepest = 0;
        const walk = (w: Why, d: number, where: string) => {
          nodes++; deepest = Math.max(deepest, d);
          expect(typeof w.q === 'string' && w.q.trim().endsWith('?'), `${where}: q 는 «?»로 끝난다 — ${w.q}`).toBe(true);
          expect(typeof w.a === 'string' && w.a.trim().length >= 20, `${where}: a 가 비었거나 너무 짧다 — ${w.q}`).toBe(true);
          if (w.level !== undefined) expect(LV, w.q).toContain(w.level);
          expect(d, `${where}: 깊이 5 초과 — ${w.q}`).toBeLessThanOrEqual(5);
          for (const m of w.more ?? []) walk(m, d + 1, where);
        };
        for (const c of data.cards) for (const w of c.whys ?? []) walk(w, 1, c.title);
        // 레슨마다 «왜?»가 충분히 있고, 적어도 한 줄은 세 단계 이상 꼬리를 문다
        expect(nodes, '«왜?» 질문 수(레슨당 12개 이상)').toBeGreaterThanOrEqual(12);
        expect(deepest, '가장 깊은 꼬리물기(3단계 이상)').toBeGreaterThanOrEqual(3);
      });

      it('every [[term]] in bodies exists in glossary.json', () => {
        const whyText = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(whyText)];
        const missing = data.cards.flatMap((c) => [c.body, ...(c.steps ?? []), ...(c.whys ?? []).flatMap(whyText)].flatMap(termsIn)).filter((t) => !glossaryTerms.has(t));
        expect([...new Set(missing)], `용어집에 없는 용어`).toEqual([]);
      });
    });
  }
});
