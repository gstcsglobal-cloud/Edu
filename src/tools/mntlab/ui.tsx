// 보전 실험실의 작은 화면 조각들 — 입력 칸·고르기 단추·계산 과정·결과 칸.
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
      <span className="conv-input-wrap">
        <input id={id} className="sim-input conv-input" inputMode="decimal" type="text" value={value}
          onChange={(e) => onChange(e.target.value)} />
        <span className="conv-unit">{unit}</span>
      </span>
    </label>
  );
}

export function Seg<T extends string | number>({ label, value, options, onChange, cols }: {
  label: string; value: T; options: readonly { v: T; label: string }[]; onChange: (v: T) => void; cols?: number;
}) {
  return (
    <div className="seg mn-seg" role="radiogroup" aria-label={label} style={cols ? { gridAutoFlow: 'row', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v}
          className={`seg-btn${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Presets({ items }: { items: { label: string; sub: string; on: () => void }[] }) {
  return (
    <div className="calc-presets mn-presets" aria-label="레슨 예제 바로 넣기">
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
      {formula && <p className="calc-ref small mn-formula"><b>식</b> {formula}</p>}
      <div className="calc-steps">
        <button type="button" className="btn btn-wide" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? '계산 과정 접기' : '계산 과정 보기'}
        </button>
        {open && <ol className="step-lines mn-steps">{steps.map((l, i) => <li key={i}><InlineText text={l} /></li>)}</ol>}
      </div>
    </>
  );
}

export function Errors({ errors }: { errors: string[] }) {
  return <div className="warn small" role="alert">{errors.join(' ')}</div>;
}

export function Hero({ label, value, unit, sub, tone, testId }: { label: string; value: string; unit: string; sub?: ReactNode; tone?: 'ok' | 'bad'; testId?: string }) {
  return (
    <div className={`calc-hero mn-hero${tone === 'ok' ? ' tone-stoich' : tone === 'bad' ? ' tone-rich' : ''}`} aria-live="polite">
      <span className="hero-label">{label}</span>
      <span className="hero-num" data-testid={testId}>{value}<small> {unit}</small></span>
      {sub && <span className="hero-sub">{sub}</span>}
    </div>
  );
}

export function Out({ items }: { items: { k: string; v: string; u?: string; id?: string }[] }) {
  return (
    <dl className="calc-out mn-out">
      {items.map((it) => (
        <div key={it.k}><dt>{it.k}</dt><dd data-testid={it.id}>{it.v}{it.u && <small> {it.u}</small>}</dd></div>
      ))}
    </dl>
  );
}

export function Premise({ children }: { children: ReactNode }) {
  return <p className="calc-note small"><b>이 값의 전제.</b> {children}</p>;
}

/** 슬라이더 + 숫자 칸 한 줄(글자는 label 로 묶인다) */
export function Slider({ id, label, unit, min, max, step, value, onChange, display }: {
  id: string; label: string; unit: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void;
  /** 손잡이 값과 보여 줄 값이 다를 때(로그 눈금 등) */ display?: string;
}) {
  return (
    <div className="mn-slider">
      <label htmlFor={id} className="calc-label">{label} <b>{display ?? (Number.isFinite(value) ? String(Number(value.toFixed(4))) : '—')}</b> {unit}</label>
      <input id={id} type="range" aria-valuetext={display !== undefined ? `${display} ${unit}` : undefined} min={min} max={max} step={step} value={Number.isFinite(value) ? value : min}
        onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

/** 섹션 머리 + 몸통 */
export function Sec({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="mn-sec" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="mn-h">{title}</h2>
      {children}
    </section>
  );
}

/** 바로 가는 다른 도구 */
export function SeeAlso({ items }: { items: { href: string; label: string; sub: string }[] }) {
  return (
    <div className="mn-see">
      {items.map((i) => (
        <a key={i.href} className="mn-see-link" href={i.href}><b>{i.label}</b><span className="muted small"> — {i.sub}</span></a>
      ))}
    </div>
  );
}

/** 점수판 — 맞힌 수 / 푼 수 */
export function Score({ right, done, label = '점수' }: { right: number; done: number; label?: string }) {
  return <p className="mn-score" aria-live="polite"><b>{label}</b> {right} / {done}{done > 0 ? ` (${Math.round((right / done) * 100)} %)` : ''}</p>;
}
