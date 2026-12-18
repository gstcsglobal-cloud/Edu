// 탭 — P–V 선도 위 경로 그리기(TH02 · TH03 · TH06): 두 상태점을 끌고 길을 고르면 그 아래 넓이 = 경계일.
import { useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { GASES, PATHS, pathPoints, pvPath, snapP2, type PathId, type PathOk } from './ideal';
import { f, g } from './fmt';
import { Axes, C, niceMax, scales, type Frame } from './plot';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, useDraft } from './ui';

type Pt = { P: number; V: number };
const W = 340, H = 270;
const r3 = (v: number) => Number(v.toPrecision(3));

function Chart({ a, b, go, back, r, onMove }: { a: Pt; b: Pt; go: PathId; back: PathId | 'none'; r: PathOk; onMove: (which: 1 | 2, p: Pt) => void }) {
  const ref = useRef<SVGSVGElement>(null);
  const drag = useRef<0 | 1 | 2>(0);
  const [lock, setLock] = useState<{ x1: number; y1: number } | null>(null);
  const [sel, setSel] = useState<1 | 2>(2);
  const x1 = lock?.x1 ?? niceMax(Math.max(a.V, b.V) * 1.15);
  const y1 = lock?.y1 ?? niceMax(Math.max(a.P, b.P) * 1.18);
  const fr: Frame = { W, H, ML: 40, MR: 12, MT: 22, MB: 32, x0: 0, x1, y0: 0, y1 };
  const { sx, sy, ix, iy, path } = scales(fr);

  const at = (e: RPointerEvent<SVGSVGElement>) => {
    const m = ref.current?.getScreenCTM();
    if (!m) return null;
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  };
  const place = (which: 1 | 2, px: number, py: number) => {
    const V = r3(Math.min(x1, Math.max(x1 / 200, ix(px))));
    const P = r3(Math.min(y1, Math.max(y1 / 200, iy(py))));
    onMove(which, { P, V });
  };
  const down = (e: RPointerEvent<SVGSVGElement>) => {
    const p = at(e);
    if (!p) return;
    const d1 = Math.hypot(p.x - sx(a.V), p.y - sy(a.P)), d2 = Math.hypot(p.x - sx(b.V), p.y - sy(b.P));
    const which: 1 | 2 = Math.min(d1, d2) < 40 ? (d1 < d2 ? 1 : 2) : sel;
    drag.current = which; setSel(which); setLock({ x1, y1 });
    e.currentTarget.setPointerCapture(e.pointerId);
    place(which, p.x, p.y);
  };
  const move = (e: RPointerEvent<SVGSVGElement>) => {
    if (!drag.current) return;
    const p = at(e);
    if (p) place(drag.current, p.x, p.y);
  };
  const up = () => { drag.current = 0; setLock(null); };
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (e.key === '1' || e.key === '2') { setSel(Number(e.key) as 1 | 2); e.preventDefault(); return; }
    const k = d[e.key];
    if (!k) return;
    e.preventDefault();
    const p = sel === 1 ? a : b;
    onMove(sel, { V: r3(Math.max(x1 / 200, p.V + (k[0] * x1) / 100)), P: r3(Math.max(y1 / 200, p.P + (k[1] * y1) / 100)) });
  };

  const goPts = pathPoints(go, a, b);
  const backPts = back !== 'none' ? pathPoints(back, a, b) : null;
  const area = backPts
    ? `${path(goPts)} ${path([...backPts].reverse()).replace(/^M/, 'L')} Z`
    : `${path(goPts)} L${sx(b.V).toFixed(1)},${sy(0).toFixed(1)} L${sx(a.V).toFixed(1)},${sy(0).toFixed(1)} Z`;
  const fill = backPts ? C.purple : r.W >= 0 ? C.blue : C.orange;
  const others = PATHS.filter((p) => p.id !== go && p.id !== back);
  const mid = (pts: [number, number][]) => pts[Math.floor(pts.length / 2)] ?? pts[0];
  const shown = backPts ? r.net! : r.W;

  return (
    <figure className="hl-fig">
      <svg ref={ref} className="hl-drag" viewBox={`0 0 ${W} ${H}`} tabIndex={0} role="img"
        aria-label={`P–V 선도. 점 1: ${f(a.P, 1)} kPa, ${f(a.V, 4)} m³. 점 2: ${f(b.P, 1)} kPa, ${f(b.V, 4)} m³. 색칠한 넓이 ${g(shown, 4)} kJ. 점을 끌거나, 숫자 키 1·2 로 점을 고르고 화살표로 옮겨요.`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        <Axes fr={fr} xLabel="부피 V [m³]" yLabel="압력 P [kPa]">
          <path d={area} fill={fill} fillOpacity="0.18" stroke="none" />
          {others.map((p) => {
            const pts = pathPoints(p.id, a, b), m = mid(pts);
            return (
              <g key={p.id} opacity="0.55">
                <path d={path(pts)} fill="none" stroke={C.grey} strokeWidth="1" strokeDasharray="3 3" />
                <text x={sx(m[0]) + 3} y={sy(m[1]) - 3} fontSize="9" fill={C.grey}>{p.id === 'poly' ? 'PVⁿ' : p.id}</text>
              </g>
            );
          })}
          {backPts && <path d={path(backPts)} fill="none" stroke={C.purple} strokeWidth="2" strokeDasharray="6 3" />}
          <path d={path(goPts)} fill="none" stroke={C.ink} strokeWidth="2.4" />
          <text x={sx((a.V + b.V) / 2)} y={sy(backPts ? (a.P + b.P) / 2 : Math.min(a.P, b.P) / 2) + 4} paintOrder="stroke" stroke="#fff" strokeWidth="3" fontSize="11" fontWeight="700" textAnchor="middle" fill={C.ink}>
            {backPts ? '둘러싼 넓이' : '넓이'} = {g(shown, 3)} kJ
          </text>
          {([[a, 1], [b, 2]] as const).map(([p, n]) => (
            <g key={n}>
              <circle cx={sx(p.V)} cy={sy(p.P)} r="11" fill={C.blue} fillOpacity={sel === n ? 0.25 : 0.08} />
              <circle cx={sx(p.V)} cy={sy(p.P)} r="6" fill="#fff" stroke={C.ink} strokeWidth="2.5" />
              <text x={sx(p.V) + 9} y={sy(p.P) - 9} fontSize="12" fontWeight="700" fill={C.ink}>{n}</text>
            </g>
          ))}
        </Axes>
      </svg>
      <figcaption>
        점 1·2 를 끌어요(빈 곳을 누르면 고른 점 {sel} 이 그리로 가요 · 키보드는 1·2 로 고르고 화살표). 굵은 선 = 고른 길, 회색 점선 = 다른 길{backPts ? ', 보라 점선 = 돌아오는 길' : ''}.
        {backPts ? ' 보라 넓이 = 한 바퀴 순일.' : r.W >= 0 ? ' 파란 넓이 = 기체가 한 일(+).' : ' 주황 넓이 = 기체가 받은 일(−, 압축).'}
      </figcaption>
    </figure>
  );
}

