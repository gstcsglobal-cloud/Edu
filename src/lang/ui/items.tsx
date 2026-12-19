// 한 화면 한 문항 — 문항 종류마다 그리는 법. 결과는 onResult 로 플레이어에 알린다(채점 없는 문항은 ok: null).
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BuildItem, DialogueItem, FillItem, GrammarItem, Item, ListenItem, PromptItem, ReadItem, ScriptItem, SpeakItem, VocabItem } from '../schema';
import type { ChoiceQ } from '../engine/quiz';
import { shuffle } from '../engine/quiz';
import { checkBuild, checkFill, similarity, speakVerdict } from '../engine/check';
import { hasRecognition, listenOnce, recognitionLang } from '../audio';
import { isChinese } from '../schema';
import { useSettings } from '../settings';
import { HTML_LANG, Inline, Reading, Rich, Say, SayAll, T, Whys, useCourse, useSpeaker } from './common';

export interface Verdict { ok: boolean | null; answer?: string; explain?: string }
type OnResult = (v: Verdict) => void;

const HANGUL = /[가-힣]/;

/** 화면에 들어오면 읽어 준다(설정: 자동 듣기 끄기 · 1–3번 반복) */
export function useAutoSay(text: string | undefined, on = true) {
  const say = useSpeaker();
  const { autoPlay, repeat } = useSettings();
  useEffect(() => {
    if (!on || !text || !autoPlay) return;
    const t = setTimeout(() => say(text, { times: repeat }), 250);
    return () => clearTimeout(t);
  }, [text, on, say, autoPlay, repeat]);
}

// ── 배우기 카드
export function LearnView({ item, onResult }: { item: ScriptItem | VocabItem; onResult: OnResult }) {
  const { showKoSound } = useSettings();
  useAutoSay(item.type === 'script' ? item.say ?? item.char : item.term);
  return (
    <div className="lg-card">
      <p className="lg-kind">{item.type === 'script' ? '새 글자' : item.phrase ? '새 표현' : '새 낱말'}</p>
      {item.type === 'script' ? (
        <>
          <div className="lg-big"><T>{item.char}</T></div>
          <p className="lg-answer-line"><b className="lg-roman">{item.answer}</b>{showKoSound && <span className="lg-muted"> · {item.ko}</span>}</p>
          {item.say && item.say !== item.char && <p className="lg-muted">대표 글자 <T>{item.say}</T> <Reading text={item.sayReading} /></p>}
          {item.mnemonic && <p className="lg-mnemonic"><Inline text={item.mnemonic} /></p>}
          <div className="lg-row"><Say text={item.say ?? item.char} big /><Say text={item.say ?? item.char} label="천천히" slow /></div>
        </>
      ) : (
        <>
          <div className={`lg-term${item.term.length > 12 ? ' long' : ''}`}><T>{item.term}</T></div>
          <Reading text={item.reading} />
          <p className="lg-ko">{item.ko}</p>
          {item.note && <p className="lg-muted small">{item.note}</p>}
          <div className="lg-row"><Say text={item.term} big /><Say text={item.term} label="천천히" slow /></div>
          {item.ex && (
            <div className="lg-ex">
              <p><T>{item.ex.t}</T></p>
              <Reading text={item.ex.r} />
              <p className="lg-muted">{item.ex.ko}</p>
              <Say text={item.ex.t} label="예문 듣기" />
            </div>
          )}
        </>
      )}
      <button type="button" className="lg-btn lg-primary lg-wide" onClick={() => onResult({ ok: null })}>알았어요</button>
    </div>
  );
}

