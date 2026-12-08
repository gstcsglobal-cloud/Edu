// 콘텐츠 읽기 — content/<lang>/course.json 과 units/*.json 을 빌드 때 묶는다(파일만 더하면 코드 수정 없이 잡힌다).
import type { Course, Item, LangCode, Lesson, Unit } from './schema';
import { LANGS } from './schema';

const courseFiles = import.meta.glob<Course>('./content/*/course.json', { eager: true, import: 'default' });
const unitFiles = import.meta.glob<Unit>('./content/*/units/*.json', { eager: true, import: 'default' });

export interface ItemRef { item: Item; lesson: Lesson; unit: Unit; lang: LangCode }

export interface Library {
  courses: Map<LangCode, Course>;
  units: Map<string, Unit>;
  lessons: Map<string, { lesson: Lesson; unit: Unit }>;
  items: Map<string, ItemRef>;
  /** 언어별 모든 문항(보기 후보·검색용) */
  byLang: Map<LangCode, Item[]>;
  /** 읽은 파일 경로(검사용) */
  files: { courses: string[]; units: string[] };
}

export function buildLibrary(courses: Record<string, Course>, units: Record<string, Unit>): Library {
  const lib: Library = {
    courses: new Map(), units: new Map(), lessons: new Map(), items: new Map(), byLang: new Map(),
    files: { courses: Object.keys(courses), units: Object.keys(units) },
  };
  for (const c of Object.values(courses)) if (c && LANGS.includes(c.lang)) lib.courses.set(c.lang, c);
  for (const u of Object.values(units)) {
    if (!u || !u.id || !Array.isArray(u.lessons)) continue;
    lib.units.set(u.id, u);
    const all = lib.byLang.get(u.lang) ?? [];
    for (const l of u.lessons) {
      lib.lessons.set(l.id, { lesson: l, unit: u });
      for (const it of l.items) {
        if (!lib.items.has(it.id)) lib.items.set(it.id, { item: it, lesson: l, unit: u, lang: u.lang });
        all.push(it);
      }
    }
    lib.byLang.set(u.lang, all);
  }
  return lib;
}

let cached: Library | null = null;
export function library(): Library {
  if (!cached) cached = buildLibrary(courseFiles, unitFiles);
  return cached;
}

/** 단계 순서대로 단원 */
export function unitsOf(lib: Library, lang: LangCode): Unit[] {
  const c = lib.courses.get(lang);
  if (!c) return [];
  return c.stages.flatMap((s) => s.units.map((id) => lib.units.get(id)).filter((u): u is Unit => !!u));
}

/** 문항의 시험 꼬리표 — 문항에 적혀 있으면 그것, 없으면 단원 것 */
export function tagsOf(ref: ItemRef): string[] {
  return ref.item.tags ?? ref.unit.tags ?? [];
}
