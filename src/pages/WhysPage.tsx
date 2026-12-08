// «왜?» 모아 보기 — #/whys(모든 과목) · #/whys/<과목>. 모든 레슨 카드의 꼬리 질문을 레슨별로 모아 찾는다(용어집과 같은 찾기 규칙).
// 빈 검색이면 맨 위 질문만 보이고, 누르면 레슨 카드와 같은 꼬리물기 화면이 그 자리에서 열린다.
import { useDeferredValue, useMemo, useState } from 'react';
import { lessonIndex } from '../content/load';
import type { Lesson } from '../content/schema';
import { useLessons } from '../content/useContent';
import { Pending } from '../components/Pending';
import { getSubject, subjectOfLesson } from '../content/subjects';
import { TopBar } from '../components/TopBar';
import { SubjectChips } from '../components/SubjectChips';
import { InlineText } from '../components/RichText';
import { LevelChip } from '../components/Chips';
import { WhyChain } from '../components/WhyChain';
import { autoChem } from '../components/Formula';
import { useProgress } from '../lib/storage';
import { collectWhys, groupByLesson, indexWhys, searchWhys, whyKey, type WhyEntry } from '../lib/whys';
import { useWhyRead } from '../lib/whyRead';

const entryId = (e: WhyEntry) => `${e.lessonId}:${e.cardIndex}:${e.path.join('.')}`;

// 과목 칩은 목차로(본문 없이) — 본문은 이 화면을 열 때 그 과목(또는 모든 과목) 묶음을 받는다.
const subjectsWithWhys = new Set<string>(lessonIndex.filter((l) => l.whys).map((l) => subjectOfLesson(l.id)?.id ?? ''));
const NONE: Lesson[] = [];

export function WhysPage({ subject }: { subject?: string }) {
  const subj = getSubject(subject);
  const level = useProgress().prefs.level;
  const read = useWhyRead();
  const body = useLessons(subj?.id);
  const lessons = body.data ?? NONE;
  const all = useMemo(() => collectWhys(lessons), [lessons]);
  const index = useMemo(() => indexWhys(all), [all]);
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const list = useMemo(() => searchWhys(index, dq), [index, dq]);
  const groups = useMemo(() => groupByLesson(list), [list]);
  const [open, setOpen] = useState<string | null>(null);
  const searching = dq.trim() !== '';
  const readCount = all.filter((e) => read.has(whyKey(e.lessonId, e.why.q))).length;

  return (
    <main className="page">
      <TopBar title={subj ? `왜? · ${subj.title}` : '왜? 모아 보기'} back={subj ? `#/s/${subj.id}` : '#/'} />
      <SubjectChips base="#/whys" current={subj?.id} has={(id) => subjectsWithWhys.has(id)} />
      <div className="gl-search">
        <label htmlFor="why-q" className="sr-only">질문 찾기</label>
        <input id="why-q" className="gl-input" type="search" inputMode="search" enterKeyHint="search" autoComplete="off"
          placeholder="질문·답 찾기 (예: 산소, CO2, ㅅㅅ)" value={q} onChange={(e) => { setQ(e.target.value); setOpen(null); }} />
        {q && <button type="button" className="mini gl-clear" aria-label="지우기" onClick={() => { setQ(''); setOpen(null); }}>×</button>}
      </div>
      {body.data && <p className="muted small gl-count" aria-live="polite">
        {searching ? `«${dq.trim()}» ${list.length}개 / 전체 ${all.length}개` : `질문 ${all.length}개 (꼬리 포함) · 읽음 ${readCount}`}
      </p>}

      {!body.data ? (
        <Pending error={body.error} retry={body.retry} />
      ) : all.length === 0 ? (
        <p className="empty">아직 모인 질문이 없어요. 레슨에 «왜?» 질문이 붙으면 여기에 모여요.</p>
      ) : list.length === 0 ? (
        <p className="empty">맞는 질문이 없어요. 띄어쓰기 없이, 또는 초성(ㅅㅅ)으로 찾아 보세요.</p>
      ) : (
        groups.map((g) => {
          const first = g.items[0];
          return (
            <section key={g.lessonId} className="why-group">
              <div className="why-group-head">
                <h2>{autoChem(`${first.lessonNo}. ${first.lessonTitle}`)}{!subj && subjectsWithWhys.size > 1 && <span className="subj-tag">{subjectOfLesson(g.lessonId)?.title}</span>}</h2>
                <a className="why-go" href={`#/lesson/${g.lessonId}`}>레슨으로 ›</a>
              </div>
              <ul className="why-list">
                {g.items.map((e) => {
                  const id = entryId(e);
                  const isOpen = open === id;
                  const done = read.has(whyKey(e.lessonId, e.why.q));
                  const tail = e.why.more?.length ?? 0;
                  return (
                    <li key={id} className="why-row">
                      {isOpen ? (
                        <WhyChain whys={e.root} level={level} lessonId={e.lessonId} initialPath={e.path}
                          onCloseRoot={() => setOpen(null)} title={`왜? · ${e.cardTitle}`} />
                      ) : (
                        <button type="button" className={`why-chip why-chip-wide${done ? ' why-read' : ''}`} onClick={() => setOpen(id)}>
                          {searching && e.depth > 1 && (
                            <span className="why-ctx">{e.trail.slice(0, -1).map((t, i) => <span key={i}><InlineText text={t} /> › </span>)}</span>
                          )}
                          <span className="why-chip-q"><InlineText text={e.why.q} /></span>
                          <span className="why-chip-meta" aria-hidden="true">
                            <span className="why-card">{e.cardTitle}</span>
                            <LevelChip level={e.why.level} />
                            {tail > 0 && <span className="why-tail">+{tail}</span>}
                            {done && <span className="why-tick">✓</span>}
                          </span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}
    </main>
  );
}