// ── 고르기(카드 문제·듣고 고르기·읽고 고르기)
export function ChoiceView({ q, onResult, locked }: { q: ChoiceQ; onResult: OnResult; locked: boolean }) {
  const course = useCourse();
  const say = useSpeaker();
  const [picked, setPicked] = useState<string | null>(null);
  // 글이 안 보이는 «듣고 고르기»만 자동으로 읽는다
  useAutoSay(q.audio, !!q.audio && !(q.prompt && q.promptTarget));
  const choose = (c: string) => {
    if (picked || locked) return;
    setPicked(c);
    if (q.revealAudio) say(q.revealAudio);
    onResult({ ok: c === q.answer, answer: q.answer, explain: q.explain });
  };
  return (
    <div className="lg-card">
      <p className="lg-q">{q.q}</p>
      {q.prompt && (
        <div className={q.promptTarget ? `lg-term${q.prompt.length > 12 ? ' long' : ''}` : 'lg-prompt-ko'}>
          {q.promptTarget ? <T>{q.prompt}</T> : q.prompt}
        </div>
      )}
      {q.promptReading && <Reading text={q.promptReading} />}
      {picked && q.revealAudio && <Say text={q.revealAudio} label="소리 듣기" />}
      {q.audio && (
        <div className="lg-row">
          <Say text={q.audio} big label={q.prompt ? '듣기' : '다시 듣기'} />
          <Say text={q.audio} label="천천히" slow />
        </div>
      )}
      <div className="lg-choices">
        {q.choices.map((c) => {
          const state = picked ? (c === q.answer ? ' right' : c === picked ? ' wrong' : '') : '';
          return (
            <button key={c} type="button" className={`lg-choice${state}`} onClick={() => choose(c)} disabled={!!picked && c !== picked && c !== q.answer}
              lang={q.choicesTarget ? HTML_LANG[course.lang] : undefined}>
              {c}
            </button>
          );
        })}
      </div>
    </div>
  );
}
function useCourseLang() { return useCourse().lang; }

export function listenQ(it: ListenItem): ChoiceQ {
  return { itemId: it.id, audio: it.audio, promptTarget: true, q: it.q, choices: shuffle(it.choices, Math.random), answer: it.answer, choicesTarget: !HANGUL.test(it.answer), explain: it.explain };
}
/** 읽고 고르기 — 소리가 답을 알려 줄 수 있으니(강세·성조) 답한 뒤에만 읽어 준다. 중국어(대만·본토)는 한자만 읽힌다. */
export function revealOf(prompt: string, lang: string): string | undefined {
  if (HANGUL.test(prompt) || /[\u3100-\u312f]/.test(prompt)) return undefined;
  if (!isChinese(lang)) return prompt;
  const han = prompt.replace(/[^\p{Script=Han}，。！？]/gu, '');
  return han || undefined;
}
export function readQ(it: ReadItem, lang: string): ChoiceQ {
  return { itemId: it.id, prompt: it.prompt, promptReading: it.reading, promptTarget: !HANGUL.test(it.prompt), revealAudio: revealOf(it.prompt, lang), q: it.q, choices: shuffle(it.choices, Math.random), answer: it.answer, choicesTarget: !HANGUL.test(it.answer), explain: it.explain };
}

