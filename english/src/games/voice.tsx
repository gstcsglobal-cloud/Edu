// 발음 놀이 2종 — 발음 챌린지 계단 · 억양 세계여행. 둘 다 «별만»(STARS_ONLY).
// 소리는 기기 음성(speechSynthesis), 인식은 있으면 쓰고(정확도 %), 없거나 마이크가 막히면 «자기 체크».
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameResult } from './QuizRun';
import type { Answer } from '../engine/round';
import { Btn, Burst, Emoji, Hint, SayBtn, SoundHelp } from '../ui/kit';
import { VoiceRecorder } from './games';
import { allVoices, onVoices, speak, speakWith, hasRecognition, listen } from '../ui/speech';
import { pronounce } from '../content/pronounce';
import {
  LADDER_STEPS, LADDER_TOP, isTwisterStep, ladderRound, passMark, stepPassed, speechScore, stepRate, recordStep, countPlay, ladderStars, ladderShare,
  detectAccents, accentQuiz, accentQuizReady, wordDiffQuiz, voiceFor, type LadderQ
} from '../engine/pronounce';
import { makeRng, type Rng } from '../engine/rng';
import { updateProfile } from '../engine/profile';
import { sfx } from '../ui/sfx';
import { tc, useStore } from '../ui/store';

type VoiceGameProps = { onDone: (r: GameResult) => void; onQuit?: (answers: Answer[]) => void; rng?: Rng };

