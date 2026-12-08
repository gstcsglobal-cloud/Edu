// 레슨·용어집 읽기 — 두 층이다.
//   1) 목차(lessonIndex): 레슨마다 id·번호·파트·제목·분·문항 id·자격증 라벨만. 첫 화면 묶음에 들어가 바로(동기로) 쓴다.
//   2) 본문(카드·문항 전체)·용어집: 과목별 묶음으로 필요할 때 받는다(loadSubject · loadLesson · loadAll · loadGlossary).
// 레슨이 224강으로 늘어도 첫 화면·한 과목이 «모든 과목 본문»을 받지 않게 하려는 것(오프라인은 서비스 워커가 묶음을 모두 미리 받아 둔다).
// 파일이 하나도 없거나 일부만 있어도 화면이 떠야 한다 — import.meta.glob 은 «맞는 파일이 없으면 빈 객체»다.
// 과목은 레슨 id 의 머리글자로 정한다(subjects.ts). 연소·화학은 옛 자리(./lessons), 다른 과목은 ./subjects/<id>/lessons.
import type { GlossaryEntry, Lesson, Quiz } from './schema';
import type { LessonMeta } from './lessonMeta';
import { isLessonLike } from './lessonMeta';
import { normalizeGlossary } from '../lib/glossary';
import {
  SUBJECTS, getSubject, plannedCurriculum, plannedCount, subjectOfLesson,
  type CurriculumItem, type CurriculumPart, type Subject,
} from './subjects';

export type { CurriculumItem, CurriculumPart, LessonMeta };

/** 파일이 놓인 자리의 과목 id — ./lessons/* · ./glossary* = chem, ./subjects/<id>/… = <id> */
export function dirSubject(path: string): string {
  const m = /\/subjects\/([^/]+)\//.exec(path);
  return m ? m[1] : 'chem';
}

// ── 1) 목차 ─────────────────────────────────────────────────────────────
// query 는 indexPlugin 이 받아 «목차 한 줄»만 내보낸다(본문 글자는 첫 화면 묶음에 들어가지 않는다).
const metaMods = import.meta.glob(['./lessons/*.json', './subjects/*/lessons/*.json'], { eager: true, import: 'default', query: '?lesson-index' }) as Record<string, LessonMeta | null>;

const subjectOrder = new Map<string, number>(SUBJECTS.map((s, i) => [s.id, i]));
const orderOf = (id: string) => subjectOrder.get(subjectOfLesson(id)?.id ?? '') ?? 99;

/** 화면에 올릴 레슨인가 — 머리글자가 등록부에 없거나 다른 과목 폴더에 놓인 레슨은 진도 열쇠가 엉키므로 뺀다(검사도 잡는다). */
function belongs(path: string, id: string, warn = true): boolean {
  if (subjectOfLesson(id)?.id === dirSubject(path)) return true;
  if (warn) console.warn(`[learn] 과목과 맞지 않는 레슨이라 건너뜀: ${path}`);
  return false;
}

/** 모든 과목의 레슨 목차 — 과목 순서(subjects.ts) → 번호 순. */
export const lessonIndex: LessonMeta[] = Object.entries(metaMods)
  .filter(([path, m]) => {
    if (!m) { console.warn(`[learn] 레슨 형식이 아니어서 건너뜀: ${path}`); return false; }
    return belongs(path, m.id);
  })
  .map(([, m]) => m as LessonMeta)
  .sort((a, b) => orderOf(a.id) - orderOf(b.id) || a.no - b.no);

const metaById = new Map(lessonIndex.map((l) => [l.id, l]));
const metaBySubject = new Map<string, LessonMeta[]>(SUBJECTS.map((s) => [s.id, []]));
for (const l of lessonIndex) metaBySubject.get(subjectOfLesson(l.id)?.id ?? '')?.push(l);
const quizOwner = new Map<string, string>();
for (const l of lessonIndex) for (const q of l.quiz) quizOwner.set(q.id, l.id);

