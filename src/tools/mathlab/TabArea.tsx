// 탭 — 넓이 적산기(MA16): 트렌드에서 구간을 골라(양 끝 손잡이) 그래프 아래 넓이 = 흐른 양.
import { useMemo, useRef, useState } from 'react';
import { f, g, integrate, parseValues, SERIES, type IntMethod, type Series } from './calc';
import { Axes, Fig, Handle, lin, PAD, W, H } from './plot';
import { Hero, NumField, Seg, Steps, useDraft } from './ui';

export default function TabArea() {
  const [sid, setSid] = useState<string>(SERIES[0].id);
  const [method, setMethod] = useState<IntMethod>('trap');
  const [text, setText] = useState('40, 46, 52, 44, 38, 41');
  const dt = useDraft({ dt: 10 });
  const custom: Series | undefined = useMemo(() => {
    const v = parseValues(text).xs;
    if (v.length < 2 || !(dt.n.dt > 0)) return undefined;
    return { id: 'custom', label: '직접 넣기', sub: '', t: v.map((_, i) => i * dt.n.dt), y: v, kind: 'linear', tUnit: 'min', yUnit: 'L/min', yMax: Math.max(...v) * 1.2 };
  }, [text, dt.n.dt]);
  const s = sid === 'custom' ? custom : SERIES.find((z) => z.id === sid)!;
  const tEnd = s ? s.t[s.t.length - 1] : 1;
  const [ab, setAb] = useState<[number, number]>([0, SERIES[0].t[SERIES[0].t.length - 1]]);
  const svg = useRef<SVGSVGElement>(null);

  const pick = (id: string) => {
    setSid(id);
    const z = id === 'custom' ? custom : SERIES.find((q) => q.id === id)!;
    if (z) setAb([0, z.t[z.t.length - 1]]);
  };
  if (!s) {
    return (
      <section className="mth-sec" aria-labelledby="mth-a-h">
        <h2 id="mth-a-h" className="mth-h">넓이 적산 — 그래프 아래 넓이 = 흐른 양</h2>
        <Seg label="자료 고르기" value={sid} options={[...SERIES.map((z) => ({ v: z.id, label: z.label })), { v: 'custom', label: '직접 넣기' }]} onChange={pick} cols={1} />
        <CustomBox text={text} setText={setText} dt={dt} />
        <p className="warn small" role="alert">값을 두 개 이상, 간격은 0보다 크게 넣어 주세요.</p>
      </section>
    );
  }
  const a = Math.min(Math.max(0, ab[0]), tEnd), b = Math.min(Math.max(0, ab[1]), tEnd);
  const m: IntMethod = s.kind === 'step' ? 'left' : method;
  const r = integrate(s, a, b, m);
  const stepish = s.kind === 'step' || m === 'left';
  const x = lin(0, tEnd, PAD.l, W - PAD.r, 6);
  const y = lin(0, s.yMax, H - PAD.b, PAD.t, 5);
  const valAt = (t: number) => {
    let i = s.t.findIndex((ti, k) => k < s.t.length - 1 && t >= ti && t <= s.t[k + 1]);
    if (i < 0) i = s.t.length - 2;
    if (stepish) return s.y[i];
    return s.y[i] + ((t - s.t[i]) / (s.t[i + 1] - s.t[i])) * (s.y[i + 1] - s.y[i]);
  };
  // 선 그리기
  let line = '';
  for (let i = 0; i < s.t.length; i++) {
    if (stepish && i > 0) line += `L${x(s.t[i])},${y(s.y[i - 1])}`;
    line += `${i ? 'L' : 'M'}${x(s.t[i])},${y(s.y[i])}`;
  }
  // 넓이 다각형
  const lo = Math.min(a, b), hi = Math.max(a, b);
  let poly = `M${x(lo)},${y(0)} L${x(lo)},${y(valAt(lo))}`;
  for (let i = 0; i < s.t.length; i++) {
    const ti = s.t[i];
    if (ti <= lo || ti >= hi) continue;
    if (stepish) poly += ` L${x(ti)},${y(s.y[i - 1])}`;
    poly += ` L${x(ti)},${y(s.y[i])}`;
  }
  poly += ` L${x(hi)},${y(stepish ? valAt(hi - 1e-9) : valAt(hi))} L${x(hi)},${y(0)} z`;
  const snap = s.tUnit === 'h' ? 0.5 : sid === 'custom' ? dt.n.dt / 10 : 1;
  const setEnd = (i: 0 | 1, t: number) => {
    const v = Math.min(tEnd, Math.max(0, Math.round(t / snap) * snap));
    setAb(([p, q]) => (i === 0 ? [v, q] : [p, v]));
  };
  const tu = s.tUnit;
  const unitAmount = 'L';

  return (
    <section className="mth-sec" aria-labelledby="mth-a-h">
      <h2 id="mth-a-h" className="mth-h">넓이 적산 — 그래프 아래 넓이 = 흐른 양</h2>
      <Seg label="자료 고르기" value={sid} options={[...SERIES.map((z) => ({ v: z.id, label: z.label })), { v: 'custom', label: '직접 넣기' }]} onChange={pick} cols={1} />
      {sid === 'custom' ? <CustomBox text={text} setText={setText} dt={dt} /> : <p className="muted small" style={{ margin: 0 }}>{s.sub}</p>}
      {s.kind === 'linear' && <Seg label="넓이 셈법" value={method} options={[{ v: 'trap', label: '사다리꼴(점 사이 직선)' }, { v: 'left', label: '앞 값(직사각형)' }]} onChange={setMethod} />}
      <Fig title={`${s.label} — ${f(lo, 1)}~${f(hi, 1)} ${tu} 구간 넓이 ${f(r.total, 0)} L`} svgRef={svg}
        caption="아래 두 손잡이로 구간을 골라요(끌기·화살표 키). 칠한 넓이 = 유량 × 시간 = 흐른 양.">
        <Axes x={x} y={y} xLabel={`시간 (${tu})`} yLabel={`유량 (${s.yUnit})`} />
        <path d={poly} className="mth-fill" />
        <path d={line} className="mth-curve" />
        {s.t.map((t, i) => <circle key={i} cx={x(t)} cy={y(s.y[i])} r={3} className="mth-pt" />)}
        {Number.isFinite(r.avg) && (
          <g aria-hidden="true">
            <line x1={x(lo)} x2={x(hi)} y1={y(r.avg)} y2={y(r.avg)} className="mth-dash" />
            <text x={x(hi) - 2} y={y(r.avg) - 4} textAnchor="end" className="mth-lbl">평균 {g(r.avg, 3)}</text>
          </g>
        )}
        <Handle svgRef={svg} x={x(a)} y={H - PAD.b} label="구간 시작" valueText={`${f(a, 2)} ${tu}`} now={a} min={0} max={tEnd} orientation="horizontal"
          onDrag={(p) => setEnd(0, x.inv(p.x))} onKey={(dx, dy, big) => setEnd(0, a + (dx || dy) * snap * (big ? 10 : 1))} />
        <Handle svgRef={svg} x={x(b)} y={H - PAD.b} label="구간 끝" valueText={`${f(b, 2)} ${tu}`} now={b} min={0} max={tEnd} orientation="horizontal" color="var(--flame-fill)"
          onDrag={(p) => setEnd(1, x.inv(p.x))} onKey={(dx, dy, big) => setEnd(1, b + (dx || dy) * snap * (big ? 10 : 1))} />
      </Fig>
      <Hero label={`${f(lo, 2)} ~ ${f(hi, 2)} ${tu} (${f(r.minutes, 0)}분)`} value={f(r.total, 0)} unit={unitAmount}
        sub={`= ${g(r.total / 1000, 4)} m³ · 시간 가중 평균 ${Number.isFinite(r.avg) ? g(r.avg, 4) : '—'} ${s.yUnit}`} testId="mth-a-total" />
      <Steps formula={stepish ? '넓이 = Σ 값 × 시간 (계단)' : '넓이 = Σ (앞 값 + 뒤 값) ÷ 2 × 시간 (사다리꼴)'} steps={[
        ...r.pieces.slice(0, 10).map((p) => stepish
          ? `${f(p.t0, 2)}–${f(p.t1, 2)} ${tu}: ${g(p.y0, 4)} × ${f((p.t1 - p.t0) * (tu === 'h' ? 60 : 1), 2)} min = ${f(p.area, 1)} L`
          : `${f(p.t0, 2)}–${f(p.t1, 2)} ${tu}: (${g(p.y0, 4)} + ${g(p.y1, 4)}) ÷ 2 × ${f((p.t1 - p.t0) * (tu === 'h' ? 60 : 1), 2)} min = ${f(p.area, 1)} L`),
        ...(r.pieces.length > 10 ? [`… 나머지 ${r.pieces.length - 10}칸`] : []),
        `합 = ${f(r.total, 1)} L, 평균 = ${f(r.total, 1)} ÷ ${f(r.minutes, 1)} min = ${Number.isFinite(r.avg) ? g(r.avg, 4) : '—'} ${s.yUnit}`,
      ]} />
      {s.id === 'lng' && <p className="muted small" style={{ margin: 0 }}>세 값의 단순 평균 (30 + 50 + 30) ÷ 3 = 36.7 은 시간 가중을 빼서 틀려요.</p>}
    </section>
  );
}

function CustomBox({ text, setText, dt }: { text: string; setText: (s: string) => void; dt: ReturnType<typeof useDraft<'dt'>> }) {
  return (
    <fieldset className="conv-box">
      <legend>내 기록(유량 L/min, 같은 간격)</legend>
      <label className="conv-field" htmlFor="mth-a-text">
        <span className="calc-label">값(쉼표·줄바꿈으로 나눔)</span>
        <textarea id="mth-a-text" className="mth-text" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <NumField id="mth-a-dt" label="기록 간격" unit="min" value={dt.d.dt} onChange={dt.set('dt')} />
    </fieldset>
  );
}