// ── 문장 만들기
export function BuildView({ item, onResult, locked }: { item: BuildItem; onResult: OnResult; locked: boolean }) {
  const lang = useCourseLang();
  const pool = useMemo(() => shuffle([...item.tiles, ...(item.extra ?? [])].map((t, i) => ({ t, i })), Math.random), [item]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const words = chosen.map((i) => pool.find((p) => p.i === i)!.t);
  const check = () => {
    setDone(true);
    onResult({ ok: checkBuild(item, words), answer: item.answer, explain: item.reading ? `${item.reading}` : item.explain });
  };
  return (
    <div className="lg-card">
      <p className="lg-q">문장을 만들어 보세요</p>
      <p className="lg-prompt-ko">{item.ko}</p>
      <div className="lg-slot" lang={HTML_LANG[lang]} aria-label="만든 문장">
        {chosen.length === 0 && <span className="lg-muted small">아래 조각을 순서대로 누르세요</span>}
        {chosen.map((i) => (
          <button key={i} type="button" className="lg-tile on" disabled={done || locked} onClick={() => setChosen(chosen.filter((x) => x !== i))}>
            {pool.find((p) => p.i === i)!.t}
          </button>
        ))}
      </div>
      <div className="lg-tiles" lang={HTML_LANG[lang]}>
        {pool.map((p) => (
          <button key={p.i} type="button" className="lg-tile" disabled={chosen.includes(p.i) || done || locked} onClick={() => setChosen([...chosen, p.i])}>
            {p.t}
          </button>
        ))}
      </div>
      {!done && <button type="button" className="lg-btn lg-primary lg-wide" disabled={!chosen.length || locked} onClick={check}>확인</button>}
    </div>
  );
}

// ── 빈칸 채우기
export function FillView({ item, onResult, locked }: { item: FillItem; onResult: OnResult; locked: boolean }) {
  const lang = useCourseLang();
  const [val, setVal] = useState('');
  const [done, setDone] = useState(false);
  const choices = useMemo(() => (item.choices ? shuffle(item.choices, Math.random) : null), [item]);
  const [before, after] = item.text.split('___');
  const submit = (v: string) => {
    if (done || locked) return;
    setDone(true);
    setVal(v);
    onResult({ ok: checkFill(item, v, lang), answer: item.reading && item.reading !== item.answer ? `${item.answer} (${item.reading})` : item.answer, explain: item.explain });
  };
  return (
    <div className="lg-card">
      <p className="lg-q">빈칸에 알맞은 말은?</p>
      <p className="lg-fill" lang={HTML_LANG[lang]}>{before}<span className="lg-blank">{done ? val : ' '.repeat(6)}</span>{after}</p>
      <p className="lg-muted">{item.ko}</p>
      {choices ? (
        <div className="lg-choices">
          {choices.map((c) => (
            <button key={c} type="button" className={`lg-choice${done ? (c === item.answer ? ' right' : c === val ? ' wrong' : '') : ''}`} lang={HTML_LANG[lang]} onClick={() => submit(c)} disabled={done && c !== val && c !== item.answer}>{c}</button>
          ))}
        </div>
      ) : (
        <form className="lg-type" onSubmit={(e) => { e.preventDefault(); if (val.trim()) submit(val); }}>
          <input value={val} onChange={(e) => setVal(e.target.value)} disabled={done} lang={HTML_LANG[lang]} autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label="답 입력"
            placeholder={isChinese(lang) ? '한자 또는 병음(ni3 / nǐ)' : lang === 'ja' ? '가나 또는 한자' : '영어로'} />
          <button type="submit" className="lg-btn lg-primary" disabled={!val.trim() || done}>확인</button>
        </form>
      )}
    </div>
  );
}

// ── 따라 말하기
export function SpeakView({ item, onResult }: { item: SpeakItem; onResult: OnResult }) {
  const course = useCourse();
  const [state, setState] = useState<'idle' | 'listening' | 'heard'>('idle');
  const [heard, setHeard] = useState<{ text: string; score: number } | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  useAutoSay(item.text);
  useEffect(() => () => stopRef.current?.(), []);
  const rec = hasRecognition();
  const tryMic = async () => {
    const l = listenOnce(recognitionLang(course.lang, course.tts));
    if (!l) return;
    stopRef.current = l.stop;
    setState('listening');
    const alts = await l.done;
    const best = alts.map((t) => ({ text: t, score: similarity(t, item.text, course.lang) })).sort((a, b) => b.score - a.score)[0];
    setHeard(best ?? { text: '', score: 0 });
    setState('heard');
  };
  const verdict = heard ? speakVerdict(heard.score) : null;
  return (
    <div className="lg-card">
      <p className="lg-kind">따라 말하기</p>
      <p className="lg-sentence"><T>{item.text}</T></p>
      <Reading text={item.reading} />
      <p className="lg-muted">{item.ko}</p>
      <div className="lg-row"><Say text={item.text} big /><Say text={item.text} label="천천히" slow /></div>
      {item.tip && <p className="lg-tip"><Inline text={item.tip} /></p>}
      {rec && (
        <div className="lg-mic">
          <button type="button" className="lg-btn" onClick={tryMic} disabled={state === 'listening'}>
            {state === 'listening' ? '듣고 있어요…' : state === 'heard' ? '다시 말하기' : '말하고 비교하기'}
          </button>
          {heard && (
            <p className={`lg-heard ${verdict}`} role="status">
              {heard.text ? <>들린 말: <T>{heard.text}</T><br /></> : '잘 안 들렸어요. '}
              {verdict === 'great' ? '아주 좋아요!' : verdict === 'close' ? '거의 맞았어요. 한 번 더 들어 보고 따라 해 볼까요?' : '괜찮아요, 천천히 듣고 다시 해 봐요.'}
            </p>
          )}
        </div>
      )}
      {!rec && <p className="lg-muted small">이 브라우저는 음성 인식이 없어요. 소리 내어 따라 하고 스스로 확인해요.</p>}
      <button type="button" className="lg-btn lg-primary lg-wide" onClick={() => onResult({ ok: null })}>따라 해 봤어요</button>
    </div>
  );
}

// ── 대화
export function DialogueView({ item, onResult }: { item: DialogueItem; onResult: OnResult }) {
  const [shown, setShown] = useState<Set<number>>(new Set());
  return (
    <div className="lg-card">
      <p className="lg-kind">대화 · 역할 연습</p>
      <h2 className="lg-h">{item.title}</h2>
      <p className="lg-muted">{item.scene} 나는 <b>{item.role}</b>.</p>
      <SayAll texts={item.lines.map((l) => l.t)} />
      <ol className="lg-dialog">
        {item.lines.map((l, i) => {
          const mine = l.who === item.role;
          const hidden = mine && !shown.has(i);
          return (
            <li key={i} className={mine ? 'mine' : ''}>
              <span className="lg-who">{l.who}</span>
              {hidden ? (
                <button type="button" className="lg-reveal" onClick={() => setShown(new Set(shown).add(i))}>
                  내 차례 — 먼저 말해 보고 눌러서 확인 <span className="lg-muted small">({l.ko})</span>
                </button>
              ) : (
                <div className="lg-line">
                  <p><T>{l.t}</T></p>
                  <Reading text={l.r} />
                  <p className="lg-muted small">{l.ko}</p>
                  <Say text={l.t} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <button type="button" className="lg-btn lg-primary lg-wide" onClick={() => onResult({ ok: null })}>다음</button>
    </div>
  );
}

// ── 문법 카드
export function GrammarView({ item, onResult }: { item: GrammarItem; onResult: OnResult }) {
  return (
    <div className="lg-card">
      <p className="lg-kind">문법·설명</p>
      <h2 className="lg-h">{item.title}</h2>
      <Rich text={item.body} />
      <div className="lg-exs">
        {item.examples.map((e, i) => (
          <div key={i} className="lg-ex">
            <p><T>{e.t}</T></p>
            <Reading text={e.r} />
            <p className="lg-muted">{e.ko}</p>
            {!HANGUL.test(e.t) && <Say text={e.t} />}
          </div>
        ))}
      </div>
      <Whys list={item.whys} />
      <button type="button" className="lg-btn lg-primary lg-wide" onClick={() => onResult({ ok: null })}>알았어요</button>
    </div>
  );
}

// ── 시험 말하기
export function PromptView({ item, onResult }: { item: PromptItem; onResult: OnResult }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg-card">
      <p className="lg-kind">{item.exam} 말하기</p>
      <p className="lg-sentence"><T>{item.q}</T></p>
      <p className="lg-muted">{item.qko}</p>
      <Say text={item.q} label="문제 듣기" />
      <div className="lg-box">
        <p className="lg-box-title">답의 뼈대</p>
        <ol>{item.structure.map((s, i) => <li key={i}><Inline text={s} /></li>)}</ol>
      </div>
      <p className="lg-muted small">뼈대를 보며 1분 동안 소리 내어 답해 본 뒤 모범 답안과 비교해요.</p>
      {!open ? (
        <button type="button" className="lg-btn lg-wide" onClick={() => setOpen(true)}>모범 답안 보기</button>
      ) : (
        <div className="lg-box">
          <p className="lg-box-title">모범 답안</p>
          <p><T>{item.model}</T></p>
          <Say text={item.model} label="답안 듣기" />
          <p className="lg-muted">{item.modelKo}</p>
          <p className="lg-box-title">요령</p>
          <ul>{item.tips.map((t, i) => <li key={i}><Inline text={t} /></li>)}</ul>
        </div>
      )}
      <button type="button" className="lg-btn lg-primary lg-wide" onClick={() => onResult({ ok: null })}>다음</button>
    </div>
  );
}

/** 고정 문항(Item) 하나를 알맞은 화면으로 */
export function ItemView({ item, onResult, locked }: { item: Item; onResult: OnResult; locked: boolean }) {
  const lang = useCourseLang();
  const q = useMemo(() => (item.type === 'listen' ? listenQ(item) : item.type === 'read' ? readQ(item, lang) : null), [item, lang]);
  switch (item.type) {
    case 'listen': case 'read': return <ChoiceView q={q!} onResult={onResult} locked={locked} />;
    case 'build': return <BuildView item={item} onResult={onResult} locked={locked} />;
    case 'fill': return <FillView item={item} onResult={onResult} locked={locked} />;
    case 'speak': return <SpeakView item={item} onResult={onResult} />;
    case 'dialogue': return <DialogueView item={item} onResult={onResult} />;
    case 'grammar': return <GrammarView item={item} onResult={onResult} />;
    case 'prompt': return <PromptView item={item} onResult={onResult} />;
    case 'script': case 'vocab': return <LearnView item={item} onResult={onResult} />;
  }
}
