// 용어집 — #/glossary(모든 과목) · #/glossary/<과목>. load.ts 가 모든 과목의 용어집 파일을 합친 목록(glossaryList) 그대로.
import { useDeferredValue, useMemo, useState } from 'react';
import { curriculumOf, getLesson, glossaryList } from '../content/load';
import { getSubject, parseLessonId, subjectOfLesson } from '../content/subjects';
import { TopBar } from '../components/TopBar';
import { SubjectChips } from '../components/SubjectChips';
import { autoChem } from '../components/Formula';
import { indexGlossary, isHangulTerm, searchGlossary } from '../lib/glossarySearch';

function plannedTitle(id: string): string | undefined {
  const s = subjectOfLesson(id);
  const no = parseLessonId(id)?.no;
  return s ? curriculumOf(s.id).flatMap((p) => p.items).find((it) => it.no === no)?.title : undefined;
}

function LessonRef({ id }: { id: string }) {
  const lesson = getLesson(id);
  const title = lesson?.title ?? plannedTitle(id) ?? '';
  const text = `${id}${title ? ` ${title}` : ''}`;
  return (
    <p className="gl-from">
      처음 나온 레슨:{' '}
      {lesson ? <a href={`#/lesson/${lesson.id}`}>{autoChem(text)}</a> : <span>{autoChem(text)} <span className="muted">(준비 중)</span></span>}
    </p>
  );
}

const subjectsWithTerms = new Set(glossaryList.map((g) => g.subject ?? 'chem'));

export function GlossaryPage({ subject }: { subject?: string }) {
  const subj = getSubject(subject);
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const source = useMemo(() => (subj ? glossaryList.filter((g) => (g.subject ?? 'chem') === subj.id) : glossaryList), [subj]);
  const index = useMemo(() => indexGlossary(source), [source]);
  const list = useMemo(() => searchGlossary(index, dq), [index, dq]);
  const firstLatin = dq.trim() ? -1 : list.findIndex((e) => !isHangulTerm(e.term));

  return (
    <main className="page">
      <TopBar title={subj ? `용어집 · ${subj.title}` : '용어집'} back={subj ? `#/s/${subj.id}` : '#/'} />
      <SubjectChips base="#/glossary" current={subj?.id} has={(id) => subjectsWithTerms.has(id)} />
      <div className="gl-search">
        <label htmlFor="gl-q" className="sr-only">용어 찾기</label>
        <input id="gl-q" className="gl-input" type="search" inputMode="search" enterKeyHint="search" autoComplete="off"
          placeholder="용어·설명 찾기 (예: 몰, LFL, ㅁㅂ)" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button type="button" className="mini gl-clear" aria-label="지우기" onClick={() => setQ('')}>×</button>}
      </div>
      <p className="muted small gl-count" aria-live="polite">
        {dq.trim() ? `«${dq.trim()}» ${list.length}개 / 전체 ${source.length}개` : `전체 ${source.length}개 · 가나다순, 영문·약어는 뒤에`}
      </p>
      {source.length === 0 ? (
        <p className="empty">이 과목의 용어는 아직 없어요. 레슨이 생기면 여기에 모여요.</p>
      ) : list.length === 0 ? (
        <p className="empty">맞는 용어가 없어요. 띄어쓰기 없이, 또는 초성(ㅁㅂ)으로 찾아 보세요.</p>
      ) : (
        <ul className="gl-list">
          {list.map((e, i) => (
            <li key={e.term} className={`gl-item${i === firstLatin ? ' gl-latin-start' : ''}`}>
              {i === firstLatin && <div className="gl-sep" aria-hidden="true">A–Z · 약어</div>}
              <h2 className="gl-term">{autoChem(e.term)}{!subj && subjectsWithTerms.size > 1 && <span className="subj-tag">{getSubject(e.subject ?? 'chem')?.title}</span>}</h2>
              <p className="gl-plain">{autoChem(e.plain)}</p>
              {e.lesson && <LessonRef id={e.lesson} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
