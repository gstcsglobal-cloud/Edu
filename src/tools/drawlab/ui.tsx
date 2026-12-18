// 도면 연습장의 작은 화면 조각 — 고르기 단추·풀이 과정·전제·정사영 그림·등각도.
import { useState, type ReactNode } from 'react';
import type { Model, View } from './proj';

export function Seg<T extends string | number>({ label, value, options, onChange, cols }: {
  label: string; value: T; options: readonly { v: T; label: string }[]; onChange: (v: T) => void; cols?: number;
}) {
  return (
    <div className="seg dl-seg" role="radiogroup" aria-label={label}
      style={cols ? { gridAutoFlow: 'row', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v}
          className={`seg-btn${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Steps({ steps, title = '풀이 과정' }: { steps: string[]; title?: string }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="calc-steps">
      <button type="button" className="btn btn-wide" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? `${title} 접기` : `${title} 보기`}
      </button>
      {open && <ol className="step-lines dl-steps">{steps.map((l, i) => <li key={i}>{l}</li>)}</ol>}
    </div>
  );
}

export function Premise({ children }: { children: ReactNode }) {
  return <p className="calc-note small"><b>이 값의 전제.</b> {children}</p>;
}

export function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <div className={`dl-verdict ${ok ? 'is-ok' : 'is-bad'}`} role="status">
      <b>{ok ? '✓ 맞아요' : '✗ 다시 봐요'}</b> {children}
    </div>
  );
}

/** 정사영 그림 한 장 — 외형선 굵은 실선, 숨은선 파선(DR01 선 종류) */
export function ViewSvg({ view, cell = 22, title, className }: { view: View; cell?: number; title?: string; className?: string }) {
  const pad = 6;
  const W = view.w * cell + pad * 2, H = view.h * cell + pad * 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className={className ?? 'dl-view'} role="img" aria-label={title}>
      {title && <title>{title}</title>}
      {view.segs.map((s, i) => (
        <line key={i} x1={pad + s.x1 * cell} y1={pad + s.y1 * cell} x2={pad + s.x2 * cell} y2={pad + s.y2 * cell}
          stroke="#111827" strokeLinecap="square"
          strokeWidth={s.kind === 'visible' ? 2.6 : 1.4}
          strokeDasharray={s.kind === 'hidden' ? '4 3' : undefined} />
      ))}
    </svg>
  );
}

/** 등각도 — 칸마다 윗면·앞면·오른쪽 면을 칠한다(뒤에서 앞으로 그리기). 정면 표시는 바닥에 화살표 */
export function IsoSvg({ model, rot, size = 220, front }: { model: Model; rot: number; size?: number; front: { x: number; y: number; dx: number; dy: number } }) {
  const c = Math.cos(Math.PI / 6), s = 0.5;
  const P = (x: number, y: number, z: number): [number, number] => [(x + y) * c, -z - (y - x) * s];
  const has = new Set(model.vox.map((v) => v.join(',')));
  const occ = (x: number, y: number, z: number) => has.has(`${x},${y},${z}`);
  const sorted = [...model.vox].sort((a, b) => (a[0] - a[1] + a[2]) - (b[0] - b[1] + b[2]) || a[2] - b[2]);
  // 화면 범위
  const pts: [number, number][] = [];
  for (const [x, y, z] of model.vox) for (const dx of [0, 1]) for (const dy of [0, 1]) for (const dz of [0, 1]) pts.push(P(x + dx, y + dy, z + dz));
  const ax = front.x + front.dx * 1.6, ay = front.y + front.dy * 1.6;
  pts.push(P(ax, ay, 0));
  const minX = Math.min(...pts.map((p) => p[0])), maxX = Math.max(...pts.map((p) => p[0]));
  const minY = Math.min(...pts.map((p) => p[1])), maxY = Math.max(...pts.map((p) => p[1]));
  const k = Math.min((size - 40) / (maxX - minX), (size - 20) / (maxY - minY), 40);
  const T = (p: [number, number]) => `${(20 + (p[0] - minX) * k).toFixed(1)},${(10 + (p[1] - minY) * k).toFixed(1)}`;
  const poly = (ps: [number, number, number][]) => ps.map((p) => T(P(...p))).join(' ');
  const h = (maxY - minY) * k + 38; // 아래 «정면» 글자 자리
  const a0 = P(front.x + front.dx * 1.6, front.y + front.dy * 1.6, 0), a1 = P(front.x + front.dx * 0.25, front.y + front.dy * 0.25, 0);
  return (
    <svg viewBox={`0 0 ${size} ${h.toFixed(0)}`} className="dl-iso" role="img" aria-label={`등각도 — ${model.name}, ${rot * 90}° 돌림`}>
      <defs>
        <marker id="dl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#c2410c" />
        </marker>
      </defs>
      <line x1={T(a0).split(',')[0]} y1={T(a0).split(',')[1]} x2={T(a1).split(',')[0]} y2={T(a1).split(',')[1]}
        stroke="#c2410c" strokeWidth="2.5" markerEnd="url(#dl-arrow)" />
      <text x={T(a0).split(',')[0]} y={+T(a0).split(',')[1] + 14} fontSize="12" fontWeight="700" fill="#c2410c" textAnchor="middle">정면</text>
      {sorted.map(([x, y, z]) => (
        <g key={`${x},${y},${z}`} stroke="#334155" strokeWidth="1" strokeLinejoin="round">
          {!occ(x, y, z + 1) && <polygon points={poly([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]])} fill="#e2e8f0" />}
          {!occ(x, y - 1, z) && <polygon points={poly([[x, y, z], [x + 1, y, z], [x + 1, y, z + 1], [x, y, z + 1]])} fill="#93c5fd" />}
          {!occ(x + 1, y, z) && <polygon points={poly([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]])} fill="#60a5fa" />}
        </g>
      ))}
    </svg>
  );
}

/** 투상 기호(원뿔대): third = 동심원이 사다리꼴 오른쪽 */
export function ProjSymbol({ kind, size = 64 }: { kind: 'third' | 'first'; size?: number }) {
  const trap = kind === 'third' ? 4 : 34;
  const circ = kind === 'third' ? 48 : 14;
  return (
    <svg viewBox="0 0 64 30" width={size} height={size * 30 / 64} role="img" aria-label={kind === 'third' ? '제3각법 기호' : '제1각법 기호'}>
      <polygon points={`${trap},4 ${trap + 24},9 ${trap + 24},21 ${trap},26`} fill="none" stroke="#111827" strokeWidth="1.6" />
      <circle cx={circ} cy="15" r="11" fill="none" stroke="#111827" strokeWidth="1.6" />
      <circle cx={circ} cy="15" r="6" fill="none" stroke="#111827" strokeWidth="1.6" />
      <line x1="0" y1="15" x2="64" y2="15" stroke="#111827" strokeWidth="0.7" strokeDasharray="6 2 1 2" />
    </svg>
  );
}
