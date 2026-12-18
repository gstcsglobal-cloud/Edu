// 파형 실험실 공용 조각 — 슬라이더·고르기·움직임(애니메이션)·SVG 선·계산 과정·관련 레슨.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { getLessonMeta } from '../../content/load';
import { fmt } from './waves';

export function Slider({ label, unit, value, min, max, step, onChange, hint, digits }: {
  label: string; unit: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; hint?: string; digits?: number;
}) {
  const id = useId();
  const d = digits ?? (step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
  return (
    <div className="wv-slider">
      <label htmlFor={id} className="wv-slider-head">
        <span>{label}</span>
        <b className="num">{fmt(value, d)}{unit && <small> {unit}</small>}</b>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}

export function Seg<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { v: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg wv-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v}
          className={`seg-btn${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Presets({ items, onPick, label = '예시 불러오기' }: { items: readonly { id: string; label: string }[]; onPick: (id: string) => void; label?: string }) {
  return (
    <div className="wv-presets" role="group" aria-label={label}>
      {items.map((p) => <button key={p.id} type="button" className="chip-btn wv-chip" onClick={() => onPick(p.id)}>{p.label}</button>)}
    </div>
  );
}

const reduceMotion = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 천천히 도는 시간 t(초). 움직임 줄이기 설정이면 멈춘 채 시작(재생 단추로 켬). 탭이 숨으면 쉰다. */
export function useAnim(): { t: number; playing: boolean; toggle: () => void } {
  const [playing, setPlaying] = useState(() => !reduceMotion());
  const [t, setT] = useState(0);
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  const last = useRef<number | null>(null);
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  useEffect(() => {
    if (!playing || hidden) { last.current = null; return; }
    let raf = 0;
    const tick = (now: number) => {
      if (last.current !== null) {
        const dt = Math.min(0.1, (now - last.current) / 1000);
        setT((x) => (x + dt) % 3600);
      }
      last.current = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, hidden]);
  return { t, playing, toggle: () => setPlaying((p) => !p) };
}

export function PlayBtn({ playing, toggle }: { playing: boolean; toggle: () => void }) {
  return (
    <button type="button" className="btn wv-play" aria-pressed={playing} onClick={toggle}>
      {playing ? '❚❚ 멈춤' : '▶ 돌려 보기'}
    </button>
  );
}

/** 함수 → SVG 선 경로. x 는 [x0, x1] 을 [left, left+w] 로, y 는 [−ymax, ymax] 를 [top+h, top] 으로. */
export function pathOf(fn: (x: number) => number, x0: number, x1: number, box: { left: number; top: number; w: number; h: number }, ymax: number, n = 240): string {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    let y = fn(x) / ymax;
    y = Math.max(-1.15, Math.min(1.15, y));
    const px = box.left + (box.w * i) / n;
    const py = box.top + box.h / 2 - (y * box.h) / 2;
    d += `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
  }
  return d;
}

export function Steps({ lines, label = '계산 과정' }: { lines: readonly string[]; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="calc-steps">
      <button type="button" className="btn btn-wide" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? `${label} 접기` : `${label} 보기`}
      </button>
      {open && <ol className="step-lines">{lines.map((l, i) => <li key={i}>{l}</li>)}</ol>}
    </div>
  );
}

export function Out({ items }: { items: readonly { k: string; v: ReactNode; sub?: string }[] }) {
  return (
    <dl className="calc-out wv-out">
      {items.map((it) => (
        <div key={it.k}><dt>{it.k}</dt><dd>{it.v}{it.sub && <small className="wv-sub"> {it.sub}</small>}</dd></div>
      ))}
    </dl>
  );
}

export function Premise({ children }: { children: ReactNode }) {
  return <p className="calc-note warn small"><b>이 값의 전제</b>: {children}</p>;
}

export function Lessons({ ids }: { ids: readonly string[] }) {
  return (
    <section className="wv-lessons">
      <h2 className="wv-h">관련 레슨</h2>
      <ul className="calc-notes">
        {ids.map((id) => {
          const m = getLessonMeta(id);
          return <li key={id}><a href={`#/lesson/${id}`}>{id} {m?.title ?? ''}</a></li>;
        })}
      </ul>
    </section>
  );
}

export const COL = { a: '#2563eb', b: '#c2410c', c: '#15803d', d: '#6d28d9', grid: '#e3e7ec', axis: '#9aa3af', text: '#5b6472' };
