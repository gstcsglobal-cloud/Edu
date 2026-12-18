// 보 시뮬레이터 (MD08·MD09) — 하중 화살표를 끌면 SFD·BMD·처짐 곡선이 바로 바뀐다. 계산은 beam.ts.
import { useRef, useState, type PointerEvent as RPE } from 'react';
import { beam, samples, type Load, type Support } from './beam';
import { MATS } from './statics';
import { clamp, n } from './fmt';
import { COL, Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, Verdict, parse, show, svgX } from './ui';

type SecId = 'fb-up' | 'fb-flat' | 'rt-up' | 'rt-flat' | 'custom';
const SECS: readonly { v: SecId; label: string; I: number; Z: number; note: string }[] = [
  { v: 'fb-up', label: '평강 세움', I: (10 * 50 ** 3) / 12, Z: (10 * 50 ** 2) / 6, note: '평강 50 × 10, 높이 50 (MD03)' },
  { v: 'fb-flat', label: '평강 눕힘', I: (50 * 10 ** 3) / 12, Z: (50 * 10 ** 2) / 6, note: '평강 50 × 10, 높이 10' },
  { v: 'rt-up', label: '각관 세움', I: 1_187_000, Z: 23_740, note: '각관 100 × 50 × 3.2, 높이 100 (MD03·MD08)' },
  { v: 'rt-flat', label: '각관 눕힘', I: 395_000, Z: 15_800, note: '각관 100 × 50 × 3.2, 높이 50' },
  { v: 'custom', label: '직접', I: 0, Z: 0, note: 'I·Z 를 직접 — 단면 탭에서 계산해 오세요' },
];
const MAX_LOADS = 4;
let uid = 10;

