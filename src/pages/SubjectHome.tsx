// 과목 홈 — #/s/<과목 id>. 그 과목의 파트·레슨 목록(진도)·도구·파트 요약. 연소·화학은 옛 첫 화면이 그대로 이리 왔다.
import { curriculumOf, findQuiz, getLessonByNo, lessonsOf, lessonTotal } from '../content/load';
import { getSubject, summaryHref, type SubjectTool } from '../content/subjects';
import { autoChem } from '../components/Formula';
import { TopBar } from '../components/TopBar';
import { LevelSetting } from '../components/LevelSetting';
import { useProgress } from '../lib/storage';
import { dueQuestions } from '../lib/srs';
import { hasSummary } from '../lib/summaries';

function ToolRow({ t }: { t: SubjectTool }) {
  return (
    <a className="tool-row" href={t.href}>
      <span className="tool-ico" aria-hidden="true">{t.ico}</span>
      <span className="l-title">{t.name}{t.sub && <span className="l-min">{autoChem(t.sub)}</span>}</span>
      <span className="chev" aria-hidden="true">›</span>
    </a>
  );
}

export function SubjectHome({ id }: { id: string }) {
  const progress = useProgress();
  const subject = getSubject(id);
  if (!subject) {
    return (
      <main className="page">
        <TopBar title="과목" back="#/" backLabel="과목" />
        <p className="empty">그런 과목은 없어요.</p>
      </main>
    );
  }
  const mine = lessonsOf(subject.id);
  const ids = new Set(mine.flatMap((l) => l.quiz.map((q) => q.id)));
  const due = dueQuestions(progress.srs, Date.now()).filter((q) => ids.has(q) && findQuiz(q));
  const doneCount = mine.filter((l) => progress.completed[l.id]).length;
  const total = lessonTotal(subject.id);
  const parts = curriculumOf(subject.id).filter((p) => p.items.length > 0 || hasSummary(p.part, subject.id));
  const hasCerts = mine.some((l) => l.quiz.some((q) => (q.cert ?? []).length > 0));

  const tiles: SubjectTool[] = [
    ...(subject.tools ?? []),
    { href: `#/glossary/${subject.id}`, name: '용어집', ico: '가' },
    { href: `#/whys/${subject.id}`, name: '왜? 모아 보기', ico: '?' },
    ...(hasCerts ? [{ href: `#/cert/${subject.id}`, name: '자격증 연습', ico: '✎' }] : []),
  ];

  return (
    <main className="page">
      <TopBar title={subject.title} back="#/" backLabel="과목" />
      <header className="subj-head">
        <p className="muted">{subject.description}</p>
        <p className="muted small">{total > 0 ? `완료 ${doneCount} / ${total} 레슨` : '레슨 준비 중'}</p>
      </header>

      {mine.length > 0 && <LevelSetting />}

      {mine.length > 0 && (
        <a className={`btn btn-wide review-btn ${due.length ? 'btn-primary' : ''}`} href={`#/review/${subject.id}`} aria-disabled={due.length === 0}>
          복습 {due.length}개
        </a>
      )}

      {mine.length > 0 && (
        <nav className="tools" aria-label="도구">
          <div className="tools-head">도구</div>
          <div className="tool-grid">
            {tiles.map((t) => (
              <a key={t.href} className="tool-tile" href={t.href}>
                <span className="tool-ico" aria-hidden="true">{t.ico}</span>
                <span className="tool-name">{t.name}</span>
              </a>
            ))}
          </div>
        </nav>
      )}

      {parts.length === 0 && (
        <section className="subj-empty">
          <p className="empty">이 과목은 레슨을 준비하고 있어요. 커리큘럼이 정해지면 여기에 레슨이 하나씩 생겨요.</p>
          <a className="btn btn-wide" href="#/">다른 과목 고르기</a>
        </section>
      )}

      {parts.map((part) => (
        <section key={part.part} className="part">
          <div className="part-head">
            <h2 className="part-title"><span className="part-no">Part {part.part}</span> {part.title}</h2>
            <a className="sum-link" href={summaryHref(subject.id, part.part)}>
              한 장 요약{!hasSummary(part.part, subject.id) && <span className="sum-link-sub"> · 준비 중</span>}
            </a>
          </div>
          <ol className="lesson-list">
            {part.items.map((it) => {
              const lesson = getLessonByNo(it.no, subject.id);
              if (!lesson) {
                return (
                  <li key={it.no} className="lesson-row locked" aria-disabled="true">
                    <span className="l-no">{it.no}</span>
                    <span className="l-title">{it.title}</span>
                    <span className="l-meta">준비 중</span>
                  </li>
                );
              }
              const done = !!progress.completed[lesson.id];
              const best = progress.best[lesson.id];
              return (
                <li key={it.no}>
                  <a className={`lesson-row${done ? ' done' : ''}`} href={`#/lesson/${lesson.id}`}>
                    <span className="l-no">{it.no}</span>
                    <span className="l-title">{lesson.title}<span className="l-min">{lesson.minutes}분</span></span>
                    <span className="l-meta">
                      {best && <span className="score">{best.correct}/{best.total}</span>}
                      {done ? <span className="check" aria-label="완료">✓</span> : <span className="chev" aria-hidden="true">›</span>}
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
          {(subject.partTools?.[part.part] ?? []).map((t) => <ToolRow key={t.href} t={t} />)}
        </section>
      ))}
    </main>
  );
}
