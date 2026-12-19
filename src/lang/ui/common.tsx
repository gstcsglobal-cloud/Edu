// 외국어 화면 공용 조각 — 상단 막대, 소리 단추, 읽기 줄, 짧은 서식, «왜?» 목록.
import { createContext, Fragment, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Course, LangCode, LangWhy } from '../schema';
import { onVoicesChanged, speak, speakAll, voiceStatus, type SpeakResult } from '../audio';
import { isRecorded, loadClipIndex } from '../clips';
import { toZhuyin } from '../engine/pinyin';
import { useLang } from '../store';
import { useSettings } from '../settings';

/** HTML lang 속성 — 한자 글꼴이 일본식/대만식/본토식으로 갈린다 */
export const HTML_LANG: Record<LangCode, string> = { en: 'en', ja: 'ja', zh: 'zh-Hant-TW', zs: 'zh-Hans-CN' };

/** «이 기기에 ○○ 목소리가 없습니다»의 ○○ */
export const VOICE_LANG_NAME: Record<LangCode, string> = {
  en: '영어', ja: '일본어', zh: '중국어(대만 또는 본토 표준어)', zs: '중국어(본토 보통화 또는 대만)',
};

export const href = (...parts: string[]) => '#/' + ['lang', ...parts].map(encodeURIComponent).join('/');
export const go = (...parts: string[]) => { location.hash = href(...parts); };

interface Ctx { course: Course }
const CourseCtx = createContext<Ctx | null>(null);
export const CourseProvider = ({ course, children }: { course: Course; children: ReactNode }) => (
  <CourseCtx.Provider value={{ course }}>{children}</CourseCtx.Provider>
);
export function useCourse(): Course {
  const c = useContext(CourseCtx);
  if (!c) throw new Error('CourseProvider 밖');
  return c.course;
}

export function TopBar({ back, title, right }: { back: string; title: string; right?: ReactNode }) {
  return (
    <header className="lg-top">
      <a className="lg-back" href={back} aria-label="뒤로">‹</a>
      <h1 className="lg-top-title">{title}</h1>
      {right && <div className="lg-top-right">{right}</div>}
    </header>
  );
}

/** 목소리 설정(종류·빠르기·고른 목소리)을 얹어 읽는 함수 — 언어 앱의 모든 듣기 단추가 이것을 쓴다 */
export function useSpeaker(): (text: string | readonly string[], o?: { slow?: boolean; times?: number }) => SpeakResult {
  const course = useCourse();
  const { rate } = useLang();
  const st = useSettings();
  // 녹음 목소리를 고른 사람만 목록(index.json)을 미리 받는다 — 첫 누름부터 녹음으로 읽게
  useEffect(() => { if (isRecorded(st.persona)) void loadClipIndex(); }, [st.persona]);
  return useCallback((text, o = {}) => {
    const opts = { rate: o.slow ? 0.6 : rate, persona: st.persona, custom: { pitch: st.pitch, rate: st.rate }, voiceURI: st.voices[course.lang], times: o.times, clipLang: course.lang };
    return typeof text === 'string' ? speak(text, course.tts, opts) : speakAll(text, course.tts, opts);
  }, [course.lang, course.tts, rate, st.persona, st.pitch, st.rate, st.voices]);
}

/** 목소리 목록이 바뀌면(늦게 도착·설치) 다시 그린다 */
export function useVoicesTick(): number {
  const [n, setN] = useState(0);
  useEffect(() => onVoicesChanged(() => setN((x) => x + 1)), []);
  return n;
}

/** 음성이 없을 때의 안내 — 다른 언어 목소리로 읽지 않는 대신, 설치하는 법을 알려 준다 */
export function VoiceHelp({ result, lang }: { result: Exclude<SpeakResult, 'ok'>; lang: LangCode }) {
  if (result === 'no-tts') {
    return <p className="lg-note" role="status">이 브라우저는 음성 읽기를 지원하지 않아요. 글자와 읽기로 계속 공부할 수 있어요. (Chrome·Edge·Safari 에서는 들을 수 있어요)</p>;
  }
  return (
    <div className="lg-note lg-voice-help" role="status">
      <p><b>이 기기에 {VOICE_LANG_NAME[lang]} 목소리가 없습니다.</b> 한국어 목소리로 엉터리 발음을 들려주지 않도록 읽지 않았어요.</p>
      <details>
        <summary>설치 방법</summary>
        <ul>
          <li><b>안드로이드</b>: 설정 → 텍스트 음성 변환(TTS) 출력 → Google 음성 인식 및 합성 ⚙ → 음성 데이터 설치 → 언어 내려받기</li>
          <li><b>iPhone·iPad</b>: 설정 → 손쉬운 사용 → 읽기 및 말하기 → 음성 → 언어 고르고 내려받기</li>
          <li><b>PC</b>: Chrome 또는 Edge 로 열면 대부분 들어 있어요(Windows: 설정 → 시간 및 언어 → 음성 → 음성 추가)</li>
        </ul>
        <p className="small">설치한 뒤 이 화면을 다시 열면 들려요. 목소리는 «설정 → 목소리»에서 고를 수 있어요.</p>
      </details>
    </div>
  );
}

