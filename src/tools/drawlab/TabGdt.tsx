// 기하 공차 틀 해석 카드(DR05) — 틀을 만들거나 카드를 넘기면 왼쪽부터 읽은 문장이 나온다. 보너스 공차·위치도 환산 계산.
import { useState } from 'react';
import { CARDS, CHARS, GROUP_NAME, charInfo, mmcBonus, readFrame, squareToDia, type Char, type Frame } from './gdt';
import { Seg, Steps } from './ui';

/** 기호 그림 — 20 × 20 칸 */
export function GdtGlyph({ c, size = 20 }: { c: Char; size?: number }) {
  const st = { fill: 'none', stroke: '#111827', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const g = (() => {
    switch (c) {
      case 'straightness': return <line x1="3" y1="10" x2="17" y2="10" {...st} />;
      case 'flatness': return <polygon points="6,6 18,6 14,14 2,14" {...st} />;
      case 'circularity': return <circle cx="10" cy="10" r="6.5" {...st} />;
      case 'cylindricity': return <><circle cx="10" cy="10" r="5" {...st} /><line x1="5" y1="17" x2="9" y2="3" {...st} /><line x1="11" y1="17" x2="15" y2="3" {...st} /></>;
      case 'parallelism': return <><line x1="4" y1="16" x2="10" y2="4" {...st} /><line x1="10" y1="16" x2="16" y2="4" {...st} /></>;
      case 'perpendicularity': return <><line x1="3" y1="16" x2="17" y2="16" {...st} /><line x1="10" y1="16" x2="10" y2="3" {...st} /></>;
      case 'angularity': return <><line x1="3" y1="16" x2="17" y2="16" {...st} /><line x1="3" y1="16" x2="16" y2="6" {...st} /></>;
      case 'position': return <><circle cx="10" cy="10" r="5.5" {...st} /><line x1="10" y1="2" x2="10" y2="18" {...st} /><line x1="2" y1="10" x2="18" y2="10" {...st} /></>;
      case 'concentricity': return <><circle cx="10" cy="10" r="7" {...st} /><circle cx="10" cy="10" r="3.5" {...st} /></>;
      case 'symmetry': return <><line x1="3" y1="10" x2="17" y2="10" {...st} /><line x1="6" y1="6" x2="14" y2="6" {...st} /><line x1="6" y1="14" x2="14" y2="14" {...st} /></>;
      case 'circularRunout': return <><line x1="5" y1="16" x2="14" y2="5" {...st} /><path d="M14,5 L9.5,6.5 L12.8,9.3 z" fill="#111827" /></>;
      case 'totalRunout': return <><line x1="3" y1="16" x2="17" y2="16" {...st} /><line x1="4" y1="16" x2="11" y2="5" {...st} /><line x1="9" y1="16" x2="16" y2="5" {...st} /><path d="M11,5 L7,6.8 L10.2,9 z" fill="#111827" /><path d="M16,5 L12,6.8 L15.2,9 z" fill="#111827" /></>;
      case 'lineProfile': return <path d="M3,15 A7,7 0 0 1 17,15" {...st} />;
      case 'surfaceProfile': return <path d="M3,15 A7,7 0 0 1 17,15 Z" {...st} />;
    }
  })();
  return <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden="true">{g}</svg>;
}

/** 공차 기입 틀 그림 */
function FrameSvg({ fr }: { fr: Frame }) {
  const val = `${fr.dia ? 'φ' : ''}${Number(fr.tol.toFixed(4))}`;
  const ds = fr.datums.filter(Boolean);
  const w0 = 34, w1 = 18 + val.length * 9 + (fr.mmc ? 18 : 0), wd = 28;
  const W = w0 + w1 + ds.length * wd + 2, H = 34;
  const x0 = 1, x = x0 + w0;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W * 1.4} height={H * 1.4} className="dl-frame" role="img"
      aria-label={`공차 기입 틀: ${charInfo(fr.char).name} | ${val}${fr.mmc ? ' M' : ''}${ds.length ? ' | ' + ds.join(' | ') : ''}`}>
      <rect x={x0} y="1" width={W - 2} height={H - 2} fill="#fff" stroke="#111827" strokeWidth="1.4" />
      <g transform={`translate(${x0 + 7},7)`}><GdtGlyph c={fr.char} /></g>
      <line x1={x} y1="1" x2={x} y2={H - 1} stroke="#111827" strokeWidth="1.4" />
      <text x={x + 8} y="23" fontSize="15" fontWeight="700" fill="#111827">{val}</text>
      {fr.mmc && <g><circle cx={x + w1 - 13} cy="17" r="7.5" fill="none" stroke="#111827" strokeWidth="1.2" /><text x={x + w1 - 13} y="21.5" fontSize="11" fontWeight="700" textAnchor="middle" fill="#111827">M</text></g>}
      {ds.map((d, i) => {
        const xx = x + w1 + i * wd;
        return (
          <g key={i}>
            <line x1={xx} y1="1" x2={xx} y2={H - 1} stroke="#111827" strokeWidth="1.4" />
            <text x={xx + wd / 2} y="23" fontSize="15" fontWeight="700" textAnchor="middle" fill="#111827">{d}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function TabGdt() {
  const [mode, setMode] = useState<'cards' | 'build' | 'calc'>('cards');
  return (
    <section className="dl-sec" aria-labelledby="dl-gdt-h">
      <h2 id="dl-gdt-h" className="dl-h">공차 기입 틀 = [ 기호 | 공차값 | 데이텀 ]</h2>
      <Seg label="방식" value={mode} onChange={setMode} options={[
        { v: 'cards', label: '해석 카드' }, { v: 'build', label: '틀 만들기' }, { v: 'calc', label: '보너스·위치도' },
      ]} />
      {mode === 'cards' && <Cards />}
      {mode === 'build' && <Builder />}
      {mode === 'calc' && <Calc />}
    </section>
  );
}

function Reading({ fr }: { fr: Frame }) {
  const r = readFrame(fr);
  return (
    <>
      <ol className="step-lines dl-steps">{r.lines.map((l, i) => <li key={i}>{l}</li>)}</ol>
      {r.warnings.map((w, i) => <p key={i} className="warn small" role="alert">⚠ {w}</p>)}
    </>
  );
}

function Cards() {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const c = CARDS[i];
  const go = (d: number) => { setI((i + d + CARDS.length) % CARDS.length); setOpen(false); };
  return (
    <div className="dl-sub">
      <p className="small muted">카드 {i + 1} / {CARDS.length} · {c.ctx}</p>
      <div className="dl-card">
        <FrameSvg fr={c.frame} />
        {!open && <p className="small muted">왼쪽부터 «무엇을 · 얼마나 · 무엇에 대해» 소리 내어 읽어 보고 뒤집어요.</p>}
      </div>
      <button type="button" className="btn btn-wide" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? '카드 덮기' : '카드 뒤집기 — 해석 보기'}</button>
      {open && <Reading fr={c.frame} />}
      <div className="dl-btnrow">
        <button type="button" className="btn" onClick={() => go(-1)}>← 이전</button>
        <button type="button" className="btn btn-primary" onClick={() => go(1)}>다음 →</button>
      </div>
    </div>
  );
}

function Builder() {
  const [fr, setFr] = useState<Frame>({ char: 'perpendicularity', tol: 0.05, dia: false, mmc: false, datums: ['A'] });
  const [tolS, setTolS] = useState('0.05');
  const set = (p: Partial<Frame>) => setFr((f) => ({ ...f, ...p }));
  const groups = ['form', 'orientation', 'location', 'runout', 'profile'] as const;
  return (
    <div className="dl-sub">
      <div className="dl-card"><FrameSvg fr={fr} /></div>
      <fieldset className="dl-fs">
        <legend className="calc-label">1칸 — 기호</legend>
        {groups.map((g) => (
          <div key={g} className="dl-glyphrow">
            <span className="small muted dl-gname">{GROUP_NAME[g]}</span>
            <div className="dl-glyphs">
              {CHARS.filter((c) => c.group === g).map((c) => (
                <button key={c.id} type="button" className={`dl-glyph${fr.char === c.id ? ' on' : ''}`} aria-pressed={fr.char === c.id} onClick={() => set({ char: c.id })}>
                  <GdtGlyph c={c.id} size={22} /><span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </fieldset>
      <div className="dl-row2">
        <label className="conv-field">
          <span className="calc-label">2칸 — 공차값</span>
          <span className="conv-input-wrap">
            <input className="sim-input conv-input" inputMode="decimal" value={tolS} onChange={(e) => { setTolS(e.target.value); const v = Number(e.target.value); set({ tol: Number.isFinite(v) ? v : 0 }); }} />
            <span className="conv-unit">mm</span>
          </span>
        </label>
        <div className="dl-toggles">
          <label className="dl-check"><input type="checkbox" checked={fr.dia} onChange={(e) => set({ dia: e.target.checked })} /> φ (원통 공차역)</label>
          <label className="dl-check"><input type="checkbox" checked={fr.mmc} onChange={(e) => set({ mmc: e.target.checked })} /> Ⓜ 최대 실체</label>
        </div>
      </div>
      <div>
        <span className="calc-label">3칸부터 — 데이텀</span>
        <Seg label="데이텀 개수" value={fr.datums.length} onChange={(n) => set({ datums: ['A', 'B', 'C'].slice(0, n) })}
          options={[{ v: 0, label: '없음' }, { v: 1, label: 'A' }, { v: 2, label: 'A B' }, { v: 3, label: 'A B C' }]} />
      </div>
      <Reading fr={fr} />
    </div>
  );
}

function Calc() {
  const [pm, setPm] = useState('0.05');
  const [act, setAct] = useState('10.08');
  const p = Number(pm), a = Number(act);
  const sq = Number.isFinite(p) && p > 0 ? squareToDia(p) : null;
  const b = Number.isFinite(a) && a > 0 ? mmcBonus({ feature: 'hole', mmcSize: 10, lmcSize: 10.1, actual: a, tol: 0.2 }) : null;
  const f4 = (v: number) => String(Number(v.toFixed(4)));
  return (
    <div className="dl-sub">
      <h3 className="dl-h3">± 네모 공차역 → 위치도 φ</h3>
      <label className="conv-field">
        <span className="calc-label">가로·세로 각각 ±</span>
        <span className="conv-input-wrap"><input className="sim-input conv-input" inputMode="decimal" value={pm} onChange={(e) => setPm(e.target.value)} /><span className="conv-unit">mm</span></span>
      </label>
      {sq ? <Steps title="계산" steps={[
        `± 공차역 = 한 변 ${f4(2 * p)} mm 정사각형`,
        `가장 멀리 가는 곳은 모서리: √(${p}² + ${p}²) ≈ ${sq.corner.toFixed(4)} mm`,
        `같은 거리를 모든 방향에: 지름 2 × ${sq.corner.toFixed(4)} ≈ ${sq.dia.toFixed(3)} → 위치도 φ${sq.dia.toFixed(3)}`,
        `넓이: 네모 ${sq.sqArea.toFixed(4)} mm² · 원 ${sq.circArea.toFixed(4)} mm² → 원이 ${sq.ratio.toFixed(2)} 배(π/2, 약 57 % 넓다)`,
      ]} /> : <p className="warn small" role="alert">0 보다 큰 값을 넣어요.</p>}

      <h3 className="dl-h3">Ⓜ 보너스 공차 — 구멍 φ10 (+0.1 / 0), 위치도 φ0.2 Ⓜ</h3>
      <label className="conv-field">
        <span className="calc-label">실제로 잰 구멍 지름</span>
        <span className="conv-input-wrap"><input className="sim-input conv-input" inputMode="decimal" value={act} onChange={(e) => setAct(e.target.value)} /><span className="conv-unit">mm</span></span>
      </label>
      {b ? (
        <>
          {!b.inSize && <p className="warn small" role="alert">⚠ 크기부터 불합격이에요(10.0 ~ 10.1 밖). 위치 판정 전에 크기 공차를 먼저 봐요.</p>}
          <Steps title="계산" steps={[
            '구멍의 최대 실체(MMC) = 가장 작은 구멍 = 10.0 mm',
            `보너스 = 실제 − MMC = ${f4(a)} − 10 = ${f4(b.bonus)} mm${b.bonus < 0 ? ' (음수 → 보너스 없음)' : ''}`,
            `허용 위치도 = 0.2 + ${f4(Math.max(0, b.bonus))} = φ${f4(b.allowed)}`,
            `가상 조건 = 10.0 − 0.2 = ${f4(b.virtual)} mm → 이론 위치에 세운 φ${f4(b.virtual)} 고정 핀이 들어가면 위치 합격`,
          ]} />
        </>
      ) : <p className="warn small" role="alert">구멍 지름을 넣어요.</p>}
    </div>
  );
}
