// 계측 실험실의 작은 화면 조각들 — 입력 칸·고르기 단추·계산 과정·결과 칸·선 그래프.
import { useState, type ReactNode } from 'react';
import { InlineText } from '../../components/RichText';

export const show = (v: number) => (Number.isFinite(v) ? String(Number(v.toPrecision(10))) : '');
export const parse = (s: string) => {
  const t = s.trim().replace(/,/g, '').replace(/[−–]/g, '-');
  return t === '' ? NaN : Number(t);
};

/** 숫자 입력을 글자 그대로 들고 있다가(지우는 중에도 안 튀게) 계산 때만 숫자로 */
export function useDraft<K extends string>(init: Record<K, number>) {
  const [d, setD] = useState<Record<K, string>>(() => toDraft(init));
  const n = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, parse(v as string)])) as Record<K, number>;
  const set = (k: K) => (s: string) => setD((p) => ({ ...p, [k]: s }));
  const load = (o: Partial<Record<K, number>>) => setD((p) => ({ ...p, ...toDraft(o as Record<K, number>) }));
  return { d, n, set, load };
}
function toDraft<K extends string>(o: Record<K, number>) {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, show(v as number)])) as Record<K, string>;
}

export function NumField({ id, label, unit, value, onChange }: { id: string; label: ReactNode; unit: string; value: string; onChange: (s: string) => void }) {
  return (
    <label className="conv-field" htmlFor={id}>
      <span className="calc-label">{label}</span>
      <span className="conv-input-wrap il-input">
        <input id={id} className="sim-input conv-input" inputMode="decimal" type="text" value={value}
          onChange={(e) => onChange(e.target.value)} />
        <span className="conv-unit">{unit}</span>
      </span>
    </label>
  );
}

