// 놀이 10종 — 모두 같은 «문제 은행»의 항목(Item)을 먹고, 끝나면 GameResult 를 돌려준다.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Bank, Item } from '../engine/bank';
import { itemKeys } from '../engine/bank';
import type { GameId } from '../engine/types';
import type { Answer } from '../engine/round';
import { type Rng, shuffle, sample, pick } from '../engine/rng';
import { distractors, questionFor, questionForKey, wordQuestion, orderQuestions, type GQ } from '../engine/questions';
import { optionCount } from '../engine/adaptive';
import { QuizRun, useAnswerLog, INPUT_LOCK_MS, type GameResult } from './QuizRun';
import { Bar, Btn, Burst, Emoji, Hint, PicOrText, SayBtn, SoundHelp } from '../ui/kit';
import { speak, speakSeq, hasRecognition, listen, speechMatches } from '../ui/speech';
import { segment } from '../engine/phonemes';
import { sfx } from '../ui/sfx';
import { tc, useStore } from '../ui/store';

export type GameProps = {
  items: Item[]; bank: Bank; difficulty: number; rng: Rng; onDone: (r: GameResult) => void; keys?: string[];
  /** 끝내지 않고 나갈 때 그때까지의 답(틀린 답도 SRS 에 남긴다) */
  onQuit?: (answers: Answer[]) => void;
};

export const GAMES: Record<GameId, { name: string; emoji: string; desc: string; who: string }> = {
  pop: { name: '풍선 팡팡', emoji: '🎈', desc: '소리 듣고 풍선 터뜨리기', who: '3학년' },
  match: { name: '짝꿍 카드', emoji: '🃏', desc: '뒤집힌 카드 짝 맞추기', who: '공통' },
  spell: { name: '철자 블록', emoji: '🧱', desc: '글자 블록으로 단어 만들기', who: '공통' },
  train: { name: '문장 기차', emoji: '🚂', desc: '단어 칸 이어 문장 완성', who: '공통' },
  bingo: { name: '듣기 빙고', emoji: '🎯', desc: '불러 주는 단어 칸 찍기', who: '3학년' },
  rush: { name: '스피드 퀴즈', emoji: '⚡', desc: '60초 동안 최대한 많이', who: '6학년' },
  phonics: { name: '소리 조립', emoji: '🧩', desc: '소리 조각 이어 읽기', who: '3학년' },
  speak: { name: '말해 봐!', emoji: '🎤', desc: '듣고 따라 말하기', who: '공통' },
  battle: { name: '몬스터 배틀', emoji: '👾', desc: '정답으로 공격! 콤보!', who: '공통' },
  story: { name: '이야기 모험', emoji: '📖', desc: '갈림길 있는 이야기', who: '6학년' },
  ladder: { name: '발음 챌린지 계단', emoji: '🪜', desc: '🐣 소리 알부터 🐉 혀꼬임 드래곤까지 한 계단씩', who: '공통' },
  accents: { name: '억양 세계여행', emoji: '🌍', desc: '어느 나라 영어일까? 미국말·영국말', who: '공통' }
};
/** 문제 은행 대신 자기 콘텐츠로 도는 발음 놀이(놀이터에서 큰 칸) */
export const VOICE_GAMES: readonly GameId[] = ['ladder', 'accents'];

/** 그 놀이에 쓸 수 있는 항목인가 */
export const gameFilter: Record<GameId, (it: Item) => boolean> = {
  pop: (it) => it.type === 'letter' || it.type === 'word',
  match: (it) => it.type === 'letter' || it.type === 'word',
  bingo: (it) => (it.type === 'word' && !!it.emoji) || it.type === 'letter',
  spell: (it) => it.type === 'word' && /^[a-zA-Z]{2,10}$/.test(it.en),
  phonics: (it) => it.type === 'word' && /^[a-zA-Z]{2,6}$/.test(it.en) && !!it.emoji,
  train: (it) => it.type === 'pattern' || it.type === 'grammar' || !!it.word?.ex,
  speak: (it) => it.type !== 'letter',
  rush: () => true,
  battle: () => true,
  story: () => false,
  ladder: () => false,
  accents: () => false
};

