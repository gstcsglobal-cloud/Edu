// 탭 — c_p(T) 그래프(TH05): chem 엔진의 다항식으로 비열이 온도에 따라 어떻게 오르는지, 상수 비열이 열을 얼마나 덜 잡는지.
import { useState } from 'react';
import type { Species } from '../../engine';
import { SPECIES, cpAt, cpCurve, heatUp, type HeatOk } from './cpt';
import { f } from './fmt';
import { Axes, C, scales, ticks, type Frame } from './plot';
import { Errors, Hero, NumField, Out, Presets, Sec, SeeAlso, Seg, Steps, useDraft } from './ui';

const W = 340, H = 250, TLO = 300, THI = 2500;

function Chart({ id, r, cpConst }: { id: Species; r?: HeatOk; cpConst: number }) {
  const pts = cpCurve(id, TLO, THI);
  const ys = pts.map((p) => p[1]).concat(Number.isFinite(cpConst) ? [cpConst] : []);
  const lo = Math.min(...ys), hi = Math.max(...ys);
  const pad = Math.max((hi - lo) * 0.15, 0.05);
  const fr: Frame = { W, H, ML: 42, MR: 14, MT: 22, MB: 32, x0: TLO, x1: THI, y0: Math.max(0, lo - pad), y1: hi + pad };
  const { sx, sy, path } = scales(fr);
  let band = '', rect = '';
  if (r) {
    const a = Math.max(TLO, r.T1), b = Math.min(THI, r.T2);
    if (b > a) {
      const seg: [number, number][] = [];
      for (let i = 0; i <= 40; i++) { const T = a + ((b - a) * i) / 40; seg.push([T, cpAt(id, T).mass]); }
      band = `${path(seg)} L${sx(b)},${sy(cpConst)} L${sx(a)},${sy(cpConst)} Z`;
      rect = `M${sx(a)},${sy(cpConst)} L${sx(b)},${sy(cpConst)}`;
    }
  }
  return (
    <figure className="hl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${id} 의 c_p(T) 곡선 300–2,500 K. 점선 = 상수 c_p ${f(cpConst, 3)}.`}>
        <Axes fr={fr} xLabel="온도 T [K]" yLabel="c_p [kJ/(kg·K)]" xt={ticks(TLO, THI, 5)} yt={ticks(fr.y0, fr.y1, 4)}>
          {band && <path d={band} fill={C.orange} fillOpacity="0.18" />}
          <path d={path(pts)} fill="none" stroke={C.ink} strokeWidth="2.2" />
          {Number.isFinite(cpConst) && cpConst > fr.y0 && cpConst < fr.y1 && (
            <>
              <line x1={sx(TLO)} y1={sy(cpConst)} x2={sx(THI)} y2={sy(cpConst)} stroke={C.blue} strokeWidth="1.4" strokeDasharray="6 3" />
              {rect && <path d={rect} stroke={C.blue} strokeWidth="3" />}
              <text x={sx(THI) - 2} y={sy(cpConst) + 12} fontSize="9.5" fill={C.blue} textAnchor="end" fontWeight="700">상수 {f(cpConst, 3)}</text>
            </>
          )}
          {r && r.T1 >= TLO && <text x={sx(r.T1)} y={sy(fr.y0) - 4} fontSize="9" fill={C.orange}>T₁</text>}
          {r && r.T2 <= THI && <text x={sx(r.T2)} y={sy(fr.y0) - 4} fontSize="9" fill={C.orange} textAnchor="end">T₂</text>}
        </Axes>
      </svg>
      <figcaption>T₁ ~ T₂ 에서 곡선 아래 넓이 = 데우는 데 드는 진짜 열, 굵은 파란 선 아래 = 상수 c_p 로 잡은 열. 그 사이 주황 넓이가 상수 비열이 빠뜨린 열이에요(세로축은 0 부터가 아니에요 · 300 K 아래는 그림 밖).</figcaption>
    </figure>
  );
}

