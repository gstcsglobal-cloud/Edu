// 탭 — 보간 계산기(MA10): 표 두 줄 사이 값을 직선(또는 ln y 직선)으로.
import { useState } from 'react';
import { g, interp } from './calc';
import { Axes, Fig, lin, PAD, W, H } from './plot';
import { Errors, Hero, NumField, Presets, Seg, Steps, useDraft } from './ui';

export default function TabInterp() {
  const [mode, setMode] = useState<'lin' | 'log'>('lin');
  const [names, setNames] = useState({ x: '온도 (°C)', y: '밀도 (kg/m³)' });
  const o = useDraft({ x1: 30, y1: 995.65, x2: 40, y2: 992.22, x: 37 });
  const r = interp(o.n.x1, o.n.y1, o.n.x2, o.n.y2, o.n.x, mode);
  const load = (v: Parameters<typeof o.load>[0], m: 'lin' | 'log', nx: string, ny: string) => { o.load(v); setMode(m); setNames({ x: nx, y: ny }); };

  let fig = null;
  if (r.ok) {
    const xs = [o.n.x1, o.n.x2, o.n.x], ys = [o.n.y1, o.n.y2, r.y];
    const xl = Math.min(...xs), xh = Math.max(...xs), yl = Math.min(...ys), yh = Math.max(...ys);
    const mx = (xh - xl) * 0.15 || 1, my = (yh - yl) * 0.2 || 1;
    const x = lin(xl - mx, xh + mx, PAD.l, W - PAD.r, 5);
    const y = lin(yl - my, yh + my, H - PAD.b, PAD.t, 5);
    let d = '';
    for (let i = 0; i <= 40; i++) {
      const xv = xl - mx + ((xh - xl + 2 * mx) * i) / 40;
      const ri = interp(o.n.x1, o.n.y1, o.n.x2, o.n.y2, xv, mode);
      if (ri.ok) d += `${d ? 'L' : 'M'}${x(xv).toFixed(1)},${y(ri.y).toFixed(1)}`;
    }
    fig = (
      <Fig title="보간 그림" caption={r.extrap ? '표 바깥(점선 구간)으로 늘린 값 — 외삽이에요.' : '두 점 사이를 이은 선 위에서 값을 읽어요.'}>
        <Axes x={x} y={y} xLabel={names.x} yLabel={names.y} />
        <path d={d} className={mode === 'lin' ? 'mth-curve' : 'mth-flame'} />
        <line x1={x(o.n.x)} x2={x(o.n.x)} y1={y(yl - my)} y2={y(r.y)} className="mth-dash" />
        <line x1={x(xl - mx)} x2={x(o.n.x)} y1={y(r.y)} y2={y(r.y)} className="mth-dash" />
        <circle cx={x(o.n.x1)} cy={y(o.n.y1)} r={4} className="mth-pt" />
        <circle cx={x(o.n.x2)} cy={y(o.n.y2)} r={4} className="mth-pt" />
        <circle cx={x(o.n.x)} cy={y(r.y)} r={5} className="mth-dot" />
        <text x={x(o.n.x) + 6} y={y(r.y) - 6} className="mth-lbl">{g(r.y, 5)}</text>
      </Fig>
    );
  }

  return (
    <section className="mth-sec" aria-labelledby="mth-i-h">
      <h2 id="mth-i-h" className="mth-h">보간 — 표 두 줄 사이의 값</h2>
      <Presets items={[
        { label: '물 밀도 37 °C', sub: 'MA10 → 993.25 kg/m³', on: () => load({ x1: 30, y1: 995.65, x2: 40, y2: 992.22, x: 37 }, 'lin', '온도 (°C)', '밀도 (kg/m³)') },
        { label: '펌프 표 120 L/min', sub: 'MA10 → 양정 27.6 m', on: () => load({ x1: 100, y1: 30, x2: 150, y2: 24, x: 120 }, 'lin', '유량 (L/min)', '양정 (m)') },
        { label: '두 점 교정 표시 50', sub: 'MA10 풀이 ① → 51.06 ppm', on: () => load({ x1: 2, y1: 0, x2: 96, y2: 100, x: 50 }, 'lin', '표시 (ppm)', '참값 (ppm)') },
        { label: '증기압 35 °C (로그)', sub: 'MA10 전문 → 5.600 kPa', on: () => load({ x1: 30, y1: 4.247, x2: 40, y2: 7.385, x: 35 }, 'log', '온도 (°C)', '증기압 (kPa)') },
      ]} />
      <fieldset className="conv-box">
        <legend>표 두 줄과 찾을 x</legend>
        <div className="conv-row2">
          <NumField id="mth-i-x1" label="x₁" unit="" value={o.d.x1} onChange={o.set('x1')} />
          <NumField id="mth-i-y1" label="y₁" unit="" value={o.d.y1} onChange={o.set('y1')} />
          <NumField id="mth-i-x2" label="x₂" unit="" value={o.d.x2} onChange={o.set('x2')} />
          <NumField id="mth-i-y2" label="y₂" unit="" value={o.d.y2} onChange={o.set('y2')} />
        </div>
        <NumField id="mth-i-x" label="찾을 x" unit="" value={o.d.x} onChange={o.set('x')} />
        <Seg label="보간 방법" value={mode} options={[{ v: 'lin', label: '선형(직선)' }, { v: 'log', label: '로그(ln y 직선)' }]} onChange={setMode} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label={`x = ${g(o.n.x, 5)} 에서`} value={g(r.y, 5)} unit="" sub={r.extrap ? '⚠ 표 바깥(외삽) — 가정이에요' : `두 값 사이 ✓ (간 몫 ${g(r.t, 3)})`} tone={r.extrap ? 'bad' : undefined} testId="mth-i-y" />
          {fig}
          <Steps steps={r.steps} formula={mode === 'lin' ? 'y = y₁ + (x − x₁)(y₂ − y₁) ÷ (x₂ − x₁)' : 'ln y = ln y₁ + (x − x₁)(ln y₂ − ln y₁) ÷ (x₂ − x₁)'} />
        </>
      )}
    </section>
  );
}
