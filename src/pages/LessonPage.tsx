// 레슨 보기 — 화면 한 장 = 카드 한 장. 이전/다음 단추, 좌우 밀기, 진행 점.
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as RPointerEvent } from 'react';
import { getLessonMeta } from '../content/load';
import { useLesson } from '../content/useContent';
import { Pending } from '../components/Pending';
import { KIND_LABEL } from '../lib/kinds';
import { RichText } from '../components/RichText';
import { Formula } from '../components/Formula';
import { Visual } from '../components/Visual';
import { TopBar } from '../components/TopBar';
import { markCompleted, useProgress } from '../lib/storage';
import { filterByLevel, nextLevelReveal, LEVEL_CHIP } from '../lib/level';
import { lessonLevel, raiseLessonLevel } from '../lib/lessonLevel';
import { LevelChip } from '../components/Chips';
import { WorkedExample } from '../components/WorkedExample';
import type { Level } from '../content/schema';
import { WhyChain } from '../components/WhyChain';
import { sanitizeWhys } from '../lib/whys';
import { subjectOfLesson } from '../content/subjects';
import { LESSON_TOOLS } from '../tools/lessonTools.gen';

// 풀이 카드와 마지막 카드에 «이 레슨을 도구로» — 도구 탭이 이 레슨 숫자를 그대로 다시 낸다(도구 테스트가 대조).
function LessonToolLinks({ id }: { id: string }) {
  const list = (LESSON_TOOLS[id] ?? []).slice(0, 3);
  if (list.length === 0) return null;
  return (
    <div className="lesson-tools">
      <div className="sources-title">도구로 직접 해 보기</div>
      {list.map((t) => (
        <a key={t.href} className="tool-row" href={t.href}>
          <span className="tool-ico" aria-hidden="true">⚙</span>
          <span className="l-title">{t.name}{t.tab && <span className="l-min">{t.tab} 탭</span>}</span>
          <span className="chev" aria-hidden="true">›</span>
        </a>
      ))}
    </div>
  );
}

export function LessonPage({ id }: { id: string }) {
  // 본문은 그 과목 묶음으로 받는다 — 받는 동안 제목은 목차에서
  const { data: lesson, loading, error, retry } = useLesson(id);
  const meta = getLessonMeta(id);
  // «목록» = 이 레슨의 과목 홈. 모르는 id 면 과목 고르기로.
  const subject = subjectOfLesson(id);
  const home = subject ? `#/s/${subject.id}` : '#/';
  const [idx, setIdx] = useState(0);
  const globalLevel = useProgress().prefs.level;
  const [, bumpLocal] = useState(0);
  const level = lessonLevel(id, globalLevel);
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => { window.scrollTo(0, 0); }, [idx]);

  const allCards = Array.isArray(lesson?.cards) ? lesson.cards : [];
  const cards = filterByLevel(allCards, level);
  const reveal = nextLevelReveal(allCards, level);
  const total = cards.length;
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

  if (loading || error) {
    return (
      <main className="page">
        <TopBar title={meta ? `${meta.no}. ${meta.title}` : '레슨'} back={home} kicker={subject?.title} />
        <Pending error={error} retry={retry} />
      </main>
    );
  }

  if (!lesson) {
    return (
      <main className="page">
        <TopBar title="레슨" back={home} kicker={subject?.title} />
        <p className="empty">이 레슨은 아직 준비 중이에요.</p>
        <a className="btn btn-wide" href={home}>목록으로</a>
      </main>
    );
  }

  if (total === 0) {
    return (
      <main className="page">
        <TopBar title={`${lesson.no}. ${lesson.title}`} back={home} kicker={subject?.title} />
        <p className="empty">카드가 아직 없어요.</p>
      </main>
    );
  }

  const cur = Math.min(idx, total - 1);
  const card = cards[cur];
  const last = cur >= total - 1;
  // «기초 카드의 끝» = 마지막 기초 카드(대개 정리 카드). 거기서 숨은 심화·전문 카드를 열어 준다.
  const lastBasicIdx = cards.reduce((acc, c, i) => ((c.level ?? 'basic') === 'basic' ? i : acc), -1);
  const whys = sanitizeWhys(card.whys);
  const showReveal = reveal && (cur === lastBasicIdx || last);

  const raise = (to: Level) => {
    raiseLessonLevel(lesson.id, to);
    const before = new Set(cards);
    const after = filterByLevel(allCards, lessonLevel(lesson.id, globalLevel));
    const first = after.findIndex((c) => !before.has(c));
    bumpLocal((n) => n + 1);
    setIdx(first >= 0 ? first : cur);
  };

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
      <TopBar title={`${lesson.no}. ${lesson.title}`} back={home} kicker={subject?.title} />
      <div className="dots" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={cur + 1} aria-label={`카드 ${cur + 1} / ${total}`}>
        {cards.map((c, i) => (
          <button key={i} type="button" className={`dot${i === cur ? ' on' : i < cur ? ' past' : ''}${c.level && c.level !== 'basic' ? ` dot-${c.level}` : ''}`} onClick={() => setIdx(i)} aria-label={`${i + 1}번 카드${c.level && c.level !== 'basic' ? ` (${LEVEL_CHIP[c.level as Level] ?? ''})` : ''}`} />
        ))}
      </div>

      <article className="card" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { start.current = null; }} key={`${cur}-${level}`}>
        <div className="card-head">
          <span className="chips-row">
            <span className={`kind kind-${card.kind}`}>{KIND_LABEL[card.kind] ?? card.kind}</span>
            <LevelChip level={card.level} />
          </span>
          <span className="muted small">{cur + 1} / {total}</span>
        </div>
        <h2 className="card-title">{card.title}</h2>
        {card.visual && <Visual id={card.visual} />}
        {card.formula && <div className="formula" aria-label={card.formula}><Formula text={card.formula} /></div>}
        {card.kind === 'example' ? <WorkedExample card={card} /> : <RichText text={card.body ?? ''} />}
        {whys.length > 0 && <WhyChain whys={whys} level={level} lessonId={lesson.id} />}
        {(card.kind === 'example' || last) && <LessonToolLinks id={lesson.id} />}

        {showReveal && reveal && (
          <button type="button" className={`btn btn-wide btn-deeper lvb-${reveal.level}`} onClick={() => raise(reveal.level)}>
            {reveal.level === 'expert' ? '전문으로' : '심화로'} 더 들어가기 ({reveal.count}장)
          </button>
        )}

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
              <button type="button" className="btn btn-primary btn-wide" onClick={() => { markCompleted(lesson.id, 0, 0); location.hash = home; }}>레슨 마치기</button>
            )}
          </div>
        )}
      </article>

      <nav className="pager">
        <button type="button" className="btn" onClick={() => go(-1)} disabled={cur === 0}>‹ 이전</button>
        <button type="button" className="btn btn-primary" onClick={() => go(1)} disabled={last}>다음 ›</button>
      </nav>
    </main>
  );
}