/** 첫 답은 틀렸지만 다시 찾았다 — 별 반쪽(SRS·코인은 «틀림» 그대로) */
function markRetry(list: Answer[]) {
  const last = list[list.length - 1];
  if (last && !last.correct) last.retryOk = true;
}

const answerOf = (it: Item, correct: boolean, ms?: number, selfCheck?: boolean): Answer => ({ itemId: itemKeys(it)[0], correct, ms, ...(selfCheck ? { selfCheck } : {}) });

// ───────────── 풍선 팡팡 ─────────────
export function PopGame({ items, bank, difficulty, rng, onDone, onQuit }: GameProps) {
  const rounds = useMemo(() => items.slice(0, 6), [items]);
  const [r, setR] = useState(0);
  const [popped, setPopped] = useState<string | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const [wob, setWob] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const { answers, finished } = useAnswerLog(onQuit);
  const tried = useRef(false);
  const t0 = useRef(performance.now());
  const target = rounds[r];
  const balloons = useMemo(() => {
    if (!target) return [];
    const needEmoji = !!target.emoji && difficulty <= 2;
    const ds = distractors(bank, target, optionCount(difficulty) - 1, rng, needEmoji);
    return shuffle([target, ...ds], rng).map((it, k) => ({ it, k, color: ['#ff6b6b', '#4dabf7', '#51cf66', '#fcc419', '#cc5de8'][k % 5], delay: k * 0.6 }));
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
  const showPic = target?.type === 'word' && !!target.emoji && difficulty <= 2;

  useEffect(() => {
    if (!target) return;
    tried.current = false;
    t0.current = performance.now();
    const t = setTimeout(() => speak(target.say), 300);
    return () => clearTimeout(t);
  }, [r]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!target) return null;
  const tap = (it: Item) => {
    if (popped) return;
    if (performance.now() - t0.current < INPUT_LOCK_MS) { setWob(it.id); setTimeout(() => setWob(null), 300); return; }
    const ok = it.id === target.id;
    if (!tried.current) { tried.current = true; answers.current.push(answerOf(target, ok, performance.now() - t0.current)); }
    if (!ok) { sfx.wrong(); setShake(it.id); setTimeout(() => setShake(null), 400); return; }
    markRetry(answers.current);
    sfx.pop(); setPopped(it.id); setBurst((b) => b + 1);
    if (r + 1 >= rounds.length) finished.current = true;
    setTimeout(() => {
      setPopped(null);
      if (r + 1 >= rounds.length) onDone({ answers: answers.current, score: answers.current.filter((a) => a.correct).length, bonusStars: 0 });
      else setR(r + 1);
    }, 600);
  };
  return (
    <div className="game pop">
      <Hint ko="소리를 듣고 맞는 풍선을 터뜨려요!" />
      <div className="row center"><SayBtn text={target.say} size="lg" slow /><span className="muted">{r + 1} / {rounds.length}</span></div>
      <SoundHelp />
      <div className="sky">
        <Burst trigger={burst} emojis={['💥', '⭐', '🎉']} />
        {balloons.map(({ it, k, color, delay }) => (
          <button key={`${r}-${k}`} className={`balloon ${popped === it.id ? 'popped' : ''} ${shake === it.id ? 'shake' : ''} ${wob === it.id ? 'wobble' : ''}`}
            style={{ left: `calc(${balloons.length > 1 ? (k * 100) / (balloons.length - 1) : 50}% * 0.74 + 13%)`, background: color, animationDelay: `${delay}s` }}
            onClick={() => tap(it)} data-testid="balloon" {...tc(it.id === target.id)}>
            {showPic ? <Emoji e={it.emoji} size={40} label={it.en} /> : <span className="balloon-t">{it.type === 'letter' ? it.letter!.lower : it.en}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

// ───────────── 짝꿍 카드 ─────────────
export function MatchGame({ items, difficulty, rng, onDone, onQuit }: GameProps) {
  const pairs = useMemo(() => items.slice(0, difficulty <= 2 ? 4 : 6), [items, difficulty]);
  const cards = useMemo(() => {
    const cs = pairs.flatMap((it) => {
      if (it.type === 'letter') return [{ it, face: it.letter!.upper, emoji: '' }, { it, face: it.letter!.lower, emoji: '' }];
      const a = difficulty >= 3 || !it.emoji ? { it, face: it.ko, emoji: '' } : { it, face: '', emoji: it.emoji };
      return [a, { it, face: it.en, emoji: '' }];
    });
    return shuffle(cs, rng).map((c, i) => ({ ...c, i }));
  }, [pairs]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState<number[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [misses, setMisses] = useState(0);
  const [burst, setBurst] = useState(0);
  const { answers, finished } = useAnswerLog(onQuit);
  const flip = (i: number) => {
    if (open.length >= 2 || open.includes(i) || done.includes(cards[i].it.id)) return;
    sfx.tap();
    const c = cards[i];
    if (c.face && /[a-z]/i.test(c.face)) speak(c.it.type === 'letter' ? c.it.say : c.face);
    const next = [...open, i];
    setOpen(next);
    if (next.length === 2) {
      const [a, b] = next.map((j) => cards[j]);
      const ok = a.it.id === b.it.id;
      answers.current.push(answerOf(a.it, ok)); // 시간은 재지 않는다(카드 뒤집기는 원래 빠르다)
      if (ok && done.length + 1 === pairs.length) finished.current = true;
      setTimeout(() => {
        if (ok) {
          sfx.correct(); setBurst((x) => x + 1);
          const d = [...done, a.it.id];
          setDone(d);
          if (d.length === pairs.length) {
            const score = Math.max(1, pairs.length * 3 - misses);
            setTimeout(() => onDone({ answers: answers.current, score, bonusStars: misses === 0 ? 2 : 0 }), 500);
          }
        } else { sfx.wrong(); setMisses((m) => m + 1); }
        setOpen([]);
      }, ok ? 350 : 900);
    }
  };
  return (
    <div className="game match">
      <Hint ko="같은 뜻끼리 짝을 맞춰요" />
      <div className="muted center">틀린 횟수 {misses}</div>
      <div className={`cards n${cards.length}`}>
        <Burst trigger={burst} />
        {cards.map((c, i) => {
          const up = open.includes(i) || done.includes(c.it.id);
          return (
            <button key={i} className={`mcard ${up ? 'up' : ''} ${done.includes(c.it.id) ? 'done' : ''}`} onClick={() => flip(i)} data-testid="card" data-pair={tcPair(c.it.id)}>
              <span className="card-back">❓</span>
              <span className="card-front">{c.emoji ? <Emoji e={c.emoji} size={40} /> : <span className="card-t">{c.face}</span>}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
const tcPair = (id: string) => ((tc(true) as Record<string, string>)['data-correct'] ? id : undefined);

// ───────────── 듣기 빙고 ─────────────
const LINES = (n: number) => {
  const out: number[][] = [];
  for (let r = 0; r < n; r++) out.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) out.push(Array.from({ length: n }, (_, r) => r * n + c));
  out.push(Array.from({ length: n }, (_, i) => i * n + i));
  out.push(Array.from({ length: n }, (_, i) => i * n + (n - 1 - i)));
  return out;
};
export function BingoGame({ items, bank, difficulty, rng, onDone, onQuit }: GameProps) {
  const n = difficulty <= 2 ? 3 : 4;
  const grid = useMemo(() => {
    const base = items.slice(0, n * n);
    const fill = base.length < n * n ? bank.items.filter((x) => gameFilter.bingo(x) && !base.includes(x) && x.type === (base[0]?.type ?? 'word')) : [];
    return shuffle([...base, ...sample(fill, n * n - base.length, rng)], rng);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const calls = useMemo(() => shuffle(grid.map((_, i) => i), rng), [grid]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ci, setCi] = useState(0);
  const [marked, setMarked] = useState<number[]>([]);
  const [shake, setShake] = useState<number | null>(null);
  const [wob, setWob] = useState<number | null>(null);
  const [bingo, setBingo] = useState(false);
  const { answers, finished } = useAnswerLog(onQuit);
  const tried = useRef(false);
  const t0 = useRef(performance.now());
  const cur = calls[ci];
  useEffect(() => {
    if (cur === undefined) return;
    tried.current = false; t0.current = performance.now();
    const t = setTimeout(() => speak(grid[cur].say), 300);
    return () => clearTimeout(t);
  }, [ci]); // eslint-disable-line react-hooks/exhaustive-deps
  const finish = () => onDone({ answers: answers.current, score: answers.current.filter((a) => a.correct).length, bonusStars: bingo ? 3 : 0 });
  const tap = (i: number) => {
    if (bingo || marked.includes(i) || cur === undefined) return;
    if (performance.now() - t0.current < INPUT_LOCK_MS) { setWob(i); setTimeout(() => setWob(null), 300); return; }
    const ok = i === cur;
    if (!tried.current) { tried.current = true; answers.current.push(answerOf(grid[cur], ok, performance.now() - t0.current)); }
    if (!ok) { sfx.wrong(); setShake(i); setTimeout(() => setShake(null), 400); return; }
    markRetry(answers.current);
    sfx.correct();
    const m = [...marked, i];
    setMarked(m);
    const won = LINES(n).some((l) => l.every((x) => m.includes(x)));
    if (won || ci + 1 >= calls.length) finished.current = true;
    if (won) { setBingo(true); sfx.win(); setTimeout(() => onDone({ answers: answers.current, score: answers.current.filter((a) => a.correct).length, bonusStars: 3 }), 1300); return; }
    if (ci + 1 >= calls.length) { setTimeout(finish, 500); return; }
    setCi(ci + 1);
  };
  return (
    <div className="game bingo">
      <Hint ko="불러 주는 단어 칸을 찍어요. 한 줄이면 빙고!" />
      <div className="row center">{cur !== undefined && <SayBtn text={grid[cur].say} size="lg" slow />}</div>
      {bingo && <div className="bigword">BINGO! 🎉</div>}
      <div className={`grid g${n}`}>
        {grid.map((it, i) => (
          <button key={i} className={`cell ${marked.includes(i) ? 'marked' : ''} ${shake === i ? 'shake' : ''} ${wob === i ? 'wobble' : ''}`} onClick={() => tap(i)} data-testid="cell" {...tc(i === cur)}>
            {it.type === 'letter' ? <span className="cell-t">{it.letter!.lower}</span> : difficulty <= 2 ? <PicOrText emoji={it.emoji} text={it.en} size={38} /> : <span className="cell-t">{it.en}</span>}
            {marked.includes(i) && <span className="stamp">⭐</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

// ───────────── 스피드 퀴즈 ─────────────
export function RushGame({ items, bank, difficulty, rng, onDone, onQuit }: GameProps) {
  const [left, setLeft] = useState(60);
  const pool = items.length ? items : bank.words.slice(0, 20);
  const gen = (): GQ => {
    const it = pick(pool, rng);
    return it.type === 'word' ? wordQuestion(bank, it, Math.min(difficulty, 3), rng, pick(it.emoji ? ['pic2en', 'en2ko', 'ko2en'] as const : ['en2ko', 'ko2en'] as const, rng)) : questionFor(bank, it, Math.min(difficulty, 3), rng);
  };
  const first = useMemo(() => [gen(), gen(), gen()], []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="game rush">
      <div className="timer"><span>⏱ {left}초</span><Bar value={left / 60} color={left < 10 ? '#ff6b6b' : undefined} /></div>
      <QuizRun questions={first} more={gen} stopped={left === 0} onDone={onDone} onQuit={onQuit} />
    </div>
  );
}

// ───────────── 소리 조립(파닉스) ─────────────
export function PhonicsGame({ items, bank, rng, onDone, onQuit }: GameProps) {
  const rounds = useMemo(() => items.slice(0, 6).map((it, k) => ({ it, mode: k % 2 === 0 ? 'blend' : 'first' as 'blend' | 'first' })), [items]);
  const [r, setR] = useState(0);
  const [heard, setHeard] = useState<number[]>([]);
  const [res, setRes] = useState<null | number>(null);
  const { answers, finished } = useAnswerLog(onQuit);
  const t0 = useRef(performance.now());
  const round = rounds[r];
  const opts = useMemo(() => {
    if (!round) return [];
    if (round.mode === 'blend') {
      const ds = distractors(bank, round.it, 2, rng, true);
      return shuffle([round.it, ...ds], rng).map((x) => ({ key: x.id, label: '', emoji: x.emoji, ok: x.id === round.it.id }));
    }
    const first = round.it.en[0].toLowerCase();
    const others = shuffle('bcdfghjklmnprstvwaeiou'.split('').filter((c) => c !== first), rng).slice(0, 2);
    return shuffle([first, ...others], rng).map((c) => ({ key: c, label: c, emoji: '', ok: c === first }));
  }, [r]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!round) return;
    setHeard([]); setRes(null); t0.current = performance.now();
    if (round.mode === 'first') setTimeout(() => speak(round.it.say), 300);
  }, [r]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!round) return null;
  const unit = bank.phonics.find((u) => u.id === round.it.phonics);
  const choose = (k: number) => {
    if (res !== null || performance.now() - t0.current < INPUT_LOCK_MS) return;
    const ok = opts[k].ok;
    setRes(k);
    answers.current.push(answerOf(round.it, ok, performance.now() - t0.current));
    if (r + 1 >= rounds.length) finished.current = true;
    if (ok) { sfx.correct(); speak(round.it.say); } else sfx.wrong();
    setTimeout(() => {
      if (r + 1 >= rounds.length) onDone({ answers: answers.current, score: answers.current.filter((a) => a.correct).length, bonusStars: 0 });
      else setR(r + 1);
    }, ok ? 900 : 1500);
  };
  // 글자 «이름»(bee, see…)이 아니라 «소리» 조각(sh·igh·마법의 e) — 표는 engine/phonemes
  const segs = segment(round.it.en);
  const sounds = segs.filter((g) => g.say);
  return (
    <div className="game phonics">
      {round.mode === 'blend' ? (
        <>
          <Hint ko="소리 조각을 하나씩 눌러 보고, 이어 읽은 그림을 골라요" />
          <div className="pieces">
            {segs.map((g, i) => (
              <button key={i} className={`piece ${g.kind} ${heard.includes(i) ? 'heard' : ''}`} data-testid="piece" data-say={g.say}
                onClick={() => { if (g.say) speak(g.say, { rate: 0.7 }); setHeard((h) => [...h, i]); }}
                aria-label={g.say ? `소리 ${g.g}` : `${g.g} (소리 없음)`}>{g.g}{!g.say && <small className="silent-mark">쉿</small>}</button>
            ))}
          </div>
          <div className="row center">
            <Btn variant="soft" onClick={() => speakSeq(sounds.map((g) => ({ text: g.say, lang: 'en' as const, rate: 0.6 })))} data-testid="blend-slow">🐢 천천히</Btn>
            <Btn variant="soft" onClick={() => speak(round.it.say)} data-testid="blend-fast">🐇 이어서</Btn>
          </div>
        </>
      ) : (
        <>
          <Hint ko="이 단어는 어떤 글자로 시작할까요?" />
          <div className="prompt"><Emoji e={round.it.emoji} size={84} /><SayBtn text={round.it.say} size="lg" slow /></div>
        </>
      )}
      <div className="options pics">
        {opts.map((o, k) => (
          <button key={o.key} className={`opt ${res !== null && o.ok ? 'right' : res === k && !o.ok ? 'wrong' : ''}`} onClick={() => choose(k)} data-testid="opt" {...tc(o.ok)}>
            {o.emoji ? <Emoji e={o.emoji} size={52} /> : <span className="opt-t big">{o.label}</span>}
          </button>
        ))}
      </div>
      {unit?.tipKo && <div className="tip">💡 {unit.tipKo}</div>}
      {res !== null && <div className="center prompt-text">{round.it.en}</div>}
    </div>
  );
}

// ───────────── 말해 봐! ─────────────
export function SpeakGame({ items, onDone, onQuit }: GameProps) {
  const rounds = useMemo(() => items.slice(0, 5).map((it) => {
    const m = it.pattern?.model[0] ?? it.grammar?.examples[0];
    return { it, en: m?.en ?? it.en, ko: m?.ko ?? it.ko, emoji: it.type === 'word' ? it.emoji : it.emoji };
  }), [items]);
  const [r, setR] = useState(0);
  const [state, setState] = useState<'idle' | 'listening' | 'ok' | 'again' | 'quiet'>('idle');
  const [heard, setHeard] = useState('');
  /** 마이크를 쓸 수 없으면(권한·서비스·네트워크) «말한 뒤 👍» 모드로 — 틀린 발음처럼 보이지 않게 */
  const [micBroken, setMicBroken] = useState(false);
  const tries = useRef(0);
  const { answers, finished } = useAnswerLog(onQuit);
  const rec = hasRecognition() && !micBroken;
  const cur = rounds[r];
  useEffect(() => { if (cur) { setState('idle'); setHeard(''); tries.current = 0; const t = setTimeout(() => speak(cur.en), 300); return () => clearTimeout(t); } }, [r]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!cur) return null;
  /** self: 아이가 스스로 «말했어요»(음성 인식이 확인하지 않음) — 별만, SRS·코인에는 들어가지 않는다(검토 I) */
  const next = (ok: boolean, self: boolean) => {
    answers.current.push(answerOf(cur.it, ok, undefined, self));
    if (ok) sfx.correct();
    if (r + 1 >= rounds.length) finished.current = true;
    setTimeout(() => {
      if (r + 1 >= rounds.length) onDone({ answers: answers.current, score: answers.current.filter((a) => a.correct).length, bonusStars: 0 });
      else setR(r + 1);
    }, 700);
  };
  const mic = async () => {
    setState('listening');
    const got = await listen();
    if (got.error === 'broken') { setMicBroken(true); setState('idle'); return; }
    if (got.error === 'quiet') { setState('quiet'); return; } // 못 들음 — 틀림으로 세지 않는다
    setHeard(got.alts[0] ?? '');
    if (speechMatches(got.alts, cur.en)) { setState('ok'); next(true, false); }
    else { tries.current++; setState('again'); if (tries.current >= 2) next(false, true); } // 인식 실패는 발음·마이크 탓일 수 있어 SRS 를 내리지 않는다
  };
  return (
    <div className="game speak">
      <Hint ko={rec ? '듣고 🎤 를 눌러 따라 말해요' : '듣고 소리 내어 따라 말해 봐요'} />
      <div className="prompt">
        {cur.emoji && <Emoji e={cur.emoji} size={84} />}
        <div className="prompt-text">{cur.en}</div>
        <div className="prompt-ko">{cur.ko}</div>
        <SayBtn text={cur.en} size="lg" slow />
        <SoundHelp />
      </div>
      {micBroken && <div className="note warn" data-testid="mic-broken">🎤 마이크를 쓸 수 없어요 — 소리 내어 말한 뒤 👍 를 눌러요</div>}
      {rec ? (
        <div className="center col">
          <button className={`mic ${state === 'listening' ? 'on' : ''}`} onClick={mic} disabled={state === 'listening' || state === 'ok'} aria-label="말하기" data-testid="mic">🎤</button>
          {state === 'listening' && <div className="muted">듣고 있어요…</div>}
          {state === 'ok' && <div className="good">완벽해요! 👏</div>}
          {state === 'again' && <div className="muted">«{heard || '…'}» 로 들렸어요. 한 번 더!</div>}
          {state === 'quiet' && <div className="muted">잘 안 들렸어요. 마이크 가까이에서 한 번 더! 🎤</div>}
          <Btn variant="ghost" onClick={() => next(true, true)}>말했어요(넘어가기)</Btn>
        </div>
      ) : (
        <div className="row center">
          <Btn variant="ok" big onClick={() => next(true, true)} data-testid="said">👍 말했어요</Btn>
        </div>
      )}
      <VoiceRecorder key={r} />
      <div className="muted center">{r + 1} / {rounds.length}</div>
    </div>
  );
}

/** 내 목소리 녹음해서 들어 보기(있는 기기에서만 · 저장하지 않는다) */
export function VoiceRecorder() {
  const [st, setSt] = useState<'idle' | 'rec' | 'done'>('idle');
  const [url, setUrl] = useState('');
  const mr = useRef<MediaRecorder | null>(null);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); try { mr.current?.stop(); } catch { /* */ } }, [url]);
  const can = typeof window !== 'undefined' && typeof window.MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
  if (!can) return null;
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const m = new MediaRecorder(stream);
      mr.current = m;
      m.ondataavailable = (e) => chunks.push(e.data);
      m.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setUrl(URL.createObjectURL(new Blob(chunks, { type: m.mimeType }))); setSt('done'); };
      m.start();
      setSt('rec');
      setTimeout(() => { if (m.state === 'recording') m.stop(); }, 4000);
    } catch { setSt('idle'); }
  };
  return (
    <div className="row center recorder">
      {st !== 'rec'
        ? <Btn variant="soft" onClick={start} data-testid="rec-start">⏺️ 내 목소리 녹음</Btn>
        : <Btn variant="danger" onClick={() => mr.current?.stop()}>⏹️ 그만</Btn>}
      {st === 'done' && url && <Btn variant="soft" onClick={() => { void new Audio(url).play(); }} data-testid="rec-play">▶️ 내 목소리 듣기</Btn>}
    </div>
  );
}

// ───────────── 몬스터 배틀(보스전) ─────────────
/** 보스 — 이름이 있는 몬스터(이기면 도감 «보스 카드») */
export const BOSSES: { id: string; emoji: string; name: string }[] = [
  { id: 'b-blob', emoji: '👾', name: '삐뚤 외계인' }, { id: 'b-bolt', emoji: '🤖', name: '틀려봇' }, { id: 'b-octo', emoji: '🐙', name: '헷갈문어' },
  { id: 'b-rex', emoji: '🦖', name: '깜빡사우루스' }, { id: 'b-crab', emoji: '🦀', name: '옆걸음 게' }, { id: 'b-snail', emoji: '🐌', name: '느릿 달팽이' },
  { id: 'b-squid', emoji: '🦑', name: '먹물 오징어' }, { id: 'b-dragon', emoji: '🐲', name: '단어 먹는 용' }
];
export function BattleGame({ items, bank, difficulty, rng, onDone, keys, onQuit }: GameProps) {
  const qs = useMemo(() => {
    const list = keys?.length
      ? keys.map((k) => questionForKey(bank, k, difficulty, rng)).filter((q): q is GQ => !!q)
      : items.slice(0, 6).map((it) => questionFor(bank, it, difficulty, rng));
    return list.slice(0, 8);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const boss = useMemo(() => pick(BOSSES, rng), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [down, setDown] = useState(false);
  const hp = qs.length;
  return (
    <div className="game battle">
      <QuizRun questions={qs} retryOnWrong onQuit={onQuit} onDone={(r) => {
        // 쓰러지는 모습을 잠깐 보여 주고 넘어간다
        setDown(true); sfx.win();
        setTimeout(() => onDone({ ...r, bossWon: true, bossId: boss.id, score: r.answers.filter((a) => a.correct).length }), 900);
      }}
        header={({ correct, combo, lastHit, lastMiss }) => (
          <div className={`arena ${down ? 'won' : ''}`} data-testid="arena">
            <div className="boss-name">{boss.emoji} {boss.name}</div>
            <div className={`monster ${lastHit ? 'hit' : ''} ${down ? 'defeated' : ''}`} key={`h${lastHit}`}>
              <Emoji e={boss.emoji} size={96} />
              {lastHit > 0 && !down && <span className="dmg" key={lastHit}>-{combo >= 3 ? 2 : 1}</span>}
            </div>
            {down && <div className="ko-text" data-testid="boss-down">쓰러뜨렸다! 🎉</div>}
            <div className={`hp ${lastHit ? 'hp-hit' : ''}`} key={`hp${lastHit}`}><span>HP</span><Bar value={Math.max(0, hp - correct) / hp} color="#ff6b6b" /></div>
            {lastMiss > 0 && !down && <div className="retry" key={`m${lastMiss}`}>다시 공격! 💪</div>}
          </div>
        )} />
    </div>
  );
}

// ───────────── 철자 블록 · 문장 기차 ─────────────
export function SpellGame({ items, bank, difficulty, rng, onDone, onQuit }: GameProps) {
  const qs = useMemo(() => items.slice(0, 5).map((it) => wordQuestion(bank, it, difficulty, rng, 'spell')), []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="game spellg"><QuizRun questions={qs} onDone={onDone} onQuit={onQuit} /></div>;
}
export function TrainGame({ items, bank, rng, onDone, onQuit }: GameProps) {
  const qs = useMemo(() => orderQuestions(bank, items, 5, rng), []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!qs.length) return <div className="empty">문장 기차에 쓸 문장이 아직 없어요 🚧 <Btn onClick={() => onDone({ answers: [], score: 0, bonusStars: 0 })}>돌아가기</Btn></div>;
  return <div className="game traing"><QuizRun questions={qs} onDone={onDone} onQuit={onQuit} train /></div>;
}

export function GameView({ game, ...p }: GameProps & { game: GameId }) {
  const { profile } = useStore();
  void profile;
  switch (game) {
    case 'pop': return <PopGame {...p} />;
    case 'match': return <MatchGame {...p} />;
    case 'bingo': return <BingoGame {...p} />;
    case 'rush': return <RushGame {...p} />;
    case 'phonics': return <PhonicsGame {...p} />;
    case 'speak': return <SpeakGame {...p} />;
    case 'battle': return <BattleGame {...p} />;
    case 'spell': return <SpellGame {...p} />;
    case 'train': return <TrainGame {...p} />;
    default: return null;
  }
}

/** 놀이에 필요한 최소 항목 수 */
export const GAME_MIN: Record<GameId, number> = { pop: 3, match: 3, bingo: 9, rush: 4, phonics: 3, speak: 1, battle: 3, spell: 2, train: 1, story: 0, ladder: 0, accents: 0 };
export const GAME_N: Record<GameId, number> = { pop: 6, match: 6, bingo: 16, rush: 30, phonics: 6, speak: 5, battle: 6, spell: 5, train: 8, story: 0, ladder: 0, accents: 0 };
