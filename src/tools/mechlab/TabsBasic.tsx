// 시소·모멘트 평형(MD01) · 단면 I·Z(MD03) · 인장·열팽창(MD04·MD06) · 동력–토크–축(MD07)
import { useRef, useState, type PointerEvent as RPE, type ReactNode } from 'react';
import { MATS, mat, section, seesaw, shaft, tension, thermal, twoSupports, type Shape } from './statics';
import { G0, clamp, n, sci } from './fmt';
import { COL, Errors, Hero, NumField, Out, Presets, Sec, Seg, Slider, Steps, Verdict, svgX, useDraft } from './ui';

// ─────────────────────────── 시소 ───────────────────────────
const SPAN = 3; // 받침에서 양쪽 3 m
export function TabSeesaw() {
  const [riders, setRiders] = useState([{ m: 30, x: -2 }, { m: 40, x: 1 }]);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  const s = seesaw(riders);
  const W = 360, cx = 180, half = 150;
  const px = (x: number) => cx + (x / SPAN) * half;
  const tilt = clamp(s.net / 400, -1, 1) * 10; // 기울기는 보기용(°)
  const setR = (i: number, p: Partial<{ m: number; x: number }>) => setRiders((rs) => rs.map((r, k) => (k === i ? { ...r, ...p } : r)));
  const onDown = (i: number) => (e: RPE<SVGElement>) => { e.preventDefault(); (e.currentTarget as Element).setPointerCapture?.(e.pointerId); drag.current = i; };
  const onMove = (e: RPE<SVGSVGElement>) => {
    if (drag.current === null || !svgRef.current) return;
    const x = clamp(Math.round(((svgX(svgRef.current, e.clientX, e.clientY) - cx) / half) * SPAN * 20) / 20, -SPAN, SPAN);
    setR(drag.current, { x });
  };
  const r2 = useDraft({ W: 400, L: 1.2, a: 0.4 });
  const two = twoSupports(r2.v.W * G0, r2.v.L, r2.v.a);
  const COLS = [COL.a, COL.b, COL.c];

  return (
    <>
      <Sec id="ml-see-h" title="시소 — 무게 × 거리 = 돌리는 효과">
        <Presets items={[
          { label: '30 kg @ 2 m ↔ 40 kg', sub: 'MD01 → 40 kg 는 1.5 m', on: () => setRiders([{ m: 30, x: -2 }, { m: 40, x: 1 }]) },
          { label: '어른 70 kg 과 아이 둘', sub: '세 사람 균형 찾기', on: () => setRiders([{ m: 70, x: -1 }, { m: 25, x: 1.5 }, { m: 20, x: 2.5 }]) },
        ]} />
        <figure className="ml-fig">
          <svg ref={svgRef} viewBox={`0 0 ${W} 150`} role="img" aria-label={`시소 그림: ${s.net > 1 ? '오른쪽이 내려감' : s.net < -1 ? '왼쪽이 내려감' : '균형'}`}
            onPointerMove={onMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
            <path d={`M${cx} 100 l-16 34 h32 Z`} fill="#e2e8f0" stroke={COL.ink} />
            {[-3, -2, -1, 1, 2, 3].map((t) => <text key={t} x={px(t)} y={146} fontSize="9" textAnchor="middle" fill={COL.text}>{Math.abs(t)} m</text>)}
            <g transform={`rotate(${tilt} ${cx} 100)`}>
              <rect x={cx - half - 8} y={94} width={2 * half + 16} height={7} rx={3} fill="#cbd5e1" stroke={COL.ink} strokeWidth={0.8} />
              {[-3, -2, -1, 0, 1, 2, 3].map((t) => <line key={t} x1={px(t)} x2={px(t)} y1={94} y2={101} stroke={COL.axis} />)}
              {riders.map((r, i) => {
                const h = 16 + Math.sqrt(r.m) * 3.2;
                return (
                  <g key={i} className="ml-drag" onPointerDown={onDown(i)}>
                    <rect x={px(r.x) - 15} y={92 - h - 14} width={30} height={h + 14} fill="transparent" />
                    <rect x={px(r.x) - 11} y={92 - h} width={22} height={h} rx={5} fill={COLS[i]} fillOpacity={0.25} stroke={COLS[i]} strokeWidth={1.6} />
                    <text x={px(r.x)} y={92 - h / 2 + 3} fontSize="9" textAnchor="middle" fill={COL.ink} fontWeight={700}>{r.m}</text>
                    <text x={px(r.x)} y={92 - h - 4} fontSize="8.5" textAnchor="middle" fill={COLS[i]}>{i + 1}번</text>
                  </g>
                );
              })}
            </g>
          </svg>
          <figcaption className="muted small">사람(네모)을 끌어 자리를 옮겨요. 숫자는 kg.</figcaption>
        </figure>
        <fieldset className="conv-box">
          <legend>사람</legend>
          {riders.map((r, i) => (
            <div key={i} className="ml-load">
              <div className="ml-load-head"><b style={{ color: COLS[i] }}>{i + 1}번</b>
                {riders.length > 2 && <button type="button" className="btn ml-del" onClick={() => setRiders((rs) => rs.filter((_, k) => k !== i))}>빼기</button>}
              </div>
              <Slider label="질량" unit="kg" value={r.m} min={5} max={100} step={1} onChange={(m) => setR(i, { m })} />
              <Slider label="자리 (왼쪽 −, 오른쪽 +)" unit="m" value={r.x} min={-SPAN} max={SPAN} step={0.05} onChange={(x) => setR(i, { x })} />
              {(() => { const b = s.balanceAt(i); return Number.isFinite(b) && Math.abs(b) <= SPAN && Math.abs(b - r.x) > 0.004
                ? <button type="button" className="btn btn-wide" onClick={() => setR(i, { x: Math.round(b * 1000) / 1000 })}>균형 자리 {n(b, 2)} m 로 옮기기</button>
                : Number.isFinite(b) && Math.abs(b) > SPAN ? <p className="muted small ml-p">이 사람만 옮겨서는 균형이 안 돼요(필요 {n(b, 2)} m).</p> : null; })()}
            </div>
          ))}
          {riders.length < 3 && <button type="button" className="btn" onClick={() => setRiders((rs) => [...rs, { m: 20, x: 2.5 }])}>+ 한 사람 더</button>}
        </fieldset>
        <Hero label="모멘트 차이 (시계 − 반시계)" value={n(Math.abs(s.net), 1)} unit="N·m" tone={Math.abs(s.net) < 1 ? 'ok' : undefined}
          sub={Math.abs(s.net) < 1 ? '균형!' : s.net > 0 ? '오른쪽이 내려가요' : '왼쪽이 내려가요'} testId="ml-see-net" />
        <Steps steps={s.steps} formula="M = F × d (팔 길이 = 받침에서 수직 거리) · 균형: Σ시계 = Σ반시계" />
      </Sec>

      <Sec id="ml-two-h" title="두 받침(두 줄)에 걸린 무게 — 누가 더 받나">
        <Presets items={[{ label: '400 kg 모듈 · 1.2 m · 0.4 m', sub: 'MD01 풀이 ① → 2,615 / 1,308 N', on: () => r2.load({ W: 400, L: 1.2, a: 0.4 }) }]} />
        <fieldset className="conv-box">
          <legend>무게와 자리</legend>
          <NumField id="ml-two-w" label="질량" unit="kg" value={r2.d.W} onChange={r2.set('W')} />
          <div className="conv-row2">
            <NumField id="ml-two-l" label="받침 간격 L" unit="m" value={r2.d.L} onChange={r2.set('L')} />
            <NumField id="ml-two-a" label="A에서 무게까지 a" unit="m" value={r2.d.a} onChange={r2.set('a')} />
          </div>
        </fieldset>
        {!two.ok ? <Errors errors={two.errors} /> : (
          <>
            <Out items={[{ k: 'A (가까운 쪽)', v: n(two.FA, 2), u: 'N', id: 'ml-two-fa' }, { k: 'B', v: n(two.FB, 2), u: 'N', id: 'ml-two-fb' }]} />
            <Steps steps={[`W = ${n(r2.v.W, 0)} kg × 9.80665 = ${n(r2.v.W * G0, 2)} N`, ...two.steps]} formula="F_B = W·a ÷ L · F_A = W − F_B (무게에 가까운 받침이 더 받아요)" />
          </>
        )}
      </Sec>
    </>
  );
}

// ─────────────────────────── 단면 ───────────────────────────
type ShapeKind = Shape['kind'];
const SHAPES: readonly { v: ShapeKind; label: string }[] = [
  { v: 'rect', label: '직사각형' }, { v: 'round', label: '원형 봉' }, { v: 'pipe', label: '원형 관' }, { v: 'tube', label: '각관' }, { v: 'tee', label: 'T형' },
];
export function shapeOf(kind: ShapeKind, v: Record<string, number>): Shape {
  switch (kind) {
    case 'rect': return { kind, b: v.b, h: v.h };
    case 'round': return { kind, d: v.d };
    case 'pipe': return { kind, D: v.D, d: v.di };
    case 'tube': return { kind, B: v.B, H: v.H, t: v.t };
    case 'tee': return { kind, bf: v.bf, tf: v.tf, tw: v.tw, hw: v.hw };
  }
}
export function ShapeFields({ kind, x, idp }: { kind: ShapeKind; x: ReturnType<typeof useDraft<'b' | 'h' | 'd' | 'D' | 'di' | 'B' | 'H' | 't' | 'bf' | 'tf' | 'tw' | 'hw'>>; idp: string }) {
  const F = (k: 'b' | 'h' | 'd' | 'D' | 'di' | 'B' | 'H' | 't' | 'bf' | 'tf' | 'tw' | 'hw', label: string) => <NumField id={`${idp}-${k}`} label={label} unit="mm" value={x.d[k]} onChange={x.set(k)} />;
  return (
    <div className="conv-row2">
      {kind === 'rect' && <>{F('b', '폭 b')}{F('h', '높이 h')}</>}
      {kind === 'round' && F('d', '지름 d')}
      {kind === 'pipe' && <>{F('D', '바깥지름 D')}{F('di', '안지름 d')}</>}
      {kind === 'tube' && <>{F('B', '폭 B')}{F('H', '높이 H')}{F('t', '두께 t')}</>}
      {kind === 'tee' && <>{F('bf', '플랜지 폭')}{F('tf', '플랜지 두께')}{F('tw', '웨브 두께')}{F('hw', '웨브 높이')}</>}
    </div>
  );
}
const SHAPE_INIT = { b: 50, h: 10, d: 20, D: 40, di: 20, B: 50, H: 100, t: 3.2, bf: 100, tf: 20, tw: 20, hw: 80 };

export function TabSection() {
  const [kind, setKind] = useState<ShapeKind>('rect');
  const x = useDraft(SHAPE_INIT);
  const r = section(shapeOf(kind, x.v));
  const pick = (k: ShapeKind, v: Partial<typeof SHAPE_INIT>) => { setKind(k); x.load(v); };
  return (
    <Sec id="ml-sec-h" title="단면 고르기 → I · Z">
      <Presets items={[
        { label: '평강 50 × 10 눕힘', sub: 'MD03 → I 4,166.7 · Z 833.3', on: () => pick('rect', { b: 50, h: 10 }) },
        { label: '평강 10 × 50 세움', sub: 'MD03 → I 104,166.7 (25배)', on: () => pick('rect', { b: 10, h: 50 }) },
        { label: '각관 100 × 50 × 3.2', sub: 'MD03 → 118.7 / 39.5 cm⁴', on: () => pick('tube', { B: 50, H: 100, t: 3.2 }) },
        { label: 'T형 100×20 + 20×80', sub: 'MD03 풀이 ① → ȳ 67.78 · I 3,142,222', on: () => pick('tee', { bf: 100, tf: 20, tw: 20, hw: 80 }) },
        { label: '원형 축 Ø20', sub: 'MD03 풀이 ② → I 7,854 · J 15,708', on: () => pick('round', { d: 20 }) },
        { label: '중공축 40 / 20', sub: 'MD03 → 무게 75 % · 강성 93.75 %', on: () => pick('pipe', { D: 40, di: 20 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>단면</legend>
        <Seg label="모양" value={kind} onChange={setKind} options={SHAPES} cols={3} />
        <ShapeFields kind={kind} x={x} idp="ml-sec" />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <ShapeFig kind={kind} v={x.v} yb={r.yb} H={r.H} W={r.W} />
          <Hero label="단면 2차 모멘트 I (가로축 — 위에서 누를 때)" value={n(r.Ix, 1)} unit="mm⁴" testId="ml-sec-i"
            sub={`= ${n(r.Ix / 1e4, 2)} cm⁴ · 눕히면(세로축) ${n(r.Iy, 1)} mm⁴`} />
          <Out items={[
            { k: '넓이 A', v: n(r.A, 2), u: 'mm²' },
            { k: '도심 (바닥에서)', v: n(r.yb, 2), u: 'mm' },
            { k: 'Z 위', v: n(r.Ztop, 1), u: 'mm³', id: 'ml-sec-zt' },
            { k: 'Z 아래', v: n(r.Zbot, 1), u: 'mm³', id: 'ml-sec-zb' },
            { k: '단면 2차 반지름 k (작은 쪽)', v: n(r.kmin, 2), u: 'mm' },
            ...(r.J ? [{ k: '극 J (비틀림)', v: n(r.J, 0), u: 'mm⁴' }] : [{ k: '눕힌 Z', v: n(r.Zy, 1), u: 'mm³' }]),
          ]} />
          <Steps steps={r.steps} formula="I = Σ(I₀ + A·d²) · Z = I ÷ (도심에서 끝까지) · k = √(I ÷ A)" />
          <p className="muted small ml-p">I·Z 는 <a href="#/tool/mechlab/beam">보 시뮬레이터</a>의 «직접» 칸이나 <a href="#/tool/mechlab/buckle">좌굴</a>에 그대로 넣어요.</p>
        </>
      )}
    </Sec>
  );
}

function ShapeFig({ kind, v, yb, H, W }: { kind: ShapeKind; v: Record<string, number>; yb: number; H: number; W: number }) {
  const S = 120 / Math.max(H, W), cx = 180, base = 140;
  const X = (x: number) => cx + x * S, Y = (y: number) => base - y * S;
  let body: ReactNode = null;
  if (kind === 'rect') body = <rect x={X(-v.b / 2)} y={Y(v.h)} width={v.b * S} height={v.h * S} />;
  if (kind === 'round') body = <circle cx={cx} cy={Y(v.d / 2)} r={(v.d / 2) * S} />;
  if (kind === 'pipe') body = <path fillRule="evenodd" d={`M${cx - (v.D / 2) * S} ${Y(v.D / 2)}a${(v.D / 2) * S} ${(v.D / 2) * S} 0 1 0 ${v.D * S} 0a${(v.D / 2) * S} ${(v.D / 2) * S} 0 1 0 ${-v.D * S} 0ZM${cx - (v.di / 2) * S} ${Y(v.D / 2)}a${(v.di / 2) * S} ${(v.di / 2) * S} 0 1 0 ${v.di * S} 0a${(v.di / 2) * S} ${(v.di / 2) * S} 0 1 0 ${-v.di * S} 0Z`} />;
  if (kind === 'tube') body = <path fillRule="evenodd" d={`M${X(-v.B / 2)} ${Y(v.H)}h${v.B * S}v${v.H * S}h${-v.B * S}ZM${X(-v.B / 2 + v.t)} ${Y(v.H - v.t)}v${(v.H - 2 * v.t) * S}h${(v.B - 2 * v.t) * S}v${-(v.H - 2 * v.t) * S}Z`} />;
  if (kind === 'tee') body = <path d={`M${X(-v.bf / 2)} ${Y(v.hw + v.tf)}h${v.bf * S}v${v.tf * S}h${-((v.bf - v.tw) / 2) * S}v${v.hw * S}h${-v.tw * S}v${-v.hw * S}h${-((v.bf - v.tw) / 2) * S}Z`} />;
  return (
    <figure className="ml-fig">
      <svg viewBox="0 0 360 152" role="img" aria-label={`단면 그림, 도심은 바닥에서 ${n(yb, 2)} mm`}>
        <g fill="#dbeafe" stroke={COL.a} strokeWidth={1.4}>{body}</g>
        <line x1={40} x2={320} y1={Y(yb)} y2={Y(yb)} stroke={COL.b} strokeDasharray="5 3" />
        <text x={322} y={Y(yb) + 3} fontSize="9" fill={COL.b}>중립축</text>
        <text x={36} y={Y(yb) - 4} fontSize="9" fill={COL.b}>ȳ {n(yb, 2)}</text>
        <path d={`M300 18 v18`} stroke={COL.ink} strokeWidth={1.6} /><path d="M300 40 l-4 -7 h8 Z" fill={COL.ink} />
        <text x={306} y={24} fontSize="9" fill={COL.text}>하중</text>
      </svg>
    </figure>
  );
}

// ─────────────────────────── 인장·열팽창 ───────────────────────────
export function TabAxial() {
  const [matId, setMatId] = useState('steel');
  const [areaMode, setAreaMode] = useState<'d' | 'A'>('d');
  const t = useDraft({ F: 5000, d: 10, A: 58, L: 1000 });
  const m = mat(matId);
  const A = areaMode === 'd' ? (Math.PI * t.v.d ** 2) / 4 : t.v.A;
  const r = tension(t.v.F, A, t.v.L, m.E, m.nu, areaMode === 'd' ? t.v.d : undefined, m.sy);
  const [tm, setTm] = useState('steel');
  const h = useDraft({ L: 10000, dT: 30, gap: 0, A: 500 });
  const hm = mat(tm);
  const q = thermal(hm.alpha, h.v.L, h.v.dT, hm.E, h.v.gap, h.v.A > 0 ? h.v.A : undefined, hm.sy);
  const loadT = (id: string, mode: 'd' | 'A', v: Partial<{ F: number; d: number; A: number; L: number }>) => { setMatId(id); setAreaMode(mode); t.load(v); };
  const loadH = (id: string, v: Partial<{ L: number; dT: number; gap: number; A: number }>) => { setTm(id); h.load(v); };
  const exag = r.ok ? clamp(r.delta * 400, 0, 90) : 0;
  return (
    <>
      <Sec id="ml-ten-h" title="인장 — 당기면 얼마나 늘어나나">
        <Presets items={[
          { label: '강봉 Ø10 · 1 m · 5 kN', sub: 'MD04 풀이 ① → 63.66 MPa · 0.318 mm', on: () => loadT('steel', 'd', { F: 5000, d: 10, L: 1000 }) },
          { label: 'M10 볼트 10 kN · 50 mm', sub: 'MD04 풀이 ② → 172.4 MPa · 0.0431 mm', on: () => loadT('steel', 'A', { F: 10000, A: 58, L: 50 }) },
          { label: '100 mm² · 2 m · 10 kN', sub: 'MD04 q5 → 1.0 mm', on: () => loadT('steel', 'A', { F: 10000, A: 100, L: 2000 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>막대</legend>
          <Seg label="재료" value={matId} onChange={setMatId} options={MATS.map((x) => ({ v: x.id, label: x.label }))} cols={4} />
          <Slider label="하중 F" unit="N" value={Number.isFinite(t.v.F) ? t.v.F : 0} min={0} max={50000} step={100} onChange={(v) => t.load({ F: v })} />
          <NumField id="ml-ten-f" label="하중 F (직접)" unit="N" value={t.d.F} onChange={t.set('F')} />
          <Seg label="단면 넣는 법" value={areaMode} onChange={setAreaMode} options={[{ v: 'd', label: '둥근 봉 지름' }, { v: 'A', label: '넓이 직접 (볼트 Aₛ)' }]} />
          <div className="conv-row2">
            {areaMode === 'd' ? <NumField id="ml-ten-d" label="지름 d" unit="mm" value={t.d.d} onChange={t.set('d')} /> : <NumField id="ml-ten-a" label="넓이 A" unit="mm²" value={t.d.A} onChange={t.set('A')} />}
            <NumField id="ml-ten-l" label="길이 L" unit="mm" value={t.d.L} onChange={t.set('L')} />
          </div>
          <p className="muted small ml-p">E = {n(m.E, 0)} MPa{m.sy ? ` · 항복 ${m.sy} MPa(계산용)` : ''}</p>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <figure className="ml-fig">
              <svg viewBox="0 0 360 70" role="img" aria-label={`늘음 ${n(r.delta, 3)} mm (그림은 부풀림)`}>
                <rect x={8} y={14} width={10} height={42} fill="url(#ml-hatch2)" stroke={COL.ink} />
                <defs><pattern id="ml-hatch2" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke={COL.axis} strokeWidth="2" /></pattern></defs>
                <rect x={18} y={28} width={220} height={14} fill="#e2e8f0" stroke={COL.axis} strokeDasharray="3 2" />
                <rect x={18} y={28} width={220 + exag} height={14} fill={r.ratio !== undefined && r.ratio >= 1 ? '#fecaca' : '#bfdbfe'} stroke={COL.a} />
                <line x1={238 + exag} x2={238 + exag + 26} y1={35} y2={35} stroke={COL.b} strokeWidth={2.5} />
                <path d={`M${238 + exag + 32} 35 l-8 -5 v10 Z`} fill={COL.b} />
                <text x={238} y={60} fontSize="9" fill={COL.text}>δ {n(r.delta, 3)} mm (부풀린 그림)</text>
              </svg>
            </figure>
            <Hero label="늘음 δ" value={n(r.delta, 4)} unit="mm" testId="ml-ten-delta" sub={`σ ${n(r.sigma, 2)} MPa · ε ${sci(r.eps, 3)}`} tone={r.ratio !== undefined && r.ratio >= 1 ? 'bad' : undefined} />
            {r.ratio !== undefined && <Verdict ok={r.ratio < 1}>항복의 {n(r.ratio * 100, 0)} % — {r.ratio < 1 ? '하중을 빼면 제자리로 돌아와요.' : '영구히 늘어나요. 후크 법칙이 더는 안 맞아요.'}</Verdict>}
            <Steps steps={r.steps} formula="σ = F ÷ A · ε = σ ÷ E · δ = FL ÷ (AE)" />
          </>
        )}
      </Sec>

      <Sec id="ml-th-h" title="열팽창 — 데우면 늘고, 막으면 힘이 된다">
        <Presets items={[
          { label: '강관 10 m · 30 K', sub: 'MD06 → 3.6 mm (SUS 5.1 · PVC 21)', on: () => loadH('steel', { L: 10000, dT: 30, gap: 0, A: 0 }) },
          { label: '강 완전 구속 50 K · 500 mm²', sub: 'MD06 → 120 MPa · 60 kN', on: () => loadH('steel', { L: 1000, dT: 50, gap: 0, A: 500 }) },
          { label: '틈 0.3 mm · 1 m · 50 K', sub: 'MD06 풀이 ① → 60 MPa', on: () => loadH('steel', { L: 1000, dT: 50, gap: 0.3, A: 0 }) },
          { label: 'PVC 구속 30 K', sub: 'MD06 → 6.3 MPa', on: () => loadH('pvc', { L: 1000, dT: 30, gap: 0, A: 0 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>배관·막대</legend>
          <Seg label="재료" value={tm} onChange={setTm} options={MATS.map((x) => ({ v: x.id, label: x.label }))} cols={4} />
          <div className="conv-row2">
            <NumField id="ml-th-l" label="길이 L" unit="mm" value={h.d.L} onChange={h.set('L')} />
            <NumField id="ml-th-dt" label="온도 변화 ΔT" unit="K" value={h.d.dT} onChange={h.set('dT')} />
            <NumField id="ml-th-gap" label="빈 틈 (0 = 꽉 막힘)" unit="mm" value={h.d.gap} onChange={h.set('gap')} />
            <NumField id="ml-th-a" label="단면적 (힘 보기, 선택)" unit="mm²" value={h.d.A} onChange={h.set('A')} />
          </div>
          <p className="muted small ml-p">α = {n(hm.alpha * 1e6, 0)} × 10⁻⁶ /K · E = {n(hm.E, 0)} MPa</p>
        </fieldset>
        {!q.ok ? <Errors errors={q.errors} /> : (
          <>
            <Hero label="자유롭게 늘어나는 길이" value={n(q.free, 2)} unit="mm" testId="ml-th-free" sub={`막히면 응력 ${n(Math.abs(q.sigma), 1)} MPa${q.force ? ` · 힘 ${n(q.force / 1000, 1)} kN` : ''}`} />
            {hm.sy && q.sigma !== 0 && <Verdict ok={Math.abs(q.sigma) < hm.sy}>막혔을 때 응력은 항복 {hm.sy} MPa 의 {n((Math.abs(q.sigma) / hm.sy) * 100, 0)} %{Math.abs(q.sigma) >= hm.sy ? ' — 휘거나 좌굴해요. 신축 이음·루프가 필요해요.' : '.'}</Verdict>}
            <Steps steps={q.steps} formula="δ = α L ΔT · σ = E α ΔT (완전 구속) · σ = E (δ − 틈) ÷ L" />
          </>
        )}
      </Sec>
    </>
  );
}

// ─────────────────────────── 동력–토크–축 ───────────────────────────
export function TabShaft() {
  const [mode, setMode] = useState<'PN' | 'T'>('PN');
  const x = useDraft({ PkW: 2.2, rpm: 1740, TNm: 12.07, d: 20, di: 0, tauA: 40, L: 500, G: 80000 });
  const r = shaft({ mode, ...x.v });
  const ld = (m: 'PN' | 'T', v: Partial<typeof x.v>) => { setMode(m); x.load(v); };
  return (
    <Sec id="ml-sh-h" title="동력 · 회전수 → 토크 → 축 지름">
      <Presets items={[
        { label: '펌프 2.2 kW · 1,740 rpm', sub: 'MD07 → 12.07 N·m · τ 7.68 MPa', on: () => ld('PN', { PkW: 2.2, rpm: 1740, d: 20, di: 0, tauA: 40, L: 500, G: 80000 }) },
        { label: '지름 설계 τ_a 40 MPa', sub: 'MD07 풀이 ① → d ≥ 11.54 mm', on: () => ld('PN', { PkW: 2.2, rpm: 1740, tauA: 40 }) },
        { label: '5.5 kW · 1,450 rpm', sub: 'MD07 q1 → 36.2 N·m', on: () => ld('PN', { PkW: 5.5, rpm: 1450 }) },
        { label: '100 N·m · Ø25', sub: 'MD07 q4 → 32.6 MPa', on: () => ld('T', { TNm: 100, d: 25, di: 0 }) },
        { label: '중공축 40 / 30', sub: 'MD07 → 꽉 찬 축과 τ 비교', on: () => ld('PN', { d: 40, di: 30 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>동력과 축</legend>
        <Seg label="무엇을 아나요" value={mode} onChange={setMode} options={[{ v: 'PN', label: '동력·회전수' }, { v: 'T', label: '토크 직접' }]} />
        <div className="conv-row2">
          {mode === 'PN' ? (<>
            <NumField id="ml-sh-p" label="동력 P" unit="kW" value={x.d.PkW} onChange={x.set('PkW')} />
            <NumField id="ml-sh-n" label="회전수 N" unit="rpm" value={x.d.rpm} onChange={x.set('rpm')} />
          </>) : <NumField id="ml-sh-t" label="토크 T" unit="N·m" value={x.d.TNm} onChange={x.set('TNm')} />}
          <NumField id="ml-sh-d" label="축 지름 d" unit="mm" value={x.d.d} onChange={x.set('d')} />
          <NumField id="ml-sh-di" label="안지름 (속 빈 축, 0 = 꽉 참)" unit="mm" value={x.d.di} onChange={x.set('di')} />
          <NumField id="ml-sh-ta" label="허용 전단 τ_a" unit="MPa" value={x.d.tauA} onChange={x.set('tauA')} />
          <NumField id="ml-sh-l" label="길이 (비틀림각)" unit="mm" value={x.d.L} onChange={x.set('L')} />
          <NumField id="ml-sh-g" label="전단 탄성 계수 G" unit="MPa" value={x.d.G} onChange={x.set('G')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="토크 T" value={n(r.T, 2)} unit="N·m" testId="ml-sh-t" sub={r.tau !== undefined ? `축 표면 전단 τ ${n(r.tau, 2)} MPa` : undefined} />
          <Out items={[
            ...(r.tau !== undefined ? [{ k: '전단 응력 τ', v: n(r.tau, 2), u: 'MPa', id: 'ml-sh-tau' }] : []),
            ...(r.dMin !== undefined ? [{ k: '필요 지름 (꽉 찬 축)', v: n(r.dMin, 2), u: 'mm', id: 'ml-sh-dmin' }] : []),
            ...(r.phi !== undefined ? [{ k: '비틀림각 φ', v: n((r.phi * 180) / Math.PI, 3), u: '°' }] : []),
            ...(r.w !== undefined ? [{ k: '각속도 ω', v: n(r.w, 1), u: 'rad/s' }] : []),
          ]} />
          {r.tau !== undefined && x.v.tauA > 0 && <Verdict ok={r.tau <= x.v.tauA}>τ {n(r.tau, 2)} MPa 는 허용 {n(x.v.tauA, 0)} MPa 의 {n((r.tau / x.v.tauA) * 100, 0)} %예요.</Verdict>}
          <Steps steps={r.steps} formula="T = P ÷ ω = 9,549 P(kW) ÷ N · τ = 16T ÷ πd³ · φ = TL ÷ GJ" />
        </>
      )}
    </Sec>
  );
}
