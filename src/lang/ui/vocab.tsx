// 단어장 화면 — 주제 목록·진도·급 거르기·찾기 · 카드(뒤집기, 알았어요/다시, 간격 반복) · 4지선다(뜻 고르기 / 듣고 고르기).
// 낱말 데이터(약 170 KB)는 이 파일과 함께 따로 나눠 싣는다(단어장을 열 때만 내려받는다).
//   [lang,'words']                       첫 화면(주제·찾기)
//   [lang,'words','t',topic]             주제 하나의 낱말
//   [lang,'words','cards',topic|'all']   카드 공부(오늘 복습 + 새 낱말)
//   [lang,'words','quiz',mode,topic|'all'] 4지선다(mode: meaning · listen)
import { useMemo, useState } from 'react';
import type { LangCode } from '../schema';
import rawWords from '../vocab/words.json';
import { LEVELS, TOPICS, TOPIC_LABEL, buildQuiz, buildSession, filterWords, freshLeft, readingOf, sayOf, termOf, topicStats, wordKey, type VocabQuizMode, type Word, type WordFilter } from '../vocab/deck';
import { dueIds, masteredCount } from '../engine/srs';
import { seeded } from '../engine/quiz';
import { toZhuyin } from '../engine/pinyin';
import { useLang, vocabAnswer, vocabLearn } from '../store';
import { updateSettings, useSettings } from '../settings';
import { stopSpeaking } from '../audio';
import { Bar, HTML_LANG, Say, T, TopBar, VoiceBanner, href, useCourse } from './common';
import { ChoiceView, useAutoSay, type Verdict } from './items';
import type { ChoiceQ } from '../engine/quiz';