/** 레슨 목차 한 줄(본문 없이 제목·번호·분 등) */
export function getLessonMeta(id: string): LessonMeta | undefined { return metaById.get(id); }
/** 한 과목의 레슨 목차(번호 순). 모르는 과목이면 빈 배열. */
export function lessonsOf(subjectId: string): LessonMeta[] { return metaBySubject.get(subjectId) ?? []; }
/** 과목 안의 번호로 찾기(기본 chem — 옛 호출 그대로) */
export function getLessonByNo(no: number, subjectId = 'chem'): LessonMeta | undefined {
  return lessonsOf(subjectId).find((l) => l.no === no);
}
/** 같은 과목 안의 다음 레슨 */
export function nextLesson(id: string): LessonMeta | undefined {
  const s = subjectOfLesson(id);
  if (!s) return undefined;
  const list = lessonsOf(s.id);
  const i = list.findIndex((l) => l.id === id);
  return i >= 0 ? list[i + 1] : undefined;
}
export function lessonSubject(id: string): Subject | undefined { return subjectOfLesson(id); }
/** 문항 id 가 지금 있는 레슨의 것인가(복습 수 세기 — 본문 없이) */
export function hasQuiz(quizId: string): boolean { return quizOwner.has(quizId); }
/** 문항이 든 레슨 id */
export function quizLessonId(quizId: string): string | undefined { return quizOwner.get(quizId); }

/** 과목 홈에 보일 목록 — 계획된 커리큘럼에 실제 레슨을 겹친다. 계획에 없는 번호의 레슨도 그 파트에 끼워 넣는다(버리지 않는다). */
export function curriculumOf(subjectId: string): CurriculumPart[] {
  const s = getSubject(subjectId);
  if (!s) return [];
  const parts = plannedCurriculum(s);
  for (const l of lessonsOf(s.id)) {
    let part = parts.find((p) => p.part === l.part);
    if (!part) { part = { part: l.part, title: `Part ${l.part}`, items: [] }; parts.push(part); }
    const it = part.items.find((x) => x.no === l.no);
    if (it) it.title = l.title;
    else part.items.push({ no: l.no, part: l.part, title: l.title });
  }
  for (const p of parts) p.items.sort((a, b) => a.no - b.no);
  return parts.sort((a, b) => a.part - b.part);
}

/** 과목의 레슨 수(계획과 실제를 겹친 목록의 길이 — 홈의 «완료 n / N») */
export function lessonTotal(subjectId: string): number {
  return curriculumOf(subjectId).reduce((n, p) => n + p.items.length, 0);
}

// 연소·화학의 옛 이름들 — 여러 화면·검사가 쓰므로 그대로 둔다.
export const CURRICULUM: CurriculumPart[] = curriculumOf('chem');
export const CURRICULUM_COUNT = plannedCount(getSubject('chem')!);

// ── 2) 본문 — 과목별 묶음(vite.config 의 manualChunks 가 lessons-<과목> 으로 묶는다) ──────────────
const bodyMods = import.meta.glob(['./lessons/*.json', './subjects/*/lessons/*.json'], { import: 'default' }) as Record<string, () => Promise<unknown>>;

const lessonCache = new Map<string, Lesson>();
const subjectCache = new Map<string, Lesson[]>();
const subjectLoading = new Map<string, Promise<Lesson[]>>();

/** 한 과목의 레슨 본문(번호 순). 한 번 받으면 기억한다. 모르는 과목이면 빈 배열. */
export function loadSubject(subjectId: string): Promise<Lesson[]> {
  const done = subjectCache.get(subjectId);
  if (done) return Promise.resolve(done);
  let p = subjectLoading.get(subjectId);
  if (!p) {
    const entries = Object.entries(bodyMods).filter(([path]) => dirSubject(path) === subjectId);
    p = Promise.all(entries.map(async ([path, get]) => {
      const v = await get();
      // 목차에서 뺀 레슨은 본문에서도 뺀다(두 층이 같은 목록을 보게 — 경고는 목차가 이미 남겼다)
      return isLessonLike(v) && metaById.has(v.id) && belongs(path, v.id, false) ? (v as unknown as Lesson) : undefined;
    })).then((list) => {
      const out = list.filter((l): l is Lesson => !!l).sort((a, b) => a.no - b.no);
      for (const l of out) lessonCache.set(l.id, l);
      subjectCache.set(subjectId, out);
      subjectLoading.delete(subjectId);
      return out;
    }, (e: unknown) => { subjectLoading.delete(subjectId); throw e; });
    subjectLoading.set(subjectId, p);
  }
  return p;
}

