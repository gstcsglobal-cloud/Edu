// 복습 — 지금 때가 된 오답 문항을 레슨을 가리지 않고 모아 푼다. 시작 순간의 목록을 고정해 한 바퀴 돈다.
import { useState } from 'react';
import { findQuiz } from '../content/load';
import { getProgress, updateProgress } from '../lib/storage';
import { dueQuestions, recordRight, recordWrong } from '../lib/srs';
import { QuestionView } from '../components/QuestionView';
import { TopBar } from '../components/TopBar';

function snapshot(): string[] {
  return dueQuestions(getProgress().srs, Date.now()).filter((id) => findQuiz(id));
}

export function ReviewPage() {
  const [queue, setQueue] = useState<string[]>(snapshot);
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);

  if (queue.length === 0) {
    return (
      <main className="page">
        <TopBar title="복습" />
        <p className="empty">지금 복습할 문제가 없어요. 퀴즈에서 틀린 문제가 여기로 와요.</p>
        <a className="btn btn-wide" href="#/">목록으로</a>
      </main>
    );
  }

  if (i >= queue.length) {
    const more = snapshot();
    return (
      <main className="page">
        <TopBar title="복습" />
        <section className="result">
          <div className="result-score">{right} / {queue.length}</div>
          <p>맞힌 문제는 다음 복습 날짜가 뒤로 밀리고, 틀린 문제는 처음 칸으로 돌아가요.</p>
          <div className="stack">
            {more.length > 0 && (
              <button type="button" className="btn btn-primary btn-wide" onClick={() => { setQueue(more); setI(0); setRight(0); }}>
                틀린 {more.length}개 한 번 더
              </button>
            )}
            <a className="btn btn-wide" href="#/">목록으로</a>
          </div>
        </section>
      </main>
    );
  }

  const ref = findQuiz(queue[i]);
  if (!ref) { setI(i + 1); return null; }

  const onAnswer = (correct: boolean) => {
    const now = Date.now();
    if (correct) setRight((r) => r + 1);
    updateProgress((p) => ({ ...p, srs: correct ? recordRight(p.srs, ref.quiz.id, now) : recordWrong(p.srs, ref.quiz.id, now) }));
  };

  return (
    <main className="page">
      <TopBar title="복습" />
      <div className="q-progress">
        <span>{i + 1} / {queue.length} · {ref.lesson.no}. {ref.lesson.title}</span>
        <div className="bar"><div className="bar-fill" style={{ width: `${(i / queue.length) * 100}%` }} /></div>
      </div>
      <QuestionView key={`${queue[i]}-${i}`} quiz={ref.quiz} onAnswer={onAnswer} onNext={() => { setI(i + 1); window.scrollTo(0, 0); }}
        nextLabel={i + 1 < queue.length ? '다음 문제' : '결과 보기'} />
    </main>
  );
}
