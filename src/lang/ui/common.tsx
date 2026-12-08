// 외국어 화면 공용 조각 — 상단 막대, 소리 단추, 읽기 줄, 짧은 서식, «왜?» 목록.
import { createContext, Fragment, useContext, useState, type ReactNode } from 'react';
import type { Course, LangCode, LangWhy } from '../schema';
import { speak, speakAll, voiceStatus, type SpeakResult } from '../audio';
import { toZhuyin } from '../engine/pinyin';
import { useLang } from '../store';

/** HTML lang 속성 — 한자 글꼴이 일본식/대만식으로 갈린다 */
export const HTML_LANG: Record<LangCode, string> = { en: 'en', ja: 'ja', zh: 'zh-Hant-TW' };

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

const VOICE_MSG: Record<Exclude<SpeakResult, 'ok'>, string> = {
  'no-tts': '이 브라우저는 음성 읽기를 지원하지 않아요. 글자와 읽기로 계속 공부할 수 있어요.',
  'no-voice': '이 기기에 이 언어 음성이 없어요. 설정 → 손쉬운 사용(또는 언어) → 음성 읽기에서 음성을 내려받으면 들을 수 있어요.',
};

/** 소리 단추 — 누를 때 읽고, 음성이 없으면 한 번 알려 준다 */
export function Say({ text, label = '듣기', slow = false, big = false }: { text: string; label?: string; slow?: boolean; big?: boolean }) {
  const course = useCourse();
  const { rate } = useLang();
  const [msg, setMsg] = useState<string | null>(null);
  const play = () => {
    const r = speak(text, course.tts, slow ? 0.6 : rate);
    setMsg(r === 'ok' ? null : VOICE_MSG[r]);
  };
  return (
    <>
      <button type="button" className={`lg-say${big ? ' lg-say-big' : ''}`} onClick={play} aria-label={`${label}: ${text}`}>
        <span aria-hidden="true">▶</span> {label}
      </button>
      {msg && <p className="lg-note" role="status">{msg}</p>}
    </>
  );
}

export function SayAll({ texts }: { texts: string[] }) {
  const course = useCourse();
  const { rate } = useLang();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <>
      <button type="button" className="lg-say" onClick={() => { const r = speakAll(texts, course.tts, rate); setMsg(r === 'ok' ? null : VOICE_MSG[r]); }}>
        <span aria-hidden="true">▶</span> 전체 듣기
      </button>
      {msg && <p className="lg-note" role="status">{msg}</p>}
    </>
  );
}

export function VoiceBanner() {
  const course = useCourse();
  const st = voiceStatus(course.tts);
  if (st === 'ok') return null;
  return <p className="lg-note" role="status">{VOICE_MSG[st]}</p>;
}

/** 외국어 글(글꼴용 lang 속성) */
export function T({ children, className }: { children: ReactNode; className?: string }) {
  const course = useCourse();
  return <span lang={HTML_LANG[course.lang]} className={className}>{children}</span>;
}

/** 읽기 줄 — 중국어는 병음 아래 주음부호를 같이 */
export function Reading({ text }: { text?: string }) {
  const course = useCourse();
  if (!text) return null;
  if (course.lang === 'zh') {
    const zy = toZhuyin(text);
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
