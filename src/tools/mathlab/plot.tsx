// 손으로 그리는 작은 그래프 — 눈금(선형·로그), 축, 그리고 끌 수 있는 손잡이.
// 손잡이는 마우스·손가락(포인터 이벤트)과 키보드(화살표) 둘 다로 움직인다. 페이지 스크롤을 막지 않게
// touch-action:none 은 손잡이에만 건다.
import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { f, g } from './calc';

export interface Scale { (v: number): number; inv: (p: number) => number; ticks: number[]; log: boolean; d0: number; d1: number }

export function niceStep(span: number, count: number) {
  const raw = span / Math.max(1, count);
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}
export function lin(d0: number, d1: number, r0: number, r1: number, count = 5): Scale {
  const s = ((v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0)) as Scale;
  s.inv = (p) => d0 + ((p - r0) / (r1 - r0)) * (d1 - d0);
  const st = niceStep(Math.abs(d1 - d0), count);
  const lo = Math.min(d0, d1), hi = Math.max(d0, d1);
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + st * 1e-9; v += st) ticks.push(Number(v.toPrecision(12)));
  s.ticks = ticks; s.log = false; s.d0 = d0; s.d1 = d1;
  return s;
}
export function logs(d0: number, d1: number, r0: number, r1: number): Scale {
  const l0 = Math.log10(d0), l1 = Math.log10(d1);
  const s = ((v: number) => r0 + ((Math.log10(v) - l0) / (l1 - l0)) * (r1 - r0)) as Scale;
  s.inv = (p) => 10 ** (l0 + ((p - r0) / (r1 - r0)) * (l1 - l0));
  const ticks: number[] = [];
  for (let e = Math.floor(l0); e <= Math.ceil(l1); e++) for (const m of [1, 2, 5]) { const v = m * 10 ** e; if (v >= d0 * 0.999 && v <= d1 * 1.001) ticks.push(v); }
  s.ticks = ticks; s.log = true; s.d0 = d0; s.d1 = d1;
  return s;
}
export const tickLabel = (v: number) => (Math.abs(v) >= 1e5 || (v !== 0 && Math.abs(v) < 1e-3) ? g(v, 2) : f(v, 4));

/** 로그 눈금이 세 자릿수를 넘으면 10ⁿ 에만 글자를 단다(1·2·5 를 다 쓰면 겹친다) */
const major = (s: Scale) => (v: number) => !s.log || Math.log10(s.d1 / s.d0) <= 3 || Math.abs(Math.log10(v) - Math.round(Math.log10(v))) < 1e-9;

export const W = 340, H = 220;
export const PAD = { l: 46, r: 12, t: 12, b: 36 };

/** 축·격자·눈금 글자 */
export function Axes({ x, y, xLabel, yLabel, w = W, h = H }: { x: Scale; y: Scale; xLabel: string; yLabel: string; w?: number; h?: number }) {
  const x0 = PAD.l, x1 = w - PAD.r, y0 = h - PAD.b, y1 = PAD.t;
  return (
    <g className="mth-axes" aria-hidden="true">
      {y.ticks.map((v) => <line key={`gy${v}`} x1={x0} x2={x1} y1={y(v)} y2={y(v)} className="mth-grid" />)}
      {x.ticks.map((v) => <line key={`gx${v}`} y1={y0} y2={y1} x1={x(v)} x2={x(v)} className="mth-grid" />)}
      <line x1={x0} x2={x1} y1={y0} y2={y0} className="mth-axis" />
      <line x1={x0} x2={x0} y1={y0} y2={y1} className="mth-axis" />
      {y.ticks.filter(major(y)).map((v) => <text key={`ty${v}`} x={x0 - 4} y={y(v) + 4} textAnchor="end" className="mth-tick">{tickLabel(v)}</text>)}
      {x.ticks.filter(major(x)).map((v) => <text key={`tx${v}`} x={x(v)} y={y0 + 14} textAnchor={x(v) > x1 - 14 ? 'end' : 'middle'} className="mth-tick">{tickLabel(v)}</text>)}
      <text x={(x0 + x1) / 2} y={h - 4} textAnchor="middle" className="mth-albl">{xLabel}</text>
      <text x={10} y={(y0 + y1) / 2} textAnchor="middle" transform={`rotate(-90 10 ${(y0 + y1) / 2})`} className="mth-albl">{yLabel}</text>
    </g>
  );
}

