// 놀이터 — 게임 10종 자유 놀이(별은 펑펑, 코인은 «처음 익힌 것»에만) · 주간 도전 · 도감 · 설정.
import { useMemo, useRef, useState } from 'react';
import { useStore, roundCtx } from '../ui/store';
import { Btn, Emoji, TopBar, Bar } from '../ui/kit';
import { go } from '../ui/router';
import { GAMES, GameView, gameFilter, GAME_MIN, GAME_N, BOSSES, VOICE_GAMES } from '../games/games';
import { VoiceGameView } from '../games/voice';
import { GAME_IDS, type GameId } from '../engine/types';
import { playItems } from '../engine/progress';
import { makeRng } from '../engine/rng';
import { dayKey } from '../engine/time';
import { applyRound, completeWeekly, startWeekly, weeklyAvailable, WEEKLY_N, WEEKLY_PASS, type RoundSummary, type Answer, type WeeklyNoCoin } from '../engine/round';
import { isNightLocked } from '../engine/report';
import { questionFor, type GQ } from '../engine/questions';
import { isTapFlagged } from '../engine/wallet';
import { QuizRun, type GameResult } from '../games/QuizRun';
import { RoundEnd, Empty } from './parts';
import { WORLDS, itemKeys } from '../engine/bank';
import { BADGES } from '../engine/badges';
import { updateProfile } from '../engine/profile';
import { setRate, speak } from '../ui/speech';

