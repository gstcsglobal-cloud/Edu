// 해시 라우팅(라우터 라이브러리 없음).
//   #/ 과목 고르기 · #/s/<과목> 과목 홈 · #/s/<과목>/summary/<n> 파트 요약 · #/lang[/…] 언어 학습(src/lang/LangApp)
//   #/lesson/<id> · #/quiz/<id> · #/review[/<과목>] · #/cert[/<과목>][/<라벨>] · #/glossary[/<과목>] · #/whys[/<과목>]
//   과목 공용 도구: #/tool/<id> (src/tools/<id>/index.tsx · 등록부 src/tools/registry.ts)
//   연소·화학 옛 경로 그대로: #/summary/1..4 · #/game · #/calc · #/sim · #/convert · #/pfc · #/visuals
import { Component, Suspense, lazy, useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Home } from './pages/Home';
import { SubjectHome } from './pages/SubjectHome';
import { getSubject, subjectOfLesson } from './content/subjects';
import { setLastSubject } from './lib/lastSubject';
import { LessonPage } from './pages/LessonPage';
import { QuizPage } from './pages/QuizPage';
import { ReviewPage } from './pages/ReviewPage';
import { GamePage } from './pages/GamePage';
import { CalcPage } from './pages/CalcPage';
import { SimPage } from './pages/SimPage';
import { CertPage } from './pages/CertPage';
import { VisualsPage } from './pages/VisualsPage';
import { ConvertPage } from './pages/ConvertPage';
import { PfcPage } from './pages/PfcPage';
import { GlossaryPage } from './pages/GlossaryPage';
import { WhysPage } from './pages/WhysPage';
import { SummaryPage } from './pages/SummaryPage';
import { GlossaryOpen } from './components/GlossaryContext';
import { GlossarySheet } from './components/GlossarySheet';
import { TopBar } from './components/TopBar';
import { toolComponent, toolMeta } from './tools/registry';

// 언어 학습은 따로 크는 큰 묶음이라 처음 화면을 무겁게 하지 않게 나눠 싣는다.
const LangApp = lazy(() => import('./lang/LangApp'));

type Route =
  | { name: 'home' }
  | { name: 'subject'; id: string }
  | { name: 'lang'; path: string[] }
  | { name: 'lesson'; id: string }
  | { name: 'quiz'; id: string }
  | { name: 'review'; subject?: string }
  | { name: 'game' }
  | { name: 'calc' }
  | { name: 'sim' }
  | { name: 'visuals' }
  | { name: 'convert' }
  | { name: 'pfc' }
  | { name: 'tool'; id: string }
  | { name: 'glossary'; subject?: string }
  | { name: 'whys'; subject?: string }
  | { name: 'summary'; part: number; subject: string }
  | { name: 'cert'; label?: string; subject?: string };

const subj = (id: string | undefined) => (getSubject(id) ? id : undefined);

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch { return p; } });
  if (parts[0] === 's' && subj(parts[1])) {
    if (parts[2] === 'summary') return { name: 'summary', part: Number(parts[3] ?? 1), subject: parts[1] };
    return { name: 'subject', id: parts[1] };
  }
  if (parts[0] === 'lang') return { name: 'lang', path: parts.slice(1) };
  if (parts[0] === 'lesson' && parts[1]) return { name: 'lesson', id: parts[1] };
  if (parts[0] === 'quiz' && parts[1]) return { name: 'quiz', id: parts[1] };
  if (parts[0] === 'review') return { name: 'review', subject: subj(parts[1]) };
  if (parts[0] === 'game') return { name: 'game' };
  if (parts[0] === 'calc') return { name: 'calc' };
  if (parts[0] === 'sim') return { name: 'sim' };
  if (parts[0] === 'visuals') return { name: 'visuals' };
  if (parts[0] === 'convert') return { name: 'convert' };
  if (parts[0] === 'pfc') return { name: 'pfc' };
  if (parts[0] === 'tool' && parts[1]) return { name: 'tool', id: parts[1] };
  if (parts[0] === 'glossary') return { name: 'glossary', subject: subj(parts[1]) };
  if (parts[0] === 'whys') return { name: 'whys', subject: subj(parts[1]) };
  if (parts[0] === 'summary') return { name: 'summary', part: Number(parts[1] ?? 1), subject: 'chem' };
  if (parts[0] === 'cert') {
    // 라벨은 한글이 든 «시험 · 과목», 과목 id 는 영문 소문자라 겹치지 않는다.
    const s = subj(parts[1]);
    return s ? { name: 'cert', subject: s, label: parts[2] } : { name: 'cert', label: parts[1] };
  }
  return { name: 'home' };
}