/** 이 기기의 목소리(늦게 오는 브라우저가 있어 바뀌면 다시 읽는다) */
export function useVoices(): SpeechSynthesisVoice[] {
  const [v, setV] = useState<SpeechSynthesisVoice[]>(() => allVoices());
  useEffect(() => onVoices(() => setV([...allVoices()])), []);
  return v;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

// ───────────── 발음 챌린지 계단 ─────────────
/** mini: 오늘의 모험용 — 1–3계단만 */
export function LadderGame({ onDone, onQuit, rng: rng0, mini }: VoiceGameProps & { mini?: boolean }) {
  const { profile, update } = useStore();
  const rng = useMemo(() => rng0 ?? makeRng(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const c = pronounce();
  const grade = profile?.grade ?? 3;
  const last = mini ? 3 : LADDER_TOP;
  const [step, setStep] = useState(1);
  const [qs, setQs] = useState<LadderQ[]>(() => ladderRound(c, 1, grade, rng));
  const [i, setI] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [phase, setPhase] = useState<'play' | 'stepEnd' | 'end'>('play');
  const [passedSteps, setPassedSteps] = useState(0);
  /** 이번 도전에서 통과한 가장 높은 단계 */
  const [runTop, setRunTop] = useState(0);
  const [burst, setBurst] = useState(0);
  const [msg, setMsg] = useState('');
  const answers = useRef<Answer[]>([]);
  const ended = useRef(false);
  useEffect(() => {
    if (profile) update((s) => updateProfile(s, profile.id, countPlay));
    return () => { if (!ended.current && answers.current.length) onQuit?.(answers.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!profile) return null;
  const best = profile.ladder?.acc ?? {};
  const top = profile.ladder?.top ?? 0;
  const q = qs[i];

  const record = (score: number, self: boolean) => {
    answers.current.push({ itemId: `pr:${q.id}`, correct: score >= passMark(step), ...(self ? { selfCheck: true } : {}) });
    const next = [...scores, score];
    setScores(next);
    if (i + 1 < qs.length) { setI(i + 1); return; }
    const ok = stepPassed(next, step);
    const avg = next.reduce((a, b) => a + b, 0) / next.length;
    let r: ReturnType<typeof recordStep> | null = null;
    update((s) => updateProfile(s, profile.id, (p) => { r = recordStep(p, step, avg, ok); return r.profile; }));
    const rr = r as ReturnType<typeof recordStep> | null;
    if (ok) {
      sfx.correct();
      setPassedSteps(passedSteps + 1);
      setRunTop(step);
      setBurst(burst + 1);
      setMsg(`${LADDER_STEPS[step - 1].emoji} ${LADDER_STEPS[step - 1].name} 통과! 정확도 ${pct(avg)}${rr?.newBest ? ' · 🏅 이 계단 최고 기록!' : ''}`);
      if (step >= last) { setPhase('end'); return; }
    } else {
      sfx.wrong();
      setMsg(`정확도 ${pct(avg)} — ${pct(passMark(step))} 넘으면 올라가요. 한 번 더?`);
    }
    setPhase('stepEnd');
  };
  const climb = () => {
    const ns = step + 1;
    setStep(ns); setQs(ladderRound(c, ns, grade, rng)); setI(0); setScores([]); setMsg(''); setPhase('play');
  };
  const retry = () => { setQs(ladderRound(c, step, grade, rng)); setI(0); setScores([]); setMsg(''); setPhase('play'); };
  const finish = () => {
    ended.current = true;
    onDone({ answers: answers.current, score: runTop, bonusStars: ladderStars(passedSteps, runTop >= LADDER_TOP) });
  };
  const share = async () => {
    const text = ladderShare(profile.name, Math.max(top, runTop));
    try {
      if (navigator.share) await navigator.share({ title: '발음 챌린지 계단', text });
      else { await navigator.clipboard.writeText(text); setMsg('도전장을 복사했어요 — 메신저에 붙여 넣어요!'); }
    } catch { /* 취소 */ }
  };

  const steps = LADDER_STEPS.filter((s) => s.step <= last).slice().reverse();
  return (
    <div className="game ladder">
      <Burst trigger={burst} emojis={['🎉', '⭐', '🌀', '✨']} />
      <ol className="ladder-rungs" data-testid="ladder">
        {steps.map((s) => (
          <li key={s.step} className={`rung ${s.step === step ? 'cur' : ''} ${s.step < step || (phase === 'end' && s.step <= step) ? 'done' : ''}`} data-testid={`ladder-rung-${s.step}`}>
            <span className="rung-no">{s.step}.</span>
            <span className="rung-name">{s.emoji} {s.name}</span>
            {best[String(s.step)] !== undefined && <span className="rung-best">🏅 {best[String(s.step)]}%</span>}
            {s.step === step && phase !== 'end' && <span className="climber bob">{profile.avatar}</span>}
          </li>
        ))}
      </ol>
      {phase === 'play' && q && (q.kind === 'pair' ? <PairQ key={`${step}-${i}`} q={q} onAnswer={(ok) => record(ok ? 1 : 0, false)} /> : <SayQ key={`${step}-${i}`} q={q} step={step} onScore={record} />)}
      {phase === 'play' && <div className="muted center">{LADDER_STEPS[step - 1].emoji} {LADDER_STEPS[step - 1].name} · {i + 1} / {qs.length}</div>}
      {phase === 'stepEnd' && (
        <div className="card center col pop-in" data-testid="ladder-step-end">
          <h3>{msg}</h3>
          {stepPassed(scores, step)
            ? <Btn big onClick={climb} data-testid="ladder-climb">🪜 다음 계단: {LADDER_STEPS[step]?.emoji} {LADDER_STEPS[step]?.name}</Btn>
            : <Btn big onClick={retry} data-testid="ladder-retry">🔁 다시 도전</Btn>}
          <Btn variant="ghost" onClick={finish} data-testid="ladder-stop">여기까지 할래요</Btn>
        </div>
      )}
      {phase === 'end' && (
        <div className="card center col pop-in" data-testid="ladder-top">
          <Emoji e={step >= LADDER_TOP ? '🐉' : '🪜'} size={80} className="bob" />
          <h2>{step >= LADDER_TOP ? '꼭대기! 혀꼬임 드래곤을 길들였어요 🐉' : `${LADDER_STEPS[step - 1].emoji} ${LADDER_STEPS[step - 1].name}까지 올랐어요!`}</h2>
          <p className="muted">{msg}</p>
          <Btn variant="soft" onClick={share} data-testid="ladder-share">📤 친구·가족에게 도전!</Btn>
          <Btn big onClick={finish} data-testid="ladder-finish">별 받기 ⭐</Btn>
        </div>
      )}
      {phase === 'stepEnd' && <div className="center"><Btn variant="ghost" onClick={share}>📤 지금 기록으로 도전장 보내기</Btn></div>}
    </div>
  );
}

/** 1계단(소리 알) — 소리 짝꿍: 하나를 들려주고 «어느 쪽?» */
function PairQ({ q, onAnswer }: { q: Extract<LadderQ, { kind: 'pair' }>; onAnswer: (ok: boolean) => void }) {
  const [a, b, aKo, bKo] = q.pair.words[q.word];
  const target = q.target === 0 ? a : b;
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => { const t = setTimeout(() => speak(target, { rate: 0.8 }), 400); return () => clearTimeout(t); }, [target]);
  const pick = (k: 0 | 1) => {
    if (picked !== null) return;
    setPicked(k);
    if (k === q.target) sfx.correct(); else sfx.wrong();
    setTimeout(() => onAnswer(k === q.target), 1600);
  };
  return (
    <div className="pair-q">
      <Hint ko={`«${q.pair.label}» — 들리는 낱말을 골라요`} />
      <div className="center col">
        <button className="say say-lg" onClick={() => speak(target, { rate: 0.8 })} data-testid="pair-play">🔊<span className="say-t">다시 듣기</span></button>
        <SoundHelp />
      </div>
      <div className="pair-opts">
        {[a, b].map((w, k) => (
          <button key={w} className={`pair-opt ${picked !== null ? (k === q.target ? 'right' : picked === k ? 'wrong' : '') : ''}`} onClick={() => pick(k as 0 | 1)} disabled={picked !== null} data-testid="pair-opt" {...tc(k === q.target)}>
            <b>{w}</b><small>{k === 0 ? aKo : bKo}</small>
          </button>
        ))}
      </div>
      <div className="note small">👄 {q.pair.tipKo}</div>
    </div>
  );
}

/** 2–6계단 — 듣고 따라 말하기: 인식이 있으면 정확도 %, 없으면 자기 체크. 두 번까지 해 보고 좋은 점수로. */
function SayQ({ q, step, onScore }: { q: Extract<LadderQ, { kind: 'say' }>; step: number; onScore: (score: number, self: boolean) => void }) {
  const [st, setSt] = useState<'idle' | 'listening' | 'scored' | 'quiet'>('idle');
  const [best, setBest] = useState(0);
  const [heard, setHeard] = useState('');
  const [tries, setTries] = useState(0);
  const [broken, setBroken] = useState(false);
  const rec = hasRecognition() && !broken;
  const mark = passMark(step);
  const en = q.item.en;
  useEffect(() => { const t = setTimeout(() => speak(en, { rate: stepRate(step) }), 400); return () => clearTimeout(t); }, [en, step]);
  const mic = async () => {
    setSt('listening');
    const got = await listen(isTwisterStep(step) ? 9000 : 6000);
    if (got.error === 'broken') { setBroken(true); setSt('idle'); return; }
    if (got.error === 'quiet') { setSt('quiet'); return; }
    const sc = speechScore(got.alts, en);
    setHeard(got.alts[0] ?? '');
    setBest(Math.max(best, sc));
    setTries(tries + 1);
    setSt('scored');
    if (sc >= mark) sfx.correct();
  };
  return (
    <div className="say-q">
      <Hint ko={rec ? '듣고 🎤 를 눌러 따라 말해요' : '듣고 소리 내어 따라 말해요'} />
      <div className="prompt">
        <div className={`prompt-text ${isTwisterStep(step) ? 'twister' : ''}`}>{en}</div>
        <div className="prompt-ko">{q.item.ko}</div>
        <SayBtn text={en} size="lg" slow />
        {step >= 4 && <button className="say" onClick={() => speak(en, { rate: 1.15 })} data-testid="say-fast">⚡<span className="say-t">빠르게</span></button>}
        <SoundHelp />
      </div>
      {broken && <div className="note warn" data-testid="mic-broken">🎤 마이크를 쓸 수 없어요 — 말한 뒤 스스로 골라요</div>}
      {rec ? (
        <div className="center col">
          <button className={`mic ${st === 'listening' ? 'on' : ''}`} onClick={mic} disabled={st === 'listening'} aria-label="말하기" data-testid="ladder-mic">🎤</button>
          {st === 'listening' && <div className="muted">듣고 있어요…</div>}
          {st === 'quiet' && <div className="muted">잘 안 들렸어요. 한 번 더! 🎤</div>}
          {(st === 'scored' || best > 0) && (
            <div className="acc-meter" data-testid="acc-meter">
              <div className="acc-bar"><div className={`acc-fill ${best >= mark ? 'ok' : ''}`} style={{ width: pct(best) }} /><div className="acc-mark" style={{ left: pct(mark) }} /></div>
              <b>정확도 {pct(best)}</b>{heard && <small className="muted"> · «{heard}» 로 들렸어요</small>}
            </div>
          )}
          <div className="row center wrap">
            {(best >= mark || tries >= 2) && <Btn big onClick={() => onScore(best, false)} data-testid="ladder-next">{best >= mark ? '좋아요! 다음 ▶' : '다음으로 ▶'}</Btn>}
            <Btn variant="ghost" onClick={() => onScore(1, true)} data-testid="ladder-self-ok">말했어요(넘어가기)</Btn>
          </div>
        </div>
      ) : (
        <div className="row center wrap">
          <Btn variant="ok" big onClick={() => onScore(1, true)} data-testid="ladder-self-ok">👍 잘 말했어요</Btn>
          <Btn variant="soft" onClick={() => onScore(0, true)} data-testid="ladder-self-hard">😅 어려워요</Btn>
        </div>
      )}
      <VoiceRecorder key={q.id} />
    </div>
  );
}

// ───────────── 억양 세계여행 ─────────────
export function AccentGame({ onDone, rng: rng0 }: VoiceGameProps) {
  const rng = useMemo(() => rng0 ?? makeRng(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const c = pronounce();
  const voices = useVoices();
  const found = useMemo(() => detectAccents(voices, c.accents), [voices, c.accents]);
  const ready = accentQuizReady(found);
  const answers = useRef<Answer[]>([]);
  const [phase, setPhase] = useState<'accent' | 'words' | 'facts'>(ready ? 'accent' : 'words');
  useEffect(() => { if (ready && phase === 'words' && !answers.current.length) setPhase('accent'); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const aqs = useMemo(() => accentQuiz(found, c.sentences, 4, rng), [found.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const wqs = useMemo(() => wordDiffQuiz(c.words, 5, rng), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | string | null>(null);
  const us = voiceFor(voices, 'en-US'), gb = voiceFor(voices, 'en-GB');
  const answer = (id: string, ok: boolean) => {
    answers.current.push({ itemId: `pr:${id}`, correct: ok });
    if (ok) sfx.correct(); else sfx.wrong();
  };
  const advance = (len: number, nextPhase: 'words' | 'facts') => setTimeout(() => { setPicked(null); if (i + 1 < len) setI(i + 1); else { setI(0); setPhase(nextPhase); } }, 1500);

  if (phase === 'accent' && aqs[i]) {
    const q = aqs[i];
    const play = () => speakWith(q.sentence.en, found[q.answer].voice);
    return (
      <div className="game accents">
        <Hint ko="어느 나라 영어 발음일까요? 듣고 국기를 골라요" />
        <div className="prompt">
          <div className="prompt-text">{q.sentence.en}</div>
          <div className="prompt-ko">{q.sentence.ko}</div>
          <button className="say say-lg" onClick={play} data-testid="accent-play">🔊<span className="say-t">듣기</span></button>
        </div>
        <div className="flag-opts">
          {q.options.map((o) => (
            <button key={o} className={`flag-opt ${picked !== null ? (o === q.answer ? 'right' : picked === o ? 'wrong' : '') : ''}`} disabled={picked !== null}
              onClick={() => { setPicked(o); answer(q.sentence.id, o === q.answer); advance(aqs.length, 'words'); }} data-testid="accent-opt" {...tc(o === q.answer)}>
              <span className="flag">{found[o].accent.flag}</span><small>{found[o].accent.ko}</small>
            </button>
          ))}
        </div>
        <div className="muted center">억양 {i + 1} / {aqs.length} · 이 기기 목소리: {found.map((f) => f.accent.flag).join(' ')}</div>
      </div>
    );
  }
  if (phase !== 'facts' && wqs[i]) {
    const q = wqs[i];
    const right = q.diff[q.ask];
    return (
      <div className="game accents">
        {!ready && <div className="note small" data-testid="accents-none">🌍 이 기기에는 영어 억양 목소리가 {found.length}개뿐이라 «듣고 맞히기»는 쉬어요. 낱말 퀴즈로 세계여행!</div>}
        <Hint ko={`${q.ask === 'uk' ? '🇬🇧 영국' : '🇺🇸 미국'}에서는 ${q.diff.ko}를 뭐라고 할까요?`} />
        <div className="prompt"><Emoji e={q.diff.emoji} size={84} /><div className="prompt-ko">{q.diff.ko}</div></div>
        <div className="word-opts">
          {q.options.map((o) => (
            <button key={o} className={`chip big ${picked !== null ? (o === right ? 'right' : picked === o ? 'wrong' : '') : ''}`} disabled={picked !== null}
              onClick={() => { setPicked(o); answer(q.diff.id, o === right); advance(wqs.length, 'facts'); }} data-testid="word-opt" {...tc(o === right)}>{o}</button>
          ))}
        </div>
        {picked !== null && <div className="note good">🇺🇸 {q.diff.us} · 🇬🇧 {q.diff.uk}</div>}
        <div className="muted center">낱말 {i + 1} / {wqs.length}</div>
      </div>
    );
  }
  return (
    <div className="game accents">
      <h3>🔍 소리도 달라요</h3>
      <ul className="facts">
        {c.sounds.map((s) => (
          <li key={s.id} className="card">
            <b>{s.word}</b> — 🇺🇸 «{s.us}» · 🇬🇧 «{s.uk}»
            <div className="small muted">{s.tipKo}</div>
            <div className="row">
              {us && <Btn variant="soft" onClick={() => speakWith(s.word, us)}>🇺🇸 듣기</Btn>}
              {gb && <Btn variant="soft" onClick={() => speakWith(s.word, gb)}>🇬🇧 듣기</Btn>}
            </div>
          </li>
        ))}
      </ul>
      <Btn big onClick={() => onDone({ answers: answers.current, score: answers.current.filter((a) => a.correct).length, bonusStars: 0 })} data-testid="accents-finish">별 받기 ⭐</Btn>
    </div>
  );
}

/** 놀이터·모험에서 부르는 문 */
export function VoiceGameView({ game, ...p }: VoiceGameProps & { game: 'ladder' | 'accents'; mini?: boolean }) {
  if (game === 'ladder') return <LadderGame {...p} />;
  return <AccentGame {...p} />;
}