export function Playground() {
  const { profile, state } = useStore();
  if (!profile) return null;
  const night = isNightLocked(state.settings, new Date());
  return (
    <div className="screen">
      <TopBar title="놀이터" />
      {night ? <Empty emoji="🌙" text="밤에는 놀이터가 쉬어요. 내일 만나요!" /> : (
        <div className="games">
          {[...VOICE_GAMES, ...GAME_IDS.filter((g) => !VOICE_GAMES.includes(g))].map((g) => (
            <button key={g} className={`game-tile ${VOICE_GAMES.includes(g) ? 'big' : ''}`} onClick={() => go(g === 'story' ? '#/books' : `#/play/${g}`)} data-testid={`game-${g}`}>
              <Emoji e={GAMES[g].emoji} size={44} />
              <b>{GAMES[g].name}</b>
              <small>{GAMES[g].desc}</small>
              {profile.bests[g] ? <span className="best">🏅 {profile.bests[g]}</span> : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function FreePlay({ game }: { game: GameId }) {
  const { profile, bank, update, state } = useStore();
  const [round, setRound] = useState(0);
  const [sum, setSum] = useState<RoundSummary | null>(null);
  const rng = useMemo(() => makeRng(), []);
  const items = useMemo(() => (profile ? playItems(profile, bank, dayKey(new Date()), rng, GAME_N[game], gameFilter[game]) : []), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!profile || !GAMES[game]) return null;
  if (isNightLocked(state.settings, new Date())) return <div className="screen"><TopBar title={GAMES[game].name} back="#/play" /><Empty emoji="🌙" text="밤에는 놀이터가 쉬어요." /></div>;
  const done = (r: GameResult) => {
    let s: RoundSummary | null = null;
    update((st) => { const o = applyRound(st, profile.id, { kind: game, answers: r.answers, bonusStars: r.bonusStars, score: r.score, bossWon: r.bossWon, bossId: r.bossId, completed: true, ...roundCtx(bank) }, new Date()); s = o.summary; return o.state; });
    setSum(s);
  };
  /** 끝내지 않고 나가도 그때까지의 답(틀린 것 포함)은 남긴다 */
  const quit = (answers: Answer[]) => { update((st) => applyRound(st, profile.id, { kind: game, answers, ...roundCtx(bank) }, new Date()).state); };
  return (
    <div className="screen">
      <TopBar title={`${GAMES[game].emoji} ${GAMES[game].name}`} back="#/play" />
      {sum ? (
        <RoundEnd summary={sum} actions={<>
          <Btn big onClick={() => { setSum(null); setRound(round + 1); }} data-testid="again">한 판 더! 🔁</Btn>
          <Btn variant="soft" onClick={() => go('#/play')}>다른 놀이</Btn>
        </>} />
      ) : VOICE_GAMES.includes(game) ? (
        // 발음 놀이는 낱말 카드가 아니라 자기 내용을 쓴다 — 별만(엔진 STARS_ONLY 가 강제)
        <VoiceGameView key={round} game={game as 'ladder' | 'accents'} onDone={done} onQuit={quit} />
      ) : items.length < GAME_MIN[game] ? (
        <Empty text="이 놀이에 쓸 문제가 아직 모자라요. 오늘의 모험으로 더 배워 볼까요?"><Btn onClick={() => go('#/adventure')}>오늘의 모험</Btn></Empty>
      ) : (
        <GameView key={round} game={game} items={items} bank={bank} difficulty={profile.difficulty} rng={rng} onDone={done} onQuit={quit} />
      )}
    </div>
  );
}

const WEEKLY_REASON: Record<WeeklyNoCoin, string> = {
  fast: '🐢 너무 빨리 눌러서 코인은 없어요 — 다음 주엔 천천히!',
  already: '이번 주 주간 코인은 벌써 받았어요 🪙',
  day: '주간 코인은 일요일에만 받을 수 있어요 🗓️',
  clock: '⏰ 기기 시계가 이상해서 코인은 쉬어요. 부모님께 «시계 재설정»을 부탁해요',
  cap: '오늘 코인은 다 모았어요 🪙'
};

export function Weekly() {
  const { profile, bank, update } = useStore();
  const rng = useMemo(() => makeRng(), []);
  const [res, setRes] = useState<{ passed: boolean; coins: number; correct: number; reason?: WeeklyNoCoin } | null>(null);
  /** 시작을 누르면 이번 주 한 번을 쓴 것(나갔다 들어와 문제를 고르는 길 막기) */
  const [started, setStarted] = useState(false);
  const qs = useMemo<GQ[]>(() => {
    if (!profile) return [];
    const its = playItems(profile, bank, dayKey(new Date()), rng, WEEKLY_N);
    return its.map((it) => questionFor(bank, it, profile.difficulty, rng));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!profile) return null;
  const now = new Date();
  if (!res && !started && !weeklyAvailable(profile, now)) return <div className="screen"><TopBar title="주간 도전" /><Empty emoji="🗓️" text="주간 도전은 일요일에 열려요(한 주에 한 번)." /></div>;
  const done = (r: GameResult) => {
    const correct = r.answers.filter((a) => a.correct).length;
    let out: { passed: boolean; coins: number; reason?: WeeklyNoCoin } = { passed: false, coins: 0 };
    update((s) => {
      const a = applyRound(s, profile.id, { kind: 'weekly', answers: r.answers, completed: true, ...roundCtx(bank) }, new Date());
      const w = completeWeekly(a.state, profile.id, correct, r.answers.length, new Date(), isTapFlagged(r.answers));
      out = { passed: w.passed, coins: w.coins, reason: w.reason };
      return w.state;
    });
    setRes({ ...out, correct });
  };
  const quit = (answers: Answer[]) => { update((s) => applyRound(s, profile.id, { kind: 'weekly', answers, ...roundCtx(bank) }, new Date()).state); };
  return (
    <div className="screen">
      <TopBar title="🗓️ 주간 도전" />
      {res ? (
        <div className="adv-intro pop-in">
          <Emoji e={res.passed ? '🏆' : '💪'} size={90} />
          <h2>{res.correct} / {qs.length}</h2>
          <p>{res.passed ? (res.coins ? `통과! 🪙 +${res.coins}` : '통과! 🏆') : `${Math.round(WEEKLY_PASS * 100)} % 를 넘으면 통과예요. 다음 주에 다시!`}</p>
          {res.passed && !res.coins && res.reason && <div className="note warn" data-testid="weekly-reason">{WEEKLY_REASON[res.reason]}</div>}
          <Btn big onClick={() => go('#/home')}>내 섬으로</Btn>
        </div>
      ) : qs.length < WEEKLY_N ? <Empty text="주간 도전에 쓸 문제가 아직 모자라요." />
        : !started ? (
          <div className="adv-intro pop-in">
            <Emoji e="🗓️" size={90} />
            <h2>{WEEKLY_N}문제 · {Math.round(WEEKLY_PASS * 100)} % 넘으면 통과</h2>
            <p className="muted">한 주에 한 번이에요. 시작하면 중간에 나가도 이번 주 도전은 끝나요.</p>
            <Btn big onClick={() => { update((s) => startWeekly(s, profile.id, new Date())); setStarted(true); }} data-testid="weekly-start">시작! 🚀</Btn>
          </div>
        ) : <QuizRun questions={qs} onDone={done} onQuit={quit} />}
    </div>
  );
}

export function Dex() {
  const { profile, bank } = useStore();
  const [tab, setTab] = useState<'cards' | 'badges' | 'bosses'>('cards');
  const [world, setWorld] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  if (!profile) return null;
  const cards = bank.items.filter((it) => itemKeys(it).some((k) => profile.srs[k]?.mastered) && (!world || it.world === world));
  const total = bank.items.filter((it) => !world || it.world === world).length;
  const rare = (id: string) => { const it = bank.byId.get(id); return !!it && itemKeys(it).some((k) => profile.srs[k]?.rare); };
  const s = sel ? bank.byId.get(sel) : undefined;
  return (
    <div className="screen">
      <TopBar title="도감" />
      <div className="tabs">
        <button className={tab === 'cards' ? 'on' : ''} onClick={() => setTab('cards')}>🃏 카드 {cards.length}</button>
        <button className={tab === 'badges' ? 'on' : ''} onClick={() => setTab('badges')}>🏅 배지 {profile.badges.length}</button>
        <button className={tab === 'bosses' ? 'on' : ''} onClick={() => setTab('bosses')} data-testid="dex-bosses">👾 보스 {(profile.bossDex ?? []).length}</button>
      </div>
      {tab === 'cards' ? (
        <>
          <div className="chips">
            <button className={`chip ${world === 0 ? 'on' : ''}`} onClick={() => setWorld(0)}>전체</button>
            {WORLDS.map((w) => <button key={w.no} className={`chip ${world === w.no ? 'on' : ''}`} onClick={() => setWorld(w.no)}>{w.emoji} W{w.no}</button>)}
          </div>
          <div className="muted center">{cards.length} / {total} 모음 · 💎 자주 틀렸는데 이제 맞힌 단어</div>
          <Bar value={total ? cards.length / total : 0} />
          {cards.length === 0 ? <Empty emoji="🃏" text="단어를 익히면(다음 날 복습에서 맞히면) 카드가 생겨요!" /> : (
            <div className="dex">
              {cards.map((it) => (
                <button key={it.id} className={`dexcard ${rare(it.id) ? 'rare' : ''}`} onClick={() => { setSel(it.id); speak(it.say); }}>
                  {rare(it.id) && <span className="gem">💎</span>}
                  {it.emoji ? <Emoji e={it.emoji} size={36} /> : <span className="textcard">{it.type === 'letter' ? it.letter!.upper : '💬'}</span>}
                  <b>{it.type === 'letter' ? it.en : it.en.length > 14 ? it.en.slice(0, 13) + '…' : it.en}</b>
                  <small>{it.ko.length > 10 ? it.ko.slice(0, 9) + '…' : it.ko}</small>
                </button>
              ))}
            </div>
          )}
          {s && (
            <div className="sheet" onClick={() => setSel(null)}>
              <div className="sheet-card pop-in">
                {s.emoji && <Emoji e={s.emoji} size={80} />}
                <h2>{s.en}</h2><p>{s.ko}</p>
                {s.word?.ex && <p className="muted">{s.word.ex.en}<br />{s.word.ex.ko}</p>}
                <small className="muted">{rare(s.id) ? '💎 잘 틀리던 단어를 이겨 냈어요!' : `별 ${profile.srs[itemKeys(s)[0]]?.box ?? 0}개 / 5개 ${['🌱', '🌱', '🌿', '🌿', '🪴', '🌳'][Math.min(5, profile.srs[itemKeys(s)[0]]?.box ?? 0)]}`}</small>
              </div>
            </div>
          )}
        </>
      ) : tab === 'bosses' ? (
        <div className="badges" data-testid="boss-cards">
          {BOSSES.map((b) => {
            const got = (profile.bossDex ?? []).includes(b.id);
            return <div key={b.id} className={`badge ${got ? 'got' : ''}`}><Emoji e={got ? b.emoji : '❔'} size={40} /><b>{got ? b.name : '???'}</b><small>{got ? '이겼어요!' : '보스전에서 만나요'}</small></div>;
          })}
          <div className="muted center">이긴 보스 {profile.bossesBeaten}번</div>
        </div>
      ) : (
        <div className="badges">
          {BADGES.map((b) => {
            const got = profile.badges.includes(b.id);
            return <div key={b.id} className={`badge ${got ? 'got' : ''}`}><Emoji e={got ? b.emoji : '🔒'} size={36} /><b>{b.name}</b><small>{b.desc}</small></div>;
          })}
          <div className="muted center">개인 최고 기록: {Object.entries(profile.bests).map(([g, v]) => `${GAMES[g as GameId]?.emoji ?? ''} ${v}`).join(' · ') || '아직 없어요'}</div>
        </div>
      )}
    </div>
  );
}

export function KidSettings() {
  const { profile, update, state } = useStore();
  const sample = useRef('Hello! Let us play together.');
  if (!profile) return null;
  const set = (patch: Partial<typeof profile.prefs>) => update((s) => updateProfile(s, profile.id, (p) => ({ ...p, prefs: { ...p.prefs, ...patch } })));
  return (
    <div className="screen">
      <TopBar title="설정" />
      <div className="form">
        <label>영어 말 빠르기: {profile.prefs.rate.toFixed(1)}
          <input type="range" min={0.5} max={1.2} step={0.1} value={profile.prefs.rate} onChange={(e) => { const r = Number(e.target.value); set({ rate: r }); setRate(r); }} />
        </label>
        <Btn variant="soft" onClick={() => speak(sample.current, { rate: profile.prefs.rate })}>🔊 들어 보기</Btn>
        <label className="toggle"><input type="checkbox" checked={profile.prefs.koHints} onChange={(e) => set({ koHints: e.target.checked })} /> 한국어 지시문 읽어 주기(영어 소리 다음에 · 새 지시문일 때만)</label>
        <label className="toggle"><input type="checkbox" checked={profile.prefs.showKo} onChange={(e) => set({ showKo: e.target.checked })} /> 문제에 한국어 뜻 보이기</label>
        <label className="toggle"><input type="checkbox" checked={state.settings.sound} onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, sound: e.target.checked } }))} /> 효과음</label>
        <Btn variant="ghost" onClick={() => go('#/')}>프로필 바꾸기</Btn>
      </div>
    </div>
  );
}
