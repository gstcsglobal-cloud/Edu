// 안전 실험실의 작은 화면 조각 — 고르기 단추·섹션·전제·저장·복사.
import { useEffect, useState, type ReactNode } from 'react';

export function Premise({ children }: { children: ReactNode }) {
  return <p className="calc-note small"><b>이 값의 전제.</b> {children}</p>;
}

/** 사이트 절차 우선 — 안전 도구마다 같은 문장 */
export function SiteFirst({ children }: { children?: ReactNode }) {
  return <p className="sl-site small" role="note"><b>사이트 절차·제조사 매뉴얼이 우선</b>이에요. {children ?? '이 도구는 생각 연습이지 그 장비의 절차서가 아니에요.'}</p>;
}

export function Sec({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="sl-sec" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="sl-h">{title}</h2>
      {children}
    </section>
  );
}

export function Seg<T extends string | number>({ label, value, options, onChange, cols }: {
  label: string; value: T | undefined; options: readonly { v: T; label: string }[]; onChange: (v: T) => void; cols?: number;
}) {
  return (
    <div className="seg sl-seg" role="radiogroup" aria-label={label}
      style={cols ? { gridAutoFlow: 'row', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v}
          className={`seg-btn${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

export function ScoreLine({ right, total, label = '점수' }: { right: number; total: number; label?: string }) {
  return <p className="sl-score" aria-live="polite"><b>{label}</b> {right} / {total}</p>;
}

/** localStorage 에 붙은 상태 — 막힌 브라우저(사생활 모드 등)에서도 넘어지지 않는다 */
export function useStored<T>(key: string, parse: (raw: string | null) => T, init: () => T) {
  const [v, setV] = useState<T>(() => {
    try { return parse(localStorage.getItem(key)); } catch { return init(); }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* 저장 못 해도 화면은 쓴다 */ }
  }, [key, v]);
  return [v, setV] as const;
}

/** 글을 클립보드로 — 안 되면 false */
export async function copyText(s: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(s); return true; } catch { return false; }
}

/** 글을 .txt 파일로 내려받기(네트워크 없이 이 기기에서 바로) */
export function downloadText(name: string, s: string) {
  const url = URL.createObjectURL(new Blob([s], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 내보내기 단추 둘 + 결과 한 줄 */
export function ExportBar({ name, text }: { name: string; text: () => string }) {
  const [msg, setMsg] = useState('');
  return (
    <div className="sl-export">
      <button type="button" className="btn" onClick={async () => setMsg((await copyText(text())) ? '복사했어요.' : '복사가 막혀 있어요 — 파일로 받아요.')}>글로 복사</button>
      <button type="button" className="btn" onClick={() => { downloadText(name, text()); setMsg('파일로 받았어요.'); }}>.txt 로 받기</button>
      {msg && <span className="small muted" role="status">{msg}</span>}
    </div>
  );
}

export function SeeAlso({ items }: { items: { href: string; label: string; sub: string }[] }) {
  return (
    <div className="sl-see">
      {items.map((i) => (
        <a key={i.href} className="sl-see-link" href={i.href}><b>{i.label}</b><span className="muted small"> — {i.sub}</span></a>
      ))}
    </div>
  );
}

export const fmtP = (v: number) => {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  if (Math.abs(v) >= 0.001) return String(Number(v.toPrecision(4)));
  const e = Math.floor(Math.log10(Math.abs(v)));
  const m = v / 10 ** e;
  return `${Number(m.toPrecision(3))} × 10${sup(e)}`;
};
const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (n: number) => String(n).split('').map((c) => SUP[c] ?? c).join('');
