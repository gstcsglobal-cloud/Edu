// 첫 화면 = 과목 고르기. 정해진 시작 순서는 없다 — 학습자가 고른다(사용자 결정).
// 언어(영어·일본어·중국어 대만·본토)는 주 영역이라 맨 위, 그 아래 기술 과목 12개, 끝에 모든 과목을 가로지르는 복습·용어집·왜?·자격증.
import { hasQuiz, lessonsOf, lessonTotal } from '../content/load';
import { LANGUAGES, SUBJECTS, subjectHref } from '../content/subjects';
import { useProgress } from '../lib/storage';
import { dueQuestions } from '../lib/srs';
import { getLastSubject } from '../lib/lastSubject';
import { visibleLangs } from '../lang/settings';

const GLOBAL_TOOLS: { href: string; name: string; ico: string }[] = [
  { href: '#/glossary', name: '용어집', ico: '가' },
  { href: '#/whys', name: '왜? 모아 보기', ico: '?' },
  { href: '#/cert', name: '자격증 연습', ico: '✎' },
];

export function Home() {
  const progress = useProgress();
  const due = dueQuestions(progress.srs, Date.now()).filter((id) => hasQuiz(id));
  const last = getLastSubject();
  // 언어 설정의 «보이는 언어»(깨진 저장소면 전부)
  const shown = visibleLangs();

  return (
    <main className="page">
      <header className="home-head">
        <h1>학습 어플리케이션</h1>
        <p className="muted">배우고 싶은 과목을 골라 시작하세요.</p>
      </header>

      {last && (
        <a className="btn btn-wide continue-btn" href={last.href}>이어서 · {last.title} ›</a>
      )}

      <a className={`btn btn-wide review-btn ${due.length ? 'btn-primary' : ''}`} href="#/review" aria-disabled={due.length === 0}>
        복습 {due.length}개 <span className="btn-sub">모든 과목</span>
      </a>

      <section className="subj-group" aria-labelledby="g-lang">
        <h2 id="g-lang" className="group-title">언어</h2>
        <div className="lang-grid">
          {LANGUAGES.filter((l) => shown.includes(l.id)).map((l) => (
            <a key={l.id} className="subj-card lang-card" href={`#/lang/${l.id}`}>
              <span className="subj-title">{l.title}</span>
              <span className="subj-desc">{l.description}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="subj-group" aria-labelledby="g-tech">
        <h2 id="g-tech" className="group-title">기술</h2>
        <div className="subj-grid">
          {SUBJECTS.map((s) => {
            const mine = lessonsOf(s.id);
            const total = lessonTotal(s.id);
            const done = mine.filter((l) => progress.completed[l.id]).length;
            const ready = mine.length > 0;
            return (
              <a key={s.id} className={`subj-card${ready ? '' : ' subj-soon'}`} href={subjectHref(s.id)}>
                <span className="subj-title">{s.title}</span>
                <span className="subj-desc">{s.description}</span>
                {ready ? (
                  <span className="subj-meta">
                    <span>{done} / {total} 레슨</span>
                    <span className="bar" aria-hidden="true"><span className="bar-fill" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>
                  </span>
                ) : (
                  <span className="subj-meta subj-meta-soon">준비 중</span>
                )}
              </a>
            );
          })}
        </div>
      </section>

      <nav className="tools" aria-label="모든 과목 모아 보기">
        <div className="tools-head">모든 과목 모아 보기</div>
        <div className="tool-grid">
          {GLOBAL_TOOLS.map((t) => (
            <a key={t.href} className="tool-tile" href={t.href}>
              <span className="tool-ico" aria-hidden="true">{t.ico}</span>
              <span className="tool-name">{t.name}</span>
            </a>
          ))}
        </div>
      </nav>
    </main>
  );
}
