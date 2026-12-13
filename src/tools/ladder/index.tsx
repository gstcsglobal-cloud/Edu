// 래더 시뮬레이터 — EL21–EL24 · DR08–DR09 의 회로를 눌러 보며 스캔으로 따라간다. 계산은 ladder.ts 한 곳.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import type { ToolMeta } from '../registry';
import {
  createState, doubleCoils, listContacts, patchContacts, powerCycle, presetOf, scan, terminal, timersAndCounters,
  type Addr, type Coil, type PlcState, type Program,
} from './ladder';
import { EXERCISES, type Exercise, type InputDev, type OutputDev } from './exercises';
import { LadderSvg } from './LadderSvg';
import './ladder.css';

export const meta: ToolMeta = { title: '래더 시뮬레이터', back: '#/s/elec', kicker: '전기·제어' };

const fmtS = (ms: number) => (ms / 1000).toFixed(1);

export default function LadderTool() {
  const [exId, setExId] = useState(EXERCISES[0].id);
  const ex = EXERCISES.find((e) => e.id === exId)!;
  return (
    <div className="ld" data-noswipe>
      <p className="muted small">레슨의 래더 회로를 직접 눌러 봐요. PLC 처럼 «입력 읽기 → 위에서 아래로 줄 실행 → 출력 쓰기»를 되풀이해요.</p>
      <div className="ld-picker" role="radiogroup" aria-label="연습 회로 고르기">
        {EXERCISES.map((e) => (
          <button key={e.id} type="button" role="radio" aria-checked={e.id === exId}
            className={`ld-pick${e.id === exId ? ' on' : ''}`} onClick={() => setExId(e.id)}>
            <span className="ld-pick-no">{e.no}</span> {e.title}
          </button>
        ))}
      </div>
      <ExerciseView key={ex.id} ex={ex} />
    </div>
  );
}