export default function TabCp() {
  const [id, setId] = useState<Species>('N2');
  const d = useDraft({ T1: 25, T2: 1000, cp: 1.04 });
  const r = heatUp(id, d.n.T1, d.n.T2, d.n.cp);
  const at = [298.15, 1000, 2000].map((T) => ({ T, ...cpAt(id, T) }));
  return (
    <Sec id="hl-cp" title="c_p(T) — 뜨거울수록 비열이 커진다">
      <Presets items={[
        { label: 'N2 25 → 300 °C', sub: 'TH05 → 288.8 vs 286.0 (약 1 %)', on: () => { setId('N2'); d.load({ T1: 25, T2: 300, cp: 1.04 }); } },
        { label: 'N2 25 → 1,000 °C', sub: 'TH05 → 1,091 vs 1,014 (7.1 %) · 평균 1.119', on: () => { setId('N2'); d.load({ T1: 25, T2: 1000, cp: 1.04 }); } },
        { label: 'CO2 25 → 1,000 °C', sub: '세 원자 기체는 더 가파르게', on: () => { setId('CO2'); d.load({ T1: 25, T2: 1000, cp: 0.846 }); } },
        { label: 'Ar 은 평평', sub: 'TH05 → 20.79 J/(mol·K), k 1.67', on: () => { setId('Ar'); d.load({ T1: 25, T2: 1000, cp: 0.52 }); } },
      ]} />
      <Seg label="화학종" value={id} options={SPECIES.map((s) => ({ v: s.id, label: s.label }))} onChange={setId} cols={3} />
      <Chart id={id} r={r.ok ? r : undefined} cpConst={d.n.cp} />
      <table className="hl-table">
        <caption>{id} 비열(엔진 다항식)</caption>
        <thead><tr><th scope="col">T</th><th scope="col">J/(mol·K)</th><th scope="col">kJ/(kg·K)</th><th scope="col">k</th></tr></thead>
        <tbody>
          {at.map((x) => (
            <tr key={x.T}><th scope="row">{f(x.T, 2)} K</th><td data-testid={`hl-cp-${Math.round(x.T)}`}>{f(x.mol, 2)}</td><td>{f(x.mass, 3)}</td><td>{x.k.toFixed(2)}</td></tr>
          ))}
        </tbody>
      </table>
      <fieldset className="conv-box">
        <legend>데우는 열 비교(1 kg)</legend>
        <div className="hl-row3">
          <NumField id="hl-cp-t1" label="처음 T₁" unit="°C" value={d.d.T1} onChange={d.set('T1')} />
          <NumField id="hl-cp-t2" label="나중 T₂" unit="°C" value={d.d.T2} onChange={d.set('T2')} />
          <NumField id="hl-cp-c" label="비교할 상수 c_p" unit="kJ/kg·K" value={d.d.cp} onChange={d.set('cp')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="상수 c_p 의 오차" value={f(r.err * 100, 1)} unit="%" sub={`다항식 ${f(r.qPoly, 1)} kJ/kg vs 상수 ${f(r.qConst, 1)} kJ/kg`} testId="hl-cp-err" />
          <Out items={[
            { k: '다항식 열', v: f(r.qPoly, 1), u: 'kJ/kg', id: 'hl-cp-q' },
            { k: '상수 c_p 열', v: f(r.qConst, 1), u: 'kJ/kg' },
            { k: '평균 c_p', v: f(r.cpMean, 3), u: 'kJ/(kg·K)', id: 'hl-cp-mean' },
            { k: `k (${f(r.T2, 0)} K)`, v: f(r.b.k, 2) },
          ]} />
          <Steps steps={r.steps} formula="q = ∫c_p(T) dT = [h(T₂) − h(T₁)] ÷ M   ·   평균 c_p = q ÷ ΔT   ·   k = c_p/(c_p − R̄)" />
        </>
      )}
      <SeeAlso items={[{ href: '#/sim', label: '화염 시뮬레이터', sub: '같은 엔진으로 단열 화염 온도' }]} />
    </Sec>
  );
}
