// 오늘의 모험 — 워밍업 복습 → 새로 배우기 → 놀이 한 판 → 보스 전투 → 보상. 끝이 보이게 단계 표시.
// 밤 여부·«오늘»은 시작할 때 한 번 정한다(도중에 21:30·자정을 넘겨도 계획이 바뀌지 않는다). 중간에 나가면 그때까지의 답도 기록한다.
import { useMemo, useRef, useState } from 'react';
import { useStore, roundCtx } from '../ui/store';
import { TopBar, Btn, Emoji, Modal } from '../ui/kit';
import { go } from '../ui/router';
import { planAdventure, playItems } from '../engine/progress';
import { questionForKey, type GQ } from '../engine/questions';
import { applyRound, completeAdventure, chestReady, openChest, stampWeek, type RoundSummary, type AdventureSummary, type RoundKind, type ChestPrize } from '../engine/round';
import { shopItem } from '../engine/shop';
import { itemKeys } from '../engine/bank';
import { adventureVoid } from '../engine/wallet';
import { makeRng } from '../engine/rng';
import { dayKey } from '../engine/time';
import { isNightLocked } from '../engine/report';
import { QuizRun, type GameResult } from '../games/QuizRun';
import { GameView, GAMES, gameFilter, GAME_MIN, GAME_N } from '../games/games';
import { LearnCards, RoundEnd } from './parts';
import { LadderGame } from '../games/voice';
import type { GameId } from '../engine/types';
import type { Answer } from '../engine/round';
import { petEmoji } from '../engine/pet';

type Step = 'intro' | 'warmup' | 'learn' | 'game' | 'boss' | 'done';
const STEPS: { id: Step; label: string; emoji: string }[] = [
  { id: 'warmup', label: '복습', emoji: '🔁' }, { id: 'learn', label: '배우기', emoji: '✨' },
  { id: 'game', label: '놀이', emoji: '🎮' }, { id: 'boss', label: '보스', emoji: '👾' }, { id: 'done', label: '보상', emoji: '🎁' }
];

