// 래더 그림(SVG) — 모니터 화면처럼 «지금 참»인 곳을 칠한다. 색만으로 말하지 않게: 전기가 온 선은 굵게(5 px)+초록,
// 안 온 선은 가늘게(2 px)+회색, 닫힌 접점은 판 사이에 막대, 켜진 코일은 속을 채우고 «ON» 글자.
import type { KeyboardEvent, ReactNode } from 'react';
import { contactId, type Coil, type Contact, type Node, type Program, type RungTrace } from './ladder';

const CW = 66;      // 접점 한 칸 폭
const RH = 64;      // 한 단 높이
const NOTE = 20;    // 줄 위 주석 높이
const GAP = 10;     // 줄 사이
const X0 = 30;      // 접점 시작(왼쪽 전원선 = 22)
const COILW = 100;  // 코일 칸 폭
const WY = 30;      // 단 안에서 선 높이

const ON = '#15803d';
const OFF = '#94a3b8';
const wire = (on: boolean) => ({ stroke: on ? ON : OFF, strokeWidth: on ? 5 : 2, strokeLinecap: 'round' as const });

interface Size { w: number; h: number }
function size(n: Node): Size {
  if (n.t === 'c') return { w: 1, h: 1 };
  if (n.t === 's') {
    if (n.items.length === 0) return { w: 0, h: 1 };
    return n.items.map(size).reduce((acc, s) => ({ w: acc.w + s.w, h: Math.max(acc.h, s.h) }), { w: 0, h: 1 });
  }
  return n.branches.map(size).reduce((acc, s) => ({ w: Math.max(acc.w, s.w), h: acc.h + s.h }), { w: 0, h: 0 });
}

export interface LadderSvgProps {
  program: Program;
  trace: RungTrace[];
  names: Record<string, string>;
  flipped: ReadonlySet<string>;
  /** a·b 바꾸기 모드에서 누를 수 있는 접점이면 콜백 */
  onContact?: (id: string) => void;
  canFlip?: (id: string) => boolean;
  /** 코일 칸 아래 덧말(타이머 설정 등) */
  coilText?: (c: Coil) => string;
}

