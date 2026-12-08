// 레슨·용어집 읽기 — 파일이 하나도 없거나 일부만 있어도 화면이 떠야 한다.
// import.meta.glob 은 «맞는 파일이 없으면 빈 객체»라서 용어집도 glob 으로 읽는다(파일이 없어도 빌드가 깨지지 않게).
// 과목은 레슨 id 의 머리글자로 정한다(subjects.ts). 연소·화학은 옛 자리(./lessons), 다른 과목은 ./subjects/<id>/lessons.
import type { GlossaryEntry, Lesson, Quiz } from './schema';
import { normalizeGlossary } from '../lib/glossary';
import {
  SUBJECTS, getSubject, plannedCurriculum, plannedCount, subjectOfLesson,
  type CurriculumItem, type CurriculumPart, type Subject,
} from './subjects';

export type { CurriculumItem, CurriculumPart };

function isLessonLike(v: unknown): v is Lesson {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return typeof o.id === 'string' && typeof o.no === 'number' && Array.isArray(o.cards) && Array.isArray(o.quiz);
}

const lessonMods = import.meta.glob(['./lessons/*.json', './subjects/*/lessons/*.json'], { eager: true, import: 'default' }) as Record<string, unknown>;

/** 파일이 놓인 자리의 과목 id — ./lessons/* · ./glossary* = chem, ./subjects/<id>/… = <id> */
function dirSubject(path: string): string {
  const m = /\/subjects\/([^/]+)\//.exec(path);
  return m ? m[1] : 'chem';
}

const subjectOrder = new Map<string, number>(SUBJECTS.map((s, i) => [s.id, i]));
const orderOf = (l: Lesson) => subjectOrder.get(subjectOfLesson(l.id)?.id ?? '') ?? 99;

/** 모든 과목의 레슨 — 과목 순서(subjects.ts) → 번호 순. */
export const lessons: Lesson[] = Object.entries(lessonMods)
  .filter(([path, v]) => {
    if (!isLessonLike(v)) { console.warn(`[learn] 레슨 형식이 아니어서 건너뜀: ${path}`); return false; }
    // 머리글자가 등록부에 없거나 다른 과목 폴더에 놓인 레슨은 진도 열쇠가 엉키므로 화면에 올리지 않는다(검사도 잡는다).
    if (subjectOfLesson(v.id)?.id !== dirSubject(path)) { console.warn(`[learn] 과목과 맞지 않는 레슨이라 건너뜀: ${path}`); return false; }
    return true;
  })
  .map(([, v]) => v as Lesson)
  .sort((a, b) => orderOf(a) - orderOf(b) || a.no - b.no);

const lessonById = new Map(lessons.map((l) => [l.id, l]));
const lessonsBySubject = new Map<string, Lesson[]>(SUBJECTS.map((s) => [s.id, []]));
for (const l of lessons) lessonsBySubject.get(subjectOfLesson(l.id)?.id ?? '')?.push(l);

export function getLesson(id: string): Lesson | undefined { return lessonById.get(id); }
/** 한 과목의 레슨(번호 순). 모르는 과목이면 빈 배열. */
export function lessonsOf(subjectId: string): Lesson[] { return lessonsBySubject.get(subjectId) ?? []; }
/** 과목 안의 번호로 찾기(기본 chem — 옛 호출 그대로) */
export function getLessonByNo(no: number, subjectId = 'chem'): Lesson | undefined {
  return lessonsOf(subjectId).find((l) => l.no === no);
}
/** 같은 과목 안의 다음 레슨 */
export function nextLesson(id: string): Lesson | undefined {
  const s = subjectOfLesson(id);
  if (!s) return undefined;
  const list = lessonsOf(s.id);
  const i = list.findIndex((l) => l.id === id);
  return i >= 0 ? list[i + 1] : undefined;
}
export function lessonSubject(id: string): Subject | undefined { return subjectOfLesson(id); }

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

// 용어집 = (chem) glossary.json + glossary-parts/*.json + (그 밖의 과목) subjects/<id>/glossary/*.json.
// 용어는 모든 과목을 통틀어 하나뿐이다([[용어]] 는 과목을 넘어 찾는다). 같은 용어는 먼저 나온 것이 이긴다(검사가 중복을 잡는다).
const glossaryMods = import.meta.glob(['./glossary.json', './glossary-parts/*.json', './subjects/*/glossary/*.json'], { eager: true, import: 'default' }) as Record<string, unknown>;
const glossaryRank = (k: string) => (k === './glossary.json' ? 0 : k.startsWith('./glossary-parts/') ? 1 : 2);
export const glossaryList: GlossaryEntry[] = (() => {
  const keys = Object.keys(glossaryMods).sort((a, b) => glossaryRank(a) - glossaryRank(b) || a.localeCompare(b));
  const seen = new Set<string>();
  return keys
    .flatMap((k) => normalizeGlossary(glossaryMods[k]).map((g) => (g.subject ? g : { ...g, subject: dirSubject(k) })))
    .filter((g) => (seen.has(g.term) ? false : (seen.add(g.term), true)));
})();
export const glossary: Map<string, GlossaryEntry> = new Map(glossaryList.map((g) => [g.term, g]));

export interface QuizRef { quiz: Quiz; lesson: Lesson }
const quizIndex = new Map<string, QuizRef>();
for (const lesson of lessons) for (const quiz of lesson.quiz) quizIndex.set(quiz.id, { quiz, lesson });
export function findQuiz(id: string): QuizRef | undefined { return quizIndex.get(id); }