const WORDS = rawWords as Word[];
type Lv = 0 | 1 | 2 | 3;
const rng = () => seeded((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
const LV_TABS: Array<[Lv, string]> = [[0, '전체'], [1, LEVELS[1]], [2, LEVELS[2]], [3, LEVELS[3]]];

function LevelSeg({ lv, setLv }: { lv: Lv; setLv: (v: Lv) => void }) {
  return (
    <div className="lg-seg" role="group" aria-label="급">
      {LV_TABS.map(([k, label]) => <button key={k} type="button" className={lv === k ? 'on' : ''} aria-pressed={lv === k} onClick={() => setLv(k)}>{label}</button>)}
    </div>
  );
}

/** 읽기 줄 — 중국어 병음(대만은 설정에 따라 주음부호도) · 일본어 가나 + 로마자 */
export function WordReading({ w, lang }: { w: Word; lang: LangCode }) {
  const st = useSettings();
  if (!st.showReading) return null;
  const r = readingOf(w, lang);
  if (r.pinyin) {
    const zy = lang === 'zh' && st.showZhuyin ? toZhuyin(r.pinyin) : null;
    return <span className="lg-reading"><span lang="zh-Latn-pinyin">{r.pinyin}</span>{zy && <span className="lg-zhuyin" lang="zh-Bopo">{zy}</span>}</span>;
  }
  if (r.romaji) return <span className="lg-reading">{r.kana && <span lang="ja">{r.kana}</span>}<span lang="ja-Latn">{r.romaji}</span></span>;
  return null;
}

function WordRow({ w, lang }: { w: Word; lang: LangCode }) {
  const p = useLang();
  const c = p.vocab.deck[wordKey(lang, w.id)];
  return (
    <li className="lg-book-row">
      <div className="lg-book-main">
        <T className="lg-book-term">{termOf(w, lang)}</T>
        <WordReading w={w} lang={lang} />
        <span>{w.ko}</span>
        <span className="lg-muted small">{TOPIC_LABEL[w.t]} · {LEVELS[w.lv]}{c ? ` · 상자 ${c.box}` : ''}</span>
      </div>
      <Say text={sayOf(w, lang)} />
    </li>
  );
}

// ── 첫 화면
export function VocabHome({ lang }: { lang: LangCode }) {
  const course = useCourse();
  const p = useLang();
  const st = useSettings();
  const [lv, setLv] = useState<Lv>(0);
  const [q, setQ] = useState('');
  const now = Date.now();
  const mine = (k: string) => k.startsWith(`${lang}:`);
  const due = dueIds(p.vocab.deck, now, mine).length;
  const seen = Object.keys(p.vocab.deck).filter(mine).length;
  const mastered = masteredCount(p.vocab.deck, mine);
  const left = freshLeft(p.vocab.fresh, lang, st.dailyNew, now);
  const stats = useMemo(() => topicStats(WORDS, p.vocab.deck, lang, now, lv), [p.vocab.deck, lang, now, lv]);
  const interest = st.topics;
  const ordered = [...TOPICS].sort((a, b) => Number(interest.includes(b.id)) - Number(interest.includes(a.id)));
  const found = q.trim() ? filterWords(WORDS, lang, { q, lv }) : [];
  const studyTopic = interest.length ? 'mine' : 'all';
  const lvSeg = lv ? [String(lv)] : [];
  const toggleInterest = (id: string) => updateSettings({ topics: interest.includes(id) ? interest.filter((x) => x !== id) : [...interest, id] });
  return (
    <div className="lg-page">
      <TopBar back={href(lang)} title={`${course.title} 단어장`} />
      <VoiceBanner />
      <section className="lg-today">
        <div className="lg-today-row">
          <span>본 낱말 {seen} / {WORDS.length}</span>
          <span className="lg-muted small">외운 것 {mastered}</span>
        </div>
        <Bar value={seen} max={WORDS.length} label="단어장 진도" />
        <p className="lg-muted small">오늘 새 낱말 {left}개 남음(하루 {st.dailyNew}개){due ? ` · 복습 ${due}장` : ''}{interest.length ? ` · 관심 주제 ${interest.length}개` : ''}</p>
        <div className="lg-stack">
          <a className="lg-btn lg-primary lg-wide" href={href(lang, 'words', 'cards', studyTopic, ...lvSeg)}>카드 공부{due || left ? ` (${Math.min(due, 30) + left}장)` : ''}</a>
          <div className="lg-row2">
            <a className="lg-btn" href={href(lang, 'words', 'quiz', 'meaning', studyTopic, ...lvSeg)}>뜻 고르기</a>
            <a className="lg-btn" href={href(lang, 'words', 'quiz', 'listen', studyTopic, ...lvSeg)}>듣고 고르기</a>
          </div>
        </div>
      </section>
      <div className="lg-search-row">
        <input className="lg-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="낱말 찾기"
          placeholder={`한국어·영어·${course.title}${lang === 'zh' || lang === 'zs' ? '·병음' : lang === 'ja' ? '·가나·로마자' : ''}로 찾기`} />
      </div>
      <LevelSeg lv={lv} setLv={setLv} />
      {q.trim() ? (
        <>
          <p className="lg-muted small">{found.length}개</p>
          <ul className="lg-book">{found.slice(0, 200).map((w) => <WordRow key={w.id} w={w} lang={lang} />)}</ul>
        </>
      ) : (
        <ul className="lg-topics">
          {ordered.map((t) => {
            const s = stats.get(t.id)!;
            if (!s.total) return null;
            const on = interest.includes(t.id);
            return (
              <li key={t.id} className="lg-topic">
                <a className="lg-topic-main" href={href(lang, 'words', 't', t.id)}>
                  <span className="lg-unit-title">{t.label}</span>
                  <Bar value={s.seen} max={s.total} label={`${t.label} 진도`} />
                  <span className="lg-muted small">{s.seen}/{s.total}{s.mastered ? ` · 외운 것 ${s.mastered}` : ''}{s.due ? ` · 복습 ${s.due}` : ''}</span>
                </a>
                <button type="button" className={`lg-star${on ? ' on' : ''}`} aria-pressed={on} aria-label={`${t.label} 관심 주제${on ? ' 빼기' : '로'}`} onClick={() => toggleInterest(t.id)}>{on ? '★' : '☆'}</button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="lg-muted small">☆ 를 누르면 관심 주제 — 카드 공부와 퀴즈가 그 주제에서만 나와요. 하루 새 낱말 수는 <a href={href('settings')}>설정</a>에서.</p>
    </div>
  );
}

// ── 주제 하나
export function VocabTopic({ lang, topic }: { lang: LangCode; topic: string }) {
  const [lv, setLv] = useState<Lv>(0);
  const label = TOPIC_LABEL[topic];
  if (!label) return <VocabMissing lang={lang} />;
  const words = filterWords(WORDS, lang, { topics: [topic], lv });
  const lvSeg = lv ? [String(lv)] : [];
  return (
    <div className="lg-page">
      <TopBar back={href(lang, 'words')} title={label} />
      <LevelSeg lv={lv} setLv={setLv} />
      <div className="lg-row2">
        <a className="lg-btn lg-primary" href={href(lang, 'words', 'cards', topic, ...lvSeg)}>카드 공부</a>
        <a className="lg-btn" href={href(lang, 'words', 'quiz', 'meaning', topic, ...lvSeg)}>뜻 고르기</a>
      </div>
      <p className="lg-muted small">{words.length}개</p>
      <ul className="lg-book">{words.map((w) => <WordRow key={w.id} w={w} lang={lang} />)}</ul>
    </div>
  );
}

function filterOf(topic: string, lv: string | undefined, interest: string[]): WordFilter | null {
  const l = Number(lv ?? 0);
  const level = (l === 1 || l === 2 || l === 3 ? l : 0) as Lv;
  if (topic === 'all') return { lv: level };
  if (topic === 'mine') return { topics: interest, lv: level };
  return TOPIC_LABEL[topic] ? { topics: [topic], lv: level } : null;
}
const topicTitle = (topic: string) => (topic === 'all' ? '전체' : topic === 'mine' ? '관심 주제' : TOPIC_LABEL[topic] ?? '');

// ── 카드
export function VocabCards({ lang, topic, lv }: { lang: LangCode; topic: string; lv?: string }) {
  const p = useLang();
  const st = useSettings();
  const [started] = useState(() => Date.now());
  const filter = filterOf(topic, lv, st.topics);
  // 시작할 때 한 번 정한다(카드를 넘기는 동안 상자가 바뀌어도 목록은 그대로)
  const cards = useMemo(() => {
    if (!filter) return [];
    const s = buildSession(WORDS, p.vocab.deck, lang, { limit: st.dailyNew, fresh: p.vocab.fresh, now: started, filter });
    return [...s.due.map((w) => ({ w, fresh: false })), ...s.fresh.map((w) => ({ w, fresh: true }))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, topic, lv, started]);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [score, setScore] = useState({ ok: 0, again: 0 });
  if (!filter) return <VocabMissing lang={lang} />;
  const back = href(lang, 'words');
  if (!cards.length || i >= cards.length) {
    return (
      <div className="lg-page">
        <TopBar back={back} title="카드 공부" />
        <div className="lg-card lg-end">
          <h2 className="lg-h">{cards.length ? '오늘 카드 끝!' : '지금 볼 카드가 없어요'}</h2>
          {cards.length > 0 && <p className="lg-end-score">알았어요 {score.ok} · 다시 {score.again}</p>}
          <p className="lg-muted">{cards.length ? '«다시»를 누른 낱말은 바로 다음 복습에, «알았어요»는 며칠 뒤에 다시 나와요.' : `오늘 새 낱말 한도(${st.dailyNew}개)를 다 봤거나, 이 주제의 낱말을 모두 상자에 넣었어요. 내일 복습이 나와요.`}</p>
          <div className="lg-stack">
            <a className="lg-btn lg-primary lg-wide" href={href(lang, 'words', 'quiz', 'meaning', topic, ...(lv ? [lv] : []))}>뜻 고르기 퀴즈</a>
            <a className="lg-btn lg-wide" href={back}>단어장으로</a>
          </div>
        </div>
      </div>
    );
  }
  const { w, fresh } = cards[i];
  const next = (ok: boolean) => {
    vocabLearn(wordKey(lang, w.id), lang, ok);
    setScore({ ok: score.ok + (ok ? 1 : 0), again: score.again + (ok ? 0 : 1) });
    stopSpeaking();
    setFlip(false);
    setI(i + 1);
  };
  return (
    <div className="lg-page lg-page-play">
      <div className="lg-player-top">
        <a className="lg-x" href={back} aria-label="그만하기">×</a>
        <Bar value={i} max={cards.length} label="진행" />
        <span className="lg-count">{i + 1}/{cards.length}</span>
      </div>
      <p className="lg-muted small">{topicTitle(topic)} · {fresh ? '새 낱말' : '복습'} · {TOPIC_LABEL[w.t]} · {LEVELS[w.lv]}</p>
      <FlashCard key={w.id + i} w={w} lang={lang} flip={flip} />
      {!flip ? (
        <button type="button" className="lg-btn lg-primary lg-wide" onClick={() => setFlip(true)} autoFocus>뒤집기</button>
      ) : (
        <div className="lg-row2">
          <button type="button" className="lg-btn lg-again" onClick={() => next(false)}>다시</button>
          <button type="button" className="lg-btn lg-primary" onClick={() => next(true)} autoFocus>알았어요</button>
        </div>
      )}
    </div>
  );
}

function FlashCard({ w, lang, flip }: { w: Word; lang: LangCode; flip: boolean }) {
  const { cardDir } = useSettings();
  const term = termOf(w, lang);
  const spoken = sayOf(w, lang);
  const showTerm = cardDir === 'target' || flip;
  // 외국어가 앞면이면 바로, 뜻이 앞면이면 뒤집을 때 읽는다
  useAutoSay(spoken, showTerm);
  return (
    <div className="lg-card lg-flash" aria-live="polite">
      {showTerm ? (
        <>
          <div className={`lg-term${term.length > 12 ? ' long' : ''}`}><T>{term}</T></div>
          {flip && <WordReading w={w} lang={lang} />}
          <div className="lg-row"><Say text={spoken} big /><Say text={spoken} label="천천히" slow /></div>
        </>
      ) : (
        <div className="lg-prompt-ko">{w.ko}</div>
      )}
      {flip && cardDir === 'target' && <p className="lg-ko">{w.ko}</p>}
      {flip && lang !== 'en' && <p className="lg-muted small">영어 {w.en}</p>}
      {!flip && <p className="lg-muted small">{cardDir === 'target' ? '뜻을 떠올려 보고 뒤집어요' : '외국어로 말해 보고 뒤집어요'}</p>}
    </div>
  );
}

// ── 4지선다
export function VocabQuiz({ lang, mode, topic, lv }: { lang: LangCode; mode: string; topic: string; lv?: string }) {
  const p = useLang();
  const st = useSettings();
  const filter = filterOf(topic, lv, st.topics);
  const m: VocabQuizMode | null = mode === 'meaning' || mode === 'listen' ? mode : null;
  const [round, setRound] = useState(0);
  const qs = useMemo(() => (filter && m ? buildQuiz(WORDS, p.vocab.deck, lang, st.quizLen, m, rng(), filter) : []),
    // 푸는 도중 상자가 바뀌어도 문제는 그대로 — «한 번 더»(round)에서만 새로 섞는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, mode, topic, lv, round]);
  const [i, setI] = useState(0);
  const [v, setV] = useState<Verdict | null>(null);
  const [right, setRight] = useState(0);
  if (!filter || !m) return <VocabMissing lang={lang} />;
  const back = href(lang, 'words');
  if (!qs.length || i >= qs.length) {
    return (
      <div className="lg-page">
        <TopBar back={back} title="퀴즈" />
        <div className="lg-card lg-end">
          <h2 className="lg-h">{qs.length ? '퀴즈 끝!' : '낼 문제가 없어요'}</h2>
          {qs.length > 0 && <p className="lg-end-score">{right} / {qs.length} 맞힘</p>}
          <div className="lg-stack">
            {qs.length > 0 && <button type="button" className="lg-btn lg-primary lg-wide" onClick={() => { setRound(round + 1); setI(0); setRight(0); setV(null); }}>한 번 더</button>}
            <a className="lg-btn lg-wide" href={back}>단어장으로</a>
          </div>
        </div>
      </div>
    );
  }
  const cur = qs[i];
  const term = termOf(cur.word, lang);
  const spoken = sayOf(cur.word, lang);
  const r = readingOf(cur.word, lang);
  const q: ChoiceQ = m === 'listen'
    ? { itemId: cur.word.id, audio: spoken, promptTarget: true, q: '들린 말의 뜻은?', choices: cur.choices, answer: cur.answer, choicesTarget: false, explain: `${term}${r.pinyin ? ` (${r.pinyin})` : r.kana ? ` (${r.kana})` : ''}` }
    : { itemId: cur.word.id, prompt: term, promptTarget: true, revealAudio: spoken, q: '뜻은?', choices: cur.choices, answer: cur.answer, choicesTarget: false, explain: r.pinyin ?? r.romaji };
  return (
    <div className="lg-page lg-page-play">
      <div className="lg-player-top">
        <a className="lg-x" href={back} aria-label="그만하기">×</a>
        <Bar value={i} max={qs.length} label="진행" />
        <span className="lg-count">{i + 1}/{qs.length}</span>
      </div>
      <p className="lg-muted small">{m === 'listen' ? '듣고 고르기' : '뜻 고르기'} · {topicTitle(topic)}</p>
      <div key={`${round}-${i}`} className="lg-step">
        <ChoiceView q={q} locked={!!v} onResult={(res) => { setV(res); if (res.ok !== null) { vocabAnswer(wordKey(lang, cur.word.id), res.ok); if (res.ok) setRight(right + 1); } }} />
      </div>
      {v && (
        <div className={`lg-feedback ${v.ok ? 'ok' : 'no'}`} role="status" aria-live="polite">
          <p className="lg-fb-title">{v.ok ? '맞았어요!' : '아쉬워요'}</p>
          <p><b lang={HTML_LANG[lang]}>{term}</b> — {cur.word.ko}{v.explain && v.explain !== term ? <span className="lg-muted"> · {v.explain}</span> : null}</p>
          <button type="button" className="lg-btn lg-primary lg-wide" onClick={() => { stopSpeaking(); setV(null); setI(i + 1); }} autoFocus>계속</button>
        </div>
      )}
    </div>
  );
}

function VocabMissing({ lang }: { lang: LangCode }) {
  return (
    <div className="lg-page">
      <TopBar back={href(lang, 'words')} title="찾을 수 없어요" />
      <p className="lg-muted">이 단어장 화면이 없어요. 주소가 바뀌었을 수 있어요.</p>
      <a className="lg-btn lg-primary" href={href(lang, 'words')}>단어장으로</a>
    </div>
  );
}

/** LangApp 이 [lang,'words',...] 을 여기로 넘긴다 */
export default function VocabRoute({ lang, path }: { lang: LangCode; path: string[] }) {
  const [view, a, b, c] = path;
  switch (view) {
    case undefined: return <VocabHome lang={lang} />;
    case 't': return a ? <VocabTopic key={a} lang={lang} topic={a} /> : <VocabMissing lang={lang} />;
    case 'cards': return <VocabCards key={`${a}/${b}`} lang={lang} topic={a ?? 'all'} lv={b} />;
    case 'quiz': return <VocabQuiz key={`${a}/${b}/${c}`} lang={lang} mode={a ?? 'meaning'} topic={b ?? 'all'} lv={c} />;
    default: return <VocabMissing lang={lang} />;
  }
}
