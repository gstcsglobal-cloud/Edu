// 문제 한 장 — 고르기·듣기·빈칸·철자·문장 기차를 모두 그린다. 답하면 onAnswer(맞음, 걸린 ms).
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GQ } from '../engine/questions';
import { checkSpell } from '../engine/questions';
import { isOrderCorrect } from '../engine/order';
import { Emoji, Hint, SayBtn, Btn, SoundHelp } from '../ui/kit';
import { speak, speakSeq } from '../ui/speech';
import { tc } from '../ui/store';
import { shuffle } from '../engine/rng';
import { decoyLetters } from '../engine/adaptive';
import { INPUT_LOCK_MS } from './QuizRun';

/** 같은 한국어 지시문을 문제마다 되풀이하지 않는다(1분이 지나면 다시) */
let lastHint = { text: '', at: 0 };
function newHint(text: string): boolean {
  const now = Date.now();
  const fresh = text !== lastHint.text || now - lastHint.at > 60000;
  lastHint = { text, at: now };
  return fresh;
}

export type QuizCardProps = {
  q: GQ;
  onAnswer: (correct: boolean, ms: number) => void;
  koHints: boolean;
  showKo: boolean;
  difficulty: number;
  /** 틀려도 같은 문제를 다시(보스전) */
  retryOnWrong?: boolean;
  /** 문장 기차 모양 */
  train?: boolean;
};

