// 본문을 기다리는 화면용 훅 — 이미 받은 것은 첫 그림부터 바로(깜빡임 없이), 아니면 받는 동안 «불러오는 중».
// 받다가 실패하면(오프라인에서 아직 안 받은 묶음 등) error 를 돌려준다 — 화면은 «다시 시도»를 보인다.
import { useEffect, useState } from 'react';
import type { GlossaryEntry, Lesson, PartSummary } from './schema';
import {
  loadAll, loadGlossary, loadLesson, loadSubject, loadSubjects,
  peekAll, peekGlossary, peekLesson, peekSubject, type Glossary,
} from './load';
import { loadSummary, peekSummary } from '../lib/summaries';

export interface Loaded<T> { data: T | undefined; loading: boolean; error: unknown; retry: () => void }

/** key 가 바뀌면 다시 받는다. peek 가 값을 주면 받지 않는다(data 가 undefined 인 «없음»은 load 로 확인). */
export function useLoaded<T>(key: string, peek: () => T | undefined, load: () => Promise<T>): Loaded<T> {
  const [state, setState] = useState<{ key: string; data: T | undefined; done: boolean; error: unknown; n: number }>(() => {
    const v = peek();
    return { key, data: v, done: v !== undefined, error: undefined, n: 0 };
  });
  const cur = state.key === key ? state : (() => { const v = peek(); return { key, data: v, done: v !== undefined, error: undefined, n: state.n }; })();
  if (cur !== state) setState(cur);

  useEffect(() => {
    if (cur.done) return;
    let live = true;
    load().then(
      (data) => { if (live) setState((s) => (s.key === key ? { ...s, data, done: true, error: undefined } : s)); },
      (error: unknown) => {
        console.warn('[learn] 콘텐츠를 받지 못함', error);
        if (live) setState((s) => (s.key === key ? { ...s, done: true, error } : s));
      },
    );
    return () => { live = false; };
    // n 이 바뀌면(다시 시도) 다시 받는다
  }, [key, cur.n, cur.done]);

  return {
    data: cur.data,
    loading: !cur.done,
    error: cur.error,
    retry: () => setState((s) => ({ ...s, done: false, error: undefined, n: s.n + 1 })),
  };
}

export function useLesson(id: string): Loaded<Lesson | undefined> {
  return useLoaded<Lesson | undefined>(`lesson:${id}`, () => peekLesson(id), () => loadLesson(id));
}
export function useSubjectLessons(subjectId: string): Loaded<Lesson[]> {
  return useLoaded(`subject:${subjectId}`, () => peekSubject(subjectId), () => loadSubject(subjectId));
}
/** 과목을 주면 그 과목만, 아니면 모든 과목 본문 */
export function useLessons(subjectId?: string): Loaded<Lesson[]> {
  return useLoaded(`lessons:${subjectId ?? '*'}`,
    () => (subjectId ? peekSubject(subjectId) : peekAll()),
    () => (subjectId ? loadSubject(subjectId) : loadAll()));
}
/** 여러 과목(복습처럼 «때가 된 문항이 있는 과목만») */
export function useSubjectsLessons(ids: readonly string[]): Loaded<Lesson[]> {
  const key = ids.join(',');
  return useLoaded(`subjects:${key}`, () => {
    const lists = ids.map((id) => peekSubject(id));
    return lists.every((l) => !!l) ? (lists as Lesson[][]).flat() : undefined;
  }, () => loadSubjects(ids));
}
export function useGlossary(): Loaded<Glossary> {
  return useLoaded('glossary', peekGlossary, loadGlossary);
}
export function useSummary(part: number, subjectId: string): Loaded<PartSummary | undefined> {
  return useLoaded<PartSummary | undefined>(`summary:${subjectId}/${part}`, () => peekSummary(part, subjectId), () => loadSummary(part, subjectId));
}
export type { GlossaryEntry };
