// 탭 — 회로 해석 + 가상 멀티미터 + 고장 찾기 (EL03·EL05·EL30). 계산은 circuit.ts 한 곳.
import { useMemo, useState } from 'react';
import {
  emptyState, energize, isOn, readAmp, readOhm, readVolt, withFault,
  type Circuit, type El, type FaultCase, type MeterMode, type Reading, type Solution, type State,
} from './circuit';
import { CIRCUITS, pt100 } from './circuits';
import { f } from './fmt';
import { Chips, Fig, Safety, Seg, Slider } from './ui';

type Probe = 'red' | 'black';
interface Game { fault: FaultCase; count: number; answer: string | null }

export default function TabMeter() {
  const [cid, setCid] = useState('control');
  const c = CIRCUITS.find((x) => x.id === cid)!;
  const [mode, setMode] = useState<MeterMode>('V');
  const [red, setRed] = useState(c.red);
  const [black, setBlack] = useState(c.black);
  const [active, setActive] = useState<Probe>('red');
  const [clampEl, setClampEl] = useState<string>('F1');
  const [closed, setClosed] = useState<Record<string, boolean>>(() => emptyState(c).closed);
  const [tempC, setTempC] = useState(100);
  const [shown, setShown] = useState<string>('none');
  const [game, setGame] = useState<Game | null>(null);
  const [log, setLog] = useState<string[]>([]);

  const load = (id: string) => {
    const n = CIRCUITS.find((x) => x.id === id)!;
    setCid(id); setRed(n.red); setBlack(n.black); setActive('red');
    setClosed(emptyState(n).closed); setShown('none'); setGame(null); setLog([]);
    setMode(n.ohmOnly ? 'R' : 'V');
    setClampEl(n.els.find((e) => e.kind !== 'src' && e.kind !== 'wire')?.id ?? n.els[1].id);
  };

  const fault: FaultCase | null = game ? game.fault : c.faults.find((x) => x.id === shown) ?? null;
  const st0: State = useMemo(() => {
    const s = withFault(c, { ...emptyState(c), closed }, fault);
    return cid === 'bridge' ? { ...s, values: { Rx: pt100(tempC) } } : s;
  }, [c, cid, closed, fault, tempC]);
  const { sol, blown } = useMemo(() => energize(c, st0), [c, st0]);
  const st: State = { ...st0, blown };
  const powered = mode !== 'R';

  const measure = (m: MeterMode, r: string, b: string, el: string): Reading =>
    m === 'V' ? readVolt(c, st, r, b) : m === 'R' ? readOhm(c, st, r, b) : readAmp(sol, el);
  const reading = measure(mode, red, black, clampEl);

  const nodeName = (id: string) => c.nodes.find((n) => n.id === id)?.label ?? id;
  const elName = (id: string) => c.els.find((e) => e.id === id)?.label ?? id;
  const note = (m: MeterMode, r: string, b: string, el: string) => {
    const rd = measure(m, r, b, el);
    const where = m === 'A' ? `클램프 ${elName(el)}` : `${m === 'V' ? 'V' : 'Ω'} ${nodeName(r)}(빨강) – ${nodeName(b)}(검정)`;
    setLog((p) => [`${where}: ${rd.text}${rd.beep && m === 'R' ? ' 삐' : ''}`, ...p].slice(0, 8));
    if (game && !game.answer) setGame({ ...game, count: game.count + 1 });
  };
  const tapNode = (id: string) => {
    if (mode === 'A') return;
    const r = active === 'red' ? id : red, b = active === 'black' ? id : black;
    setRed(r); setBlack(b); note(mode, r, b, clampEl);
  };
  const tapEl = (id: string) => {
    if (mode !== 'A') return;
    setClampEl(id); note('A', red, black, id);
  };

  const startGame = () => {
    const pool = c.faults;
    const fc = pool[Math.floor(Math.random() * pool.length)];
    setShown('none'); setGame({ fault: fc, count: 0, answer: null }); setLog([]);
    setClosed(emptyState(c).closed); setMode(c.ohmOnly ? 'R' : 'V'); setRed(c.red); setBlack(c.black); setActive('red');
  };

  const sw = c.els.find((e) => e.kind === 'sw');
  const loads = c.els.filter((e) => e.rated);
  const symptom = loads.map((e) => `${e.label} ${isOn(c, sol, e.id) ? (e.kind === 'coil' ? '붙음' : '켜짐') : (e.kind === 'coil' ? '안 붙음' : '꺼짐')}`).join(' · ');

  return (
    <section className="cl-sec" aria-labelledby="cl-meter-h">
      <h2 id="cl-meter-h" className="cl-h">회로를 짚어 보는 멀티미터</h2>
      <p className="muted small cl-p">회로 그림의 점을 눌러 리드를 대요. 전압은 «두 점의 차이», 저항은 «전원을 끄고» 재요.</p>
      <Chips label="회로 고르기" items={CIRCUITS.map((x) => ({ label: x.name, sub: x.sub, pressed: x.id === cid, on: () => load(x.id) }))} />

      <fieldset className="conv-box">
        <legend>계기</legend>
        <Seg label="측정 기능" value={mode} onChange={(m) => { setMode(m); }} options={[
          { v: 'V', label: '전압 V', disabled: c.ohmOnly },
          { v: 'R', label: '저항 Ω (전원 끔)' },
          { v: 'A', label: '클램프 A', disabled: c.ohmOnly },
        ]} />
        {mode !== 'A' ? (
          <Seg label="다음에 누른 점으로 옮길 리드" value={active} onChange={setActive} options={[
            { v: 'red', label: `빨강(+) 옮기기 · 지금 ${nodeName(red)}` },
            { v: 'black', label: `검정(COM) 옮기기 · 지금 ${nodeName(black)}` },
          ]} />
        ) : <p className="small muted cl-p">그림의 부품(또는 아래 단추)을 누르면 그 선을 집어 전류를 재요.</p>}
      </fieldset>

      <div className={`cl-meter${reading.ol ? ' ol' : ''}`} aria-live="polite">
        <span className="cl-meter-mode">{mode === 'V' ? 'DC V · 전원 켬' : mode === 'R' ? 'Ω · 전원 끔' : 'A · 클램프'}</span>
        <span className="cl-meter-num" data-testid="cl-reading">{reading.text}</span>
        <span className="cl-meter-sub">
          {mode === 'A' ? `집은 곳: ${elName(clampEl)}` : `빨강 ${nodeName(red)} · 검정 ${nodeName(black)}`}
          {mode === 'R' && reading.beep ? ' · 삐— (이어짐)' : ''}{reading.ol ? ' · 끊김(범위 밖)' : ''}
        </span>
      </div>

      <Fig caption={powered ? `전원 켬 — ${symptom || '두 점 사이 전압을 재 보세요'}${blown.length && !game ? ` · ${blown.join('·')} 끊어짐` : ''}` : '전원 끔(차단기 내림) — 계기가 작은 전류를 흘려 저항을 재요'}>
        <CircuitSvg c={c} st={game ? { ...st, faults: {}, blown: [] } : st} sol={sol} powered={powered} red={red} black={black} mode={mode} clampEl={clampEl}
          revealFault={game ? null : fault} onNode={tapNode} onEl={tapEl} />
      </Fig>

      {mode !== 'A' ? (
        <div className="cl-nodes" role="group" aria-label="리드를 댈 점">
          {c.nodes.filter((n) => n.label).map((n) => (
            <button key={n.id} type="button" className={`cl-node${n.id === red ? ' red' : ''}${n.id === black ? ' black' : ''}`} onClick={() => tapNode(n.id)}>
              {n.label}{n.id === red ? ' +' : ''}{n.id === black ? ' COM' : ''}
            </button>
          ))}
        </div>
      ) : (
        <div className="cl-nodes" role="group" aria-label="집을 부품">
          {c.els.filter((e) => e.kind !== 'wire').map((e) => (
            <button key={e.id} type="button" className={`cl-node${e.id === clampEl ? ' red' : ''}`} onClick={() => tapEl(e.id)}>{e.label ?? e.id}</button>
          ))}
        </div>
      )}

      {sw && (
        <button type="button" className={`btn btn-wide${closed[sw.id] ? ' btn-primary' : ''}`} aria-pressed={!!closed[sw.id]}
          onClick={() => setClosed((p) => ({ ...p, [sw.id]: !p[sw.id] }))}>
          {closed[sw.id] ? `${sw.label} 누르고 있음 — 눌러서 떼기` : `${sw.label} 뗌 — 눌러서 누르기`}
        </button>
      )}
      {cid === 'bridge' && (
        <Slider label="Pt100 온도" unit="°C" value={tempC} min={0} max={150} step={1} onChange={setTempC}
          hint={`Rx = 100 × (1 + 0.00385 × ${tempC}) = ${f(pt100(tempC), 2)} Ω · 평형 조건 Rx = R2 × R3 ÷ R1 = 138.5 Ω(100 °C)`} />
      )}
      <p className="small cl-p">{c.note}</p>

      <fieldset className="conv-box">
        <legend>고장</legend>
        {!game ? (
          <>
            <label className="conv-field" htmlFor="cl-fault">
              <span className="calc-label">고장 하나 넣어 보기(보이게)</span>
              <select id="cl-fault" className="conv-select" value={shown} onChange={(e) => setShown(e.target.value)}>
                <option value="none">고장 없음(정상)</option>
                {c.faults.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
              </select>
            </label>
            {fault && <p className="small cl-p"><b>{fault.label}.</b> {fault.why}</p>}
            <button type="button" className="btn btn-wide btn-primary" onClick={startGame}>고장 찾기 놀이 — 숨은 고장 하나</button>
          </>
        ) : (
          <GamePanel game={game} c={c} symptom={symptom} onAnswer={(id) => setGame({ ...game, answer: id })} onAgain={startGame} onQuit={() => setGame(null)} />
        )}
      </fieldset>

      {log.length > 0 && (
        <div className="cl-log">
          <p className="small muted cl-p">잰 값(최근 8개)</p>
          <ol className="small">{log.map((l, i) => <li key={i}>{l}</li>)}</ol>
        </div>
      )}

      <Safety>화면 속 연습이에요. 실제 회로는 먼저 전원을 끄고 잠근 뒤(LOTO) 검전으로 전압이 없음을 확인하고 Ω·통전으로 재요. 살아 있는 회로의 전압 측정은 자격·측정 범주(CAT)에 맞는 계기·보호구를 갖추고 사이트 절차가 허락할 때만 해요 — 사이트 절차가 우선이에요(EL29·SF04).</Safety>
    </section>
  );
}

function GamePanel({ game, c, symptom, onAnswer, onAgain, onQuit }: { game: Game; c: Circuit; symptom: string; onAnswer: (id: string) => void; onAgain: () => void; onQuit: () => void }) {
  const right = game.answer === game.fault.id;
  const chain = c.id === 'chain';
  return (
    <div className="cl-game">
      <p className="small cl-p"><b>숨은 고장이 하나 있어요.</b> {c.els.some((e) => e.kind === 'sw') ? 'S1 을 누른 상태에서 ' : ''}증상을 보고, 재서 찾아보세요. 잰 횟수 <b data-testid="cl-count">{game.count}</b>번.</p>
      {symptom && <p className="small cl-p">증상(전원 켬): <b>{symptom}</b></p>}
      {!game.answer ? (
        <div className="cl-answers" role="group" aria-label="고장 위치 고르기">
          {c.faults.map((x) => <button key={x.id} type="button" className="btn" onClick={() => onAnswer(x.id)}>{x.label}</button>)}
        </div>
      ) : (
        <div className={`cl-verdict ${right ? 'ok' : 'bad'}`} role="status">
          <p className="cl-p"><b>{right ? '맞아요!' : `아니에요 — 정답은 «${game.fault.label}».`}</b> {game.count}번 재서 {right ? '찾았어요' : '골랐어요'}.</p>
          <p className="small cl-p">{game.fault.why}</p>
          {chain && <p className="small cl-p">반분법 기준: 접점 8개 → 최대 3번(8 → 4 → 2 → 1). 끝에서 하나씩 재면 최대 8번이에요.</p>}
        </div>
      )}
      <div className="cl-row2">
        <button type="button" className="btn" onClick={onAgain}>새 고장</button>
        <button type="button" className="btn" onClick={onQuit}>놀이 끝내기</button>
      </div>
    </div>
  );
}

/* ───────── 회로 그림 ───────── */

function CircuitSvg({ c, st, sol, powered, red, black, mode, clampEl, revealFault, onNode, onEl }: {
  c: Circuit; st: State; sol: Solution; powered: boolean; red: string; black: string; mode: MeterMode; clampEl: string;
  revealFault: FaultCase | null; onNode: (id: string) => void; onEl: (id: string) => void;
}) {
  const pos = (id: string) => c.nodes.find((n) => n.id === id)!;
  return (
    <svg viewBox="0 0 360 225" className="cl-svg" role="img" aria-label={`${c.name} 회로 그림`}>
      {c.els.map((e) => {
        const a = pos(e.a), b = pos(e.b);
        return (
          <g key={e.id}>
            <ElShape el={e} ax={a.x} ay={a.y} bx={b.x} by={b.y} st={st} on={powered && isOn(c, sol, e.id)} powered={powered}
              mark={revealFault?.el === e.id && !(revealFault.kind === 'open' && e.kind === 'fuse') ? revealFault.kind : st.blown.includes(e.id) ? 'blown' : undefined} />
            {mode === 'A' && e.kind !== 'wire' && (
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={e.id === clampEl ? 'rgba(37,99,235,0.25)' : 'transparent'} strokeWidth={22}
                strokeLinecap="round" style={{ cursor: 'pointer' }} onClick={() => onEl(e.id)} aria-hidden="true" />
            )}
          </g>
        );
      })}
      {c.nodes.map((n) => (
        <g key={n.id}>
          <circle cx={n.x} cy={n.y} r={n.label ? 4.5 : 2.5} fill="#1f2937" />
          {n.label && <text x={n.x + (n.x > 300 ? -9 : 7)} y={n.y - 7} fontSize={11} fontWeight={700} fill="#1f2937" textAnchor={n.x > 300 ? 'end' : 'start'}>{n.label}</text>}
          {n.label && mode !== 'A' && (
            <circle cx={n.x} cy={n.y} r={15} fill="transparent" style={{ cursor: 'pointer' }} onClick={() => onNode(n.id)} aria-hidden="true" />
          )}
        </g>
      ))}
      {mode !== 'A' && <ProbeTag x={pos(red).x} y={pos(red).y} kind="red" />}
      {mode !== 'A' && <ProbeTag x={pos(black).x} y={pos(black).y} kind="black" />}
    </svg>
  );
}

function ProbeTag({ x, y, kind }: { x: number; y: number; kind: Probe }) {
  const col = kind === 'red' ? '#dc2626' : '#111827';
  const dy = kind === 'red' ? 15 : 15;
  const dx = kind === 'red' ? -12 : 12;
  const tx = Math.max(14, Math.min(346, x + dx));
  const ty = Math.min(218, y + dy);
  return (
    <g pointerEvents="none">
      <circle cx={x} cy={y} r={9} fill="none" stroke={col} strokeWidth={2.5} />
      <rect x={tx - 13} y={ty - 1} width={26} height={13} rx={3} fill={col} />
      <text x={tx} y={ty + 9} fontSize={9} fontWeight={800} fill="#fff" textAnchor="middle">{kind === 'red' ? '+' : 'COM'}</text>
    </g>
  );
}

function ElShape({ el, ax, ay, bx, by, st, on, powered, mark }: {
  el: El; ax: number; ay: number; bx: number; by: number; st: State; on: boolean; powered: boolean; mark?: 'open' | 'short' | 'blown';
}) {
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  const ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  const len = Math.hypot(bx - ax, by - ay);
  const vertical = Math.abs(by - ay) > Math.abs(bx - ax);
  const half = el.kind === 'wire' ? 0 : el.kind === 'src' ? 6 : 16;
  const ink = '#374151';
  const lead = (
    <g transform={`translate(${mx} ${my}) rotate(${ang})`}>
      <line x1={-len / 2} y1={0} x2={-half} y2={0} stroke={ink} strokeWidth={2} />
      <line x1={half} y1={0} x2={len / 2} y2={0} stroke={ink} strokeWidth={2} />
      {el.kind === 'wire' && <line x1={-len / 2} y1={0} x2={len / 2} y2={0} stroke={ink} strokeWidth={2} />}
      {el.kind === 'r' && <rect x={-15} y={-6} width={30} height={12} fill="#fff" stroke={ink} strokeWidth={2} />}
      {el.kind === 'fuse' && (<><rect x={-14} y={-5} width={28} height={10} fill="#fff" stroke={ink} strokeWidth={2} />
        {!st.blown.includes(el.id) && <line x1={-14} y1={0} x2={14} y2={0} stroke={ink} strokeWidth={1.5} />}</>)}
      {el.kind === 'coil' && <rect x={-14} y={-8} width={28} height={16} fill={on ? '#dbeafe' : '#fff'} stroke={ink} strokeWidth={2} />}
      {el.kind === 'lamp' && (<><circle r={11} fill={on ? '#fde047' : '#fff'} stroke={ink} strokeWidth={2} />
        <line x1={-7.5} y1={-7.5} x2={7.5} y2={7.5} stroke={ink} strokeWidth={1.5} /><line x1={-7.5} y1={7.5} x2={7.5} y2={-7.5} stroke={ink} strokeWidth={1.5} /></>)}
      {(el.kind === 'sw' || el.kind === 'contact') && (() => {
        const shut = el.kind === 'sw' ? st.closed[el.id] && st.faults[el.id] !== 'open' : st.faults[el.id] !== 'open';
        return (<><line x1={-16} y1={0} x2={-10} y2={0} stroke={ink} strokeWidth={2} /><line x1={10} y1={0} x2={16} y2={0} stroke={ink} strokeWidth={2} />
          <line x1={-10} y1={0} x2={shut ? 10 : 8} y2={shut ? 0 : -10} stroke={ink} strokeWidth={2.2} strokeLinecap="round" /></>);
      })()}
      {el.kind === 'src' && (<><line x1={-6} y1={-12} x2={-6} y2={12} stroke={ink} strokeWidth={2.5} /><line x1={6} y1={-6} x2={6} y2={6} stroke={ink} strokeWidth={4} /></>)}
    </g>
  );
  // 이름표: 가로 요소는 위, 세로 요소는 옆(오른쪽 끝이면 왼쪽)
  const right = el.side ? el.side === 'right' : mx < 250;
  const lx = vertical ? mx + (right ? 16 : -16) : mx;
  const ly = vertical ? my + 4 : my - 13;
  const anchor = vertical ? (right ? 'start' : 'end') : 'middle';
  const state = el.kind === 'lamp' ? (on ? '켜짐' : '꺼짐') : el.kind === 'coil' ? (on ? '붙음' : '') : el.kind === 'src' && !powered ? '꺼짐' : '';
  return (
    <g>
      {lead}
      {el.label && el.kind !== 'wire' && (
        <text x={lx} y={ly} fontSize={10} fill="#374151" textAnchor={anchor} fontWeight={600}>
          {el.label}{state && <tspan fontWeight={800}> {state}</tspan>}
        </text>
      )}
      {mark && (
        <g>
          <text x={vertical ? mx + (right ? 16 : -16) : mx} y={vertical ? my + 17 : my + 22} fontSize={10} fontWeight={800} fill="#dc2626" textAnchor={anchor}>
            {mark === 'open' ? '✕ 끊김' : mark === 'short' ? '단락' : '끊어짐'}
          </text>
        </g>
      )}
    </g>
  );
}