export function QuizCard({ q, onAnswer, koHints, showKo, difficulty, retryOnWrong, train }: QuizCardProps) {
  const t0 = useRef(performance.now());
  const [picked, setPicked] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const [wrongs, setWrongs] = useState<number[]>([]);

  const [wob, setWob] = useState<number | null>(null);

  useEffect(() => {
    t0.current = performance.now();
    setPicked(null); setLocked(false); setWrongs([]);
    // 영어 소리가 먼저(한국어 지시문 때문에 기다리지 않게) — 한국어 지시문은 «새 지시문»일 때만 영어 뒤에
    const parts: { text: string; lang: 'en' | 'ko' }[] = [];
    const listenKind = q.kind === 'listen' || q.kind === 'spell';
    if (q.prompt.say && (listenKind || koHints)) parts.push({ text: q.prompt.say, lang: 'en' });
    if (koHints && newHint(q.hintKo)) parts.push({ text: q.hintKo, lang: 'ko' });
    const t = setTimeout(() => speakSeq(parts), 150);
    return () => clearTimeout(t);
  }, [q.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (ok: boolean) => {
    const ms = performance.now() - t0.current;
    if (!ok && retryOnWrong) { onAnswer(false, ms); return; }
    setLocked(true);
    setTimeout(() => onAnswer(ok, ms), ok ? 550 : 1300);
  };

  const choose = (i: number) => {
    if (locked || wrongs.includes(i)) return;
    // 너무 빠른 누름은 받지 않는다 — 대신 살짝 흔들어 «눌렸는데 아직»을 보여 준다
    if (performance.now() - t0.current < INPUT_LOCK_MS) { setWob(i); setTimeout(() => setWob(null), 300); return; }
    const ok = i === q.answer;
    const o = q.options?.[i];
    if (o?.say && q.kind !== 'listen') speak(o.say);
    if (!ok && retryOnWrong) { setWrongs((w) => [...w, i]); finish(false); return; }
    setPicked(i);
    finish(ok);
  };

  const showPromptKo = q.prompt.ko && (q.kind === 'blank' || q.kind === 'order' || q.kind === 'spell' || showKo || !q.prompt.text);

  return (
    <div className="quiz">
      <Hint ko={q.hintKo} />
      <div className="prompt">
        {q.prompt.emoji && <Emoji e={q.prompt.emoji} size={84} className="pop-in" />}
        {q.prompt.text && <div className={`prompt-text ${q.kind === 'blank' ? 'blank' : ''}`}>{q.prompt.text}</div>}
        {showPromptKo && <div className="prompt-ko">{q.prompt.ko}</div>}
        {q.prompt.say && <SayBtn text={q.prompt.say} size={q.kind === 'listen' || q.kind === 'spell' ? 'lg' : 'md'} slow={q.kind === 'listen' || q.kind === 'spell'} />}
        {(q.kind === 'listen' || q.kind === 'spell') && <SoundHelp />}
      </div>
      {q.options && (
        <div className={`options ${q.options.length > 4 ? 'many' : ''} ${q.options.every((o) => o.emoji && !o.text) ? 'pics' : ''}`}>
          {q.options.map((o, i) => {
            const state = locked && i === q.answer ? 'right' : picked === i && i !== q.answer ? 'wrong' : wrongs.includes(i) ? 'wrong gone' : '';
            return (
              <button key={i} className={`opt ${state} ${wob === i ? 'wobble' : ''}`} onClick={() => choose(i)} disabled={locked} data-testid="opt" {...tc(i === q.answer)}>
                {o.emoji && <Emoji e={o.emoji} size={o.text ? 34 : 52} label={o.say} />}
                {o.text && <span className="opt-t">{o.text}</span>}
              </button>
            );
          })}
        </div>
      )}
      {q.kind === 'spell' && q.answerText && <SpellPad key={q.key} answer={q.answerText} decoys={decoyLetters(difficulty)} onDone={finish} locked={locked} />}
      {q.kind === 'order' && q.tokens && (
        <OrderPad key={q.key} tokens={q.tokens} answer={q.answerText ?? ''} alts={q.alts} onDone={finish} locked={locked} train={train} />
      )}
      {locked && q.why && <div className="why">💡 {q.why}</div>}
    </div>
  );
}

/** 철자 블록 — 섞인 글자를 눌러 단어 만들기 */
export function SpellPad({ answer, decoys, onDone, locked }: { answer: string; decoys: number; onDone: (ok: boolean) => void; locked: boolean }) {
  const letters = useMemo(() => {
    const base = answer.toLowerCase().replace(/[^a-z]/g, '').split('');
    const pool = 'abcdefghijklmnopqrstuvwxyz'.split('').filter((c) => !base.includes(c));
    return shuffle([...base, ...shuffle(pool).slice(0, decoys)]).map((c, i) => ({ c, i }));
  }, [answer, decoys]);
  const target = answer.toLowerCase().replace(/[^a-z]/g, '');
  const [used, setUsed] = useState<number[]>([]);
  const [result, setResult] = useState<null | boolean>(null);
  const typed = used.map((i) => letters[i].c).join('');
  const tap = (i: number) => {
    if (locked || result !== null || used.includes(i)) return;
    const next = [...used, i];
    setUsed(next);
    if (next.length === target.length) {
      const ok = checkSpell(next.map((j) => letters[j].c).join(''), target);
      setResult(ok);
      onDone(ok);
      if (!ok) setTimeout(() => { setUsed([]); setResult(null); }, 900);
    }
  };
  return (
    <div className="spell">
      <div className={`slots ${result === true ? 'right' : result === false ? 'wrong' : ''}`} data-testid="spell-slots">
        {target.split('').map((_, i) => <span key={i} className="slot">{typed[i] ?? ''}</span>)}
      </div>
      {result === false && <div className="answer-show">정답: <b>{answer}</b></div>}
      <div className="tiles">
        {letters.map((l, i) => (
          <button key={i} className={`tile ${used.includes(i) ? 'used' : ''}`} onClick={() => tap(i)} disabled={used.includes(i)} data-testid="tile"
            {...(locked ? {} : tcOrder(target, l.c, used.map((j) => letters[j].c).join('')))}>{l.c}</button>
        ))}
      </div>
      <Btn variant="ghost" onClick={() => setUsed((u) => u.slice(0, -1))} disabled={!used.length || result !== null}>⌫ 지우기</Btn>
    </div>
  );
}
/** 검사용 — 다음에 눌러야 할 글자 */
function tcOrder(target: string, c: string, typed: string) {
  return tc(target[typed.length] === c && target.startsWith(typed));
}

/** 문장 기차 — 단어 칸을 순서대로 */
export function OrderPad({ tokens, answer, alts, onDone, locked, train }: { tokens: string[]; answer: string; alts?: string[]; onDone: (ok: boolean) => void; locked: boolean; train?: boolean }) {
  const [used, setUsed] = useState<number[]>([]);
  const [result, setResult] = useState<null | boolean>(null);
  const tap = (i: number) => {
    if (locked || result !== null || used.includes(i)) return;
    const next = [...used, i];
    setUsed(next);
    if (next.length === tokens.length) {
      const ok = isOrderCorrect(next.map((j) => tokens[j]), answer, alts);
      setResult(ok);
      if (ok) speak(answer);
      onDone(ok);
      if (!ok) setTimeout(() => { setUsed([]); setResult(null); }, 1200);
    }
  };
  const nextWanted = (() => {
    // 검사용: 정답 문장을 앞에서부터 맞추는 다음 토큰
    const built = used.map((j) => tokens[j]);
    for (let i = 0; i < tokens.length; i++) if (!used.includes(i) && isPrefix([...built, tokens[i]], answer)) return i;
    return -1;
  })();
  return (
    <div className={`order ${train ? 'train' : ''}`}>
      <div className={`rail ${result === true ? 'right' : result === false ? 'wrong' : ''}`} data-testid="rail">
        {train && <span className="engine" aria-hidden>🚂</span>}
        {used.map((j, k) => <button key={k} className="car" onClick={() => result === null && setUsed(used.slice(0, k))}>{tokens[j]}</button>)}
        {used.length === 0 && <span className="rail-empty">여기에 이어 붙여요</span>}
      </div>
      {result === false && <div className="answer-show">정답: <b>{answer}</b></div>}
      <div className="tokens">
        {tokens.map((t, i) => (
          <button key={i} className={`token ${used.includes(i) ? 'used' : ''}`} onClick={() => tap(i)} disabled={used.includes(i)} data-testid="token" {...tc(i === nextWanted)}>{t}</button>
        ))}
      </div>
    </div>
  );
}
function isPrefix(parts: string[], answer: string) {
  const s = parts.join(' ').replace(/\s+([.,!?])/g, '$1').toLowerCase();
  return answer.toLowerCase().replace(/\s+/g, ' ').startsWith(s);
}
