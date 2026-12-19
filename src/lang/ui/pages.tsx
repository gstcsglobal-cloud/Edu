// 외국어 화면들 — 언어 고르기 · 과정 지도 · 단원 · 레슨 · 복습 · 연습 · 표현집 · 글자표 · 배치 시험.
import { useMemo, useState, type ReactNode } from 'react';
import type { Course, Item, LangCode, Lesson, ScriptItem, Stage, Track, Unit } from '../schema';
import { EXAM_TAGS, LANG_META, isChinese, isQuiz } from '../schema';
import { library, tagsOf, unitsOf, type Library } from '../content';
import { buildSteps, reviewStep, seeded, shuffle, srsIdsOf, type Step } from '../engine/quiz';
import { dueIds, masteredCount } from '../engine/srs';
import { currentStreak, todayXp, XP_CORRECT, XP_LESSON } from '../engine/stats';
import { buildPlacement, scorePlacement, type PlacementQ } from '../engine/placement';
import { normText } from '../engine/check';
import { pinyinKey } from '../engine/pinyin';
import { finishLesson, placeUnits, useLang, type LangProgress } from '../store';
import { useSettings } from '../settings';
import { Bar, CourseProvider, HTML_LANG, Reading, Say, T, TopBar, VoiceBanner, go, href, useCourse, useSpeaker } from './common';
import { Player, type PlayResult } from './Player';
import { ChoiceView, type Verdict } from './items';

