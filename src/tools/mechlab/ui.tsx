// 기계 계산기 묶음의 작은 화면 조각 — 입력 칸·고르기·예제 단추·계산 과정·결과·그래프 틀.
import { useId, useState, type ReactNode } from 'react';
import { InlineText } from '../../components/RichText';
import { n } from './fmt';

export const show = (v: number) => (Number.isFinite(v) ? String(Number(v.toPrecision(10))) : '');
export const parse = (s: string) => {
  const t = s.trim().replace(/,/g, '').replace(/[−–]/g, '-');
  return t === '' ? NaN : Number(t);
};

/** 숫자 입력을 글자 그대로 들고 있다가(지우는 중에도 안 튀게) 계산 때만 숫자로 */
export function useDraft<K extends string>(init: Record<K, number>) {
  const [d, setD] = useState<Record<K, string>>(() => toDraft(init));
  const v = Object.fromEntries(Object.entries(d).map(([k, s]) => [k, parse(s as string)])) as Record<K, number>;
  const set = (k: K) => (s: string) => setD((p) => ({ ...p, [k]: s }));
  const load = (o: Partial<Record<K, number>>) => setD((p) => ({ ...p, ...toDraft(o as Record<K, number>) }));
  return { d, v, set, load };
}
function toDraft<K extends string>(o: Record<K, number>) {
  return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, show(x as number)])) as Record<K, string>;
}

export function NumField({ id, label, unit, value, onChange }: { id: string; label: ReactNode; unit: string; value: string; onChange: (s: string) => void }) {
  return (
    <label className="conv-field" htmlFor={id}>
      <span className="calc-label">{label}</span>
      <span className="conv-input-wrap">
        <input id={id} className="sim-input conv-input" inputMode="decimal" type="text" value={value}
          onChange={(e) => onChange(e.target.value)} />
        {unit && <span className="conv-unit">{unit}</span>}
      </span>
    </label>
  );
}