function ExerciseView({ ex }: { ex: Exercise }) {
  const [variant, setVariant] = useState('');
  const [flips, setFlips] = useState<Set<string>>(() => new Set());
  const [flipMode, setFlipMode] = useState(false);
  const [noInterlock, setNoInterlock] = useState(false);
  const [act, setAct] = useState<Record<Addr, boolean>>(() =>
    Object.fromEntries(ex.inputs.filter((d) => d.kind === 'switch').map((d) => [d.addr, d.initial === true])));
  const [held, setHeld] = useState<Record<Addr, boolean>>({});
  const [running, setRunning] = useState(!ex.stepFirst);
  const [dt, setDt] = useState(100);
  const [speed, setSpeed] = useState(1);
  const [plc, setPlc] = useState<PlcState>(() => createState());
  const [powered, setPowered] = useState(true);

  const base = variant ? ex.variants!.find((v) => v.id === variant)!.program : ex.program;
  const program: Program = useMemo(
    () => patchContacts(base, flips, new Set(noInterlock ? ex.interlockIds ?? [] : [])),
    [base, flips, noInterlock, ex.interlockIds],
  );

  const physical = (): Record<Addr, boolean> =>
    Object.fromEntries(ex.inputs.map((d) => [d.addr, terminal(d.wiring, act[d.addr] === true || held[d.addr] === true)]));

  // 실행 고리 — 최신 값은 ref 로 읽는다
  const live = useRef({ program, physical, dt, speed, powered });
  live.current = { program, physical, dt, speed, powered };
  const plcRef = useRef(plc);
  plcRef.current = plc;

  useEffect(() => {
    if (!running || !powered) return;
    let raf = 0;
    let last = performance.now();
    let budget = 0;
    const tick = (now: number) => {
      const L = live.current;
      budget += Math.min(250, now - last) * L.speed;
      last = now;
      let s = plcRef.current;
      let n = 0;
      while (budget >= L.dt && n < 3000) {
        s = scan(L.program, s, L.physical(), L.dt);
        budget -= L.dt;
        n++;
      }
      if (n) { plcRef.current = s; setPlc(s); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, powered]);

  const stepOnce = (k = 1) => {
    let s = plcRef.current;
    for (let i = 0; i < k; i++) s = scan(program, s, physical(), dt);
    plcRef.current = s;
    setPlc(s);
  };
  const restart = () => {
    const s = createState();
    plcRef.current = s; setPlc(s);
    setPowered(true);
  };
  const outage = () => {
    if (powered) {
      setPowered(false);
      const s = powerCycle(); // 꺼지는 순간 유지되지 않는 칸은 모두 사라진다
      plcRef.current = s; setPlc(s);
    } else setPowered(true);
  };

  const dbl = doubleCoils(program);
  const hazard = (ex.forbidden ?? []).filter(([p, q]) => plc.outputs[p] && plc.outputs[q]);
  const tc = timersAndCounters(program);
  const interlock = new Set(ex.interlockIds ?? []);
  const contactsAll = listContacts(program);
  const memAddrs = [...new Set(program.rungs.map((r) => r.coil.addr))].filter((x) => x[0] === 'M' || x[0] === 'Y');
  const v = variant ? ex.variants!.find((x) => x.id === variant) : undefined;

  const coilText = (c: Coil) => {
    if (c.op === 'TON') return `한시 ${fmtS(c.presetMs)} s`;
    if (c.op === 'CTU' || c.op === 'INC') return `설정 ${c.preset}`;
    return '';
  };

  return (
    <section className="ld-ex" aria-labelledby={`ld-t-${ex.id}`}>
      <h2 id={`ld-t-${ex.id}`} className="ld-title">{ex.no}. {ex.title}</h2>
      <p className="ld-goal">{ex.goal}</p>

      <fieldset className="ld-box">
        <legend>조작반 — 입력</legend>
        <div className="ld-inputs">
          {ex.inputs.map((d) => (
            <InputCtl key={d.addr} d={d} actuated={act[d.addr] === true} held={held[d.addr] === true}
              terminalOn={terminal(d.wiring, act[d.addr] === true || held[d.addr] === true)}
              onAct={(on) => setAct((p) => ({ ...p, [d.addr]: on }))}
              onHold={(on) => setHeld((p) => ({ ...p, [d.addr]: on }))} />
          ))}
        </div>
      </fieldset>

      <div className="ld-outputs" aria-label="출력" role="group">
        {ex.outputs.map((o) => <Lamp key={o.addr} o={o} on={plc.outputs[o.addr] === true} danger={hazard.some(([p, q]) => p === o.addr || q === o.addr)} />)}
      </div>

      {hazard.length > 0 && (
        <div className="warn ld-alert" role="alert">
          ⚠ {hazard.map(([p, q]) => `${ex.names[p] ?? p}·${ex.names[q] ?? q}`).join(', ')} 이(가) 함께 켜졌어요. 실물이라면 두 상이 바로 단락돼요(차단기 트립·접촉기 손상). 이게 인터록이 있는 이유예요.
        </div>
      )}

      <div className="ld-ctrl">
        <div className="ld-status" aria-live="polite">
          <span><b>스캔</b> {plc.scan.toLocaleString('ko-KR')}</span>
          <span><b>시간</b> {fmtS(plc.timeMs)} s</span>
          <span className={powered ? '' : 'ld-off'}>{!powered ? '■ 정전' : running ? '▶ 실행 중' : '⏸ 멈춤'}</span>
        </div>
        <div className="ld-btns">
          <button type="button" className="btn" onClick={() => setRunning((r) => !r)} disabled={!powered}>
            {running ? '⏸ 멈춤' : '▶ 실행'}
          </button>
          <button type="button" className="btn" onClick={() => stepOnce(1)} disabled={running || !powered}>한 스캔씩 ▶</button>
          <button type="button" className="btn" onClick={outage}>{powered ? '정전' : '복전'}</button>
          <button type="button" className="btn" onClick={restart}>처음부터</button>
        </div>
        <div className="ld-segs">
          <div className="ld-seg-l"><span className="small muted" aria-hidden="true">스캔 시간</span>
            <Seg label="스캔 시간" value={dt} onChange={setDt} options={[{ v: 100, label: '100 ms' }, { v: 10, label: '10 ms' }]} /></div>
          <div className="ld-seg-l"><span className="small muted" aria-hidden="true">속도</span>
            <Seg label="속도" value={speed} onChange={setSpeed} options={[{ v: 1, label: '×1' }, { v: 10, label: '×10' }]} /></div>
        </div>
        {!running && powered && (
          <p className="small muted ld-hint">한 스캔 = ① 입력 단자를 읽어 사진으로 → ② 0번 줄부터 끝 줄까지 → ③ 출력 단자에 한꺼번에. 스캔 사이에 눌렀다 뗀 버튼은 PLC 가 못 봐요 — «고정»을 걸고 스캔을 돌려요.</p>
        )}
        {!powered && <p className="small muted ld-hint">정전: 스캔이 멈추고 모든 출력이 꺼졌어요. «복전»을 누른 뒤 무엇이 저절로 켜지는지 보세요.</p>}
      </div>

      {ex.variants && (
        <div className="ld-variant">
          <Seg label="프로그램" value={variant} onChange={(x) => { setVariant(x); setFlips(new Set()); restart(); }}
            options={[{ v: '', label: '레슨 회로' }, ...ex.variants.map((x) => ({ v: x.id, label: x.label }))]} />
          {v && <p className="small ld-vnote">{v.note}</p>}
        </div>
      )}

      <div className="ld-diagram">
        <LadderSvg program={program} trace={plc.trace} names={ex.names} flipped={flips}
          onContact={flipMode ? (id) => setFlips((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; }) : undefined}
          canFlip={(id) => !interlock.has(id) && !contactsAll.find((c) => c.id === id)?.c.edge}
          coilText={coilText} />
        <ul className="ld-legend small">
          <li><span className="ld-sw ld-sw-on" aria-hidden="true" /> 굵은 초록 선 = 전기가 여기까지 옴(참)</li>
          <li><span className="ld-sw ld-sw-off" aria-hidden="true" /> 가는 회색 선 = 안 옴</li>
          <li><span className="ld-sw ld-sw-bar" aria-hidden="true" /> 접점 판 사이 막대 = 그 접점이 닫힘 · 사선 = b 접점 · ↑ = 상승 엣지</li>
          <li>코일 속이 채워지고 «ON» = 그 줄이 참 · S = SET · R = RESET · T = 타이머 · C = 카운터</li>
        </ul>
      </div>

      {tc.length > 0 && (
        <div className="ld-tc">
          {tc.map(({ addr, kind }) => {
            const preset = presetOf(program, addr) ?? 1;
            const val = kind === 'T' ? plc.timers[addr]?.acc ?? 0 : plc.counters[addr]?.acc ?? 0;
            const done = plc.bits[addr] === true;
            const label = kind === 'T' ? `${fmtS(val)} / ${fmtS(preset)} s` : `${val} / ${preset}`;
            return (
              <div key={addr} className="ld-tc-row">
                <span className="ld-tc-name">{addr} {ex.names[addr] ?? ''}</span>
                <div className="ld-bar" role="progressbar" aria-label={`${addr} ${ex.names[addr] ?? ''}`} aria-valuemin={0} aria-valuemax={preset} aria-valuenow={Math.min(val, preset)} aria-valuetext={label}>
                  <div className="ld-bar-fill" style={{ width: `${Math.min(100, (val / preset) * 100)}%` }} />
                </div>
                <span className="ld-tc-val">{label}{done ? ' · 접점 동작' : ''}</span>
              </div>
            );
          })}
        </div>
      )}

      {memAddrs.length > 0 && (
        <div className="ld-mem small" aria-label="메모리">
          <span className="muted">메모리</span>
          {memAddrs.map((m) => (
            <span key={m} className={`ld-mchip${plc.bits[m] ? ' on' : ''}`}>{m} {ex.names[m] ?? ''} {plc.bits[m] ? '1' : '0'}</span>
          ))}
          {memAddrs.some((m) => m[0] === 'Y') && <span className="muted">(Y = 출력 이미지, 램프 = 실제 단자)</span>}
        </div>
      )}

      {dbl.length > 0 && (
        <div className="warn small" role="status">⚠ 이중 코일: {dbl.join(', ')} 를 두 줄 이상에서 OUT 으로 써요. 스캔 끝엔 아래 줄 결과만 남아요.</div>
      )}

      <div className="ld-opts">
        {ex.interlockIds && (
          <label className="ld-check">
            <input type="checkbox" checked={noInterlock} onChange={(e) => setNoInterlock(e.target.checked)} />
            <span>인터록을 빼면? (화면 속 모의 실험)</span>
          </label>
        )}
        <label className="ld-check">
          <input type="checkbox" checked={flipMode} onChange={(e) => setFlipMode(e.target.checked)} />
          <span>접점 바꿔 보기 (a ↔ b) — 켜고 도면의 접점을 눌러요</span>
        </label>
        {flips.size > 0 && <button type="button" className="btn ld-small" onClick={() => setFlips(new Set())}>바꾼 접점 되돌리기 ({flips.size})</button>}
        {flipMode && interlock.size > 0 && <p className="small muted">인터록 접점은 바꾸기에서 뺐어요. 인터록은 «빼면?» 실험으로만 봐요.</p>}
      </div>

      <div className="ld-text">
        <h3>해 보기</h3>
        <ol>{ex.tasks.map((t) => <li key={t}>{t}</li>)}</ol>
        <h3>볼 것</h3>
        <ul>{ex.observe.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="small muted"><b>이 회로의 전제</b> · {ex.premise}</p>
        <p className="small muted">시간은 시뮬레이션 시간이에요(스캔 수 × 스캔 시간). 실제 PLC 스캔은 보통 수 ms~수십 ms(EL23).</p>
        <h3>관련 레슨</h3>
        <ul className="ld-lessons">
          {ex.lessons.map((l) => <li key={l.id}><a href={`#/lesson/${l.id}`}>{l.id} {l.title}</a></li>)}
        </ul>
      </div>
    </section>
  );
}

function InputCtl({ d, actuated, held, terminalOn, onAct, onHold }: {
  d: InputDev; actuated: boolean; held: boolean; terminalOn: boolean;
  onAct: (on: boolean) => void; onHold: (on: boolean) => void;
}) {
  const led = (
    <span className={`ld-led${terminalOn ? ' on' : ''}`}>
      <span className="ld-dot" aria-hidden="true">{terminalOn ? '●' : '○'}</span> {d.addr} 입력 {terminalOn ? '켜짐' : '꺼짐'}
    </span>
  );
  const wiringNote = d.wiring === 'NC' ? 'b 배선 — 평소 켜짐' : 'a 배선';
  if (d.kind === 'switch') {
    return (
      <div className="ld-in">
        <button type="button" className={`ld-sw-btn${actuated ? ' on' : ''}`} aria-pressed={actuated} onClick={() => onAct(!actuated)}>
          <span className="ld-in-name">{d.name}</span>
          <span className="ld-in-state">{actuated ? `▣ ${d.onText ?? '켬'}` : `□ ${d.offText ?? '끔'}`}</span>
        </button>
        <div className="ld-in-meta">{led}<span className="muted">{wiringNote}</span></div>
      </div>
    );
  }
  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    // 손가락이 단추 밖으로 미끄러져도 «뗌»을 받으려고 붙잡는다(안 되는 환경이면 그냥 넘어간다)
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 등 */ }
    onAct(true);
  };
  const upFn = () => onAct(false);
  const kd = (e: RKeyboardEvent) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); onAct(true); } };
  const ku = (e: RKeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onAct(false); } };
  const pressed = actuated || held;
  return (
    <div className="ld-in">
      <div className="ld-push-row">
        <button type="button" className={`ld-push${pressed ? ' on' : ''}${d.wiring === 'NC' ? ' ld-stop' : ''}`} aria-pressed={pressed}
          onPointerDown={down} onPointerUp={upFn} onPointerCancel={upFn} onLostPointerCapture={upFn}
          onKeyDown={kd} onKeyUp={ku} onContextMenu={(e) => e.preventDefault()}>
          <span className="ld-in-name">{d.name}</span>
          <span className="ld-in-state">{pressed ? '눌림' : '누르는 동안'}</span>
        </button>
        <button type="button" className={`ld-hold${held ? ' on' : ''}`} aria-pressed={held} onClick={() => onHold(!held)}
          aria-label={`${d.name} 누른 채로 고정`}>
          {held ? '고정 ✓' : '고정'}
        </button>
      </div>
      <div className="ld-in-meta">{led}<span className="muted">{wiringNote}</span></div>
    </div>
  );
}

function Lamp({ o, on, danger }: { o: OutputDev; on: boolean; danger: boolean }) {
  const word = o.kind === 'motor' ? (on ? '운전' : '정지') : o.kind === 'valve' ? (on ? '열림' : '닫힘') : on ? '켜짐' : '꺼짐';
  return (
    <div className={`ld-lamp ld-k-${o.kind}${on ? ' on' : ''}${danger ? ' danger' : ''}`}>
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <circle cx="15" cy="15" r="12" fill={on ? (o.kind === 'alarm' || danger ? '#dc2626' : '#22c55e') : '#e5e7eb'} stroke="#1f2937" strokeWidth="2" />
        {on && <path d="M9 15 l4 4 l8 -9" fill="none" stroke="#fff" strokeWidth="3" />}
      </svg>
      <span className="ld-lamp-t"><b>{o.name}</b><span className="small">{o.addr} · {word}{danger ? ' ⚠' : ''}</span></span>
    </div>
  );
}

function Seg<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { v: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v}
          className={`seg-btn${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}
