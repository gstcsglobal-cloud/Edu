// 해시 라우팅(라우터 라이브러리 없음): #/ · #/lesson/L01 · #/quiz/L01 · #/review · #/game
import { useCallback, useEffect, useState } from 'react';
import { Home } from './pages/Home';
import { LessonPage } from './pages/LessonPage';
import { QuizPage } from './pages/QuizPage';
import { ReviewPage } from './pages/ReviewPage';
import { GamePage } from './pages/GamePage';
import { GlossaryOpen } from './components/GlossaryContext';
import { GlossarySheet } from './components/GlossarySheet';

type Route =
  | { name: 'home' }
  | { name: 'lesson'; id: string }
  | { name: 'quiz'; id: string }
  | { name: 'review' }
  | { name: 'game' };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map((p) => decodeURIComponent(p));
  if (parts[0] === 'lesson' && parts[1]) return { name: 'lesson', id: parts[1] };
  if (parts[0] === 'quiz' && parts[1]) return { name: 'quiz', id: parts[1] };
  if (parts[0] === 'review') return { name: 'review' };
  if (parts[0] === 'game') return { name: 'game' };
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
    default: page = <Home />;
  }

  return (
    <GlossaryOpen.Provider value={setTerm}>
      <div className="app">{page}</div>
      <GlossarySheet term={term} onClose={close} />
    </GlossaryOpen.Provider>
  );
}
