// 용어집 — #/glossary. glossary.json + glossary-parts/* 를 load.ts 가 합친 목록(glossaryList) 그대로.
import { useDeferredValue, useMemo, useState } from 'react';
import { CURRICULUM, getLesson, glossaryList } from '../content/load';
import { TopBar } from '../components/TopBar';
import { autoChem } from '../components/Formula';
import { indexGlossary, isHangulTerm, searchGlossary } from '../lib/glossarySearch';

const titleByNo = new Map(CURRICULUM.flatMap((p) => p.items).map((it) => [it.no, it.title]));

function LessonRef({ id }: { id: string }) {
  const lesson = getLesson(id);
  const no = Number(id.replace(/^\D+/, ''));
  const title = lesson?.title ?? titleByNo.get(no) ?? '';
  const text = `${id}${title ? ` ${title}` : ''}`;
  return (
    <p className="gl-from">
      처음 나온 레슨:{' '}
      {lesson ? <a href={`#/lesson/${lesson.id}`}>{autoChem(text)}</a> : <span>{autoChem(text)} <span className="muted">(준비 중)</span></span>}
    </p>
  );
}

export function GlossaryPage() {
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const index = useMemo(() => indexGlossary(glossaryList), []);
  const list = useMemo(() => searchGlossary(index, dq), [index, dq]);
  const firstLatin = dq.trim() ? -1 : list.findIndex((e) => !isHangulTerm(e.term));

  return (
    <main className="page">
      <TopBar title="용어집" />
      <div className="gl-search">
        <label htmlFor="gl-q" className="sr-only">용어 찾기</label>
        <input id="gl-q" className="gl-input" type="search" inputMode="search" enterKeyHint="search" autoComplete="off"
          placeholder="용어·설명 찾기 (예: 몰, LFL, ㅁㅂ)" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button type="button" className="mini gl-clear" aria-label="지우기" onClick={() => setQ('')}>×</button>}
      </div>
      <p className="muted small gl-count" aria-live="polite">
        {dq.trim() ? `«${dq.trim()}» ${list.length}개 / 전체 ${glossaryList.length}개` : `전체 ${glossaryList.length}개 · 가나다순, 영문·약어는 뒤에`}
      </p>
      {list.length === 0 ? (
        <p className="empty">맞는 용어가 없어요. 띄어쓰기 없이, 또는 초성(ㅁㅂ)으로 찾아 보세요.</p>
      ) : (
        <ul className="gl-list">
          {list.map((e, i) => (
            <li key={e.term} className={`gl-item${i === firstLatin ? ' gl-latin-start' : ''}`}>
              {i === firstLatin && <div className="gl-sep" aria-hidden="true">A–Z · 약어</div>}
              <h2 className="gl-term">{autoChem(e.term)}</h2>
              <p className="gl-plain">{autoChem(e.plain)}</p>
              {e.lesson && <LessonRef id={e.lesson} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
