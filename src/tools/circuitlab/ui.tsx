// 회로 실험실 공용 화면 조각 — 슬라이더·고르기·결과 칸·계산 과정·전제·움직임·그래프 선.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { f } from './fmt';

export function Slider({ label, unit, value, min, max, step, onChange, digits, hint }: {
  label: string; unit: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; digits?: number; hint?: string;
}) {
  const id = useId();
  const d = digits ?? (step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3);
  return (
    <div className="cl-slider">
      <label htmlFor={id} className="cl-slider-head">
        <span>{label}</span>
        <b className="num">{f(value, d)}{unit && <small> {unit}</small>}</b>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}

export function Seg<T extends string | number>({ label, value, options, onChange, cols }: {
  label: string; value: T; options: readonly { v: T; label: string; disabled?: boolean }[]; onChange: (v: T) => void; cols?: number;
}) {
  return (
    <div className="seg cl-seg" role="radiogroup" aria-label={label}
      style={cols ? { gridAutoFlow: 'row', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v} disabled={o.disabled}
          className={`seg-btn${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Chips({ items, label = '레슨 예제 불러오기' }: { items: readonly { label: string; sub?: string; on: () => void; pressed?: boolean }[]; label?: string }) {
  return (
    <div className="cl-chips" role="group" aria-label={label}>
      {items.map((p) => (
        <button key={p.label} type="button" className={`chip-btn cl-chip${p.pressed ? ' on' : ''}`} aria-pressed={p.pressed} onClick={p.on}>
          <span>{p.label}</span>{p.sub && <span className="chip-sub">{p.sub}</span>}
        </button>
      ))}
    </div>
  );
}

export function Out({ items }: { items: readonly { k: string; v: ReactNode; sub?: string; id?: string }[] }) {
  return (
    <dl className="calc-out cl-out">
      {items.map((it) => (
        <div key={it.k}><dt>{it.k}</dt><dd data-testid={it.id}>{it.v}{it.sub && <small className="cl-sub"> {it.sub}</small>}</dd></div>
      ))}
    </dl>
  );
}

export function Steps({ lines, label = '계산 과정', open: init = false }: { lines: readonly string[]; label?: string; open?: boolean }) {
  const [open, setOpen] = useState(init);
  return (
    <div className="calc-steps">
      <button type="button" className="btn btn-wide" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? `${label} 접기` : `${label} 보기`}
      </button>
      {open && <ol className="step-lines cl-steps">{lines.map((l, i) => <li key={i}>{l}</li>)}</ol>}
    </div>
  );
}

export function Safety({ children }: { children: ReactNode }) {
  return <p className="warn small cl-safety" role="note"><b>안전.</b> {children}</p>;
}

export function Fig({ children, caption }: { children: ReactNode; caption?: ReactNode }) {
  return <figure className="cl-fig">{children}{caption && <figcaption className="small muted">{caption}</figcaption>}</figure>;
}

export const reduceMotion = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 시간 t(초)가 흐른다. 움직임 줄이기 설정이면 멈춘 채 시작(단추로 켬). 탭이 숨으면 쉰다. */
export function useAnim(): { t: number; playing: boolean; toggle: () => void } {
  const [playing, setPlaying] = useState(() => !reduceMotion());
  const [t, setT] = useState(0);
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (!playing) { last.current = null; return; }
    let raf = 0;
    const tick = (now: number) => {
      if (!document.hidden && last.current !== null) {
        const dt = Math.min(0.1, (now - last.current) / 1000);
        setT((x) => (x + dt) % 3600);
      }
      last.current = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  return { t, playing, toggle: () => setPlaying((p) => !p) };
}

export function PlayBtn({ playing, toggle }: { playing: boolean; toggle: () => void }) {
  return (
    <button type="button" className="btn cl-play" aria-pressed={playing} onClick={toggle}>
      {playing ? '❚❚ 멈춤' : '▶ 움직여 보기'}
    </button>
  );
}

export interface Box { left: number; top: number; w: number; h: number }
/** 점 목록 → SVG 선. x 는 [x0, x1], y 는 [y0, y1] 을 상자에 맞춘다 */
export function linePath(pts: readonly { x: number; y: number }[], box: Box, x0: number, x1: number, y0: number, y1: number): string {
  let d = '';
  pts.forEach((p, i) => {
    const px = box.left + ((p.x - x0) / (x1 - x0)) * box.w;
    const yy = Math.max(y0 - (y1 - y0) * 0.05, Math.min(y1 + (y1 - y0) * 0.05, p.y));
    const py = box.top + box.h - ((yy - y0) / (y1 - y0)) * box.h;
    d += `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
  });
  return d;
}

export const COL = { a: '#2563eb', b: '#c2410c', c: '#15803d', d: '#6d28d9', red: '#dc2626', grid: '#e3e7ec', axis: '#9aa3af', text: '#5b6472', ink: '#1f2937' };

/** 숫자 칸 — 글자를 그대로 들고 있다가(지우는 중에도 안 튀게) 숫자로 넘긴다 */
export function NumField({ id, label, unit, value, onChange }: { id: string; label: string; unit: string; value: string; onChange: (s: string) => void }) {
  return (
    <label className="conv-field" htmlFor={id}>
      <span className="calc-label">{label}</span>
      <span className="conv-input-wrap">
        <input id={id} className="sim-input conv-input" inputMode="decimal" type="text" value={value} onChange={(e) => onChange(e.target.value)} />
        <span className="conv-unit">{unit}</span>
      </span>
    </label>
  );
}
export const num = (s: string) => { const t = s.trim().replace(/,/g, '').replace(/[−–]/g, '-'); return t === '' ? NaN : Number(t); };

/** 축 있는 작은 그래프 틀 */
export function Plot({ box, x0, x1, y0, y1, xTicks, yTicks, xLabel, yLabel, children, w = 360, h = 200, label }: {
  box: Box; x0: number; x1: number; y0: number; y1: number; xTicks: { v: number; t: string }[]; yTicks: { v: number; t: string }[];
  xLabel: string; yLabel: string; children: ReactNode; w?: number; h?: number; label: string;
}) {
  const X = (v: number) => box.left + ((v - x0) / (x1 - x0)) * box.w;
  const Y = (v: number) => box.top + box.h - ((v - y0) / (y1 - y0)) * box.h;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="cl-svg" role="img" aria-label={label}>
      {yTicks.map((t) => <g key={`y${t.v}`}><line x1={box.left} x2={box.left + box.w} y1={Y(t.v)} y2={Y(t.v)} stroke={COL.grid} /><text x={box.left - 4} y={Y(t.v) + 3} fontSize={9} textAnchor="end" fill={COL.text}>{t.t}</text></g>)}
      {xTicks.map((t) => <g key={`x${t.v}`}><line y1={box.top} y2={box.top + box.h} x1={X(t.v)} x2={X(t.v)} stroke={COL.grid} /><text y={box.top + box.h + 12} x={X(t.v)} fontSize={9} textAnchor={X(t.v) > w - 24 ? 'end' : 'middle'} fill={COL.text}>{t.t}</text></g>)}
      <line x1={box.left} x2={box.left + box.w} y1={box.top + box.h} y2={box.top + box.h} stroke={COL.axis} />
      <line x1={box.left} x2={box.left} y1={box.top} y2={box.top + box.h} stroke={COL.axis} />
      <text x={box.left + box.w} y={h - 2} fontSize={9.5} textAnchor="end" fill={COL.text}>{xLabel}</text>
      <text x={box.left} y={box.top - 5} fontSize={9.5} textAnchor="start" fill={COL.text}>{yLabel}</text>
      {children}
    </svg>
  );
}