export default function TabBeam() {
  const [sup, setSup] = useState<Support>('ss');
  const [Ltxt, setLtxt] = useState('1');
  const [secId, setSecId] = useState<SecId>('fb-up');
  const [matId, setMatId] = useState('steel');
  const [Itxt, setItxt] = useState('1187000');
  const [Ztxt, setZtxt] = useState('23740');
  const [loads, setLoads] = useState<Load[]>([{ id: 1, kind: 'P', P: 1000, a: 0.5 }]);
  const [mag, setMag] = useState<Record<number, string>>({ 1: '1000' });
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; dx: number } | null>(null);

  const Lr = parse(Ltxt);
  const L = Lr > 0 ? Lr : 1;
  const sec = SECS.find((s) => s.v === secId)!;
  const I = secId === 'custom' ? parse(Itxt) : sec.I;
  const Z = secId === 'custom' ? parse(Ztxt) : sec.Z;
  const E = MATS.find((m) => m.id === matId)!.E;
  const input = { support: sup, L: Lr, loads, E, I, Z };
  const r = beam(input);

  const load = (s: Support, Lm: number, sid: SecId, ls: Load[]) => {
    setSup(s); setLtxt(show(Lm)); setSecId(sid); setMatId('steel'); setLoads(ls);
    setMag(Object.fromEntries(ls.map((l) => [l.id, show(l.kind === 'P' ? l.P : l.w)])));
  };
  const upd = (id: number, f: (l: Load) => Load) => setLoads((ls) => ls.map((l) => (l.id === id ? f(l) : l)));
  const setMagTxt = (id: number, s: string) => {
    setMag((m) => ({ ...m, [id]: s }));
    const v = parse(s);
    upd(id, (l) => (l.kind === 'P' ? { ...l, P: Number.isFinite(v) ? v : 0 } : { ...l, w: Number.isFinite(v) ? v : 0 }));
  };
  const add = (kind: 'P' | 'w') => {
    if (loads.length >= MAX_LOADS) return;
    const id = ++uid;
    const l: Load = kind === 'P' ? { id, kind, P: 500, a: Number((L * 0.75).toFixed(2)) } : { id, kind, w: 300, a: 0, b: Number((L / 2).toFixed(2)) };
    setLoads((ls) => [...ls, l]);
    setMag((m) => ({ ...m, [id]: kind === 'P' ? '500' : '300' }));
  };
  const remove = (id: number) => setLoads((ls) => ls.filter((l) => l.id !== id));
  const changeL = (s: string) => {
    setLtxt(s);
    const v = parse(s);
    if (v > 0) setLoads((ls) => ls.map((l) => (l.kind === 'P' ? { ...l, a: Math.min(l.a, v) } : { ...l, a: Math.min(l.a, v), b: Math.min(l.b, v) })));
  };

  // ── 그림 좌표 ──
  const W = 360, X0 = 26, X1 = 344;
  const px = (x: number) => X0 + (x / L) * (X1 - X0);
  const snap = L > 4 ? 0.05 : 0.01;
  const toX = (ux: number) => clamp(Math.round((((ux - X0) / (X1 - X0)) * L) / snap) * snap, 0, L);

  const onDown = (id: number) => (e: RPE<SVGElement>) => {
    const svg = svgRef.current; if (!svg) return;
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const l = loads.find((q) => q.id === id)!;
    const xm = ((svgX(svg, e.clientX, e.clientY) - X0) / (X1 - X0)) * L;
    drag.current = { id, dx: l.a - xm };
  };
  const onMove = (e: RPE<SVGSVGElement>) => {
    const d = drag.current, svg = svgRef.current; if (!d || !svg) return;
    const ux = svgX(svg, e.clientX, e.clientY);
    upd(d.id, (l) => {
      if (l.kind === 'P') return { ...l, a: toX(ux) };
      const len = l.b - l.a;
      const a = clamp(toX(ux + (d.dx / L) * (X1 - X0)), 0, L - len);
      return { ...l, a: Number(a.toFixed(3)), b: Number((a + len).toFixed(3)) };
    });
  };
  const onUp = () => { drag.current = null; };

  const ok = r.ok;
  const sm = ok ? samples(input, r) : undefined;
  // 각 그래프 띠의 세로 자리
  const band = (top: number, h: number, pts: [number, number][], scale: number) => ({
    top, h, mid: top + h / 2, py: (v: number) => top + h / 2 - (scale > 0 ? (v / scale) * (h / 2 - 4) : 0), pts,
  });
  const vMax = sm ? Math.max(...sm.V.map((p) => Math.abs(p[1])), 1e-9) : 1;
  const mMax = sm ? Math.max(...sm.M.map((p) => Math.abs(p[1])), 1e-9) : 1;
  const yMax = sm ? Math.max(...sm.Y.map((p) => Math.abs(p[1])), 1e-12) : 1;
  const bV = band(118, 86, sm?.V ?? [], vMax), bM = band(222, 86, sm?.M ?? [], mMax), bY = band(326, 70, sm?.Y ?? [], yMax);
  const poly = (b: ReturnType<typeof band>, flip = false) => {
    if (!b.pts.length) return '';
    const s = flip ? -1 : 1;
    return `M${px(b.pts[0][0]).toFixed(1)} ${b.mid}` + b.pts.map(([x, v]) => `L${px(x).toFixed(1)} ${b.py(s * v).toFixed(1)}`).join('') + `L${px(b.pts[b.pts.length - 1][0]).toFixed(1)} ${b.mid}Z`;
  };
  const line = (b: ReturnType<typeof band>) => b.pts.map(([x, v], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${b.py(v).toFixed(1)}`).join('');
  const maxLoad = Math.max(...loads.map((l) => Math.abs(l.kind === 'P' ? l.P : l.w * Math.abs(l.b - l.a))), 1);

  return (
    <Sec id="ml-beam-h" title="보 시뮬레이터 — 하중을 끌어 보세요">

      <figure className="ml-fig ml-beamfig">
        <svg ref={svgRef} viewBox={`0 0 ${W} 404`} role="img" aria-label="보 그림과 전단력도·굽힘 모멘트도·처짐 곡선"
          onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          {/* 보와 지지 */}
          <rect x={px(0)} y={64} width={px(L) - px(0)} height={8} rx={2} fill="#cbd5e1" stroke={COL.ink} strokeWidth={0.8} />
          {sup === 'ss' ? (
            <>
              <path d={`M${px(0)} 72 l-9 15 h18 Z`} fill="#fff" stroke={COL.ink} />
              <circle cx={px(L)} cy={80} r={7} fill="#fff" stroke={COL.ink} />
              <line x1={px(L) - 12} x2={px(L) + 12} y1={88} y2={88} stroke={COL.ink} />
              <line x1={px(0) - 12} x2={px(0) + 12} y1={88} y2={88} stroke={COL.ink} />
              <text x={px(0)} y={100} fontSize="9" textAnchor="middle" fill={COL.text}>A</text>
              <text x={px(L)} y={100} fontSize="9" textAnchor="middle" fill={COL.text}>B</text>
            </>
          ) : (
            <>
              <rect x={px(0) - 10} y={50} width={10} height={40} fill="url(#ml-hatch)" stroke={COL.ink} />
              <text x={px(0) + 2} y={100} fontSize="9" fill={COL.text}>고정</text>
            </>
          )}
          <defs>
            <pattern id="ml-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="5" stroke={COL.axis} strokeWidth="2" />
            </pattern>
          </defs>
          {/* 하중 — 끌 수 있다 */}
          {loads.map((l) => {
            if (l.kind === 'P') {
              const x = px(clamp(l.a, 0, L));
              const len = 18 + 26 * (Math.abs(l.P) / maxLoad);
              const up = l.P < 0;
              return (
                <g key={l.id} className="ml-drag" onPointerDown={onDown(l.id)}>
                  <rect x={x - 16} y={6} width={32} height={58} fill="transparent" />
                  <line x1={x} x2={x} y1={63 - len} y2={60} stroke={COL.b} strokeWidth={2.5} />
                  <path d={up ? `M${x} ${63 - len - 2} l-5 8 h10 Z` : `M${x} 63 l-5 -8 h10 Z`} fill={COL.b} />
                  <circle cx={x} cy={63 - len} r={6} fill="#fff" stroke={COL.b} strokeWidth={2} />
                  <text x={x > 300 ? x - 9 : x + 9} y={63 - len + 3.5} fontSize="9.5" textAnchor={x > 300 ? 'end' : 'start'} fill={COL.b} stroke="#fff" strokeWidth={3} paintOrder="stroke" fontWeight={700}>{Math.abs(l.P) >= 1000 ? `${n(l.P / 1000, 2).replace(/\.?0+$/, '')} kN` : `${n(l.P, 0)} N`}</text>
                </g>
              );
            }
            const a = px(clamp(Math.min(l.a, l.b), 0, L)), b = px(clamp(Math.max(l.a, l.b), 0, L));
            const arrows = Math.max(2, Math.round((b - a) / 16));
            return (
              <g key={l.id} className="ml-drag" onPointerDown={onDown(l.id)}>
                <rect x={a} y={30} width={Math.max(b - a, 1)} height={33} fill={COL.d} fillOpacity={0.1} stroke={COL.d} strokeDasharray="3 2" />
                {Array.from({ length: arrows + 1 }, (_, i) => {
                  const x = a + ((b - a) * i) / arrows;
                  return <g key={i}><line x1={x} x2={x} y1={32} y2={58} stroke={COL.d} strokeWidth={1.4} /><path d={`M${x} 63 l-3 -6 h6 Z`} fill={COL.d} /></g>;
                })}
                <text x={(a + b) / 2} y={25} fontSize="9.5" textAnchor="middle" fill={COL.d} fontWeight={700}>{n(l.w, 0)} N/m</text>
              </g>
            );
          })}
          <text x={px(L)} y={112} fontSize="9" textAnchor="end" fill={COL.text}>L = {n(L, 2).replace(/\.?0+$/, '')} m</text>

          {ok && sm && (
            <>
              {/* SFD */}
              <text x={4} y={bV.top + 10} fontSize="9.5" fill={COL.ink} fontWeight={700}>전단력 V</text>
              <line x1={px(0)} x2={px(L)} y1={bV.mid} y2={bV.mid} stroke={COL.axis} />
              <path d={poly(bV)} fill={COL.a} fillOpacity={0.18} stroke={COL.a} strokeWidth={1.6} />
              <text x={X1} y={bV.top + 10} fontSize="9" textAnchor="end" fill={COL.a}>최대 {n(r.Vmax, 0)} N</text>
              {/* BMD — 새깅(+)을 아래로 그리는 기계 관례 대신 위로 그린다: 위 = 아래로 처지게 굽힘 */}
              <text x={4} y={bM.top + 10} fontSize="9.5" fill={COL.ink} fontWeight={700}>굽힘 M</text>
              <line x1={px(0)} x2={px(L)} y1={bM.mid} y2={bM.mid} stroke={COL.axis} />
              <path d={poly(bM)} fill={COL.b} fillOpacity={0.16} stroke={COL.b} strokeWidth={1.6} />
              <circle cx={px(r.xM)} cy={bM.py(r.Mmax)} r={3.5} fill={COL.b} />
              <text x={clamp(px(r.xM), 70, 300)} y={r.Mmax >= 0 ? bM.py(r.Mmax) - 6 : bM.py(r.Mmax) + 13} fontSize="9.5" textAnchor="middle" fill={COL.b} fontWeight={700}>{n(r.Mmax, 1)} N·m</text>
              {/* 처짐 */}
              <text x={4} y={bY.top + 10} fontSize="9.5" fill={COL.ink} fontWeight={700}>처짐 y</text>
              <line x1={px(0)} x2={px(L)} y1={bY.mid} y2={bY.mid} stroke={COL.axis} strokeDasharray="3 3" />
              <path d={line(bY)} fill="none" stroke={COL.c} strokeWidth={2.2} />
              <circle cx={px(r.xd)} cy={bY.py(-r.dmax)} r={3.5} fill={COL.c} />
              <text x={clamp(px(r.xd), 60, 310)} y={bY.py(-r.dmax) + 13 > 398 ? bY.py(-r.dmax) - 7 : bY.py(-r.dmax) + 13} fontSize="9.5" textAnchor="middle" fill={COL.c} fontWeight={700}>{n(r.dmax, 3)} mm</text>
              <text x={X1} y={bY.top + bY.h + 6} fontSize="8.5" textAnchor="end" fill={COL.text}>처짐은 크게 부풀려 그림</text>
            </>
          )}
        </svg>
        <figcaption className="muted small">주황 화살표(집중)·보라 띠(등분포)를 손가락으로 좌우로 끌어요. 아래 칸으로도 옮길 수 있어요.</figcaption>
      </figure>

      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="최대 굽힘 응력 σ = M ÷ Z" value={n(r.sigma, 1)} unit="MPa" testId="ml-beam-sigma"
            sub={`|M|max ${n(Math.abs(r.Mmax), 1)} N·m @ ${n(r.xM, 2)} m · 최대 처짐 ${n(r.dmax, 3)} mm`} />
          <Out items={[
            { k: sup === 'ss' ? '반력 R_A' : '고정단 반력 R_A', v: n(r.RA, 1), u: 'N', id: 'ml-beam-ra' },
            sup === 'ss' ? { k: '반력 R_B', v: n(r.RB!, 1), u: 'N', id: 'ml-beam-rb' } : { k: '고정단 모멘트 M_A', v: n(r.MA!, 1), u: 'N·m' },
            { k: '최대 처짐', v: n(r.dmax, 3), u: `mm @ ${n(r.xd, 2)} m`, id: 'ml-beam-d' },
            sup === 'ss' ? { k: '끝 처짐각 θ_A', v: n(Math.abs(r.thA!), 5), u: 'rad' } : { k: '자유단 처짐각', v: n(Math.abs(r.thTip!), 5), u: 'rad' },
          ]} />
        </>
      )}
      <p className="muted small ml-p">레슨 예제로 바로 바꾸기:</p>
      <Presets items={[
        { label: '1 kN 가운데 · 평강 세움', sub: 'MD08·09 → 60.0 MPa · 1.00 mm', on: () => load('ss', 1, 'fb-up', [{ id: ++uid, kind: 'P', P: 1000, a: 0.5 }]) },
        { label: '같은 보 · 평강 눕힘', sub: 'MD08·09 → 300.0 MPa · 25.0 mm', on: () => load('ss', 1, 'fb-flat', [{ id: ++uid, kind: 'P', P: 1000, a: 0.5 }]) },
        { label: '6 kN 치우침 · 3 m', sub: 'MD08 풀이 ① → R 4 / 2 kN · 4 kN·m', on: () => load('ss', 3, 'rt-up', [{ id: ++uid, kind: 'P', P: 6000, a: 1 }]) },
        { label: '배관 300 N/m · 3 m', sub: 'MD08 → 337.5 N·m (6 m 면 4배)', on: () => load('ss', 3, 'rt-up', [{ id: ++uid, kind: 'w', w: 300, a: 0, b: 3 }]) },
        { label: '외팔 브래킷 2 kN · 0.5 m', sub: 'MD08 ② · MD09 ① → 42.1 MPa · 0.351 mm', on: () => load('cant', 0.5, 'rt-up', [{ id: ++uid, kind: 'P', P: 2000, a: 0.5 }]) },
        { label: '중첩 0.5 N/mm + 1 kN', sub: 'MD09 풀이 ② → 0.439 + 0.702 = 1.141 mm', on: () => load('ss', 2, 'rt-up', [{ id: ++uid, kind: 'w', w: 500, a: 0, b: 2 }, { id: ++uid, kind: 'P', P: 1000, a: 1 }]) },
      ]} />
      <fieldset className="conv-box">
        <legend>하중 ({loads.length}/{MAX_LOADS})</legend>
        {loads.map((l, i) => (
          <div key={l.id} className="ml-load">
            <div className="ml-load-head">
              <b>{i + 1}. {l.kind === 'P' ? '집중 하중' : '등분포 하중'}</b>
              <button type="button" className="btn ml-del" onClick={() => remove(l.id)} aria-label={`${i + 1}번 하중 지우기`}>지우기</button>
            </div>
            <NumField id={`ml-ld-${l.id}`} label={l.kind === 'P' ? '크기 P (아래 +)' : '세기 w (아래 +)'} unit={l.kind === 'P' ? 'N' : 'N/m'} value={mag[l.id] ?? ''} onChange={(s) => setMagTxt(l.id, s)} />
            {l.kind === 'P' ? (
              <RangeRow id={`ml-la-${l.id}`} label="위치 a" value={l.a} L={L} step={snap} onChange={(v) => upd(l.id, (q) => ({ ...q, a: v }))} />
            ) : (
              <>
                <RangeRow id={`ml-la-${l.id}`} label="시작" value={Math.min(l.a, l.b)} L={L} step={snap} onChange={(v) => upd(l.id, (q) => (q.kind === 'w' ? { ...q, a: Math.min(v, q.b) } : q))} />
                <RangeRow id={`ml-lb-${l.id}`} label="끝" value={Math.max(l.a, l.b)} L={L} step={snap} onChange={(v) => upd(l.id, (q) => (q.kind === 'w' ? { ...q, b: Math.max(v, q.a) } : q))} />
              </>
            )}
          </div>
        ))}
        <div className="conv-row2">
          <button type="button" className="btn" disabled={loads.length >= MAX_LOADS} onClick={() => add('P')}>+ 집중 하중</button>
          <button type="button" className="btn" disabled={loads.length >= MAX_LOADS} onClick={() => add('w')}>+ 등분포 하중</button>
        </div>
      </fieldset>

      <fieldset className="conv-box">
        <legend>보와 단면</legend>
        <Seg label="지지" value={sup} onChange={setSup} options={[{ v: 'ss', label: '단순보 (양 끝 받침)' }, { v: 'cant', label: '외팔보 (왼쪽 고정)' }]} />
        <NumField id="ml-beam-L" label="길이 L" unit="m" value={Ltxt} onChange={changeL} />
        <Seg label="단면" value={secId} onChange={setSecId} options={SECS.map((s) => ({ v: s.v, label: s.label }))} cols={3} />
        <p className="muted small ml-p">{sec.note}{secId !== 'custom' && ` · I ${n(sec.I, 0)} mm⁴ · Z ${n(sec.Z, 0)} mm³`}</p>
        {secId === 'custom' && (
          <div className="conv-row2">
            <NumField id="ml-beam-I" label="I" unit="mm⁴" value={Itxt} onChange={setItxt} />
            <NumField id="ml-beam-Z" label="Z" unit="mm³" value={Ztxt} onChange={setZtxt} />
          </div>
        )}
        <Seg label="재료" value={matId} onChange={setMatId} options={MATS.map((m) => ({ v: m.id, label: m.label }))} cols={4} />
      </fieldset>

      {r.ok && (
        <>
          {(() => {
            const sy = MATS.find((m) => m.id === matId)!.sy;
            return sy ? <Verdict ok={r.sigma < sy}>항복 강도 {n(sy, 0)} MPa 의 {n((r.sigma / sy) * 100, 0)} % 예요{r.sigma >= sy ? ' — 휘어진 채 안 돌아와요.' : '.'} 설계는 안전율로 더 낮게 잡아요.</Verdict> : null;
          })()}
          <Steps steps={r.steps} formula={sup === 'ss' ? 'ΣM_A = 0 → 반력 · σ = M ÷ Z · EI y″ = M(x)' : 'R_A = ΣP · M_A = ΣP·a · σ = M ÷ Z · EI y″ = M(x)'} />
        </>
      )}
    </Sec>
  );
}

function RangeRow({ id, label, value, L, step, onChange }: { id: string; label: string; value: number; L: number; step: number; onChange: (v: number) => void }) {
  return (
    <div className="ml-slider">
      <label htmlFor={id} className="ml-slider-head"><span>{label}</span><b>{n(value, 2)}<small> m</small></b></label>
      <input id={id} type="range" min={0} max={L} step={step} value={clamp(value, 0, L)} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}
