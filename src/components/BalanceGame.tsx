// 반응식 맞추기 — 분자 타일을 반응물/생성물 칸으로 끌어 놓으면 그 분자가 하나 더(계수 +1).
// 계수 칩의 − 로 하나 빼고, + 로 하나 더(끌기가 어려운 경우의 대체 수단). 타일을 그냥 눌러도 하나 더 들어간다.
import { useRef, useState } from 'react';
import type { PointerEvent as RPointerEvent } from 'react';
import { coefGcd, elementsOf, isBalanced, sideTotals, type Term } from '../lib/balance';
import { Molecule } from './Molecule';
import { Formula } from './Formula';

type Side = 'L' | 'R';
interface Species { formula: string; side: Side }
interface Puzzle { title: string; note?: string; species: Species[]; answer: number[] }

export const PUZZLES: Puzzle[] = [
  { title: '탄소가 완전히 타요', species: [{ formula: 'C', side: 'L' }, { formula: 'O2', side: 'L' }, { formula: 'CO2', side: 'R' }], answer: [1, 1, 1] },
  { title: '탄소가 덜 타요', note: '산소가 모자라면 CO 가 생겨요.', species: [{ formula: 'C', side: 'L' }, { formula: 'O2', side: 'L' }, { formula: 'CO', side: 'R' }], answer: [2, 1, 2] },
  { title: 'CO 가 마저 타요', species: [{ formula: 'CO', side: 'L' }, { formula: 'O2', side: 'L' }, { formula: 'CO2', side: 'R' }], answer: [2, 1, 2] },
  { title: '수소가 타요', species: [{ formula: 'H2', side: 'L' }, { formula: 'O2', side: 'L' }, { formula: 'H2O', side: 'R' }], answer: [2, 1, 2] },
  { title: '메테인(LNG)이 완전히 타요', species: [{ formula: 'CH4', side: 'L' }, { formula: 'O2', side: 'L' }, { formula: 'CO2', side: 'R' }, { formula: 'H2O', side: 'R' }], answer: [1, 2, 1, 2] },
  { title: '메테인이 불완전 연소해요', note: '산소가 모자라 CO2 대신 CO 가 나와요.', species: [{ formula: 'CH4', side: 'L' }, { formula: 'O2', side: 'L' }, { formula: 'CO', side: 'R' }, { formula: 'H2O', side: 'R' }], answer: [2, 3, 2, 4] },
];

const MAX_COEF = 12;
const SIDE_NAME: Record<Side, string> = { L: '반응물', R: '생성물' };

interface Drag { idx: number; x: number; y: number; over: Side | null; moved: boolean; sx: number; sy: number }