export function LadderSvg({ program, trace, names, flipped, onContact, canFlip, coilText }: LadderSvgProps) {
  const sizes = program.rungs.map((r) => size(r.cond));
  const maxW = Math.max(1, ...sizes.map((s) => s.w));
  const coilX = X0 + maxW * CW;
  const railR = coilX + COILW + 8;
  const W = railR + 8;
  const tops: number[] = [];
  let y = 6;
  for (const s of sizes) { tops.push(y); y += NOTE + s.h * RH + GAP; }
  const H = y;

  const parts: ReactNode[] = [];
  program.rungs.forEach((r, ri) => {
    const t = trace[ri];
    const top = tops[ri];
    const rowY = (row: number) => top + NOTE + row * RH + WY;
    const ct = (id: string) => t?.contacts[id];
    const outOf = (n: Node, pin: boolean, path: number[]): boolean => {
      if (!t) return false;
      if (n.t === 'c') return ct(contactId(ri, path))?.out ?? false;
      if (n.t === 's') return n.items.length ? outOf(n.items[n.items.length - 1], pin, [...path, n.items.length - 1]) : pin;
      return n.branches.some((x, i) => outOf(x, pin, [...path, i]));
    };

    // 줄 번호·주석
    parts.push(
      <text key={`r${ri}`} x={4} y={top + 13} className="ld-note ld-rno">{ri}</text>,
      <text key={`n${ri}`} x={30} y={top + 13} className="ld-note">{r.note ?? ''}</text>,
    );

    const draw = (n: Node, x: number, row: number, pin: boolean, path: number[]): void => {
      if (n.t === 'c') { parts.push(drawContact(n, contactId(ri, path), x, rowY(row), ct(contactId(ri, path)), pin)); return; }
      if (n.t === 's') {
        let cx = x;
        let cur = pin;
        n.items.forEach((it, i) => {
          const s = size(it);
          draw(it, cx, row, cur, [...path, i]);
          cur = outOf(it, cur, [...path, i]);
          cx += s.w * CW;
        });
        return;
      }
      const w = size(n).w;
      let r0 = row;
      const rowsOf: number[] = [];
      const outs: boolean[] = [];
      n.branches.forEach((br, i) => {
        const s = size(br);
        rowsOf.push(r0);
        draw(br, x, r0, pin, [...path, i]);
        const o = outOf(br, pin, [...path, i]);
        outs.push(o);
        if (s.w < w) parts.push(<line key={`f${ri}${path.join('')}${i}`} x1={x + s.w * CW} y1={rowY(r0)} x2={x + w * CW} y2={rowY(r0)} {...wire(o)} />);
        r0 += s.h;
      });
      const last = rowsOf[rowsOf.length - 1];
      parts.push(<line key={`pl${ri}.${path.join('.')}`} x1={x} y1={rowY(row)} x2={x} y2={rowY(last)} {...wire(pin && !!t)} />);
      for (let i = 0; i < rowsOf.length - 1; i++) {
        const on = outs.slice(i + 1).some(Boolean);
        parts.push(<line key={`pr${ri}.${path.join('.')}.${i}`} x1={x + w * CW} y1={rowY(rowsOf[i])} x2={x + w * CW} y2={rowY(rowsOf[i + 1])} {...wire(on)} />);
      }
    };

    const wy = rowY(0);
    // 왼쪽 전원선에서 첫 접점까지
    parts.push(<line key={`in${ri}`} x1={22} y1={wy} x2={X0} y2={wy} {...wire(!!t)} />);
    draw(r.cond, X0, 0, !!t, []);
    const power = t?.power ?? false;
    const sw = sizes[ri].w;
    parts.push(<line key={`tc${ri}`} x1={X0 + sw * CW} y1={wy} x2={coilX + 30} y2={wy} {...wire(power)} />);
    parts.push(drawCoil(r.coil, ri, coilX, wy, power, names, coilText));
    parts.push(<line key={`out${ri}`} x1={coilX + 70} y1={wy} x2={railR} y2={wy} {...wire(power)} />);
  });

  function drawContact(c: Contact, id: string, x: number, wy: number, tr: { in: boolean; closed: boolean; out: boolean } | undefined, _pin: boolean): ReactNode {
    const mid = x + CW / 2;
    const pinOn = tr?.in ?? false;
    const outOn = tr?.out ?? false;
    const closed = tr?.closed ?? false;
    const name = names[c.addr] ?? '';
    const isFlip = flipped.has(id);
    const clickable = !!onContact && (canFlip ? canFlip(id) : true);
    const kind = c.edge ? '상승 엣지' : c.nc ? 'b 접점' : 'a 접점';
    const inner: ReactNode[] = [];
    if (c.bypass) {
      inner.push(<line key="j" x1={x} y1={wy} x2={x + CW} y2={wy} {...wire(outOn)} strokeDasharray="6 5" />);
      inner.push(<text key="t" x={mid} y={wy - 12} className="ld-addr ld-bad" textAnchor="middle">{c.addr} 빠짐</text>);
      inner.push(<text key="n" x={mid} y={wy + 24} className="ld-name ld-bad" textAnchor="middle">모의 실험</text>);
    } else {
      inner.push(<line key="l" x1={x} y1={wy} x2={mid - 8} y2={wy} {...wire(pinOn)} />);
      inner.push(<line key="r" x1={mid + 8} y1={wy} x2={x + CW} y2={wy} {...wire(outOn)} />);
      if (closed) inner.push(<rect key="bar" x={mid - 7} y={wy - 4} width={14} height={8} rx={1.5} fill={outOn ? ON : '#475569'} />);
      inner.push(<line key="p1" x1={mid - 8} y1={wy - 11} x2={mid - 8} y2={wy + 11} stroke="#1f2937" strokeWidth={2.5} />);
      inner.push(<line key="p2" x1={mid + 8} y1={wy - 11} x2={mid + 8} y2={wy + 11} stroke="#1f2937" strokeWidth={2.5} />);
      if (c.nc) inner.push(<line key="nc" x1={mid - 12} y1={wy + 12} x2={mid + 12} y2={wy - 12} stroke="#1f2937" strokeWidth={2} />);
      inner.push(<text key="t" x={mid} y={wy - 15} className="ld-addr" textAnchor="middle">{c.addr}{c.nc ? ' b' : ''}{c.edge ? ' ↑' : ''}</text>);
      inner.push(<text key="n" x={mid} y={wy + 25} className="ld-name" textAnchor="middle">{name}</text>);
      if (isFlip) {
        inner.push(<rect key="fl" x={x + 4} y={wy - 28} width={CW - 8} height={60} rx={6} fill="none" stroke="#c2410c" strokeWidth={1.5} strokeDasharray="4 3" />);
        inner.push(<text key="ft" x={mid} y={wy + 32 + 6} className="ld-flip" textAnchor="middle">바뀜</text>);
      }
    }
    if (!clickable) return <g key={id}>{inner}</g>;
    const act = () => onContact!(id);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
    return (
      <g key={id} role="button" tabIndex={0} className="ld-hit" onClick={act} onKeyDown={onKey}
        aria-label={`${c.addr} ${name} ${kind}${isFlip ? '(바꾼 것)' : ''} — 눌러서 ${c.nc ? 'a' : 'b'} 접점으로 바꾸기`}>
        <rect x={x + 2} y={wy - 30} width={CW - 4} height={62} rx={8} fill="rgba(37,99,235,0.06)" stroke="#2563eb" strokeWidth={1} />
        {inner}
      </g>
    );
  }

  return (
    <svg className="ld-svg" viewBox={`0 0 ${W} ${H}`} width="100%" role="group" aria-label="래더 프로그램 모니터">
      <line x1={22} y1={2} x2={22} y2={H - 2} stroke="#1f2937" strokeWidth={4} />
      <line x1={railR} y1={2} x2={railR} y2={H - 2} stroke="#1f2937" strokeWidth={4} />
      {parts}
    </svg>
  );
}

