// 나눠 싣기 검사 — 첫 화면 목차(lessonIndex, indexPlugin 이 빌드 때 만든다)와 과목별 본문(loadSubject)이
// 파일 그대로(contentFiles, fs)와 같은지. 목차는 파일에서 «그때그때» 만들어 낡을 수 없지만, 줄이는 규칙(lessonMeta)이
// 화면 판정(lib/whys 등)과 어긋나거나 플러그인이 빠지면 여기서 붉게 뜬다.
import { describe, expect, it } from 'vitest';
import {
  findQuiz, getLessonByNo, getLessonMeta, hasQuiz, lessonIndex, lessonsOf, loadAll, loadGlossary, loadLesson, loadSubject,
  nextLesson, peekLesson, peekQuiz, quizLessonId,
} from './load';
import { hasWhys, isLessonLike, lessonMeta } from './lessonMeta';
import { allGlossary, lessonFiles, summaryFiles } from './contentFiles';
import { SUBJECTS, subjectOfLesson } from './subjects';
import { sanitizeWhys } from '../lib/whys';
import { hasSummary, loadSummary, normalizeSummary, peekSummary } from '../lib/summaries';

/** 화면에 오를 레슨 파일 — 레슨 형식이고 머리글자가 그 폴더의 과목인 것(load.ts 와 같은 규칙) */
const shown = (subjectId: string) => lessonFiles(subjectId)
  .map((f) => f.data)
  .filter((d) => isLessonLike(d) && subjectOfLesson(d.id)?.id === subjectId)
  .sort((a, b) => a.no - b.no);

describe('lessonMeta', () => {
  it('레슨이 아니면 null', () => {
    expect(lessonMeta(null)).toBeNull();
    expect(lessonMeta({ id: 'L01', no: 1 })).toBeNull();
    expect(lessonMeta({ id: 'L01', no: '1', cards: [], quiz: [] })).toBeNull();
  });
  it('본문 없이 목차만 — 문항 id·자격증 라벨·왜? 유무', () => {
    const m = lessonMeta({
      id: 'L99', no: 99, part: 4, title: '제목', minutes: 7, newTerms: ['x'],
      cards: [{ title: 'a', body: '긴 본문', whys: [{ q: '  ', a: 'x' }] }, { title: 'b', whys: [{ q: '왜?', a: '그래서' }] }],
      quiz: [{ id: 'L99-q1', cert: ['A', 3, 'B'] }, { id: 'L99-q2' }, { noid: true }],
    });
    expect(m).toEqual({ id: 'L99', no: 99, part: 4, title: '제목', minutes: 7, whys: true, quiz: [{ id: 'L99-q1', cert: ['A', 'B'] }, { id: 'L99-q2' }] });
    expect(JSON.stringify(m)).not.toContain('긴 본문');
  });
  it('hasWhys 는 lib/whys 의 sanitizeWhys 맨 윗단과 같다(모든 레슨 카드로 대조)', () => {
    const samples: unknown[] = [undefined, null, [], [{ q: 'a' }], [{ q: ' ', a: '' }], [{ q: 'x', a: '' }], [1, { q: 'y', a: 'z' }], 'str'];
    for (const s of SUBJECTS) for (const l of shown(s.id)) for (const c of l.cards) samples.push(c?.whys);
    for (const w of samples) expect(hasWhys(w), JSON.stringify(w)?.slice(0, 80)).toBe(sanitizeWhys(w).length > 0);
  });
});

describe('목차(lessonIndex) = 파일 그대로', () => {
  for (const s of SUBJECTS) {
    it(`${s.id}: 레슨 목록·목차 한 줄이 파일과 같다`, () => {
      const files = shown(s.id);
      expect(lessonsOf(s.id).map((l) => l.id)).toEqual(files.map((l) => l.id));
      for (const f of files) expect(getLessonMeta(f.id)).toEqual(lessonMeta(f));
    });
  }
  it('목차는 과목 순서 → 번호 순', () => {
    const order = SUBJECTS.flatMap((s) => lessonsOf(s.id).map((l) => l.id));
    expect(lessonIndex.map((l) => l.id)).toEqual(order);
  });
  it('번호·다음 레슨·문항 주인', () => {
    const first = lessonIndex[0];
    if (!first) return;
    const subj = subjectOfLesson(first.id)!.id;
    expect(getLessonByNo(first.no, subj)?.id).toBe(first.id);
    expect(nextLesson(first.id)?.id).toBe(lessonsOf(subj)[1]?.id);
    for (const q of first.quiz) { expect(hasQuiz(q.id)).toBe(true); expect(quizLessonId(q.id)).toBe(first.id); }
    expect(hasQuiz('ZZ00-q1')).toBe(false);
  });
});

describe('본문은 과목별로 필요할 때', () => {
  for (const s of SUBJECTS) {
    it(`${s.id}: loadSubject = 파일 그대로(번호 순)`, async () => {
      const got = await loadSubject(s.id);
      expect(got).toEqual(shown(s.id));
      expect(await loadSubject(s.id)).toBe(got); // 한 번 받으면 기억
    });
  }
  it('loadLesson · findQuiz · peek', async () => {
    const first = lessonIndex[0];
    expect(await loadLesson('ZZ99')).toBeUndefined();
    expect(await findQuiz('ZZ99-q1')).toBeUndefined();
    if (!first) return;
    const l = await loadLesson(first.id);
    expect(l?.id).toBe(first.id);
    expect(peekLesson(first.id)).toBe(l);
    const q = first.quiz[0];
    if (q) {
      const ref = await findQuiz(q.id);
      expect(ref?.lesson.id).toBe(first.id);
      expect(ref?.quiz.id).toBe(q.id);
      expect(peekQuiz(q.id)).toEqual(ref);
    }
  });
  it('loadAll = 모든 과목, 목차와 같은 순서', async () => {
    expect((await loadAll()).map((l) => l.id)).toEqual(lessonIndex.map((l) => l.id));
  });
});

describe('용어집 · 요약도 필요할 때', () => {
  it('loadGlossary = 모든 과목 용어(같은 용어는 한 번)', async () => {
    const g = await loadGlossary();
    const terms = [...new Set(allGlossary().map((e) => e.term))].sort();
    expect(g.list.map((e) => e.term).sort()).toEqual(terms);
    for (const e of g.list) { expect(g.map.get(e.term)).toBe(e); expect(typeof e.subject).toBe('string'); }
  });
  for (const s of SUBJECTS) {
    it(`${s.id}: 요약 파일이 있으면 hasSummary · loadSummary 가 같은 내용`, async () => {
      for (const f of summaryFiles(s.id)) {
        const n = Number(/^P(\d+)\.json$/.exec(f.file)![1]);
        expect(hasSummary(n, s.id)).toBe(true);
        const got = await loadSummary(n, s.id);
        expect(got).toEqual(normalizeSummary(f.data, n));
        expect(peekSummary(n, s.id)).toBe(got);
      }
      expect(hasSummary(999, s.id)).toBe(false);
      expect(await loadSummary(999, s.id)).toBeUndefined();
    });
  }
});