const lib = (): Library => library();
const rng = () => seeded((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);

// ── 진도 계산
function unitDone(u: Unit, p: LangProgress): number {
  if (p.placed[u.id]) return u.lessons.length;
  return u.lessons.filter((l) => p.done[l.id]).length;
}
function langStats(L: Library, lang: LangCode, p: LangProgress, now: number) {
  const units = unitsOf(L, lang);
  const total = units.reduce((n, u) => n + u.lessons.length, 0);
  const done = units.reduce((n, u) => n + unitDone(u, p), 0);
  const mine = (id: string) => id.startsWith(`${lang}-`) && L.items.has(id);
  return { total, done, due: dueIds(p.deck, now, mine).length, mastered: masteredCount(p.deck, mine) };
}
/** 이어서 할 레슨 — 본 과정 단계 순서에서 아직 안 끝낸 첫 레슨 */
function nextLesson(L: Library, course: Course, p: LangProgress, track: Track = 'main'): { unit: Unit; lesson: Lesson } | null {
  for (const st of course.stages) {
    if (st.track !== track) continue;
    for (const uid of st.units) {
      const u = L.units.get(uid);
      if (!u || p.placed[u.id]) continue;
      const l = u.lessons.find((x) => !p.done[x.id]);
      if (l) return { unit: u, lesson: l };
    }
  }
  return null;
}
function lessonAfter(L: Library, course: Course, lessonId: string): Lesson | null {
  const flat = course.stages.flatMap((s) => s.units.flatMap((id) => L.units.get(id)?.lessons ?? []));
  const i = flat.findIndex((l) => l.id === lessonId);
  return i >= 0 ? flat[i + 1] ?? null : null;
}

const LANG_BLURB: Record<LangCode, string> = {
  en: '발음(R/L·F·V·TH·강세)부터 직장 표현, OPIc·토익 스피킹까지',
  ja: '히라가나·가타카나부터 です·ます, 현장 설비 용어까지',
  zh: '번체자·주음부호·병음·성조부터 대만식 생존 표현까지',
  zs: '간체자·병음·성조부터 본토식 생존 표현·HSK까지',
};

/** 글자표 이름 — 대만은 주음부호, 본토는 병음(주음부호를 쓰지 않는다), 일본어는 가나 */
export const CHART_NAME: Record<LangCode, string> = { en: '소리 표', ja: '가나 표', zh: '주음부호 표', zs: '병음 표' };

// ── 언어 고르기
export function Picker() {
  const L = lib();
  const p = useLang();
  const st = useSettings();
  const now = Date.now();
  const streak = currentStreak(p.stats, now);
  return (
    <div className="lg-page">
      <TopBar back="#/" title="외국어" right={<a className="lg-top-link" href={href('settings')}>설정</a>} />
      <section className="lg-hero">
        <h2>현장에서 통하는 외국어</h2>
        <p className="lg-muted">소리와 글자부터 차근차근. 하루 {p.goal} XP를 목표로 조금씩.</p>
        <div className="lg-stats">
          <div><b>{streak}</b><span>연속 학습일</span></div>
          <div><b>{todayXp(p.stats, now)}</b><span>오늘 XP / {p.goal}</span></div>
          <div><b>{p.stats.xp}</b><span>누적 XP</span></div>
        </div>
      </section>
      <ul className="lg-langs">
        {st.langs.map((lang) => {
          const c = L.courses.get(lang);
          if (!c) return null;
          const s = langStats(L, lang, p, now);
          return (
            <li key={lang}>
              <a className={`lg-lang${p.last === lang ? ' last' : ''}`} href={href(lang)}>
                <span className="lg-lang-native" lang={HTML_LANG[lang]}>{c.native}</span>
                <span className="lg-lang-title">{c.title}</span>
                <span className="lg-muted small">{LANG_BLURB[lang]}</span>
                <Bar value={s.done} max={s.total} label={`${c.title} 진도`} />
                <span className="lg-muted small">레슨 {s.done}/{s.total}{s.due ? ` · 복습 ${s.due}장` : ''}{s.mastered ? ` · 외운 것 ${s.mastered}` : ''}</span>
              </a>
            </li>
          );
        })}
      </ul>
      <p className="lg-muted small">보이는 언어·글자 크기·목소리(남자·여자·노인·아가씨·학생) 등은 <a href={href('settings')}>설정</a>에서 바꿔요.</p>
    </div>
  );
}

// ── 과정 지도
const TABS: Array<{ track: Track; label: string; seg?: string }> = [
  { track: 'main', label: '본 과정' }, { track: 'field', label: '현장 부록', seg: 'field' }, { track: 'exam', label: '시험 대비', seg: 'exam' },
];

export function CourseMap({ lang, track }: { lang: LangCode; track: Track }) {
  const L = lib();
  const course = useCourse();
  const p = useLang();
  const now = Date.now();
  const s = langStats(L, lang, p, now);
  const nx = nextLesson(L, course, p, track === 'exam' ? 'main' : track);
  const stages = course.stages.filter((st) => st.track === track);
  const hasChart = (L.byLang.get(lang) ?? []).some((i) => i.type === 'script');
  return (
    <div className="lg-page">
      <TopBar back={href()} title={course.title} right={<><span className="lg-streak" title="연속 학습일">{currentStreak(p.stats, now)}일</span><a className="lg-top-link" href={href('settings')} aria-label="설정">설정</a></>} />
      <VoiceBanner />
      <section className="lg-today">
        <div className="lg-today-row">
          <span>오늘 {todayXp(p.stats, now)} / {p.goal} XP</span>
          <span className="lg-muted small">레슨 {s.done}/{s.total}</span>
        </div>
        <Bar value={todayXp(p.stats, now)} max={p.goal} label="오늘 목표" />
        <div className="lg-actions">
          {nx && <a className="lg-btn lg-primary" href={href(lang, 'lesson', nx.lesson.id)}>{s.done ? '이어서' : '시작하기'}: {nx.lesson.title}</a>}
          <a className={`lg-btn${s.due ? ' lg-due' : ''}`} href={href(lang, 'review')}>복습 {s.due ? `${s.due}장` : ''}</a>
        </div>
        <div className="lg-links">
          <a href={href(lang, 'words')}>단어장 1,000</a>
          <a href={href(lang, 'book')}>표현집·찾기</a>
          {hasChart && <a href={href(lang, 'chart')}>{CHART_NAME[lang]}</a>}
          <a href={href(lang, 'place')}>이미 아는 사람 — 배치 시험</a>
        </div>
      </section>
      <nav className="lg-tabs" aria-label="갈래">
        {TABS.map((t) => (
          <a key={t.track} href={t.seg ? href(lang, t.seg) : href(lang)} className={track === t.track ? 'on' : ''} aria-current={track === t.track ? 'page' : undefined}>{t.label}</a>
        ))}
      </nav>
      {track === 'exam' && <ExamTags lang={lang} />}
      {stages.map((st, i) => <StageBlock key={st.id} stage={st} n={track === 'main' ? i + 1 : null} p={p} nextUnit={nx?.unit.id} />)}
    </div>
  );
}

function StageBlock({ stage, n, p, nextUnit }: { stage: Stage; n: number | null; p: LangProgress; nextUnit?: string }) {
  const L = lib();
  const course = useCourse();
  const units = stage.units.map((id) => L.units.get(id)).filter((u): u is Unit => !!u);
  return (
    <section className="lg-stage">
      <h3 className="lg-stage-title">{n !== null && <span className="lg-stage-no">{n}단계</span>}{stage.title}</h3>
      <p className="lg-muted small">{stage.goal}</p>
      {units.length === 0 ? (
        <p className="lg-soon">준비 중 — 다음 콘텐츠에서 열려요</p>
      ) : (
        <ul className="lg-units">
          {units.map((u) => {
            const d = unitDone(u, p);
            const full = d >= u.lessons.length;
            return (
              <li key={u.id}>
                <a className={`lg-unit${full ? ' done' : ''}${u.id === nextUnit ? ' next' : ''}`} href={href(course.lang, 'unit', u.id)}>
                  <span className="lg-unit-main">
                    <span className="lg-unit-title">{u.title}</span>
                    <span className="lg-muted small">{u.goal}</span>
                  </span>
                  <span className="lg-unit-meta">{full ? <span className="lg-check" aria-label="완료">✓</span> : `${d}/${u.lessons.length}`}{p.placed[u.id] && <span className="lg-muted small"> 배치</span>}</span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function ExamTags({ lang }: { lang: LangCode }) {
  const L = lib();
  const { quizLen } = useSettings();
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of L.byLang.get(lang) ?? []) {
      const ref = L.items.get(it.id);
      if (!ref || !isQuiz(it)) continue;
      for (const t of tagsOf(ref)) m.set(t, (m.get(t) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [L, lang]);
  if (!counts.length) return null;
  return (
    <section className="lg-stage">
      <h3 className="lg-stage-title">꼬리표로 연습</h3>
      <p className="lg-muted small">시험 등급 꼬리표가 붙은 문항만 모아 {quizLen}문제씩 풀어요.</p>
      <div className="lg-chips">
        {counts.map(([t, n]) => <a key={t} className="lg-chip" href={href(lang, 'practice', t)}>{EXAM_TAGS[t] ?? t} <span className="lg-muted">{n}</span></a>)}
      </div>
    </section>
  );
}

// ── 단원
export function UnitPage({ id }: { id: string }) {
  const L = lib();
  const course = useCourse();
  const p = useLang();
  const u = L.units.get(id);
  if (!u) return <Missing lang={course.lang} />;
  const st = course.stages.find((s) => s.id === u.stage);
  const back = st && st.track !== 'main' ? href(course.lang, st.track) : href(course.lang);
  return (
    <div className="lg-page">
      <TopBar back={back} title={u.title} />
      <p className="lg-goal">{u.goal}</p>
      {u.tags?.length ? <div className="lg-chips">{u.tags.map((t) => <span key={t} className="lg-chip static">{EXAM_TAGS[t] ?? t}</span>)}</div> : null}
      <ol className="lg-lessons">
        {u.lessons.map((l, i) => {
          const done = !!p.done[l.id] || !!p.placed[u.id];
          const kinds = new Set(l.items.map((it) => it.type));
          return (
            <li key={l.id}>
              <a className={`lg-lesson${done ? ' done' : ''}`} href={href(course.lang, 'lesson', l.id)}>
                <span className="lg-lesson-no">{done ? '✓' : i + 1}</span>
                <span className="lg-unit-main">
                  <span className="lg-unit-title">{l.title}</span>
                  <span className="lg-muted small">{l.items.length}문항 · {[...kinds].map((k) => KIND_LABEL[k]).join(' · ')}</span>
                </span>
                <span className="lg-chev" aria-hidden="true">›</span>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
const KIND_LABEL: Record<Item['type'], string> = {
  script: '글자', vocab: '낱말', listen: '듣기', read: '읽기', build: '문장 만들기', fill: '빈칸', speak: '말하기', dialogue: '대화', grammar: '설명', prompt: '말하기 시험',
};

// ── 레슨
export function LessonPage({ id }: { id: string }) {
  const L = lib();
  const course = useCourse();
  const hit = L.lessons.get(id);
  const steps = useMemo(() => {
    if (!hit) return [];
    const unitItems = hit.unit.lessons.flatMap((l) => l.items);
    return buildSteps(hit.lesson, [unitItems, L.byLang.get(course.lang) ?? []], rng());
  }, [hit, L, course.lang]);
  if (!hit) return <Missing lang={course.lang} />;
  const { lesson, unit } = hit;
  const after = lessonAfter(L, course, lesson.id);
  return (
    <div className="lg-page lg-page-play">
      <Player
        steps={steps}
        exitHref={href(course.lang, 'unit', unit.id)}
        onFinish={() => finishLesson(lesson.id, srsIdsOf(lesson), XP_LESSON)}
        end={(r) => (
          <EndCard title="레슨 완료!" r={r} bonus={XP_LESSON} note={srsIdsOf(lesson).length ? `배운 ${srsIdsOf(lesson).length}개는 내일부터 복습에 나와요.` : undefined}>
            {after && <a className="lg-btn lg-primary lg-wide" href={href(course.lang, 'lesson', after.id)}>다음 레슨: {after.title}</a>}
            <a className="lg-btn lg-wide" href={href(course.lang, 'unit', unit.id)}>단원으로</a>
          </EndCard>
        )}
      />
    </div>
  );
}

function EndCard({ title, r, bonus = 0, note, children }: { title: string; r: PlayResult; bonus?: number; note?: string; children?: ReactNode }) {
  const p = useLang();
  const xp = r.right * XP_CORRECT + bonus;
  return (
    <div className="lg-card lg-end">
      <h2 className="lg-h">{title}</h2>
      {r.total > 0 && <p className="lg-end-score">{r.right} / {r.total} 맞힘</p>}
      <p className="lg-end-xp">+{xp} XP</p>
      <p className="lg-muted">오늘 {todayXp(p.stats, Date.now())} / {p.goal} XP · 연속 {currentStreak(p.stats, Date.now())}일</p>
      {r.wrong > 0 && <p className="lg-muted small">틀린 {r.wrong}개는 복습 상자에 넣었어요. 다시 보면 금방 익숙해져요.</p>}
      {note && <p className="lg-muted small">{note}</p>}
      <div className="lg-stack">{children}</div>
    </div>
  );
}

// ── 복습 · 꼬리표 연습
export function ReviewPage({ lang }: { lang: LangCode }) {
  const L = lib();
  const p = useLang();
  const [started] = useState(() => Date.now());
  const steps = useMemo(() => {
    const mine = (id: string) => id.startsWith(`${lang}-`) && L.items.has(id);
    const ids = dueIds(p.deck, started, mine).slice(0, 20);
    return toSteps(L, lang, ids.map((id) => L.items.get(id)!.item));
    // 복습 도중 상자가 바뀌어도 문제 목록은 그대로 둔다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L, lang, started]);
  if (!steps.length) {
    const learned = Object.keys(p.deck).filter((id) => id.startsWith(`${lang}-`)).length;
    return (
      <div className="lg-page">
        <TopBar back={href(lang)} title="복습" />
        <div className="lg-card lg-end">
          <h2 className="lg-h">지금 복습할 카드가 없어요</h2>
          <p className="lg-muted">{learned ? `상자에 ${learned}장이 있어요. 때가 되면 여기 나타나요.` : '레슨을 마치면 배운 글자·낱말이 다음 날부터 여기에 나와요.'}</p>
          <a className="lg-btn lg-primary lg-wide" href={href(lang)}>과정으로</a>
        </div>
      </div>
    );
  }
  return (
    <div className="lg-page lg-page-play">
      <Player steps={steps} exitHref={href(lang)} onFinish={() => undefined}
        end={(r) => <EndCard title="복습 끝!" r={r}><a className="lg-btn lg-primary lg-wide" href={href(lang)}>과정으로</a></EndCard>} />
    </div>
  );
}

export function PracticePage({ lang, tag }: { lang: LangCode; tag: string }) {
  const L = lib();
  const { quizLen } = useSettings();
  const steps = useMemo(() => {
    const items = (L.byLang.get(lang) ?? []).filter((it) => isQuiz(it) && tagsOf(L.items.get(it.id)!).includes(tag));
    return toSteps(L, lang, shuffle(items, Math.random).slice(0, quizLen));
    // 푸는 도중 설정이 바뀌어도 문제 목록은 그대로
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L, lang, tag]);
  return (
    <div className="lg-page lg-page-play">
      {steps.length ? (
        <Player steps={steps} exitHref={href(lang, 'exam')} onFinish={() => undefined}
          end={(r) => <EndCard title={`${EXAM_TAGS[tag] ?? tag} 연습 끝!`} r={r}><a className="lg-btn lg-primary lg-wide" href={href(lang, 'practice', tag)}>한 번 더</a><a className="lg-btn lg-wide" href={href(lang, 'exam')}>시험 대비로</a></EndCard>} />
      ) : <Missing lang={lang} />}
    </div>
  );
}

function toSteps(L: Library, lang: LangCode, items: Item[]): Step[] {
  const r = rng();
  const all = L.byLang.get(lang) ?? [];
  return items.filter(isQuiz).map((it) => {
    const ref = L.items.get(it.id)!;
    return reviewStep(it, [ref.unit.lessons.flatMap((l) => l.items), all], r);
  });
}

// ── 표현집·찾기
export function BookPage({ lang }: { lang: LangCode }) {
  const L = lib();
  const course = useCourse();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'phrase' | 'field'>('all');
  const rows = useMemo(() => {
    const out: Array<{ it: Extract<Item, { type: 'vocab' }>; unit: Unit; track: Track }> = [];
    for (const u of unitsOf(L, lang)) {
      const track = course.stages.find((s) => s.id === u.stage)?.track ?? 'main';
      for (const l of u.lessons) for (const it of l.items) if (it.type === 'vocab') out.push({ it, unit: u, track });
    }
    return out;
  }, [L, lang, course]);
  const nq = normText(q, lang);
  const key = isChinese(lang) ? pinyinKey(q) : null;
  const shown = rows.filter(({ it, track }) => {
    if (filter === 'phrase' && !it.phrase) return false;
    if (filter === 'field' && track !== 'field') return false;
    if (!q.trim()) return true;
    if (it.ko.includes(q.trim())) return true;
    if (nq && (normText(it.term, lang).includes(nq) || (it.reading && normText(it.reading, lang).includes(nq)))) return true;
    if (key && it.reading && (pinyinKey(it.reading) ?? '').includes(key)) return true;
    return false;
  });
  return (
    <div className="lg-page">
      <TopBar back={href(lang)} title="표현집·찾기" />
      <input className="lg-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`한국어·${course.title}${isChinese(lang) ? '·병음' : lang === 'ja' ? '·가나' : ''}로 찾기`} aria-label="찾기" />
      <div className="lg-seg" role="group" aria-label="거르기">
        {([['all', '전체'], ['phrase', '상황 표현'], ['field', '현장']] as const).map(([k, label]) => (
          <button key={k} type="button" className={filter === k ? 'on' : ''} aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>
        ))}
      </div>
      <p className="lg-muted small">{shown.length}개</p>
      <ul className="lg-book">
        {shown.slice(0, 300).map(({ it, unit }) => (
          <li key={it.id} className="lg-book-row">
            <div className="lg-book-main">
              <T className="lg-book-term">{it.term}</T>
              <Reading text={it.reading} />
              <span>{it.ko}</span>
              <span className="lg-muted small">{unit.title}</span>
            </div>
            <Say text={it.term} />
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── 글자표
export function ChartPage({ lang }: { lang: LangCode }) {
  const L = lib();
  const p = useLang();
  const say = useSpeaker();
  const scripts = (L.byLang.get(lang) ?? []).filter((i): i is ScriptItem => i.type === 'script');
  const sets = [...new Set(scripts.map((s) => s.set ?? ''))];
  const SET_NAME: Record<string, string> = {
    hira: '히라가나', kata: '가타카나', zhuyin: '주음부호',
    pinyin: '병음', initial: '성모(첫소리)', initials: '성모(첫소리)', final: '운모(끝소리)', finals: '운모(끝소리)', tone: '성조', tones: '성조',
  };
  return (
    <div className="lg-page">
      <TopBar back={href(lang)} title={CHART_NAME[lang]} />
      <p className="lg-muted small">글자를 누르면 소리가 나요. 테두리가 진한 글자는 복습 상자에서 «외운» 글자예요.</p>
      {sets.map((set) => (
        <section key={set} className="lg-stage">
          <h3 className="lg-stage-title">{SET_NAME[set] ?? set}</h3>
          <div className="lg-chart" lang={HTML_LANG[lang]}>
            {scripts.filter((s) => (s.set ?? '') === set).map((s) => (
              <button key={s.id} type="button" className={`lg-cell${(p.deck[s.id]?.box ?? 0) >= 4 ? ' known' : ''}`} onClick={() => say(s.say ?? s.char)} aria-label={`${s.char} ${s.answer}`}>
                <span className="lg-cell-char">{s.char}</span>
                <span className="lg-cell-rom">{s.answer}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

// ── 배치 시험
export function PlacePage({ lang }: { lang: LangCode }) {
  const L = lib();
  const course = useCourse();
  const qs = useMemo<PlacementQ[]>(() => buildPlacement(course, L.units, rng()), [course, L]);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<(string | null)[]>([]);
  const [v, setV] = useState<Verdict | null>(null);
  const done = i >= qs.length;
  const result = useMemo(() => (done ? scorePlacement(qs, answers) : null), [done, qs, answers]);
  if (!qs.length) return <Missing lang={lang} />;
  if (result) {
    const stageName = (id: string | null) => course.stages.find((s) => s.id === id)?.title ?? '';
    const passedUnits = course.stages.filter((s) => result.passed.includes(s.id)).flatMap((s) => s.units);
    return (
      <div className="lg-page">
        <TopBar back={href(lang)} title="배치 시험 결과" />
        <div className="lg-card lg-end">
          <h2 className="lg-h">{result.passed.length ? `${result.passed.map(stageName).join(' · ')} 통과!` : '처음부터 시작해요'}</h2>
          <ul className="lg-place">
            {Object.entries(result.perStage).map(([id, s]) => <li key={id}>{stageName(id)}: {s.right}/{s.total}</li>)}
          </ul>
          <p className="lg-muted">{result.start ? `추천 시작: «${stageName(result.start)}»` : '지금 있는 단계를 모두 통과했어요. 현장 부록과 시험 대비로 넘어가 보세요.'}</p>
          {passedUnits.length > 0 && <button type="button" className="lg-btn lg-primary lg-wide" onClick={() => { placeUnits(passedUnits); go(lang); }}>통과한 단계는 «배치 완료»로 표시하고 과정으로</button>}
          <a className="lg-btn lg-wide" href={href(lang)}>표시하지 않고 과정으로</a>
          <p className="lg-muted small">잠금은 없어요. 언제든 어느 단원이든 들어갈 수 있어요.</p>
        </div>
      </div>
    );
  }
  const cur = qs[i];
  const stage = course.stages.find((s) => s.id === cur.stageId);
  return (
    <div className="lg-page lg-page-play">
      <div className="lg-player-top">
        <a className="lg-x" href={href(lang)} aria-label="그만하기">×</a>
        <Bar value={i} max={qs.length} label="진행" />
        <span className="lg-count">{i + 1}/{qs.length}</span>
      </div>
      <p className="lg-muted small">배치 시험 · {stage?.title} — 모르면 «모르겠어요»를 눌러도 괜찮아요.</p>
      <div key={i} className="lg-step">
        <ChoiceView q={cur.q} locked={!!v} onResult={(r) => setV(r)} />
      </div>
      {!v && <button type="button" className="lg-btn lg-wide" onClick={() => { setAnswers([...answers, null]); setI(i + 1); }}>모르겠어요</button>}
      {v && (
        <button type="button" className="lg-btn lg-primary lg-wide" onClick={() => { setAnswers([...answers, v.ok ? cur.q.answer : '']); setV(null); setI(i + 1); }} autoFocus>계속</button>
      )}
    </div>
  );
}

export function Missing({ lang }: { lang?: LangCode }) {
  return (
    <div className="lg-page">
      <TopBar back={lang ? href(lang) : href()} title="찾을 수 없어요" />
      <p className="lg-muted">이 화면의 내용이 없어요. 주소가 바뀌었을 수 있어요.</p>
      <a className="lg-btn lg-primary" href={lang ? href(lang) : href()}>돌아가기</a>
    </div>
  );
}

/** 과정이 있는 언어만 연다. fallback: 과정 파일이 아직 없어도(단어장) 언어 기본값(LANG_META)으로 연다. */
export function WithCourse({ lang, children, fallback = false }: { lang: LangCode; children: ReactNode; fallback?: boolean }) {
  const c = lib().courses.get(lang) ?? (fallback ? { lang, ...LANG_META[lang], stages: [] } : undefined);
  if (!c) return <Missing />;
  return <CourseProvider course={c}>{children}</CourseProvider>;
}
