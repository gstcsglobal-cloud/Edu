// 자격증 연습 — 불러온 모든 퀴즈의 cert 라벨을 사다리 순서로 모아 보이고, 하나를 누르면 그 문항만 푼다.
// #/cert 모든 과목 · #/cert/<과목> 그 과목 문항만 · #/cert[/<과목>]/<라벨> 풀기. 틀린 문항은 레슨 퀴즈와 똑같이 복습함(SRS)으로 간다.
import { useState } from 'react';
import { lessonIndex, lessonsOf, type QuizRef } from '../content/load';
import type { Lesson } from '../content/schema';
import { useLessons } from '../content/useContent';
import { Pending } from '../components/Pending';
import { getSubject, subjectOfLesson } from '../content/subjects';
import { SubjectChips } from '../components/SubjectChips';
import { QuestionView } from '../components/QuestionView';
import { TopBar } from '../components/TopBar';
import { updateProgress } from '../lib/storage';
import { recordWrong } from '../lib/srs';
import { certCounts } from '../lib/cert';

// 라벨 목록·수는 목차(문항 id·라벨)로 센다 — 본문은 시험 하나를 골라 풀 때 받는다.
const subjectsWithCerts = new Set<string>(lessonIndex.filter((l) => l.quiz.some((q) => (q.cert ?? []).length > 0)).map((l) => subjectOfLesson(l.id)?.id ?? ''));

function refsFor(lessons: readonly Lesson[], label: string): QuizRef[] {
  return lessons.flatMap((lesson) => (Array.isArray(lesson.quiz) ? lesson.quiz : [])
    .filter((quiz) => Array.isArray(quiz.cert) && quiz.cert.includes(label))
    .map((quiz) => ({ quiz, lesson })));
}

export function CertPage({ label, subject }: { label?: string; subject?: string }) {
  const subj = getSubject(subject);
  if (label) return <CertSession key={label} label={label} subject={subj?.id} />;
  const pool = subj ? lessonsOf(subj.id) : lessonIndex;
  const counts = certCounts(pool.flatMap((l) => (Array.isArray(l.quiz) ? l.quiz : [])));
  const base = subj ? `#/cert/${subj.id}/` : '#/cert/';
  return (
    <main className="page">
      <TopBar title={subj ? `자격증 · ${subj.title}` : '자격증 연습'} back={subj ? `#/s/${subj.id}` : '#/'} />
      <SubjectChips base="#/cert" current={subj?.id} has={(id) => subjectsWithCerts.has(id)} />
      {subj ? subj.certLadder && <p className="roadmap">{subj.certLadder}</p>
        : <p className="roadmap">{getSubject('chem')?.title} · {getSubject('chem')?.certLadder}</p>}
      <p className="muted small">응시 자격(학력·경력)은 Q-Net 에서 확인</p>
      {counts.length === 0 ? (
        <p className="empty">아직 자격증 표시가 붙은 문제가 없어요. 레슨이 늘면 여기에 모여요.</p>
      ) : (
        <ul className="lesson-list">
          {counts.map((c) => (
            <li key={c.label}>
              <a className="lesson-row" href={`${base}${encodeURIComponent(c.label)}`}>
                <span className="l-title">{c.label}</span>
                <span className="l-meta"><span className="score">{c.count}문항</span><span className="chev" aria-hidden="true">›</span></span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function CertSession({ label, subject }: { label: string; subject?: string }) {
  const body = useLessons(subject);
  const back = subject ? `#/cert/${subject}` : '#/cert';
  if (!body.data) {
    return (
      <main className="page">
        <TopBar title={label} back={back} backLabel="자격증" />
        <Pending error={body.error} retry={body.retry} />
      </main>
    );
  }
  // 문항 목록은 본문을 받은 뒤 한 번 정한다(푸는 도중 흔들리지 않게)
  return <CertRun label={label} back={back} subject={subject} lessons={body.data} />;
}

function CertRun({ label, back, subject, lessons }: { label: string; back: string; subject?: string; lessons: readonly Lesson[] }) {
  const [queue] = useState(() => refsFor(lessons, label));
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);

  if (queue.length === 0) {
    return (
      <main className="page">
        <TopBar title={label} back={back} backLabel="자격증" />
        <p className="empty">이 시험 표시가 붙은 문제가 없어요.</p>
      </main>
    );
  }
  if (i >= queue.length) {
    return (
      <main className="page">
        <TopBar title={label} back={back} backLabel="자격증" />
        <section className="result">
          <div className="result-score">{right} / {queue.length}</div>
          <p>{right === queue.length ? '모두 맞혔어요!' : `틀린 ${queue.length - right}문항은 복습 목록에 넣었어요.`}</p>
          <div className="stack">
            {right < queue.length && <a className="btn btn-primary btn-wide" href="#/review">지금 복습하기</a>}
            <a className="btn btn-wide" href={back}>다른 시험 고르기</a>
          </div>
        </section>
      </main>
    );
  }
  const ref = queue[i];
  const onAnswer = (correct: boolean) => {
    if (correct) setRight((r) => r + 1);
    else updateProgress((p) => ({ ...p, srs: recordWrong(p.srs, ref.quiz.id, Date.now()) }));
  };
  return (
    <main className="page">
      <TopBar title={label} back={back} backLabel="자격증" />
      <div className="q-progress">
        <span>{i + 1} / {queue.length} · {!subject && `${subjectOfLesson(ref.lesson.id)?.title ?? ''} · `}{ref.lesson.no}. {ref.lesson.title}</span>
        <div className="bar"><div className="bar-fill" style={{ width: `${(i / queue.length) * 100}%` }} /></div>
      </div>
      <QuestionView key={ref.quiz.id} quiz={ref.quiz} onAnswer={onAnswer}
        onNext={() => { setI(i + 1); window.scrollTo(0, 0); }} nextLabel={i + 1 < queue.length ? '다음 문제' : '결과 보기'} />
    </main>
  );
}
