// 탭 — 접선 끌기(MA15): 곡선 위 점을 끌면 그 자리의 기울기(변화율)를 단위와 함께 읽는다. 아래는 리크 레이트 계산.
import { useRef, useState } from 'react';
import { CURVES, f, g, leakRate, secant } from './calc';
import { Axes, Fig, Handle, lin, PAD, W, H } from './plot';
import { Errors, Hero, NumField, Out, Presets, Range, Seg, Steps, useDraft } from './ui';

export default function TabTangent() {
  const [cid, setCid] = useState(CURVES[0].id);
  const c = CURVES.find((z) => z.id === cid)!;
  const [xs, setXs] = useState(c.start);
  const svg = useRef<SVGSVGElement>(null);
  const v = useDraft({ V: 50 });
  const span = c.x1 - c.x0;
  const clampX = (t: number) => Math.min(c.x1, Math.max(c.x0, Math.round(t * 1000 / span) * span / 1000));
  const x = lin(c.x0, c.x1, PAD.l, W - PAD.r, 6);
  const y = lin(c.y0, c.y1, H - PAD.b, PAD.t, 5);
  let d = '';
  for (let i = 0; i <= 120; i++) { const t = c.x0 + (span * i) / 120; d += `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(c.fn(t)).toFixed(1)}`; }
  const y0 = c.fn(xs), k = c.d(xs);
  const half = span * 0.22;
  const hs = [span / 10, span / 100, span / 1000];
  const pick = (id: string) => { const z = CURVES.find((q) => q.id === id)!; setCid(id); setXs(z.start); };
  const leak = c.id === 'rise' && v.n.V > 0 ? (v.n.V / 1000) * k : NaN;

  return (
    <>
      <section className="mth-sec" aria-labelledby="mth-tg-h">
        <h2 id="mth-tg-h" className="mth-h">접선 끌기 — 그 순간의 기울기</h2>
        <Seg label="곡선 고르기" value={cid} options={CURVES.map((z) => ({ v: z.id, label: z.label }))} onChange={pick} cols={1} />
        <p className="muted small" style={{ margin: 0 }}>{c.sub}</p>
        <Fig title={`${c.label} — ${c.xName} ${g(xs, 3)} ${c.xUnit} 에서 기울기 ${g(k, 3)} ${c.slopeUnit}`} svgRef={svg}
          caption="점을 곡선 따라 끌거나 화살표 키로. 초록 선 = 그 점의 접선.">
          <defs><clipPath id="mth-tg-clip"><rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} /></clipPath></defs>
          <Axes x={x} y={y} xLabel={`${c.xName} (${c.xUnit})`} yLabel={`${c.yName} (${c.yUnit})`} />
          <path d={d} className="mth-curve" />
          <line clipPath="url(#mth-tg-clip)" x1={x(xs - half)} y1={y(y0 - k * half)} x2={x(xs + half)} y2={y(y0 + k * half)} className="mth-good" />
          <Handle svgRef={svg} x={x(xs)} y={y(y0)} label={`곡선 위 점의 ${c.xName}`} valueText={`${g(xs, 3)} ${c.xUnit}, 기울기 ${g(k, 3)} ${c.slopeUnit}`}
            now={xs} min={c.x0} max={c.x1} orientation="horizontal"
            onDrag={(p) => setXs(clampX(x.inv(p.x)))} onKey={(dx, dy, big) => setXs(clampX(xs + (dx || dy) * span * (big ? 0.1 : 0.01)))} />
        </Fig>
        <Range id="mth-tg-x" label={`점의 ${c.xName}`} value={xs} min={c.x0} max={c.x1} step={span / 300} onChange={(t) => setXs(clampX(t))} text={`${g(xs, 3)} ${c.xUnit}`} />
        <Hero label={`${c.xName} ${g(xs, 3)} ${c.xUnit} 에서`} value={g(k, 3)} unit={c.slopeUnit} sub={`${c.yName} ${g(y0, 4)} ${c.yUnit}${c.id === 'eff' && Math.abs(k) < 0.05 ? ' · 기울기 ≈ 0 → 꼭대기(최대)' : ''}`} testId="mth-tg-k" />
        <table className="mth-table">
          <caption className="muted small">할선(두 점) 기울기 — 간격 h 를 줄이면 접선 기울기 {g(k, 4)} 에 다가가요</caption>
          <thead><tr><th scope="col">간격 h ({c.xUnit})</th><th scope="col">(f(x + h) − f(x)) ÷ h</th></tr></thead>
          <tbody>{hs.map((h) => <tr key={h}><td>{g(h, 3)}</td><td>{g(secant(c.fn, xs, h), 5)}</td></tr>)}</tbody>
        </table>
        {c.id === 'rise' && (
          <fieldset className="conv-box">
            <legend>이 기울기로 리크 레이트</legend>
            <NumField id="mth-tg-v" label="잠근 부피 V" unit="L" value={v.d.V} onChange={v.set('V')} />
            {Number.isFinite(leak) && <Out items={[{ k: 'Q = V × dP/dt', v: g(leak, 3), u: 'Pa·m³/s' }, { k: '같은 값', v: g(leak * 10, 3), u: 'mbar·L/s' }]} />}
          </fieldset>
        )}
      </section>
      <Leak />
    </>
  );
}

function Leak() {
  const o = useDraft({ V: 10, dP: 2000, dt: 600 });
  const r = leakRate(o.n.V, o.n.dP, o.n.dt);
  return (
    <section className="mth-sec" aria-labelledby="mth-lk-h">
      <h2 id="mth-lk-h" className="mth-h">압력 상승 시험 — 리크 레이트 Q = V·ΔP/Δt</h2>
      <Presets items={[
        { label: '10 L 배관 · 10분에 2 kPa', sub: 'MA15 현장 → 0.033 Pa·m³/s', on: () => o.load({ V: 10, dP: 2000, dt: 600 }) },
        { label: '50 L 반응실 · 5분 10→70 Pa', sub: '풀이 ① → 0.010 Pa·m³/s', on: () => o.load({ V: 50, dP: 60, dt: 300 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>시험 기록</legend>
        <div className="mth-row3">
          <NumField id="mth-lk-v" label="부피" unit="L" value={o.d.V} onChange={o.set('V')} />
          <NumField id="mth-lk-p" label="상승 ΔP" unit="Pa" value={o.d.dP} onChange={o.set('dP')} />
          <NumField id="mth-lk-t" label="시간 Δt" unit="s" value={o.d.dt} onChange={o.set('dt')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="리크 레이트" value={g(r.paM3s, 3)} unit="Pa·m³/s" sub={`= ${g(r.mbarLs, 3)} mbar·L/s · 상승률 ${f(r.rate, 3)} Pa/s`} testId="mth-lk-q" />
          <Steps steps={r.steps} formula="Q = V × ΔP ÷ Δt (1 Pa·m³/s = 10 mbar·L/s)" />
        </>
      )}
    </section>
  );
}