export function Slider({ id, label, value, min, max, step, unit, onChange, fmt }: {
  id: string; label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void; fmt?: (v: number) => string;
}) {
  return (
    <label className="sim-slider il-slider" htmlFor={id}>
      <span className="il-slider-head"><span className="calc-label">{label}</span><b className="num">{fmt ? fmt(value) : value} {unit}</b></span>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function Seg<T extends string | number>({ label, value, options, onChange, cols }: {
  label: string; value: T; options: readonly { v: T; label: string }[]; onChange: (v: T) => void; cols?: number;
}) {
  return (
    <div className="seg il-seg" role="radiogroup" aria-label={label} style={cols ? { gridAutoFlow: 'row', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v}
          className={`seg-btn${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Presets({ items }: { items: { label: string; sub: string; on: () => void }[] }) {
  return (
    <div className="calc-presets il-presets" aria-label="레슨 예제 바로 넣기">
      {items.map((p) => (
        <button key={p.label} type="button" className="chip-btn" onClick={p.on}>
          <span>{p.label}</span><span className="chip-sub">{p.sub}</span>
        </button>
      ))}
    </div>
  );
}

export function Steps({ steps, formula, start = false }: { steps: string[]; formula?: string; start?: boolean }) {
  const [open, setOpen] = useState(start);
  return (
    <>
      {formula && <p className="calc-ref small il-formula"><b>식</b> {formula}</p>}
      <div className="calc-steps">
        <button type="button" className="btn btn-wide" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? '계산 과정 접기' : '계산 과정 보기'}
        </button>
        {open && <ol className="step-lines il-steps">{steps.map((l, i) => <li key={i}><InlineText text={l} /></li>)}</ol>}
      </div>
    </>
  );
}

export function Errors({ errors }: { errors: string[] }) {
  return <div className="warn small" role="alert">{errors.join(' ')}</div>;
}

export function Hero({ label, value, unit, sub, tone, testId }: { label: string; value: string; unit: string; sub?: ReactNode; tone?: 'ok' | 'bad' | 'mid'; testId?: string }) {
  const cls = tone === 'ok' ? ' tone-stoich' : tone === 'bad' ? ' tone-rich' : tone === 'mid' ? ' tone-lean' : '';
  return (
    <div className={`calc-hero il-hero${cls}`} aria-live="polite">
      <span className="hero-label">{label}</span>
      <span className="hero-num" data-testid={testId}>{value}{unit && <small> {unit}</small>}</span>
      {sub && <span className="hero-sub">{sub}</span>}
    </div>
  );
}

export function Out({ items }: { items: { k: string; v: string; u?: string; id?: string }[] }) {
  return (
    <dl className="calc-out il-out">
      {items.map((it) => (
        <div key={it.k}><dt>{it.k}</dt><dd data-testid={it.id}>{it.v}{it.u && <small> {it.u}</small>}</dd></div>
      ))}
    </dl>
  );
}

/** 판정 딱지 — 색만으로 뜻을 전하지 않게 글자(합격·불합격)를 늘 같이 */
export function Badge({ ok, yes = '합격', no = '불합격' }: { ok: boolean; yes?: string; no?: string }) {
  return <span className={`il-badge ${ok ? 'is-ok' : 'is-bad'}`}>{ok ? `✓ ${yes}` : `✗ ${no}`}</span>;
}

export function Premise({ children }: { children: ReactNode }) {
  return <p className="calc-note small"><b>이 값의 전제.</b> {children}</p>;
}

// ───────── 선 그래프(SVG 손그림) ─────────

export const COL = { ink: '#1f2937', muted: '#4b5563', axis: '#9ca3af', grid: '#e5e7eb', a: '#2563eb', b: '#c2410c', c: '#15803d', d: '#6d28d9', band: '#dbeafe', band2: '#ffedd5', bad: '#b91c1c' };

export function niceTicks(lo: number, hi: number, n: number): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / Math.max(1, n);
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  const step = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return out;
}
const tk = (v: number) => (Math.abs(v) < 1e-12 ? '0' : v.toLocaleString('ko-KR', { maximumFractionDigits: 3 }).replace('-', '−'));

export interface Series { xs: number[]; ys: number[]; color: string; dash?: string; width?: number; label?: string }
export interface Area { xs: number[]; lo: number[]; hi: number[]; color: string; opacity?: number }
export interface Plot {
  x: [number, number];
  y: [number, number];
  series?: Series[];
  areas?: Area[];
  vlines?: { x: number; label?: string; color?: string }[];
  hlines?: { y: number; label?: string; color?: string; dash?: string }[];
  dots?: { x: number; y: number; color: string; label?: string }[];
  xLabel?: string;
  yLabel?: string;
  height?: number;
  aria: string;
}

/** 폭 340 기준의 viewBox — 화면 폭에 맞춰 늘고 준다(390 px 화면에서 거의 1:1). */
export function Chart(p: Plot) {
  const W = 340, H = p.height ?? 200, ML = 42, MR = 10, MT = 18, MB = 30;
  const pw = W - ML - MR, ph = H - MT - MB;
  const [x0, x1] = p.x, [y0, y1] = p.y;
  const sx = (x: number) => ML + ((x - x0) / (x1 - x0 || 1)) * pw;
  const sy = (y: number) => MT + (1 - (Math.min(y1, Math.max(y0, y)) - y0) / (y1 - y0 || 1)) * ph;
  const xt = niceTicks(x0, x1, 5), yt = niceTicks(y0, y1, 4);
  const path = (xs: number[], ys: number[]) => {
    let d = '', pen = false;
    for (let i = 0; i < xs.length; i++) {
      if (!Number.isFinite(ys[i])) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${sx(xs[i]).toFixed(1)},${sy(ys[i]).toFixed(1)}`;
      pen = true;
    }
    return d;
  };
  const area = (a: Area) => {
    let d = '';
    a.xs.forEach((x, i) => { d += `${i ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(a.hi[i]).toFixed(1)}`; });
    for (let i = a.xs.length - 1; i >= 0; i--) d += `L${sx(a.xs[i]).toFixed(1)},${sy(a.lo[i]).toFixed(1)}`;
    return d + 'Z';
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="il-chart" role="img" aria-label={p.aria}>
      {yt.map((v) => (
        <g key={`y${v}`}>
          <line x1={ML} y1={sy(v)} x2={ML + pw} y2={sy(v)} stroke={COL.grid} />
          <text x={ML - 4} y={sy(v) + 4} fontSize="10.5" fill={COL.muted} textAnchor="end">{tk(v)}</text>
        </g>
      ))}
      {xt.map((v) => (
        <text key={`x${v}`} x={sx(v)} y={MT + ph + 14} fontSize="10.5" fill={COL.muted} textAnchor="middle">{tk(v)}</text>
      ))}
      <line x1={ML} y1={MT} x2={ML} y2={MT + ph} stroke={COL.axis} />
      <line x1={ML} y1={MT + ph} x2={ML + pw} y2={MT + ph} stroke={COL.axis} />
      {p.yLabel && <text x={4} y={11} fontSize="11" fontWeight="700" fill={COL.ink}>{p.yLabel}</text>}
      {p.xLabel && <text x={ML + pw} y={H - 3} fontSize="10.5" fill={COL.muted} textAnchor="end">{p.xLabel}</text>}
      {p.areas?.map((a, i) => <path key={`a${i}`} d={area(a)} fill={a.color} opacity={a.opacity ?? 1} />)}
      {p.hlines?.map((h, i) => (
        <g key={`h${i}`}>
          <line x1={ML} y1={sy(h.y)} x2={ML + pw} y2={sy(h.y)} stroke={h.color ?? COL.muted} strokeDasharray={h.dash ?? '4 3'} />
          {h.label && <text x={ML + pw - 2} y={sy(h.y) - 3} fontSize="10" fill={h.color ?? COL.muted} textAnchor="end">{h.label}</text>}
        </g>
      ))}
      {p.vlines?.map((v, i) => (
        <g key={`v${i}`}>
          <line x1={sx(v.x)} y1={MT} x2={sx(v.x)} y2={MT + ph} stroke={v.color ?? COL.muted} strokeDasharray="2 3" />
          {v.label && <text x={Math.min(sx(v.x) + 3, ML + pw - 30)} y={MT + 9} fontSize="10" fontWeight="700" fill={v.color ?? COL.muted}>{v.label}</text>}
        </g>
      ))}
      {p.series?.map((s, i) => (
        <path key={`s${i}`} d={path(s.xs, s.ys)} fill="none" stroke={s.color} strokeWidth={s.width ?? 2.2} strokeDasharray={s.dash} strokeLinejoin="round" />
      ))}
      {p.dots?.map((d, i) => (
        <g key={`d${i}`}>
          <circle cx={sx(d.x)} cy={sy(d.y)} r={4.5} fill={d.color} stroke="#fff" strokeWidth="1.5" />
          {d.label && <text x={Math.min(sx(d.x) + 6, ML + pw - 40)} y={sy(d.y) - 6} fontSize="10.5" fontWeight="700" fill={d.color}>{d.label}</text>}
        </g>
      ))}
    </svg>
  );
}

/** 그래프 아래 범례 — 색과 함께 선 모양(실선·점선) 글자로 */
export function Legend({ items }: { items: { color: string; label: string; dash?: boolean; fill?: boolean }[] }) {
  return (
    <p className="sim-legend small il-legend">
      {items.map((it) => (
        <span key={it.label} className="sim-key">
          <svg width="22" height="10" aria-hidden="true">
            {it.fill ? <rect x="1" y="1" width="20" height="8" fill={it.color} />
              : <line x1="1" y1="5" x2="21" y2="5" stroke={it.color} strokeWidth="2.5" strokeDasharray={it.dash ? '4 3' : undefined} />}
          </svg>
          {it.label}
        </span>
      ))}
    </p>
  );
}