/** 여러 과목 본문을 한꺼번에 — 준 순서대로 이어 붙인다 */
export async function loadSubjects(ids: readonly string[]): Promise<Lesson[]> {
  const lists = await Promise.all(ids.map(loadSubject));
  return lists.flat();
}

/** 모든 과목의 레슨 본문(왜? 모아 보기·자격증·전체 복습처럼 과목을 가로지르는 화면에서만) — 과목 순서 → 번호 순 */
export function loadAll(): Promise<Lesson[]> { return loadSubjects(SUBJECTS.map((s) => s.id)); }
export function peekAll(): Lesson[] | undefined {
  const lists = SUBJECTS.map((s) => subjectCache.get(s.id));
  return lists.every((l) => !!l) ? (lists as Lesson[][]).flat() : undefined;
}

/** 레슨 하나의 본문(그 과목 묶음을 받는다). 없는 레슨이면 undefined. */
export async function loadLesson(id: string): Promise<Lesson | undefined> {
  const s = subjectOfLesson(id);
  if (!s || !metaById.has(id)) return undefined;
  await loadSubject(s.id);
  return lessonCache.get(id);
}

/** 이미 받은 본문만 동기로 — 아직이면 undefined(훅이 첫 그림을 깜빡이지 않게) */
export function peekLesson(id: string): Lesson | undefined { return lessonCache.get(id); }
export function peekSubject(subjectId: string): Lesson[] | undefined { return subjectCache.get(subjectId); }

export interface QuizRef { quiz: Quiz; lesson: Lesson }

/** 이미 받은 본문에서 문항 찾기 */
export function peekQuiz(id: string): QuizRef | undefined {
  const lid = quizOwner.get(id);
  const lesson = lid ? lessonCache.get(lid) : undefined;
  const quiz = lesson?.quiz.find((q) => q.id === id);
  return lesson && quiz ? { quiz, lesson } : undefined;
}

/** 문항 찾기 — 그 문항이 든 과목 묶음을 받는다 */
export async function findQuiz(id: string): Promise<QuizRef | undefined> {
  const lid = quizOwner.get(id);
  if (lid) await loadLesson(lid);
  return peekQuiz(id);
}

// ── 용어집 — 모든 과목 파일을 합친 한 벌(묶음 하나로 필요할 때) ─────────────────────────
// = (chem) glossary.json + glossary-parts/*.json + (그 밖의 과목) subjects/<id>/glossary/*.json.
// 용어는 모든 과목을 통틀어 하나뿐이다([[용어]] 는 과목을 넘어 찾는다). 같은 용어는 먼저 나온 것이 이긴다(검사가 중복을 잡는다).
const glossaryMods = import.meta.glob(['./glossary.json', './glossary-parts/*.json', './subjects/*/glossary/*.json'], { import: 'default' }) as Record<string, () => Promise<unknown>>;
const glossaryRank = (k: string) => (k === './glossary.json' ? 0 : k.startsWith('./glossary-parts/') ? 1 : 2);

export interface Glossary { list: GlossaryEntry[]; map: Map<string, GlossaryEntry> }
let glossaryDone: Glossary | undefined;
let glossaryLoading: Promise<Glossary> | undefined;

export function loadGlossary(): Promise<Glossary> {
  if (glossaryDone) return Promise.resolve(glossaryDone);
  if (!glossaryLoading) {
    const keys = Object.keys(glossaryMods).sort((a, b) => glossaryRank(a) - glossaryRank(b) || a.localeCompare(b));
    glossaryLoading = Promise.all(keys.map((k) => glossaryMods[k]())).then((raws) => {
      const seen = new Set<string>();
      const list = raws
        .flatMap((raw, i) => normalizeGlossary(raw).map((g) => (g.subject ? g : { ...g, subject: dirSubject(keys[i]) })))
        .filter((g) => (seen.has(g.term) ? false : (seen.add(g.term), true)));
      glossaryDone = { list, map: new Map(list.map((g) => [g.term, g])) };
      return glossaryDone;
    }, (e: unknown) => { glossaryLoading = undefined; throw e; });
  }
  return glossaryLoading;
}
export function peekGlossary(): Glossary | undefined { return glossaryDone; }