function drawCoil(c: Coil, ri: number, coilX: number, wy: number, power: boolean, names: Record<string, string>, coilText?: (c: Coil) => string): ReactNode {
  const cx = coilX + 50;
  const letter = c.op === 'SET' ? 'S' : c.op === 'RST' ? 'R' : c.op === 'TON' ? 'T' : c.op === 'CTU' ? 'C' : c.op === 'INC' ? '+1' : '';
  const sub = coilText?.(c) ?? '';
  const name = names[c.addr] ?? '';
  return (
    <g key={`coil${ri}`}>
      <rect x={cx - 20} y={wy - 14} width={40} height={28} rx={14} fill={power ? '#bbf7d0' : '#ffffff'} stroke="none" />
      <path d={`M ${cx - 12} ${wy - 14} Q ${cx - 22} ${wy} ${cx - 12} ${wy + 14}`} fill="none" stroke="#1f2937" strokeWidth={power ? 3.5 : 2.5} />
      <path d={`M ${cx + 12} ${wy - 14} Q ${cx + 22} ${wy} ${cx + 12} ${wy + 14}`} fill="none" stroke="#1f2937" strokeWidth={power ? 3.5 : 2.5} />
      <text x={cx} y={wy + 4.5} className="ld-coil-l" textAnchor="middle">{letter || (power ? 'ON' : '')}</text>
      <text x={cx} y={wy - 18} className="ld-addr" textAnchor="middle">{c.op === 'OUT' ? c.addr : `${c.op} ${c.addr}`}</text>
      <text x={cx} y={wy + 26} className="ld-name" textAnchor="middle">{sub || name}{power && letter ? ' · ON' : ''}</text>
    </g>
  );
}
