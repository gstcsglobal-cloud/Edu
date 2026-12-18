// 탭 — 퍼지 시뮬레이터(MA11): 부피·유량 → τ = V/Q, C = C₀ e^(−t/τ), LEL 선과 목표 선.
import { useRef, useState } from 'react';
import { f, g, LEL_GASES, purge, purgeFrac, tauFromHalf } from './calc';
import { Axes, Fig, Handle, lin, logs, PAD, W, H } from './plot';
import { Errors, Hero, NumField, Out, Presets, Seg, Steps, useDraft } from './ui';

export default function TabPurge() {
  const o = useDraft({ V: 50, Q: 100, C0: 10, C: 0.1 });
  const [gas, setGas] = useState('ch4');
  const [ylog, setYlog] = useState(false);
  const [tSel, setTSel] = useState(0.5);
  const lel = LEL_GASES.find((z) => z.id === gas)!.lel;
  const r = purge(o.n.V, o.n.Q, o.n.C0, o.n.C, lel);
  const svg = useRef<SVGSVGElement>(null);
  const h = useDraft({ half: 30 });
  const tauH = tauFromHalf(h.n.half);

  let fig = null;
  if (r.ok) {
    const tMax = Math.max(r.t * 1.25, r.tau * 3);
    const x = lin(0, tMax, PAD.l, W - PAD.r, 5);
    const cMin = Math.min(o.n.C, lel * 0.25) / 3;
    const y = ylog ? logs(Math.max(cMin, o.n.C0 * 1e-6), o.n.C0 * 1.5, H - PAD.b, PAD.t) : lin(0, Math.max(o.n.C0, lel) * 1.1, H - PAD.b, PAD.t, 5);
    let d = '';
    for (let i = 0; i <= 100; i++) { const t = (tMax * i) / 100; d += `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(o.n.C0 * purgeFrac(t, r.tau)).toFixed(1)}`; }
    const ts = Math.min(tMax, Math.max(0, tSel));
    const cs = o.n.C0 * purgeFrac(ts, r.tau);
    const hline = (v: number, cls: string, label: string) => (v <= y.d1 && v >= Math.min(y.d0, y.d1)) ? (
      <g aria-hidden="true">
        <line x1={x(0)} x2={x(tMax)} y1={y(v)} y2={y(v)} className={cls} />
        <text x={x(tMax) - 2} y={y(v) - 4} textAnchor="end" className="mth-lbl">{label}</text>
      </g>
    ) : null;
    fig = (
      <>
        <Fig title={`퍼지 농도 곡선 — ${f(ts, 2)} 분에 ${g(cs, 3)} vol%`} svgRef={svg}
          caption={`빨간 점선 = LEL ${g(lel, 2)} vol%, 회색 점선 = 25 %LEL·목표. 점을 끌면 그 시각의 농도를 읽어요.${ylog ? ' 로그 눈금에서는 지수 감쇠가 직선이에요(MA05·MA08).' : ''}`}>
          <Axes x={x} y={y} xLabel="시간 (min)" yLabel="농도 (vol%)" />
          {hline(lel, 'mth-bad', `LEL ${g(lel, 2)}`)}
          {hline(lel * 0.25, 'mth-dash', '25 %LEL')}
          {hline(o.n.C, 'mth-dash', `목표 ${g(o.n.C, 3)}`)}
          <line x1={x(r.tau)} x2={x(r.tau)} y1={y(y.d0)} y2={y(o.n.C0 * Math.exp(-1))} className="mth-faint" aria-hidden="true" />
          <text x={x(r.tau) + 3} y={H - PAD.b - 4} className="mth-lbl" aria-hidden="true">τ</text>
          <path d={d} className="mth-curve" />
          <line x1={x(r.t)} x2={x(r.t)} y1={y(y.d0)} y2={y(o.n.C)} className="mth-dash" aria-hidden="true" />
          <Handle svgRef={svg} x={x(ts)} y={y(cs)} label="읽을 시각" valueText={`${f(ts, 2)} 분, ${g(cs, 3)} vol%`} now={ts} min={0} max={tMax} orientation="horizontal"
            onDrag={(p) => setTSel(Math.min(tMax, Math.max(0, x.inv(p.x))))} onKey={(dx, dy, big) => setTSel(Math.min(tMax, Math.max(0, ts + (dx || dy) * tMax * (big ? 0.1 : 0.01))))} />
        </Fig>
        <p className="muted small" style={{ margin: 0 }}>
          {f(ts, 2)} 분({f(ts * 60, 0)} s): 농도 <b>{g(cs, 3)} vol%</b> = 처음의 {g(purgeFrac(ts, r.tau) * 100, 3)} % · {g((cs / lel) * 100, 3)} %LEL · 흘린 부피 {g(ts / r.tau, 3)}배
        </p>
      </>
    );
  }

  return (
    <section className="mth-sec" aria-labelledby="mth-pu-h">
      <h2 id="mth-pu-h" className="mth-h">퍼지 — 부피·유량으로 농도 곡선</h2>
      <Presets items={[
        { label: '50 L · 100 LPM · 1/100', sub: 'MA11 → τ 0.5 min, 2.30 min', on: () => { o.load({ V: 50, Q: 100, C0: 10, C: 0.1 }); setTSel(0.5); } },
        { label: '필터 막힘 50 LPM', sub: '풀이 ① → 4.61 min', on: () => { o.load({ V: 50, Q: 50, C0: 10, C: 0.1 }); setTSel(2.3); } },
        { label: '1/1,000 까지', sub: '풀이 ① → 3.45 min', on: () => { o.load({ V: 50, Q: 100, C0: 10, C: 0.01 }); setTSel(2.3); } },
        { label: '부피 4배 흘리기', sub: 'chem L34 → 1.8 % 남음', on: () => { o.load({ V: 50, Q: 100, C0: 10, C: 0.1 }); setTSel(2); } },
      ]} />
      <fieldset className="conv-box">
        <legend>공간과 퍼지 유량</legend>
        <div className="conv-row2">
          <NumField id="mth-pu-v" label="부피 V" unit="L" value={o.d.V} onChange={o.set('V')} />
          <NumField id="mth-pu-q" label="N2 유량 Q" unit="L/min" value={o.d.Q} onChange={o.set('Q')} />
          <NumField id="mth-pu-c0" label="처음 농도 C₀" unit="vol%" value={o.d.C0} onChange={o.set('C0')} />
          <NumField id="mth-pu-c" label="목표 농도 C" unit="vol%" value={o.d.C} onChange={o.set('C')} />
        </div>
        <span className="calc-label">가스(폭발 하한 LEL, vol%)</span>
        <Seg label="가스" value={gas} options={LEL_GASES.map((z) => ({ v: z.id, label: z.label }))} onChange={setGas} />
        <Seg label="세로 눈금" value={ylog ? 'log' : 'lin'} options={[{ v: 'lin', label: '보통 눈금' }, { v: 'log', label: '로그 눈금' }]} onChange={(v) => setYlog(v === 'log')} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label={`목표 ${g(o.n.C, 3)} vol% 까지`} value={g(r.t, 3)} unit="min" sub={`${f(r.t * 60, 0)} s · 부피 ${g(r.n, 3)}배 흘리기`} testId="mth-pu-t" />
          <Out items={[
            { k: '시상수 τ = V/Q', v: g(r.tau, 3), u: 'min' },
            { k: '줄일 배수', v: g(r.ratio, 4), u: '배' },
            { k: `LEL ${g(lel, 2)} 아래로`, v: r.tLel !== undefined ? g(r.tLel, 3) : '처음부터', u: r.tLel !== undefined ? 'min' : '' },
            { k: '25 %LEL 아래로', v: o.n.C0 > lel * 0.25 ? g(r.tau * Math.log(o.n.C0 / (lel * 0.25)), 3) : '처음부터', u: o.n.C0 > lel * 0.25 ? 'min' : '' },
          ]} />
          {fig}
          <Steps steps={r.steps} formula="C = C₀ × e^(−t/τ), τ = V ÷ Q → t = τ × ln(C₀ ÷ C)" />
          <p className="warn small" style={{ margin: 0 }}>흔한 실수: «1/100 이니 τ × 100» (직선 착각) · «한 부피 흘리면 다 빠진다»(실제 63 %만) · ln 대신 log₁₀ 쓰기(시간이 절반도 안 되게 — 퍼지 부족).</p>
        </>
      )}
      <fieldset className="conv-box">
        <legend>반감기를 재서 τ 로 (MA11 풀이 ②)</legend>
        <NumField id="mth-pu-half" label="절반이 되는 데 걸린 시간" unit="s" value={h.d.half} onChange={h.set('half')} />
        {h.n.half > 0 && <Out items={[
          { k: 'τ = 반감기 ÷ ln 2', v: g(tauH, 3), u: 's' },
          { k: '1/100 까지', v: g(tauH * Math.log(100), 3), u: 's' },
        ]} />}
        <p className="muted small conv-hint">거꾸로 곱하면(τ = 30 × 0.693 = 20.8 s) 시간을 짧게 잡아요.</p>
      </fieldset>
    </section>
  );
}
