// 검사 전용 — 모든 과목의 콘텐츠 파일을 fs 로 «파일 그대로» 읽는다(빌드 도구와 무관하게). 화면 코드는 이것을 쓰지 않는다(load.ts).
// 자리 약속은 subjects.ts 머리말: chem = 옛 자리(lessons/ · glossary.json · glossary-parts/ · summaries/),
// 그 밖의 과목 = subjects/<id>/{lessons,glossary,summaries}/.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { normalizeGlossary } from '../lib/glossary';
import type { GlossaryEntry, Lesson, PartSummary } from './schema';

const HERE = new URL('./', import.meta.url);
export const SUBJECTS_DIR = new URL('./subjects/', HERE);

const jsonFiles = (dir: URL, re = /\.json$/): string[] => (existsSync(dir) ? readdirSync(dir).filter((f) => re.test(f)).sort() : []);
const readJson = (u: URL): unknown => JSON.parse(readFileSync(u, 'utf8'));

/** subjects/ 아래 폴더 이름들(등록부에 없는 이름도 그대로 — 검사가 잡는다) */
export function subjectDirs(): string[] {
  return existsSync(SUBJECTS_DIR) ? readdirSync(SUBJECTS_DIR).filter((d) => !d.includes('.')).sort() : [];
}

/** 과목의 폴더(chem 은 옛 자리) */
export function subjectRoot(subjectId: string): URL {
  return subjectId === 'chem' ? HERE : new URL(`./${subjectId}/`, SUBJECTS_DIR);
}

export interface LessonFile { subject: string; file: string; data: Lesson }

export function lessonFiles(subjectId: string): LessonFile[] {
  const dir = new URL('./lessons/', subjectRoot(subjectId));
  return jsonFiles(dir).map((file) => ({ subject: subjectId, file, data: readJson(new URL(file, dir)) as Lesson }));
}

/** 모든 과목의 레슨 파일 — chem + subjects/<dir>/lessons (폴더 이름 그대로) */
export function allLessonFiles(): LessonFile[] {
  return ['chem', ...subjectDirs()].flatMap(lessonFiles);
}

export interface GlossaryFileEntry extends GlossaryEntry { file: string }

/** 모든 과목의 용어집 — chem(glossary.json + glossary-parts/*) + subjects/<dir>/glossary/*. 중복도 그대로 돌려준다(검사용). */
export function allGlossary(): GlossaryFileEntry[] {
  const chemMain = new URL('./glossary.json', HERE);
  const sources: { url: URL; name: string; subject: string }[] = [
    ...(existsSync(chemMain) ? [{ url: chemMain, name: 'glossary.json', subject: 'chem' }] : []),
    ...jsonFiles(new URL('./glossary-parts/', HERE)).map((f) => ({ url: new URL(`./glossary-parts/${f}`, HERE), name: `glossary-parts/${f}`, subject: 'chem' })),
    ...subjectDirs().flatMap((d) => {
      const dir = new URL(`./${d}/glossary/`, SUBJECTS_DIR);
      return jsonFiles(dir).map((f) => ({ url: new URL(f, dir), name: `subjects/${d}/glossary/${f}`, subject: d }));
    }),
  ];
  return sources.flatMap((s) => normalizeGlossary(readJson(s.url)).map((g) => ({ subject: s.subject, ...g, file: s.name })));
}

export interface SummaryFile { subject: string; file: string; data: PartSummary }

export function summaryFiles(subjectId: string): SummaryFile[] {
  const dir = new URL('./summaries/', subjectRoot(subjectId));
  return jsonFiles(dir, /^P\d+\.json$/).map((file) => ({ subject: subjectId, file, data: readJson(new URL(file, dir)) as PartSummary }));
}