export function Adventure() {
  const { profile, bank, state, update } = useStore();
  const rng = useMemo(() => makeRng(), []);
  const [startDay] = useState(() => dayKey(new Date()));
  const [night] = useState(() => isNightLocked(state.settings, new Date()));
  const plan = useMemo(() => (profile ? planAdventure(profile, bank, startDay, rng, { night }) : null), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState<Step>('intro');
  const [game, setGame] = useState<GameId | null>(plan?.game ?? null);
  const [picking, setPicking] = useState(false);
  /** 점수 난 판마다 «너무 빨랐나» — 모두 빨랐을 때만 완주 코인이 없다 */
  const flags = useRef<boolean[]>([]);
  const totals = useRef<RoundSummary>({ stars: 0, coins: 0, coinsVoided: false, capped: false, untrusted: false, newlyMastered: [], newBest: false, evolved: false, badges: [], family: false, correct: 0, total: 0 });
  const [adv, setAdv] = useState<AdventureSummary | null>(null);
  const [asking, setAsking] = useState(false);
  const [prize, setPrize] = useState<ChestPrize | null>(null);

  const warmQs = useMemo<GQ[]>(() => (plan && profile ? plan.warmup.map((k) => questionForKey(bank, k, profile.difficulty, rng)).filter((q): q is GQ => !!q) : []), []); // eslint-disable-line react-hooks/exhaustive-deps
  const gameItems = useMemo(() => {
    if (!plan || !profile || !game) return [];
    const learned = (plan.learn?.items ?? []).filter(gameFilter[game]);
    const more = playItems(profile, bank, startDay, rng, GAME_N[game], gameFilter[game]).filter((x) => !learned.includes(x));
    return [...learned, ...more].slice(0, GAME_N[game]);
  }, [game]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!profile || !plan) return null;

  /** 한 판 기록 — partial: 끝내지 않고 나간 판(보상 화면 합계에는 넣지 않는다) */
  const record = (kind: RoundKind, r: GameResult, partial = false) => {
    let out: ReturnType<typeof applyRound> | null = null;
    // 변경 함수는 다른 창과 겹치면 한 번 더 돌 수 있다 — 안에서는 대입만, 누적은 밖에서
    update((s) => {
      out = applyRound(s, profile.id, { kind, answers: r.answers, bonusStars: r.bonusStars, score: kind === 'battle' ? undefined : r.score, bossWon: r.bossWon, bossId: r.bossId, completed: !partial, ...roundCtx(bank) }, new Date());
      return out.state;
    });
    const o = out as ReturnType<typeof applyRound> | null;
    if (!o || partial) return;
    const m = o.summary;
    if (kind !== 'learn' && m.total > 0) flags.current.push(m.coinsVoided);
    const t = totals.current;
    totals.current = {
      // 판마다의 «빨랐나»는 flags 로 따로 센다 — 합계의 coinsVoided 는 쓰지 않는다(완주 코인과 어긋나 보인다)
      stars: t.stars + m.stars, coins: t.coins + m.coins, coinsVoided: false, capped: t.capped || m.capped, untrusted: t.untrusted || m.untrusted,
      newlyMastered: [...t.newlyMastered, ...m.newlyMastered], newBest: t.newBest || m.newBest, evolved: t.evolved || m.evolved,
      badges: [...t.badges, ...m.badges], family: t.family || m.family, correct: t.correct + m.correct, total: t.total + m.total
    };
  };
  const quit = (kind: RoundKind) => (answers: Answer[]) => record(kind, { answers, score: 0, bonusStars: 0 }, true);

  const nextAfter = (s: Step): Step => {
    const order: Step[] = ['warmup', 'learn', 'game', 'boss', 'done'];
    let i = order.indexOf(s) + 1;
    while (i < order.length) {
      const c = order[i];
      if (c === 'warmup' && !warmQs.length) { i++; continue; }
      if (c === 'learn' && (!plan.learn || night)) { i++; continue; }
      if (c === 'game' && (night || !game || gameItems.length < GAME_MIN[game])) { i++; continue; }
      if (c === 'boss' && night) { i++; continue; }
      return c;
    }
    return 'done';
  };
  const advance = (from: Step) => {
    const n = nextAfter(from);
    if (n === 'done') finish();
    setStep(n);
  };
  const finish = () => {
    // 밤에는 복습만 — 연속일은 잇고 코인은 없다. 날짜는 «시작한 날».
    let sum: AdventureSummary | null = null;
    update((s) => {
      const r = completeAdventure(s, profile.id, new Date(), { flagged: adventureVoid(flags.current), night, day: startDay });
      sum = r.summary;
      return r.state;
    });
    if (sum) {
      const a: AdventureSummary = sum;
      totals.current = { ...totals.current, coins: totals.current.coins + a.coins, capped: totals.current.capped || a.capped, untrusted: totals.current.untrusted || a.untrusted };
      setAdv(a);
    }
  };

  const stepBar = (
    <div className="steps">
      {STEPS.map((s) => {
        const idx = STEPS.findIndex((x) => x.id === step);
        const me = STEPS.findIndex((x) => x.id === s.id);
        return <div key={s.id} className={`step ${me < idx ? 'done' : me === idx ? 'cur' : ''}`}><span>{s.emoji}</span><small>{s.label}</small></div>;
      })}
    </div>
  );

  if (step === 'intro') {
    const learnLabel = plan.learn ? { letters: '알파벳', phonics: '파닉스', words: '새 단어', pattern: '새 표현', grammar: '새 문법' }[plan.learn.kind] : '';
    return (
      <div className="screen">
        <TopBar title="오늘의 모험" />
        <div className="adv-intro pop-in">
          <Emoji e={petEmoji(profile.pet)} size={90} className="bob" />
          <h2>{profile.name}의 오늘 모험</h2>
          {night && <div className="note warn">🌙 밤이에요. 지금은 복습만 할 수 있어요.</div>}
          <ul className="plan">
            <li>🔁 복습 {warmQs.length ? `${warmQs.length}개` : '— 오늘은 없어요'}</li>
            {!night && <li>✨ {plan.learn ? `${learnLabel} ${plan.learn.items.length}개` : '새로 배울 것을 다 배웠어요! 🎓'}</li>}
            {!night && game && <li>🎮 {GAMES[game].name}</li>}
            {!night && <li>👾 보스 {plan.boss.length}문제</li>}
          </ul>
          <Btn big onClick={() => advance('intro' as Step)} data-testid="adv-start" disabled={night && !warmQs.length}>출발! 🚀</Btn>
          {night && !warmQs.length && <p className="muted">오늘 복습할 것이 없어요. 내일 만나요! 🌙</p>}
        </div>
      </div>
    );
  }

  if (step === 'done') {
    const fastRounds = flags.current.filter(Boolean).length;
    const today = startDay;
    const me = state.profiles.find((x) => x.id === profile.id) ?? profile;
    const canChest = !night && chestReady(me, today);
    const open = () => {
      let got: ChestPrize | null = null;
      update((s) => { const o = openChest(s, profile.id, today, Math.random()); got = o.prize; return o.state; });
      setPrize(got);
    };
    return (
      <div className="screen">
        <TopBar title="오늘의 모험" back={null} />
        {stepBar}
        <RoundEnd summary={totals.current} title={night ? '복습 끝!' : '모험 완주! 🏁'}
          fast={{ rounds: fastRounds, all: adventureVoid(flags.current), finishCoins: !!adv && adv.coins > 0 }}
          extra={adv && (
            <div className="streak-box">
              <div className="flame">🔥 {adv.streak}일 연속</div>
              <div className="stamps" data-testid="stamps">
                {stampWeek(me, today).map((d) => <span key={d.day} className={`stampday ${d.done ? 'on' : ''}`} title={d.day}>{d.done ? '⭐' : '·'}<small>{'일월화수목금토'[new Date(`${d.day}T12:00:00`).getDay()]}</small></span>)}
              </div>
              {adv.shieldUsed && <div className="note">🛡️ 방패로 연속 기록을 지켰어요</div>}
              {adv.streakBonus && <div className="note good">🌟 7일 연속 보너스 +30코인!</div>}
              {night && <div className="note">🌙 밤 복습도 연속일로 쳐요(코인은 낮에)</div>}
              {canChest && !prize && <Btn big variant="ok" onClick={open} data-testid="chest-open">🎁 깜짝 상자 열기</Btn>}
              {prize && (
                <div className="note good chest pop-in" data-testid="chest-prize">
                  🎁 {prize.kind === 'stars' ? `별 ⭐ +${prize.n}!` : prize.kind === 'snack' ? `${me.pet.name}에게 간식! 🍪 (펫 성장 +${prize.xp})` : `${shopItem(prize.id)?.emoji ?? '🎀'} ${shopItem(prize.id)?.name ?? ''}을(를) 얻었어요! 상점에서 «쓰기»`}
                </div>
              )}
              <div className="muted">내일은 복습이 기다려요 — 또 만나요!</div>
            </div>
          )}
          actions={<>
            <Btn big onClick={() => go('#/home')} data-testid="adv-home">내 섬으로 🏝️</Btn>
            {!night && <Btn variant="soft" onClick={() => go('#/play')}>더 놀기 🎮</Btn>}
          </>} />
      </div>
    );
  }

  return (
    <div className="screen">
      <TopBar title="오늘의 모험" onBack={() => setAsking(true)} />
      {stepBar}
      {asking && (
        <Modal onClose={() => setAsking(false)}>
          <div className="center col">
            <Emoji e="🤔" size={64} />
            <h3>그만할까요?</h3>
            <p className="muted">지금까지 한 것은 저장돼요.</p>
            <div className="row center">
              <Btn variant="soft" onClick={() => setAsking(false)} data-testid="quit-no">계속할래요</Btn>
              <Btn onClick={() => go('#/home')} data-testid="quit-yes">그만할래요</Btn>
            </div>
          </div>
        </Modal>
      )}
      {step === 'warmup' && (
        <QuizRun key="warm" questions={warmQs} onQuit={quit('warmup')} onDone={(r) => { record('warmup', r); advance('warmup'); }} />
      )}
      {step === 'learn' && plan.learn && (
        <LearnCards items={plan.learn.items} bank={bank} onDone={() => {
          record('learn', { answers: plan.learn!.items.flatMap((it) => itemKeys(it).map((k) => ({ itemId: k, correct: true }))), score: 0, bonusStars: 0 });
          advance('learn');
        }} />
      )}
      {step === 'game' && game && (
        <>
          <div className="row center">
            <span className="chip big">{GAMES[game].emoji} {GAMES[game].name}</span>
            <Btn variant="ghost" onClick={() => setPicking(!picking)} data-testid="pick-game">다른 놀이</Btn>
          </div>
          {picking && (
            <div className="pickrow">
              {(['pop', 'match', 'bingo', 'spell', 'phonics', 'train', 'speak', 'rush', 'ladder'] as GameId[]).filter((g) => g !== game).map((g) => (
                <button key={g} className="chip soft big" data-testid={`pick-${g}`} onClick={() => { setGame(g); setPicking(false); }}>{GAMES[g].emoji} {GAMES[g].name}</button>
              ))}
            </div>
          )}
          {!picking && game === 'ladder' ? (
            <LadderGame key="ladder" mini rng={rng} onQuit={quit(game)} onDone={(r) => { record(game, r); advance('game'); }} />
          ) : !picking && (gameItems.length >= GAME_MIN[game]
            ? <GameView key={game} game={game} items={gameItems} bank={bank} difficulty={profile.difficulty} rng={rng} onQuit={quit(game)} onDone={(r) => { record(game, r); advance('game'); }} />
            : <div className="empty">이 놀이에 쓸 문제가 모자라요. <Btn onClick={() => advance('game')}>보스로 가기</Btn></div>)}
        </>
      )}
      {step === 'boss' && (
        <GameView game="battle" items={[]} keys={plan.boss} bank={bank} difficulty={profile.difficulty} rng={rng} onQuit={quit('battle')} onDone={(r) => { record('battle', r); advance('boss'); }} />
      )}
    </div>
  );
}
