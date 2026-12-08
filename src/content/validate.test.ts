// 콘텐츠 검사 — 모든 과목의 레슨 JSON 을 fs 로 직접 읽는다(빌드 도구와 무관하게 «파일 그대로»를 본다).
// 같은 규칙을 과목마다 똑같이 건다: 연소·화학(lessons/) + subjects/<id>/lessons/ 전부.
import { describe, it, expect } from 'vitest';
import { CARD_KINDS, VISUAL_IDS } from '../lib/kinds';
import { termsIn } from '../lib/glossary';
import type { Why } from './schema';
import { CERTS } from './certs';
import { SUBJECTS, getSubject, lessonIdFor, subjectOfLesson } from './subjects';
import { allGlossary, allLessonFiles, subjectDirs } from './contentFiles';

const lessons = allLessonFiles();
const glossaryAll = allGlossary();
const glossaryTerms = new Set(glossaryAll.map((g) => g.term));

const SUBJECT_IDS = ['math', 'chem', 'elec', 'inst', 'fluid', 'thermo', 'mech', 'draw', 'matl', 'semi', 'safety', 'maint'];
const PREFIXES = ['MA', 'L', 'EL', 'IN', 'FL', 'TH', 'MD', 'DR', 'MT', 'SE', 'SF', 'MN'];

describe('subjects registry', () => {
  it('ids and lesson prefixes are exactly the fixed table (진도·복습 열쇠라 바꾸지 않는다)', () => {
    expect(SUBJECTS.map((s) => s.id)).toEqual(SUBJECT_IDS);
    expect(SUBJECTS.map((s) => s.prefix)).toEqual(PREFIXES);
    for (const s of SUBJECTS) {
      expect(s.title.trim().length, s.id).toBeGreaterThan(0);
      expect(s.description.trim().length, s.id).toBeGreaterThan(0);
    }
  });

  it('chem keeps its 35 planned lessons in Part 1–4 (7·10·11·7)', () => {
    const chem = getSubject('chem')!;
    expect(chem.parts.map((p) => p.no)).toEqual([1, 2, 3, 4]);
    expect(chem.parts.map((p) => p.lessons.length)).toEqual([7, 10, 11, 7]);
  });

  it('part numbers are unique positive integers per subject', () => {
    for (const s of SUBJECTS) {
      const nos = s.parts.map((p) => p.no);
      expect(new Set(nos).size, s.id).toBe(nos.length);
      for (const n of nos) expect(Number.isInteger(n) && n >= 1, `${s.id} part ${n}`).toBe(true);
    }
  });

  it('CERTS has no duplicates; every subject cert label is in CERTS', () => {
    expect(new Set(CERTS).size, 'CERTS 중복').toBe(CERTS.length);
    for (const s of SUBJECTS) for (const c of s.certs) expect(CERTS, `${s.id}: ${c}`).toContain(c);
  });

  it('every folder under src/content/subjects/ is a registered subject (chem 은 옛 자리 — 여기 두지 않는다)', () => {
    for (const d of subjectDirs()) {
      expect(SUBJECT_IDS, `모르는 과목 폴더 subjects/${d}`).toContain(d);
      expect(d, 'chem 은 src/content/lessons 에 둔다').not.toBe('chem');
    }
  });
});

describe('glossary', () => {
  it('no term is defined twice across glossary files of all subjects', () => {
    const seen = new Map<string, string[]>();
    for (const g of glossaryAll) seen.set(g.term, [...(seen.get(g.term) ?? []), g.file]);
    expect([...seen].filter(([, f]) => f.length > 1).map(([t, f]) => `${t} (${f.join(', ')})`), '중복 용어').toEqual([]);
  });

  it('entry subject (if written) is a registered subject', () => {
    const bad = glossaryAll.filter((g) => g.subject !== undefined && !SUBJECT_IDS.includes(g.subject)).map((g) => `${g.term}: ${g.subject}`);
    expect(bad, '모르는 과목').toEqual([]);
  });
});

describe('lesson content', () => {
  it('finds lesson files (0 is allowed while content is arriving)', () => {
    if (lessons.length === 0) console.warn('[validate] 레슨 JSON 이 아직 없음 — 부분 검사');
    expect(Array.isArray(lessons)).toBe(true);
  });

  it('lesson ids and quiz ids are unique across ALL subjects; file name matches id; quiz id = <lesson id>-…', () => {
    const ids = new Map<string, string>();
    const qids = new Map<string, string>();
    for (const { subject, file, data } of lessons) {
      const where = `${subject}/${file}`;
      expect(ids.has(data.id), `중복 레슨 id ${data.id} (${ids.get(data.id)} · ${where})`).toBe(false);
      ids.set(data.id, where);
      expect(file, `파일 이름과 id 불일치 ${where}`).toBe(`${data.id}.json`);
      for (const q of data.quiz) {
        expect(qids.has(q.id), `중복 문항 id ${q.id} (${qids.get(q.id)} · ${where})`).toBe(false);
        qids.set(q.id, where);
        expect(q.id.startsWith(`${data.id}-`), `문항 id 는 «${data.id}-»로 시작 — ${q.id}`).toBe(true);
      }
    }
  });

  for (const { subject: dir, file, data } of lessons) {
    const subject = getSubject(dir);
    describe(dir === 'chem' ? file : `subjects/${dir}/lessons/${file}`, () => {
      it('belongs to its subject folder: prefix·number·part follow subjects.ts', () => {
        expect(subject, `등록부에 없는 과목 ${dir}`).toBeDefined();
        expect(subjectOfLesson(data.id)?.id, `${data.id} 머리글자가 ${dir} 과목(${subject?.prefix})이 아님`).toBe(dir);
        expect(Number.isInteger(data.no) && data.no >= 1, 'no').toBe(true);
        expect(data.id).toBe(lessonIdFor(subject!, data.no));
        expect(subject!.parts.map((p) => p.no), `part ${data.part} 가 subjects.ts 의 ${dir} parts 에 없음`).toContain(data.part);
      });

      it('basic shape', () => {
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
          for (const c of q.cert ?? []) {
            expect(CERTS, q.id).toContain(c);
            expect(subject?.certs ?? [], `${q.id}: «${c}» 는 subjects.ts 의 ${dir} certs 에 없음`).toContain(c);
          }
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

      it('every [[term]] in bodies exists in the (all-subject) glossary', () => {
        const whyText = (w: Why): string[] => [w.q, w.a, ...(w.more ?? []).flatMap(whyText)];
        const missing = data.cards.flatMap((c) => [c.body, ...(c.steps ?? []), ...(c.whys ?? []).flatMap(whyText)].flatMap(termsIn)).filter((t) => !glossaryTerms.has(t));
        expect([...new Set(missing)], `용어집에 없는 용어`).toEqual([]);
      });
    });
  }
});
