// 이야기 책장 · 이야기 읽기(그림책 모드 / 갈림길 모드) → 이해 문제.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../ui/store';
import { Btn, Emoji, TopBar, SayBtn } from '../ui/kit';
import { go } from '../ui/router';
import { speak, speakSeq, stopSpeech } from '../ui/speech';
import type { Story } from '../content/types';
import { fromQuestion } from '../engine/questions';
import { makeRng } from '../engine/rng';
import { QuizRun, type GameResult } from '../games/QuizRun';
import { applyRound, markStoryRead, storyReadOn, type RoundSummary } from '../engine/round';
import { dayKey } from '../engine/time';
import { RoundEnd, Empty } from './parts';
import { isNightLocked } from '../engine/report';
import { storyWords } from '../engine/bank';
import { WORLDS } from '../engine/bank';

export function Bookshelf() {
  const { profile, bank, state } = useStore();
  if (!profile) return null;
  if (isNightLocked(state.settings, new Date())) return <div className="screen"><TopBar title="이야기 책장" /><Empty emoji="🌙" text="밤에는 책장이 쉬어요. 내일 읽어요!" /></div>;
  const young = profile.grade <= 4;
  const stories = [...bank.stories].sort((a, b) => (young ? 0 : 1) * ((a.mode === 'picture' ? 0 : 1) - (b.mode === 'picture' ? 0 : 1)) || a.level - b.level);
  const shelf = (mode: 'picture' | 'branch') => stories.filter((s) => (s.mode ?? 'picture') === mode);
  return (
    <div className="screen">
      <TopBar title="이야기 책장" />
      {(['picture', 'branch'] as const).map((m) => shelf(m).length > 0 && (
        <section key={m}>
          <h3 className="shelf-h">{m === 'picture' ? '🧸 그림책' : '🧭 갈림길 모험'}</h3>
          <div className="books">
            {shelf(m).map((s) => (
              <button key={s.id} className={`book ${profile.storiesRead.includes(s.id) ? 'read' : ''}`} onClick={() => go(`#/story/${s.id}`)} data-testid="book">
                <Emoji e={s.emoji} size={48} />
                <b>{s.title}</b>
                <small>{s.titleKo}</small>
                <span className="muted small">Lv.{s.level}{s.world ? ` · ${WORLDS[s.world - 1]?.emoji ?? ''}` : ''}{profile.storiesRead.includes(s.id) ? ' · ✅' : ''}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {stories.length === 0 && <Empty text="이야기가 아직 없어요." />}
    </div>
  );
}

export function StoryScreen({ id }: { id: string }) {
  const { profile, bank, state } = useStore();
  const story = bank.stories.find((s) => s.id === id);
  // 주소(#/story/…)로 바로 들어와도 밤 잠금
  if (isNightLocked(state.settings, new Date())) return <div className="screen"><TopBar title="이야기" back="#/books" /><Empty emoji="🌙" text="밤에는 책장이 쉬어요. 내일 읽어요!" /></div>;
  if (!profile || !story) return <div className="screen"><TopBar title="이야기" back="#/books" /><Empty text="이야기를 찾을 수 없어요." /></div>;
  return <StoryReader key={story.id} story={story} />;
}

function StoryReader({ story }: { story: Story }) {
  const { profile, bank, update } = useStore();
  const picture = (story.mode ?? 'picture') === 'picture';
  const [page, setPage] = useState(0);
  const [showKo, setShowKo] = useState(!!profile?.prefs.showKo || picture);
  const [phase, setPhase] = useState<'read' | 'words' | 'quiz' | 'end'>('read');
  const [sum, setSum] = useState<RoundSummary | null>(null);
  const branch = useRef<{ targets: number[]; chosen: number } | null>(null);
  const trail = useRef<number[]>([0]);
  const rng = useMemo(() => makeRng(), []);
  const qs = useMemo(() => story.quiz.map((q, i) => fromQuestion(q, `story:${story.id}#${i}`, rng)), [story]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = story.pages[page];
  const vocab = story.vocab?.length ? story.vocab : storyWords(bank, story).map((it) => ({ en: it.en, ko: it.ko, emoji: it.emoji }));

  useEffect(() => {
    if (phase !== 'read' || !p) return;
    const t = setTimeout(() => speakSeq([{ text: p.en, lang: 'en' }, ...(picture && profile?.prefs.koHints ? [{ text: p.ko, lang: 'ko' as const }] : [])]), 300);
    return () => { clearTimeout(t); };
  }, [page, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopSpeech(), []);

  if (!profile) return null;
  // 다음 쪽: end → 끝, next → 그 쪽, 아니면 +1 (단, 다른 갈래 시작 쪽으로 새면 끝)
  const nextPage = (): number | null => {
    if (p.end) return null;
    if (typeof p.next === 'number') return p.next;
    const n = page + 1;
    if (n >= story.pages.length) return null;
    const b = branch.current;
    if (b && b.targets.includes(n) && n !== b.chosen) return null;
    return n;
  };
  const goPage = (n: number) => { trail.current.push(n); setPage(n); };
  const next = () => {
    const n = nextPage();
    if (n === null) { setPhase(vocab.length ? 'words' : qs.length ? 'quiz' : 'end'); if (!qs.length && !vocab.length) finish({ answers: [], score: 0, bonusStars: 0 }); }
    else goPage(n);
  };
  const choose = (goto: number) => {
    branch.current = { targets: (p.choices ?? []).map((c) => c.goto), chosen: goto };
    goPage(goto);
  };
  const finish = (r: GameResult) => {
    let s: RoundSummary | null = null;
    const today = dayKey(new Date());
    update((st) => {
      // 같은 날 같은 이야기를 다시 읽으면 덤 별은 없다(정답 별만)
      const again = storyReadOn(profile, story.id, today);
      const o = applyRound(markStoryRead(st, profile.id, story.id, today), profile.id, { kind: 'story', answers: r.answers, bonusStars: again ? 0 : 3, score: r.score, srs: false, completed: true }, new Date());
      s = o.summary;
      return o.state;
    });
    setSum(s);
    setPhase('end');
  };

  return (
    <div className="screen story">
      <TopBar title={`${story.emoji} ${story.titleKo}`} back="#/books" />
      {phase === 'read' && p && (
        <div className={`page pop-in ${picture ? 'picture' : ''}`} key={page}>
          {p.emoji && <Emoji e={p.emoji} size={picture ? 120 : 72} className="bob" />}
          <button className="page-en" onClick={() => speak(p.en)}>{p.en}</button>
          {showKo && <div className="page-ko">{p.ko}</div>}
          <div className="row center">
            <SayBtn text={p.en} size="lg" slow />
            <Btn variant="ghost" onClick={() => setShowKo(!showKo)}>{showKo ? '뜻 숨기기' : '뜻 보기'}</Btn>
          </div>
          {p.choices?.length ? (
            <div className="choices">
              <div className="muted">어떻게 할까요?</div>
              {p.choices.map((c, k) => (
                <button key={k} className="choice" onClick={() => choose(c.goto)} data-testid="story-choice">
                  <b>{c.en}</b><span>{c.ko}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="row center">
              {trail.current.length > 1 && <Btn variant="ghost" onClick={() => { trail.current.pop(); setPage(trail.current[trail.current.length - 1]); }}>← 앞 쪽</Btn>}
              <Btn big onClick={next} data-testid="story-next">{nextPage() === null ? '끝! 🎉' : '다음 쪽 →'}</Btn>
            </div>
          )}
          <div className="muted small center">{trail.current.length}쪽</div>
        </div>
      )}
      {phase === 'words' && (
        <div className="learn">
          <h3 className="center">📝 이야기 속 단어</h3>
          <div className="vocab">
            {vocab.map((v, k) => (
              <button key={k} className="example" onClick={() => speak(v.en)}>
                {v.emoji ? <Emoji e={v.emoji} size={32} /> : <span className="textcard">Aa</span>}<b>{v.en}</b><span>{v.ko}</span>
              </button>
            ))}
          </div>
          <div className="center"><Btn big onClick={() => (qs.length ? setPhase('quiz') : finish({ answers: [], score: 0, bonusStars: 0 }))} data-testid="story-quiz">{qs.length ? '문제 풀기 ✏️' : '다 읽었어요!'}</Btn></div>
        </div>
      )}
      {phase === 'quiz' && <QuizRun questions={qs} onDone={finish} />}
      {phase === 'end' && sum && (
        <RoundEnd summary={sum} title="이야기 끝! 📖" actions={<>
          <Btn big onClick={() => go('#/books')}>책장으로</Btn>
          {!picture && <Btn variant="soft" onClick={() => { trail.current = [0]; branch.current = null; setPage(0); setPhase('read'); setSum(null); }}>다른 길로 다시 🔀</Btn>}
        </>} />
      )}
    </div>
  );
}
