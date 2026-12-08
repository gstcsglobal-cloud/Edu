import { CURRICULUM, CURRICULUM_COUNT, getLessonByNo, findQuiz, lessons } from '../content/load';
import { autoChem } from '../components/Formula';
import { setLevel, useProgress } from '../lib/storage';
import { LEVELS, LEVEL_SETTING_LABEL } from '../lib/level';
import { dueQuestions } from '../lib/srs';
import { hasSummary } from '../lib/summaries';

// 도구는 한 묶음(2열 × 4줄) — 레슨 목록보다 위에서 자리를 덜 차지하게.
const TOOLS: { href: string; name: string; ico: string }[] = [
  { href: '#/calc', name: '연소 계산기', ico: '∑' },
  { href: '#/sim', name: '화염 시뮬레이터', ico: '~' },
  { href: '#/convert', name: '배기 변환기', ico: '⇄' },
  { href: '#/pfc', name: 'PFC 처리 계산기', ico: 'F' },
  { href: '#/glossary', name: '용어집', ico: '가' },
  { href: '#/whys', name: '왜? 모아 보기', ico: '?' },
  { href: '#/cert', name: '자격증 연습', ico: '✎' },
  { href: '#/game', name: '반응식 게임', ico: '⚖' },
];

export function Home() {
  const progress = useProgress();
  const due = dueQuestions(progress.srs, Date.now()).filter((id) => findQuiz(id));
  const doneCount = lessons.filter((l) => progress.completed[l.id]).length;

  return (
    <main className="page">
      <header className="home-head">
        <h1>연소 화학 교실</h1>
        <p className="muted">원자부터 현장 트러블슈팅까지, 한 장씩.</p>
        <p className="muted small">완료 {doneCount} / {CURRICULUM_COUNT} 레슨</p>
      </header>

      <section className="level-set" aria-label="공부 깊이">
        <div className="level-set-head">공부 깊이</div>
        <div className="seg" role="radiogroup" aria-label="공부 깊이">
          {LEVELS.map((lv) => (
            <button key={lv} type="button" role="radio" aria-checked={progress.prefs.level === lv}
              className={`seg-btn seg-${lv}${progress.prefs.level === lv ? ' on' : ''}`} onClick={() => setLevel(lv)}>
              {LEVEL_SETTING_LABEL[lv]}
            </button>
          ))}
        </div>
        <p className="muted small level-hint">
          {progress.prefs.level === 'basic' ? '처음이라면 기초만. 레슨 끝에서 심화 카드를 펼칠 수 있어요.'
            : progress.prefs.level === 'deep' ? '자격증 필기 수준의 풀이 예제와 함정까지 보여요.'
            : '가정·한계·현장 판단까지 모두 보여요.'}
        </p>
      </section>

      <a className={`btn btn-wide review-btn ${due.length ? 'btn-primary' : ''}`} href="#/review" aria-disabled={due.length === 0}>
        복습 {due.length}개
      </a>

      <nav className="tools" aria-label="도구">
        <div className="tools-head">도구</div>
        <div className="tool-grid">
          {TOOLS.map((t) => (
            <a key={t.href} className="tool-tile" href={t.href}>
              <span className="tool-ico" aria-hidden="true">{t.ico}</span>
              <span className="tool-name">{t.name}</span>
            </a>
          ))}
        </div>
      </nav>

      {CURRICULUM.map((part) => (
        <section key={part.part} className="part">
          <div className="part-head">
            <h2 className="part-title"><span className="part-no">Part {part.part}</span> {part.title}</h2>
            <a className="sum-link" href={`#/summary/${part.part}`}>
              한 장 요약{!hasSummary(part.part) && <span className="sum-link-sub"> · 준비 중</span>}
            </a>
          </div>
          <ol className="lesson-list">
            {part.items.map((it) => {
              const lesson = getLessonByNo(it.no);
              const id = lesson?.id;
              const done = id ? !!progress.completed[id] : false;
              const best = id ? progress.best[id] : undefined;
              const title = lesson?.title ?? it.title;
              if (!lesson) {
                return (
                  <li key={it.no} className="lesson-row locked" aria-disabled="true">
                    <span className="l-no">{it.no}</span>
                    <span className="l-title">{title}</span>
                    <span className="l-meta">준비 중</span>
                  </li>
                );
              }
              return (
                <li key={it.no}>
                  <a className={`lesson-row${done ? ' done' : ''}`} href={`#/lesson/${lesson.id}`}>
                    <span className="l-no">{it.no}</span>
                    <span className="l-title">{title}<span className="l-min">{lesson.minutes}분</span></span>
                    <span className="l-meta">
                      {best && <span className="score">{best.correct}/{best.total}</span>}
                      {done ? <span className="check" aria-label="완료">✓</span> : <span className="chev" aria-hidden="true">›</span>}
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
          {(part.part === 2 || part.part === 3) && (
            <a className="tool-row" href="#/calc">
              <span className="tool-ico" aria-hidden="true">∑</span>
              <span className="l-title">연소 계산기<span className="l-min">{autoChem('CH4 · O2 · CDA · N2 LPM → λ · kW · 배기 · 화염 온도')}</span></span>
              <span className="chev" aria-hidden="true">›</span>
            </a>
          )}
          {part.part === 3 && (
            <a className="tool-row" href="#/sim">
              <span className="tool-ico" aria-hidden="true">~</span>
              <span className="l-title">화염 온도 시뮬레이터<span className="l-min">{autoChem('N2 · CH4 · CDA 유량을 밀며 단열 화염 온도·λ 그래프')}</span></span>
              <span className="chev" aria-hidden="true">›</span>
            </a>
          )}
          {part.part === 3 && (
            <a className="tool-row" href="#/pfc">
              <span className="tool-ico" aria-hidden="true">F</span>
              <span className="l-title">PFC 처리 계산기<span className="l-min">{autoChem('CF4 등 PFC ppm · N2 유량별 필요 CH4 · CDA/O2 · HF 부하')}</span></span>
              <span className="chev" aria-hidden="true">›</span>
            </a>
          )}
          {part.part === 4 && (
            <a className="tool-row" href="#/convert">
              <span className="tool-ico" aria-hidden="true">⇄</span>
              <span className="l-title">배기 농도 변환기<span className="l-min">{autoChem('ppm ↔ mg/Nm³ ↔ g/h · wet/dry · O2 보정')}</span></span>
              <span className="chev" aria-hidden="true">›</span>
            </a>
          )}
        </section>
      ))}
    </main>
  );
}