export default function TabPV() {
  const s = useDraft({ P1: 100, V1: 0.1, P2: 300, V2: 0.3 });
  const [go, setGo] = useState<PathId>('C');
  const [back, setBack] = useState<PathId | 'none'>('none');
  const [gas, setGas] = useState('air');
  const gs = GASES.find((x) => x.id === gas)!;
  const a = { P: s.n.P1, V: s.n.V1 }, b = { P: s.n.P2, V: s.n.V2 };
  const r = pvPath(a, b, go, gs, back === 'none' ? undefined : back);
  const pre = (v: { P1: number; V1: number; P2: number; V2: number }, g0: PathId, b0: PathId | 'none' = 'none') => { s.load(v); setGo(g0); setBack(b0); };
  const pickGo = (p: PathId) => { setGo(p); if (back === p) setBack('none'); };
  const k = gs.k;

  return (
    <>
      <Sec id="hl-pv" title="P–V 선도 — 길 아래 넓이가 일">
        <Presets items={[
          { label: '같은 두 점, 세 길', sub: 'TH02 풀이 ① → A 20 · C 40 · B 60 kJ', on: () => pre({ P1: 100, V1: 0.1, P2: 300, V2: 0.3 }, 'C') },
          { label: '등압 200 kPa 팽창', sub: 'TH02 → 40 kJ', on: () => pre({ P1: 200, V1: 0.1, P2: 200, V2: 0.3 }, 'A') },
          { label: 'A 로 가고 B 로 돌아오기', sub: 'TH02 q6 → 60 − 30 = 30 kJ', on: () => pre({ P1: 200, V1: 0.1, P2: 100, V2: 0.4 }, 'A', 'B') },
          { label: '공기 1 kg 등온 1→7 bar', sub: 'TH06 → −163.7 kJ', on: () => { pre({ P1: 100, V1: 0.8413, P2: 700, V2: 0.12019 }, 'poly'); setGas('air'); } },
          { label: '공기 정압 가열', sub: 'TH05 풀이 ① → W 57.4 · ΔU 143.6 · Q 201', on: () => { pre({ P1: 100, V1: 1, P2: 100, V2: 1.574 }, 'A'); setGas('air'); } },
        ]} />
        <Seg label="가는 길(1 → 2)" value={go} options={PATHS.map((p) => ({ v: p.id, label: p.short }))} onChange={pickGo} cols={2} />
        {r.ok ? <Chart a={a} b={b} go={go} back={back} r={r} onMove={(w, p) => s.load(w === 1 ? { P1: p.P, V1: p.V } : { P2: p.P, V2: p.V })} /> : null}
        <fieldset className="conv-box">
          <legend>두 상태(절대 압력)</legend>
          <div className="hl-row3">
            <NumField id="hl-pv-p1" label="점 1 압력 P₁" unit="kPa" value={s.d.P1} onChange={s.set('P1')} />
            <NumField id="hl-pv-v1" label="점 1 부피 V₁" unit="m³" value={s.d.V1} onChange={s.set('V1')} />
            <NumField id="hl-pv-p2" label="점 2 압력 P₂" unit="kPa" value={s.d.P2} onChange={s.set('P2')} />
            <NumField id="hl-pv-v2" label="점 2 부피 V₂" unit="m³" value={s.d.V2} onChange={s.set('V2')} />
          </div>
          <div className="seg hl-seg" role="group" aria-label="점 2 를 점 1 의 곡선 위로">
            <button type="button" className="seg-btn" onClick={() => { s.load({ P2: Number(snapP2(a, b.V, 1).toPrecision(4)) }); setGo('poly'); }}>점 2 → 등온선(PV 일정)</button>
            <button type="button" className="seg-btn" onClick={() => { s.load({ P2: Number(snapP2(a, b.V, k).toPrecision(4)) }); setGo('poly'); }}>점 2 → 단열선(PV^{f(k, 2)})</button>
          </div>
        </fieldset>
        <Seg label="돌아오는 길(2 → 1)" value={back} options={[{ v: 'none' as const, label: '안 돌아옴' }, ...PATHS.filter((p) => p.id !== go).map((p) => ({ v: p.id, label: `${p.short}로 돌아옴` }))]} onChange={setBack} cols={2} />
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label={r.net !== undefined ? '한 바퀴 순일(둘러싼 넓이)' : `경계일 W (${PATHS.find((p) => p.id === go)!.short})`} value={g(r.net ?? r.W, 4)} unit="kJ"
              sub={r.net !== undefined ? `가는 길 ${g(r.W, 4)} kJ, 돌아오는 길 ${g(r.Wback!, 4)} kJ` : r.W > 0 ? '+ = 기체가 바깥에 한 일' : r.W < 0 ? '− = 기체가 받은 일' : '부피 변화 없음'} testId="hl-pv-w" />
            <Out items={[
              { k: 'A 등압→등적', v: g(r.Wall.A, 4), u: 'kJ', id: 'hl-pv-a' },
              { k: 'B 등적→등압', v: g(r.Wall.B, 4), u: 'kJ', id: 'hl-pv-b' },
              { k: 'C 직선', v: g(r.Wall.C, 4), u: 'kJ', id: 'hl-pv-c' },
              { k: `PVⁿ 곡선 (n ≈ ${Number.isFinite(r.n) ? f(r.n, 3) : '∞'})`, v: g(r.Wall.poly, 4), u: 'kJ' },
            ]} />
          </>
        )}
      </Sec>
      {r.ok && (
        <Sec id="hl-pv-1st" title="같은 기체라면 — ΔU 는 같고 Q 는 길마다 다르다">
          <Seg label="기체" value={gas} options={GASES.map((x) => ({ v: x.id, label: `${x.label} (c_v ${f(x.cp - x.R, 3)}, R ${f(x.R, 3)})` }))} onChange={setGas} />
          <Out items={[
            { k: 'T₂/T₁', v: g(r.Tratio, 4) },
            { k: 'ΔU', v: Math.abs(r.dU) < 5e-4 * Math.max(Math.abs(r.W), 1e-9) ? '≈ 0' : g(r.dU, 4), u: 'kJ', id: 'hl-pv-du' },
            { k: '열 Q = ΔU + W', v: g(r.Q, 4), u: 'kJ', id: 'hl-pv-q' },
          ]} />
          <Steps steps={r.steps} formula="W = ∫P dV   ·   등압 P(V₂ − V₁)   ·   PVⁿ 일정 (P₂V₂ − P₁V₁)/(1 − n)   ·   n = 1: P₁V₁ ln(V₂/V₁)" />
        </Sec>
      )}
    </>
  );
}
