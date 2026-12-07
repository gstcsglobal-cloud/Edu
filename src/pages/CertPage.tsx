// 자격증 연습 — 불러온 모든 퀴즈의 cert 라벨을 사다리 순서로 모아 보이고, 하나를 누르면 그 문항만 푼다.
// 틀린 문항은 레슨 퀴즈와 똑같이 복습함(SRS)으로 간다.
import { useState } from 'react';
import { lessons, type QuizRef } from '../content/load';
import { QuestionView } from '../components/QuestionView';
import { TopBar } from '../components/TopBar';
import { updateProgress } from '../lib/storage';
import { recordWrong } from '../lib/srs';
import { CERT_LADDER_TEXT, certCounts } from '../lib/cert';

function refsFor(label: string): QuizRef[] {
  return lessons.flatMap((lesson) => (Array.isArray(lesson.quiz) ? lesson.quiz : [])
    .filter((quiz) => Array.isArray(quiz.cert) && quiz.cert.includes(label))
    .map((quiz) => ({ quiz, lesson })));
}

export function CertPage({ label }: { label?: string }) {
  if (label) return <CertSession key={label} label={label} />;
  const counts = certCounts(lessons.flatMap((l) => (Array.isArray(l.quiz) ? l.quiz : [])));
  return (
    <main className="page">
      <TopBar title="자격증 연습" />
      <p className="roadmap">{CERT_LADDER_TEXT}</p>
      <p className="muted small">응시 자격(학력·경력)은 Q-Net 에서 확인</p>
      {counts.length === 0 ? (
        <p className="empty">아직 자격증 표시가 붙은 문제가 없어요. 레슨이 늘면 여기에 모여요.</p>
      ) : (
        <ul className="lesson-list">
          {counts.map((c) => (
            <li key={c.label}>
              <a className="lesson-row" href={`#/cert/${encodeURIComponent(c.label)}`}>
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

function CertSession({ label }: { label: string }) {
  const [queue] = useState(() => refsFor(label));
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);

  if (queue.length === 0) {
    return (
      <main className="page">
        <TopBar title={label} back="#/cert" backLabel="자격증" />
        <p className="empty">이 시험 표시가 붙은 문제가 없어요.</p>
      </main>
    );
  }
  if (i >= queue.length) {
    return (
      <main className="page">
        <TopBar title={label} back="#/cert" backLabel="자격증" />
        <section className="result">
          <div className="result-score">{right} / {queue.length}</div>
          <p>{right === queue.length ? '모두 맞혔어요!' : `틀린 ${queue.length - right}문항은 복습 목록에 넣었어요.`}</p>
          <div className="stack">
            {right < queue.length && <a className="btn btn-primary btn-wide" href="#/review">지금 복습하기</a>}
            <a className="btn btn-wide" href="#/cert">다른 시험 고르기</a>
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
      <TopBar title={label} back="#/cert" backLabel="자격증" />
      <div className="q-progress">
        <span>{i + 1} / {queue.length} · {ref.lesson.no}. {ref.lesson.title}</span>
        <div className="bar"><div className="bar-fill" style={{ width: `${(i / queue.length) * 100}%` }} /></div>
      </div>
      <QuestionView key={ref.quiz.id} quiz={ref.quiz} onAnswer={onAnswer}
        onNext={() => { setI(i + 1); window.scrollTo(0, 0); }} nextLabel={i + 1 < queue.length ? '다음 문제' : '결과 보기'} />
    </main>
  );
}
