// 해시 라우팅(라우터 라이브러리 없음): #/ · #/lesson/L01 · #/quiz/L01 · #/review · #/game · #/calc · #/sim · #/cert[/라벨]
// · #/convert · #/pfc · #/glossary · #/whys · #/summary/1..4
import { useCallback, useEffect, useState } from 'react';
import { Home } from './pages/Home';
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

type Route =
  | { name: 'home' }
  | { name: 'lesson'; id: string }
  | { name: 'quiz'; id: string }
  | { name: 'review' }
  | { name: 'game' }
  | { name: 'calc' }
  | { name: 'sim' }
  | { name: 'visuals' }
  | { name: 'convert' }
  | { name: 'pfc' }
  | { name: 'glossary' }
  | { name: 'whys' }
  | { name: 'summary'; part: number }
  | { name: 'cert'; label?: string };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map((p) => decodeURIComponent(p));
  if (parts[0] === 'lesson' && parts[1]) return { name: 'lesson', id: parts[1] };
  if (parts[0] === 'quiz' && parts[1]) return { name: 'quiz', id: parts[1] };
  if (parts[0] === 'review') return { name: 'review' };
  if (parts[0] === 'game') return { name: 'game' };
  if (parts[0] === 'calc') return { name: 'calc' };
  if (parts[0] === 'sim') return { name: 'sim' };
  if (parts[0] === 'visuals') return { name: 'visuals' };
  if (parts[0] === 'convert') return { name: 'convert' };
  if (parts[0] === 'pfc') return { name: 'pfc' };
  if (parts[0] === 'glossary') return { name: 'glossary' };
  if (parts[0] === 'whys') return { name: 'whys' };
  if (parts[0] === 'summary') return { name: 'summary', part: Number(parts[1] ?? 1) };
  if (parts[0] === 'cert') return { name: 'cert', label: parts[1] };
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

  let page;
  switch (route.name) {
    case 'lesson': page = <LessonPage key={route.id} id={route.id} />; break;
    case 'quiz': page = <QuizPage key={route.id} id={route.id} />; break;
    case 'review': page = <ReviewPage />; break;
    case 'game': page = <GamePage />; break;
    case 'calc': page = <CalcPage />; break;
    case 'sim': page = <SimPage />; break;
    case 'visuals': page = <VisualsPage />; break;
    case 'convert': page = <ConvertPage />; break;
    case 'pfc': page = <PfcPage />; break;
    case 'glossary': page = <GlossaryPage />; break;
    case 'whys': page = <WhysPage />; break;
    case 'summary': page = <SummaryPage key={route.part} part={route.part} />; break;
    case 'cert': page = <CertPage key={route.label ?? ''} label={route.label} />; break;
    default: page = <Home />;
  }

  return (
    <GlossaryOpen.Provider value={setTerm}>
      <div className="app">{page}</div>
      <GlossarySheet term={term} onClose={close} />
    </GlossaryOpen.Provider>
  );
}
