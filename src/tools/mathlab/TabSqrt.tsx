// 탭 — 차압–유량 √(MA09): 같은 노즐이면 Q ∝ √ΔP. 차압 4배 → 유량 2배.
import { useRef, useState } from 'react';
import { dpFor, g, sqrtFlow } from './calc';
import { Axes, Fig, Handle, lin, PAD, W, H } from './plot';
import { Errors, Hero, NumField, Presets, Seg, Steps, useDraft } from './ui';

type Mode = 'dp' | 'q';
const PU = ['kPa', 'bar', 'Pa'] as const;

export default function TabSqrt() {
  const [mode, setMode] = useState<Mode>('dp');
  const [pu, setPu] = useState<(typeof PU)[number]>('kPa');
  const o = useDraft({ Q1: 20, P1: 100, P2: 400, Q2: 30 });
  const r = mode === 'dp' ? sqrtFlow(o.n.Q1, o.n.P1, o.n.P2) : dpFor(o.n.Q1, o.n.P1, o.n.Q2);
  const svg = useRef<SVGSVGElement>(null);

  const ok = r.ok;
  const pMax = ok ? Math.max(o.n.P1 * 4, r.dP2 * 1.2) : 400;
  const qMax = ok ? o.n.Q1 * Math.sqrt(pMax / o.n.P1) * 1.15 : 50;
  const x = lin(0, pMax, PAD.l, W - PAD.r, 5);
  const y = lin(0, qMax, H - PAD.b, PAD.t, 5);
  const qOf = (p: number) => o.n.Q1 * Math.sqrt(Math.max(0, p) / o.n.P1);
  let d = '';
  if (ok) for (let i = 0; i <= 80; i++) { const p = (pMax * i) / 80; d += `${i ? 'L' : 'M'}${x(p).toFixed(1)},${y(qOf(p)).toFixed(1)}`; }
  const setP2 = (p: number) => {
    const v = Number(Math.min(pMax, Math.max(0, p)).toPrecision(3));
    if (mode === 'dp') o.load({ P2: v }); else o.load({ Q2: Number(qOf(v).toPrecision(3)) });
  };

  return (
    <section className="mth-sec" aria-labelledby="mth-s-h">
      <h2 id="mth-s-h" className="mth-h">차압–유량 — 유량은 차압의 제곱근</h2>
      <Presets items={[
        { label: '노즐 100 kPa·20 L/min', sub: 'MA09 → 400 kPa 면 40 L/min', on: () => { setMode('dp'); setPu('kPa'); o.load({ Q1: 20, P1: 100, P2: 400 }); } },
        { label: '사양 2 bar·10 L/min', sub: '풀이 ② → 3 bar 면 12.2', on: () => { setMode('dp'); setPu('bar'); o.load({ Q1: 10, P1: 2, P2: 3 }); } },
        { label: '15 L/min 을 내려면', sub: '풀이 ② → 4.5 bar', on: () => { setMode('q'); setPu('bar'); o.load({ Q1: 10, P1: 2, Q2: 15 }); } },
        { label: '유량 10 % 로 낮추면', sub: 'turndown → 차압 1 %', on: () => { setMode('q'); setPu('kPa'); o.load({ Q1: 100, P1: 100, Q2: 10 }); } },
      ]} />
      <fieldset className="conv-box">
        <legend>기준 점 (같은 노즐에서 잰 한 점)</legend>
        <span className="calc-label">압력 단위(두 점이 같으면 무엇이든)</span>
        <Seg label="압력 단위" value={pu} options={PU.map((v) => ({ v, label: v }))} onChange={setPu} />
        <div className="conv-row2">
          <NumField id="mth-s-q1" label="유량 Q₁" unit="L/min" value={o.d.Q1} onChange={o.set('Q1')} />
          <NumField id="mth-s-p1" label="차압 ΔP₁" unit={pu} value={o.d.P1} onChange={o.set('P1')} />
        </div>
      </fieldset>
      <fieldset className="conv-box">
        <legend>무엇을 구할까요</legend>
        <Seg label="구할 것" value={mode} options={[{ v: 'dp', label: '차압 → 유량' }, { v: 'q', label: '유량 → 필요한 차압' }]} onChange={setMode} />
        {mode === 'dp'
          ? <NumField id="mth-s-p2" label="새 차압 ΔP₂" unit={pu} value={o.d.P2} onChange={o.set('P2')} />
          : <NumField id="mth-s-q2" label="원하는 유량 Q₂" unit="L/min" value={o.d.Q2} onChange={o.set('Q2')} />}
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          {mode === 'dp'
            ? <Hero label="새 유량" value={g(r.Q2, 4)} unit="L/min" sub={`차압 ×${g(o.n.P2 / o.n.P1, 3)} → 유량 ×${g(r.Q2 / o.n.Q1, 3)}`} testId="mth-s-q" />
            : <Hero label="필요한 차압" value={g(r.dP2, 4)} unit={pu} sub={`유량 ×${g(o.n.Q2 / o.n.Q1, 3)} → 차압 ×${g(r.dP2 / o.n.P1, 3)}`} testId="mth-s-p" />}
          <Fig title="유량–차압 곡선" svgRef={svg} caption="파란 곡선 = Q ∝ √ΔP, 점선 = «비례»라고 착각한 직선. 점을 끌어도 돼요.">
            <Axes x={x} y={y} xLabel={`차압 (${pu})`} yLabel="유량 (L/min)" />
            <line x1={x(0)} y1={y(0)} x2={x(pMax)} y2={y(Math.min(qMax, (o.n.Q1 * pMax) / o.n.P1))} className="mth-dash" />
            <path d={d} className="mth-curve" />
            <circle cx={x(o.n.P1)} cy={y(o.n.Q1)} r={4} className="mth-pt" />
            <text x={x(o.n.P1) + 6} y={y(o.n.Q1) + 14} className="mth-lbl">기준</text>
            <Handle svgRef={svg} x={x(r.dP2)} y={y(r.Q2)} label="새 운전점의 차압" valueText={`${g(r.dP2, 3)} ${pu}, ${g(r.Q2, 3)} L/min`}
              orientation="horizontal" onDrag={(p) => setP2(x.inv(p.x))} onKey={(dx, dy, big) => setP2(r.dP2 + (dx || dy) * pMax * (big ? 0.05 : 0.01))} />
          </Fig>
          <Steps steps={r.steps} formula={mode === 'dp' ? 'Q₂ = Q₁ × √(ΔP₂ ÷ ΔP₁)' : 'ΔP₂ = ΔP₁ × (Q₂ ÷ Q₁)²'} />
          <p className="muted small" style={{ margin: 0 }}>유량 범위 10 : 1 이면 차압은 100 : 1 — 낮은 유량에서 차압식 유량계가 부정확해지는 이유예요(turndown).</p>
        </>
      )}
    </section>
  );
}