export function Seg<T extends string | number>({ label, value, options, onChange, cols }: {
  label: string; value: T; options: readonly { v: T; label: string }[]; onChange: (v: T) => void; cols?: number;
}) {
  return (
    <div className="seg ml-seg" role="radiogroup" aria-label={label} style={cols ? { gridAutoFlow: 'row', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v}
          className={`seg-btn${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Presets({ items }: { items: { label: string; sub: string; on: () => void }[] }) {
  return (
    <div className="calc-presets ml-presets" aria-label="레슨 예제 바로 넣기">
      {items.map((p) => (
        <button key={p.label} type="button" className="chip-btn" onClick={p.on}>
          <span>{p.label}</span><span className="chip-sub">{p.sub}</span>
        </button>
      ))}
    </div>
  );
}

export function Steps({ steps, formula }: { steps: string[]; formula?: string }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      {formula && <p className="calc-ref small ml-formula"><b>식</b> {formula}</p>}
      <div className="calc-steps">
        <button type="button" className="btn btn-wide" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? '계산 과정 접기' : '계산 과정 보기'}
        </button>
        {open && <ol className="step-lines ml-steps">{steps.map((l, i) => <li key={i}><InlineText text={l} /></li>)}</ol>}
      </div>
    </>
  );
}

export function Errors({ errors }: { errors: string[] }) {
  return <div className="warn small" role="alert">{errors.join(' ')}</div>;
}

export function Hero({ label, value, unit, sub, tone, testId }: { label: string; value: string; unit: string; sub?: ReactNode; tone?: 'ok' | 'bad'; testId?: string }) {
  return (
    <div className={`calc-hero ml-hero${tone === 'ok' ? ' tone-stoich' : tone === 'bad' ? ' tone-rich' : ''}`} aria-live="polite">
      <span className="hero-label">{label}</span>
      <span className="hero-num" data-testid={testId}>{value}<small> {unit}</small></span>
      {sub && <span className="hero-sub">{sub}</span>}
    </div>
  );
}

export function Out({ items }: { items: { k: string; v: string; u?: string; id?: string }[] }) {
  return (
    <dl className="calc-out ml-out">
      {items.map((it) => (
        <div key={it.k}><dt>{it.k}</dt><dd data-testid={it.id}>{it.v}{it.u && <small> {it.u}</small>}</dd></div>
      ))}
    </dl>
  );
}

export function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <p className={`ml-verdict ${ok ? 'ml-good' : 'ml-bad'}`}><b>{ok ? '✓ 괜찮아요' : '⚠ 살펴보세요'}</b> {children}</p>;
}

export function Slider({ label, unit, value, min, max, step, onChange, digits }: {
  label: string; unit: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; digits?: number;
}) {
  const id = useId();
  const d = digits ?? (step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
  return (
    <div className="ml-slider">
      <label htmlFor={id} className="ml-slider-head"><span>{label}</span><b>{n(value, d)}{unit && <small> {unit}</small>}</b></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export function Sec({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="ml-sec" aria-labelledby={id}>
      <h2 id={id} className="ml-h">{title}</h2>
      {children}
    </section>
  );
}

export const COL = { a: '#2563eb', b: '#c2410c', c: '#15803d', d: '#7c3aed', grid: '#e3e7ec', axis: '#9aa3af', text: '#5b6472', ink: '#1f2937' };

/** 작은 그래프 틀: x·y 범위를 받아 눈금·축 이름을 그리고, 자식에게 좌표 변환 함수를 준다 */
export function Plot({ w = 360, h = 200, x0, x1, y0, y1, ylog, xTicks, yTicks, xLabel, yLabel, title, children, xFmt, caption }: {
  w?: number; h?: number; x0: number; x1: number; y0: number; y1: number; ylog?: boolean; xFmt?: (v: number) => string; caption?: ReactNode;
  xTicks: number[]; yTicks: number[]; xLabel: string; yLabel: string; title: string;
  children: (px: (x: number) => number, py: (y: number) => number) => ReactNode;
}) {
  const L = 44, R = 10, T = 12, B = 30;
  const px = (x: number) => L + ((x - x0) / (x1 - x0)) * (w - L - R);
  const ty = (y: number) => (ylog ? Math.log10(Math.max(y, 1e-12)) : y);
  const py = (y: number) => T + (1 - (ty(y) - ty(y0)) / (ty(y1) - ty(y0))) * (h - T - B);
  const lab = (v: number) => (ylog ? (v >= 1 ? n(v, 0) : String(v)) : Math.abs(v) >= 1000 ? n(v, 0) : String(Number(v.toPrecision(3))));
  return (
    <figure className="ml-fig">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title}>
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line x1={L} x2={w - R} y1={py(t)} y2={py(t)} stroke={COL.grid} />
            <text x={L - 4} y={py(t) + 3} fontSize="9" textAnchor="end" fill={COL.text}>{lab(t)}</text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={`x${t}`}>
            <line x1={px(t)} x2={px(t)} y1={T} y2={h - B} stroke={COL.grid} />
            <text x={px(t)} y={h - B + 12} fontSize="9" textAnchor="middle" fill={COL.text}>{xFmt ? xFmt(t) : lab(t)}</text>
          </g>
        ))}
        <rect x={L} y={T} width={w - L - R} height={h - T - B} fill="none" stroke={COL.axis} />
        <text x={(L + w - R) / 2} y={h - 4} fontSize="10" textAnchor="middle" fill={COL.text}>{xLabel}</text>
        <text x={10} y={(T + h - B) / 2} fontSize="10" textAnchor="middle" fill={COL.text} transform={`rotate(-90 10 ${(T + h - B) / 2})`}>{yLabel}</text>
        <svg x={L} y={T} width={w - L - R} height={h - T - B} viewBox={`${L} ${T} ${w - L - R} ${h - T - B}`} overflow="hidden">
          {children(px, py)}
        </svg>
      </svg>
      {caption && <figcaption className="muted small">{caption}</figcaption>}
    </figure>
  );
}

/** 점 목록 → SVG 경로 */
export const pathOf = (pts: [number, number][], px: (x: number) => number, py: (y: number) => number) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join('');

/** SVG 안 포인터 위치 → 사용자 좌표 x */
export function svgX(svg: SVGSVGElement, clientX: number, clientY: number): number {
  const m = svg.getScreenCTM();
  if (!m) return 0;
  const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
  return p.x;
}
export function svgXY(svg: SVGSVGElement, clientX: number, clientY: number): { x: number; y: number } {
  const m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
