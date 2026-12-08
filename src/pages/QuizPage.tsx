import { useState } from 'react';
import { getLessonMeta, nextLesson } from '../content/load';
import type { Lesson } from '../content/schema';
import { useLesson } from '../content/useContent';
import { Pending } from '../components/Pending';
import { QuestionView } from '../components/QuestionView';
import { TopBar } from '../components/TopBar';
import { markCompleted, updateProgress, useProgress } from '../lib/storage';
import { filterByLevel } from '../lib/level';
import { lessonLevel } from '../lib/lessonLevel';
import { recordWrong } from '../lib/srs';
import { subjectOfLesson } from '../content/subjects';

export function QuizPage({ id }: { id: string }) {
  const { data: lesson, loading, error, retry } = useLesson(id);
  const subject = subjectOfLesson(id);
  const home = subject ? `#/s/${subject.id}` : '#/';
  if (loading || error) {
    const meta = getLessonMeta(id);
    return (
      <main className="page">
        <TopBar title={meta ? `${meta.no}. ${meta.title} 퀴즈` : '퀴즈'} back={`#/lesson/${id}`} backLabel="레슨" kicker={subject?.title} />
        <Pending error={error} retry={retry} />
      </main>
    );
  }
  // 문항 목록은 본문을 받은 뒤 한 번 정한다(QuizRun 의 useState) — 그래서 따로 띄운다.
  return <QuizRun id={id} lesson={lesson} home={home} />;
}

function QuizRun({ id, lesson, home }: { id: string; lesson: Lesson | undefined; home: string }) {
  const subject = subjectOfLesson(id);
  const [qi, setQi] = useState(0);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const globalLevel = useProgress().prefs.level;
  // 시작할 때 고른 깊이로 문항 목록을 고정한다(푸는 도중 설정이 바뀌어도 번호가 흔들리지 않게).
  const [questions] = useState(() => {
    const all = Array.isArray(lesson?.quiz) ? lesson.quiz : [];
    const f = filterByLevel(all, lessonLevel(id, globalLevel));
    return f.length ? f : all;
  });

  if (!lesson || questions.length === 0) {
    return (
      <main className="page">
        <TopBar title="퀴즈" back={home} kicker={subject?.title} />
        <p className="empty">이 레슨의 퀴즈는 아직 준비 중이에요.</p>
        <a className="btn btn-wide" href={home}>목록으로</a>
      </main>
    );
  }

  const total = questions.length;
  const quiz = questions[qi];

  const onAnswer = (correct: boolean) => {
    if (correct) setScore((s) => s + 1);
    else updateProgress((p) => ({ ...p, srs: recordWrong(p.srs, quiz.id, Date.now()) }));
  };
  const onNext = () => {
    if (qi + 1 < total) { setQi(qi + 1); window.scrollTo(0, 0); return; }
    markCompleted(lesson.id, score, total);
    setDone(true);
  };

  if (done) {
    const next = nextLesson(lesson.id);
    const wrong = total - score;
    return (
      <main className="page">
        <TopBar title={`${lesson.no}. ${lesson.title}`} back={home} kicker={subject?.title} />
        <section className="result">
          <div className="result-score">{score} / {total}</div>
          <p>{score === total ? '모두 맞혔어요. 레슨 완료!' : `레슨 완료. 틀린 ${wrong}문항은 복습 목록에 넣었어요.`}</p>
          <div className="stack">
            {wrong > 0 && <a className="btn btn-primary btn-wide" href="#/review">지금 복습하기</a>}
            {next && <a className={`btn btn-wide${wrong === 0 ? ' btn-primary' : ''}`} href={`#/lesson/${next.id}`}>다음 레슨: {next.title}</a>}
            <button type="button" className="btn btn-wide" onClick={() => { setQi(0); setScore(0); setDone(false); }}>다시 풀기</button>
            <a className="btn btn-wide" href={home}>목록으로</a>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <TopBar title={`${lesson.no}. ${lesson.title} 퀴즈`} back={`#/lesson/${lesson.id}`} backLabel="레슨" kicker={subject?.title} />
      <div className="q-progress">
        <span>문제 {qi + 1} / {total}</span>
        <div className="bar"><div className="bar-fill" style={{ width: `${(qi / total) * 100}%` }} /></div>
      </div>
      <QuestionView key={quiz.id} quiz={quiz} onAnswer={onAnswer} onNext={onNext} nextLabel={qi + 1 < total ? '다음 문제' : '결과 보기'} />
    </main>
  );
}