export function BalanceGame({ compact = false }: { compact?: boolean }) {
  const [pi, setPi] = useState(0);
  const puzzle = PUZZLES[pi];
  const [coefs, setCoefs] = useState<number[]>(() => puzzle.species.map(() => 0));
  const [msg, setMsg] = useState<string>('');
  const [drag, setDrag] = useState<Drag | null>(null);
  const suppressClick = useRef(false);

  // 문제를 바꿀 때 계수도 같은 렌더에서 비운다(이전 문제 계수로 한 번 «맞았다»가 깜빡이지 않게).
  const go = (i: number) => { setPi(i); setCoefs(PUZZLES[i].species.map(() => 0)); setMsg(''); setDrag(null); };

  const terms = (side: Side): Term[] =>
    puzzle.species.map((s, i) => ({ formula: s.formula, coef: coefs[i] ?? 0, side: s.side })).filter((t) => t.side === side);
  const left = terms('L');
  const right = terms('R');
  const balanced = isBalanced(left, right);
  const L = sideTotals(left), R = sideTotals(right);
  const els = elementsOf(left, right);
  const g = coefGcd([...left, ...right]);

  const change = (idx: number, d: number) => {
    setCoefs((c) => c.map((v, i) => (i === idx ? Math.max(0, Math.min(MAX_COEF, v + d)) : v)));
    setMsg('');
  };

  const sideAt = (x: number, y: number): Side | null => {
    const el = document.elementFromPoint(x, y);
    const zone = el instanceof Element ? el.closest('[data-drop]') : null;
    const v = zone?.getAttribute('data-drop');
    return v === 'L' || v === 'R' ? v : null;
  };

  const onDown = (idx: number) => (e: RPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ idx, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, over: null, moved: false });
  };
  const onMove = (e: RPointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const moved = drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8;
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved, over: moved ? sideAt(e.clientX, e.clientY) : null });
  };
  const onUp = (e: RPointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (!d.moved) return; // 그냥 누름 → onClick 이 처리
    suppressClick.current = true;
    const target = sideAt(e.clientX, e.clientY);
    const sp = puzzle.species[d.idx];
    if (target === null) return;
    if (target !== sp.side) {
      setMsg(`${sp.formula} 는 ${SIDE_NAME[sp.side]} 쪽 분자예요. ${SIDE_NAME[sp.side]} 칸에 놓아 보세요.`);
      return;
    }
    change(d.idx, +1);
  };
  const onClickTile = (idx: number) => {
    if (suppressClick.current) { suppressClick.current = false; return; }
    change(idx, +1);
  };

  const renderZone = (side: Side) => {
    const items = puzzle.species.map((s, i) => ({ s, i })).filter(({ s, i }) => s.side === side && (coefs[i] ?? 0) > 0);
    return (
      <div className={`zone${drag?.over === side ? ' zone-over' : ''}${drag && drag.moved && puzzle.species[drag.idx].side === side ? ' zone-hint' : ''}`}
        data-drop={side} aria-label={`${SIDE_NAME[side]} 칸`}>
        <div className="zone-title">{SIDE_NAME[side]}</div>
        {items.length === 0 && <div className="zone-empty">여기로 끌어 놓기</div>}
        <div className="chips">
          {items.map(({ s, i }, k) => (
            <span key={s.formula} className="chip-wrap">
              {k > 0 && <span className="plus">+</span>}
              <span className="coef-chip">
                <button type="button" className="mini" aria-label={`${s.formula} 하나 빼기`} onClick={() => change(i, -1)}>−</button>
                <span className="coef-text"><b>{coefs[i]}</b> <Formula text={s.formula} /></span>
                <button type="button" className="mini" aria-label={`${s.formula} 하나 더`} onClick={() => change(i, +1)}>+</button>
              </span>
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className={`game${compact ? ' game-compact' : ''}`} data-noswipe="">
      <div className="game-head">
        <div className="puzzle-nav" role="tablist" aria-label="문제 고르기">
          {PUZZLES.map((p, i) => (
            <button key={i} type="button" role="tab" aria-selected={i === pi} className={`pnum${i === pi ? ' on' : ''}`}
              onClick={() => go(i)} aria-label={`${i + 1}번 ${p.title}`}>{i + 1}</button>
          ))}
        </div>
        <h3 className="game-title">{pi + 1}. {puzzle.title}</h3>
        {puzzle.note && <p className="muted small">{puzzle.note}</p>}
        <p className="eq-target">
          <Formula text={`${puzzle.species.filter((s) => s.side === 'L').map((s) => s.formula).join(' + ')} → ${puzzle.species.filter((s) => s.side === 'R').map((s) => s.formula).join(' + ')}`} />
          {' '}<span className="muted small">의 계수를 맞춰요</span>
        </p>
      </div>

      <div className="zones">
        {renderZone('L')}
        <div className="arrow" aria-hidden="true">→</div>
        {renderZone('R')}
      </div>

      <div className="tray" aria-label="분자 타일 — 끌어서 칸에 놓거나 눌러서 하나 더">
        {puzzle.species.map((s, i) => (
          <button key={s.formula} type="button" className={`tile tile-${s.side}${drag?.idx === i && drag.moved ? ' tile-dragging' : ''}`}
            onPointerDown={onDown(i)} onPointerMove={onMove} onPointerUp={onUp}
            onPointerCancel={() => setDrag(null)} onClick={() => onClickTile(i)}
            aria-label={`${s.formula} 하나 더 (${SIDE_NAME[s.side]})`}>
            <Molecule formula={s.formula} size={44} />
            <span className="tile-label"><Formula text={s.formula} /></span>
            <span className="tile-side">{SIDE_NAME[s.side]}</span>
          </button>
        ))}
      </div>

      <table className="atom-table">
        <thead><tr><th>원자</th><th>반응물</th><th>생성물</th></tr></thead>
        <tbody>
          {els.map((el) => {
            const ok = (L[el] ?? 0) === (R[el] ?? 0) && (L[el] ?? 0) > 0;
            return (
              <tr key={el} className={ok ? 'ok' : 'bad'}>
                <th>{el}</th><td>{L[el] ?? 0}</td><td>{R[el] ?? 0}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="game-msg" aria-live="polite">
        {msg && !balanced && <div className="warn"><Formula text={msg} /></div>}
        {balanced ? (
          <div className="win">
            <strong>균형이 맞았어요.</strong> 원소마다 양쪽 원자 수가 같습니다.
            {g > 1 && <div className="small">모든 계수를 {g}로 나누면 더 간단한 식이 돼요.</div>}
            {pi < PUZZLES.length - 1
              ? <button type="button" className="btn btn-primary btn-wide" onClick={() => go(pi + 1)}>다음 문제</button>
              : <div className="small">마지막 문제까지 모두 맞혔어요.</div>}
          </div>
        ) : !msg && (
          <div className="muted small">빨간 줄이 없어질 때까지 분자를 더하거나 빼 보세요.</div>
        )}
      </div>

      {drag && drag.moved && (
        <div className="ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <Molecule formula={puzzle.species[drag.idx].formula} size={52} />
        </div>
      )}
    </div>
  );
}