/** 그림 틀: 설명(figcaption)과 SVG */
export function Fig({ title, svgRef, children, w = W, h = H, onBgPointer, caption }: {
  title: string; svgRef?: RefObject<SVGSVGElement | null>; children: ReactNode; w?: number; h?: number;
  onBgPointer?: (p: { x: number; y: number }) => void; caption?: ReactNode;
}) {
  const local = useRef<SVGSVGElement>(null);
  const ref = svgRef ?? local;
  return (
    <figure className="mth-fig">
      <svg ref={ref} viewBox={`0 0 ${w} ${h}`} role="group" aria-label={title}
        onPointerDown={onBgPointer ? (e) => { if (ref.current && (e.target as Element).closest('.mth-h') === null) onBgPointer(toSvg(ref.current, e.clientX, e.clientY)); } : undefined}>
        {children}
      </svg>
      {caption && <figcaption className="muted small">{caption}</figcaption>}
    </figure>
  );
}

export function toSvg(svg: SVGSVGElement, cx: number, cy: number) {
  const m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const pt = new DOMPoint(cx, cy).matrixTransform(m.inverse());
  return { x: pt.x, y: pt.y };
}

/**
 * 끌 수 있는 손잡이. onDrag 는 SVG 좌표, onKey 는 화살표 방향(dx, dy: −1·0·1, big = Shift/PageUp).
 * 슬라이더처럼 읽히도록 aria-valuetext 로 지금 값을 말한다.
 */
export function Handle({ x, y, svgRef, label, valueText, onDrag, onKey, color = 'var(--accent)', r = 9, now, min, max, orientation }: {
  x: number; y: number; svgRef: RefObject<SVGSVGElement | null>; label: string; valueText: string;
  onDrag: (p: { x: number; y: number }) => void; onKey: (dx: number, dy: number, big: boolean) => void;
  color?: string; r?: number; now?: number; min?: number; max?: number; orientation?: 'horizontal' | 'vertical';
}) {
  const drag = useRef(false);
  const down = (e: PointerEvent<SVGGElement>) => {
    drag.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    (e.currentTarget as SVGGElement).focus();
    e.preventDefault();
  };
  const move = (e: PointerEvent<SVGGElement>) => {
    if (!drag.current || !svgRef.current) return;
    onDrag(toSvg(svgRef.current, e.clientX, e.clientY));
  };
  const up = (e: PointerEvent<SVGGElement>) => { drag.current = false; if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); };
  const key = (e: KeyboardEvent<SVGGElement>) => {
    const big = e.shiftKey || e.key === 'PageUp' || e.key === 'PageDown';
    const map: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], PageUp: [0, 1], PageDown: [0, -1],
    };
    const d = map[e.key];
    if (!d) return;
    e.preventDefault();
    onKey(d[0], d[1], big);
  };
  return (
    <g className="mth-h" tabIndex={0} role="slider" aria-label={label} aria-valuetext={valueText}
      aria-valuenow={now} aria-valuemin={min} aria-valuemax={max} aria-orientation={orientation}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
      <circle cx={x} cy={y} r={22} className="mth-hhit" />
      <circle cx={x} cy={y} r={r} className="mth-hv" style={{ fill: color }} />
    </g>
  );
}

/** 값 v 를 [lo, hi] 안에, step 단위로 */
export const clampStep = (v: number, lo: number, hi: number, step: number) => Math.min(hi, Math.max(lo, Math.round(v / step) * step));
