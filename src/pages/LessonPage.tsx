// 레슨 보기 — 화면 한 장 = 카드 한 장. 이전/다음 단추, 좌우 밀기, 진행 점.
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as RPointerEvent } from 'react';
import { getLesson } from '../content/load';
import { KIND_LABEL } from '../lib/kinds';
import { RichText } from '../components/RichText';
import { Formula } from '../components/Formula';
import { Visual } from '../components/Visual';
import { TopBar } from '../components/TopBar';
import { markCompleted } from '../lib/storage';

export function LessonPage({ id }: { id: string }) {
  const lesson = getLesson(id);
  const [idx, setIdx] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => { window.scrollTo(0, 0); }, [idx]);

  const total = lesson?.cards.length ?? 0;
  const go = (d: number) => setIdx((i) => Math.max(0, Math.min(total - 1, i + d)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.sheet')) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!lesson) {
    return (
      <main className="page">
        <TopBar title="레슨" />
        <p className="empty">이 레슨은 아직 준비 중이에요.</p>
        <a className="btn btn-wide" href="#/">목록으로</a>
      </main>
    );
  }

  if (total === 0) {
    return (
      <main className="page">
        <TopBar title={`${lesson.no}. ${lesson.title}`} />
        <p className="empty">카드가 아직 없어요.</p>
      </main>
    );
  }

  const card = lesson.cards[Math.min(idx, total - 1)];
  const last = idx >= total - 1;

  const onDown = (e: RPointerEvent<HTMLElement>) => {
    const t = e.target as Element;
    if (t.closest('[data-noswipe]')) { start.current = null; return; }
    start.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: RPointerEvent<HTMLElement>) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  const hasQuiz = lesson.quiz.length > 0;

  return (
    <main className="page lesson">
      <TopBar title={`${lesson.no}. ${lesson.title}`} />
      <div className="dots" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={idx + 1} aria-label={`카드 ${idx + 1} / ${total}`}>
        {lesson.cards.map((_, i) => (
          <button key={i} type="button" className={`dot${i === idx ? ' on' : i < idx ? ' past' : ''}`} onClick={() => setIdx(i)} aria-label={`${i + 1}번 카드`} />
        ))}
      </div>

      <article className="card" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { start.current = null; }} key={idx}>
        <div className="card-head">
          <span className={`kind kind-${card.kind}`}>{KIND_LABEL[card.kind] ?? card.kind}</span>
          <span className="muted small">{idx + 1} / {total}</span>
        </div>
        <h2 className="card-title">{card.title}</h2>
        {card.visual && <Visual id={card.visual} />}
        {card.formula && <div className="formula" aria-label={card.formula}><Formula text={card.formula} /></div>}
        <RichText text={card.body} />

        {last && (
          <div className="card-end">
            {lesson.sources && lesson.sources.length > 0 && (
              <div className="sources">
                <div className="sources-title">출처</div>
                <ul>{lesson.sources.map((s, i) => <li key={i}>{s}</li>)}</ul>
              </div>
            )}
            {hasQuiz ? (
              <a className="btn btn-primary btn-wide" href={`#/quiz/${lesson.id}`}>퀴즈 풀기</a>
            ) : (
              <button type="button" className="btn btn-primary btn-wide" onClick={() => { markCompleted(lesson.id, 0, 0); location.hash = '#/'; }}>레슨 마치기</button>
            )}
          </div>
        )}
      </article>

      <nav className="pager">
        <button type="button" className="btn" onClick={() => go(-1)} disabled={idx === 0}>‹ 이전</button>
        <button type="button" className="btn btn-primary" onClick={() => go(1)} disabled={last}>다음 ›</button>
      </nav>
    </main>
  );
}