/** 소리 단추 — 누를 때 읽고, 음성이 없으면 안내 */
export function Say({ text, label = '듣기', slow = false, big = false }: { text: string; label?: string; slow?: boolean; big?: boolean }) {
  const course = useCourse();
  const say = useSpeaker();
  const [msg, setMsg] = useState<SpeakResult>('ok');
  const play = () => setMsg(say(text, { slow }));
  return (
    <>
      <button type="button" className={`lg-say${big ? ' lg-say-big' : ''}`} onClick={play} aria-label={`${label}: ${text}`}>
        <span aria-hidden="true">▶</span> {label}
      </button>
      {msg !== 'ok' && <VoiceHelp result={msg} lang={course.lang} />}
    </>
  );
}

export function SayAll({ texts }: { texts: string[] }) {
  const course = useCourse();
  const say = useSpeaker();
  const [msg, setMsg] = useState<SpeakResult>('ok');
  return (
    <>
      <button type="button" className="lg-say" onClick={() => setMsg(say(texts))}>
        <span aria-hidden="true">▶</span> 전체 듣기
      </button>
      {msg !== 'ok' && <VoiceHelp result={msg} lang={course.lang} />}
    </>
  );
}

export function VoiceBanner() {
  const course = useCourse();
  useVoicesTick();
  const st = voiceStatus(course.tts);
  if (st === 'ok') return null;
  return <VoiceHelp result={st} lang={course.lang} />;
}

/** 외국어 글(글꼴용 lang 속성) */
export function T({ children, className }: { children: ReactNode; className?: string }) {
  const course = useCourse();
  return <span lang={HTML_LANG[course.lang]} className={className}>{children}</span>;
}

/** 읽기 줄 — 대만 중국어는 병음 아래 주음부호를 같이, 본토(zs)는 병음만. 설정에서 읽기·주음부호를 끌 수 있다. */
export function Reading({ text }: { text?: string }) {
  const course = useCourse();
  const st = useSettings();
  if (!text || !st.showReading) return null;
  if (course.lang === 'zh' || course.lang === 'zs') {
    const zy = course.lang === 'zh' && st.showZhuyin ? toZhuyin(text) : null;
    return (
      <span className="lg-reading">
        <span lang="zh-Latn-pinyin">{text}</span>
        {zy && <span className="lg-zhuyin" lang="zh-Bopo">{zy}</span>}
      </span>
    );
  }
  return <span className="lg-reading" lang={course.lang === 'ja' ? 'ja' : undefined}>{text}</span>;
}

/** **굵게** 만 */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return <>{parts.map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>))}</>;
}

/** 빈 줄 = 문단, "- " = 목록, "1. " = 번호 목록 */
export function Rich({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/);
  return (
    <div className="lg-rich">
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines.every((l) => /^- /.test(l))) return <ul key={i}>{lines.map((l, j) => <li key={j}><Inline text={l.slice(2)} /></li>)}</ul>;
        if (lines.every((l) => /^\d+\. /.test(l))) return <ol key={i}>{lines.map((l, j) => <li key={j}><Inline text={l.replace(/^\d+\. /, '')} /></li>)}</ol>;
        const head = lines.filter((l) => !/^(- |\d+\. )/.test(l));
        const list = lines.filter((l) => /^(- |\d+\. )/.test(l));
        return (
          <Fragment key={i}>
            {head.length > 0 && <p>{head.map((l, j) => <Fragment key={j}>{j > 0 && <br />}<Inline text={l} /></Fragment>)}</p>}
            {list.length > 0 && <ul>{list.map((l, j) => <li key={j}><Inline text={l.replace(/^(- |\d+\. )/, '')} /></li>)}</ul>}
          </Fragment>
        );
      })}
    </div>
  );
}

/** «왜 이렇게 말해요?» — 질문을 누르면 답, 답 아래 다음 질문 */
export function Whys({ list, depth = 0 }: { list?: LangWhy[]; depth?: number }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!list?.length) return null;
  return (
    <div className={depth === 0 ? 'lg-whys' : 'lg-whys lg-whys-sub'}>
      {depth === 0 && <p className="lg-whys-title">왜 이렇게 말해요?</p>}
      {list.map((w, i) => (
        <div key={i} className="lg-why">
          <button type="button" className={`lg-why-q${open === i ? ' on' : ''}`} aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            <Inline text={w.q} />
          </button>
          {open === i && (
            <div className="lg-why-a">
              <Rich text={w.a} />
              <Whys list={w.more} depth={depth + 1} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="lg-bar" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
      <div className="lg-bar-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}