export function App() {
  const [hash, setHash] = useState(() => location.hash);
  const [term, setTerm] = useState<string | null>(null);

  useEffect(() => {
    const on = () => { setHash(location.hash); setTerm(null); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const close = useCallback(() => setTerm(null), []);
  const route = parseHash(hash);
  const recent = recentKey(route);
  useEffect(() => { if (recent) setLastSubject(recent); }, [recent]);

  let page;
  switch (route.name) {
    case 'lesson': page = <LessonPage key={route.id} id={route.id} />; break;
    case 'quiz': page = <QuizPage key={route.id} id={route.id} />; break;
    case 'subject': page = <SubjectHome key={route.id} id={route.id} />; break;
    case 'lang': page = (
      <LangBoundary key={route.path[0] ?? ''}>
        <Suspense fallback={<main className="page"><p className="empty">불러오는 중…</p></main>}>
          <LangApp path={route.path} />
        </Suspense>
      </LangBoundary>
    ); break;
    case 'review': page = <ReviewPage key={route.subject ?? ''} subject={route.subject} />; break;
    case 'game': page = <GamePage />; break;
    case 'calc': page = <CalcPage />; break;
    case 'sim': page = <SimPage />; break;
    case 'visuals': page = <VisualsPage />; break;
    case 'convert': page = <ConvertPage />; break;
    case 'pfc': page = <PfcPage />; break;
    case 'tool': page = <ToolPage key={route.id} id={route.id} />; break;
    case 'glossary': page = <GlossaryPage key={route.subject ?? ''} subject={route.subject} />; break;
    case 'whys': page = <WhysPage key={route.subject ?? ''} subject={route.subject} />; break;
    case 'summary': page = <SummaryPage key={`${route.subject}/${route.part}`} part={route.part} subject={route.subject} />; break;
    case 'cert': page = <CertPage key={`${route.subject ?? ''}/${route.label ?? ''}`} label={route.label} subject={route.subject} />; break;
    default: page = <Home />;
  }

  return (
    <GlossaryOpen.Provider value={setTerm}>
      <div className="app">{page}</div>
      <GlossarySheet term={term} onClose={close} />
    </GlossaryOpen.Provider>
  );
}

/** «이어서» 단추가 기억할 과목 — 과목 홈·레슨·퀴즈·과목 요약·언어 화면에서만. */
function recentKey(r: Route): string | undefined {
  switch (r.name) {
    case 'subject': return r.id;
    case 'lesson': case 'quiz': return subjectOfLesson(r.id)?.id;
    case 'summary': return r.subject;
    case 'lang': return r.path[0] ? `lang/${r.path[0]}` : undefined;
    default: return undefined;
  }
}

/** 언어 화면이 던져도 앱 전체가 하얗게 죽지 않게 — 그 자리만 «문제가 생겼어요»로 막는다. */
class LangBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn('[learn] 언어 화면 오류', e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="page">
        <p className="empty">언어 화면을 여는 중에 문제가 생겼어요.</p>
        <a className="btn btn-wide" href="#/">과목 고르기로</a>
      </main>
    );
  }
}

/** 과목 공용 도구 한 장 — 등록부에서 찾아 나눠 싣는다. 없는 id 면 과목 고르기로 돌아갈 길만 준다. */
function ToolPage({ id }: { id: string }) {
  const meta = toolMeta(id);
  const Tool = toolComponent(id);
  if (!meta || !Tool) {
    return (
      <main className="page">
        <TopBar title="도구를 찾을 수 없어요" back="#/" />
        <p className="empty">주소가 바뀌었을 수 있어요. 과목 홈의 «도구»에서 다시 열어 주세요.</p>
      </main>
    );
  }
  return (
    <main className="page">
      <TopBar title={meta.title} back={meta.back} kicker={meta.kicker} />
      <ToolBoundary>
        <Suspense fallback={<p className="empty">불러오는 중…</p>}>
          <Tool />
        </Suspense>
      </ToolBoundary>
    </main>
  );
}

/** 도구 하나가 던져도 앱 전체가 죽지 않게 — 그 도구 자리만 막는다(위 TopBar 의 뒤로 단추는 살아 있다). */
class ToolBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn('[learn] 도구 오류', e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <p className="empty">이 도구를 여는 중에 문제가 생겼어요. 뒤로 갔다가 다시 열어 주세요.</p>;
  }
}
