// 복습 — 지금 때가 된 오답 문항을 레슨·과목을 가리지 않고 모아 푼다(#/review). #/review/<과목> 은 그 과목 것만.
// 시작 순간의 목록을 고정해 한 바퀴 돈다. 본문은 «때가 된 문항이 있는 과목»의 묶음만 받는다.
import { useState } from 'react';
import { hasQuiz, peekQuiz } from '../content/load';
import { useSubjectsLessons } from '../content/useContent';
import { Pending } from '../components/Pending';
import { getSubject, subjectOfLesson } from '../content/subjects';
import { SubjectChips } from '../components/SubjectChips';
import { getProgress, updateProgress } from '../lib/storage';
import { dueQuestions, recordRight, recordWrong } from '../lib/srs';
import { QuestionView } from '../components/QuestionView';
import { TopBar } from '../components/TopBar';

function snapshot(subject?: string): string[] {
  return dueQuestions(getProgress().srs, Date.now()).filter((id) => hasQuiz(id) && (!subject || subjectOfLesson(id)?.id === subject));
}

export function ReviewPage({ subject }: { subject?: string }) {
  const subj = getSubject(subject);
  const back = subj ? `#/s/${subj.id}` : '#/';
  const title = subj ? `복습 · ${subj.title}` : '복습';
  const [queue, setQueue] = useState<string[]>(() => snapshot(subj?.id));
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const need = [...new Set(queue.flatMap((id) => { const s = subjectOfLesson(id)?.id; return s ? [s as string] : []; }))].sort();
  const body = useSubjectsLessons(need);

  if (queue.length === 0) {
    return (
      <main className="page">
        <TopBar title={title} back={back} />
        <SubjectChips base="#/review" current={subj?.id} has={(id) => snapshot(id).length > 0} />
        <p className="empty">지금 복습할 문제가 없어요. 퀴즈에서 틀린 문제가 여기로 와요.</p>
        <a className="btn btn-wide" href={back}>목록으로</a>
      </main>
    );
  }

  if (i >= queue.length) {
    const more = snapshot(subj?.id);
    return (
      <main className="page">
        <TopBar title={title} back={back} />
        <section className="result">
          <div className="result-score">{right} / {queue.length}</div>
          <p>맞힌 문제는 다음 복습 날짜가 뒤로 밀리고, 틀린 문제는 처음 칸으로 돌아가요.</p>
          <div className="stack">
            {more.length > 0 && (
              <button type="button" className="btn btn-primary btn-wide" onClick={() => { setQueue(more); setI(0); setRight(0); }}>
                틀린 {more.length}개 한 번 더
              </button>
            )}
            <a className="btn btn-wide" href={back}>목록으로</a>
          </div>
        </section>
      </main>
    );
  }

  if (!body.data) {
    return (
      <main className="page">
        <TopBar title={title} back={back} />
        <Pending error={body.error} retry={body.retry} />
      </main>
    );
  }

  const ref = peekQuiz(queue[i]);
  if (!ref) { setI(i + 1); return null; }

  const onAnswer = (correct: boolean) => {
    const now = Date.now();
    if (correct) setRight((r) => r + 1);
    updateProgress((p) => ({ ...p, srs: correct ? recordRight(p.srs, ref.quiz.id, now) : recordWrong(p.srs, ref.quiz.id, now) }));
  };

  return (
    <main className="page">
      <TopBar title={title} back={back} />
      {i === 0 && <SubjectChips base="#/review" current={subj?.id} has={(id) => snapshot(id).length > 0} />}
      <div className="q-progress">
        <span>{i + 1} / {queue.length} · {!subj && `${subjectOfLesson(ref.lesson.id)?.title ?? ''} · `}{ref.lesson.no}. {ref.lesson.title}</span>
        <div className="bar"><div className="bar-fill" style={{ width: `${(i / queue.length) * 100}%` }} /></div>
      </div>
      <QuestionView key={`${queue[i]}-${i}`} quiz={ref.quiz} onAnswer={onAnswer} onNext={() => { setI(i + 1); window.scrollTo(0, 0); }}
        nextLabel={i + 1 < queue.length ? '다음 문제' : '결과 보기'} />
    </main>
  );
}
