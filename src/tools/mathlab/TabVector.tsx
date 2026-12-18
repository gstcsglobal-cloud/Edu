// 탭 — 벡터 끌기(MA14): 화살표 두 개의 끝을 끌면 합 벡터(합력)가 바로 나온다. 아래는 슬링 각도와 줄 장력.
import { useRef, useState } from 'react';
import { comps, f, g, polar, resultant, sling } from './calc';
import { Axes, Fig, Handle, lin, PAD, W } from './plot';
import { NumField, Out, Presets, Range, Steps, useDraft } from './ui';

const XD: [number, number] = [-400, 900], YD: [number, number] = [-300, 600];
const K = (W - PAD.l - PAD.r) / (XD[1] - XD[0]);
const HV = Math.round((YD[1] - YD[0]) * K) + PAD.t + PAD.b;

function Arrow({ x0, y0, x1, y1, cls, label }: { x0: number; y0: number; x1: number; y1: number; cls: string; label: string }) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 1) return null;
  const hx = x1 - 10 * Math.cos(a), hy = y1 - 10 * Math.sin(a);
  return (
    <g aria-hidden="true">
      <line x1={x0} y1={y0} x2={hx} y2={hy} className={cls} />
      <path d={`M${x1},${y1} L${hx + 5 * Math.sin(a)},${hy - 5 * Math.cos(a)} L${hx - 5 * Math.sin(a)},${hy + 5 * Math.cos(a)} z`} className={`${cls}-head`} />
      <text x={x1 + 8 * Math.cos(a)} y={y1 + 8 * Math.sin(a) + 4} textAnchor={Math.cos(a) < -0.3 ? 'end' : 'start'} className="mth-lbl">{label}</text>
    </g>
  );
}

export default function TabVector() {
  const o = useDraft({ F1: 500, d1: 0, F2: 300, d2: 60 });
  const v1 = { F: o.n.F1, deg: o.n.d1 }, v2 = { F: o.n.F2, deg: o.n.d2 };
  const okv = [o.n.F1, o.n.d1, o.n.F2, o.n.d2].every(Number.isFinite);
  const r = resultant(okv ? [v1, v2] : []);
  const svg = useRef<SVGSVGElement>(null);
  const x = lin(XD[0], XD[1], PAD.l, W - PAD.r, 6);
  const y = lin(YD[0], YD[1], HV - PAD.b, PAD.t, 6);
  const c1 = comps(v1), c2 = comps(v2);
  const setTip = (i: 1 | 2, px: number, py: number) => {
    const cx = Math.min(XD[1], Math.max(XD[0], px)), cy = Math.min(YD[1], Math.max(YD[0], py));
    const p = polar(cx, cy);
    const F = Math.round(p.F / 5) * 5, deg = Math.round(p.deg);
    o.load(i === 1 ? { F1: F, d1: deg } : { F2: F, d2: deg });
  };
  const nudge = (i: 1 | 2, dx: number, dy: number, big: boolean) => {
    const c = i === 1 ? c1 : c2, s = big ? 50 : 10;
    setTip(i, c.x + dx * s, c.y + dy * s);
  };

  return (
    <>
      <section className="mth-sec" aria-labelledby="mth-v-h">
        <h2 id="mth-v-h" className="mth-h">벡터 끌기 — 두 힘의 합력</h2>
        <Presets items={[
          { label: '500 N @0° + 300 N @60°', sub: 'MA14 풀이 ① → 700 N, 21.8°', on: () => o.load({ F1: 500, d1: 0, F2: 300, d2: 60 }) },
          { label: '마주 보는 두 힘', sub: '500 N @0° + 500 N @180° → 0', on: () => o.load({ F1: 500, d1: 0, F2: 500, d2: 180 }) },
          { label: '직각 300·400 N', sub: '→ 500 N (3·4·5)', on: () => o.load({ F1: 300, d1: 0, F2: 400, d2: 90 }) },
        ]} />
        <Fig title={`힘 그림 — 합력 ${f(r.R, 0)} N, ${f(r.deg, 1)}°`} svgRef={svg} h={HV}
          caption="화살표 끝(동그라미)을 끌거나, 누른 뒤 화살표 키로 10 N 씩(Shift = 50 N). 점선 = 평행사변형.">
          <Axes x={x} y={y} xLabel="x (N)" yLabel="y (N)" h={HV} />
          <line x1={x(0)} x2={x(0)} y1={y(YD[0])} y2={y(YD[1])} className="mth-axis" aria-hidden="true" />
          <line x1={x(XD[0])} x2={x(XD[1])} y1={y(0)} y2={y(0)} className="mth-axis" aria-hidden="true" />
          {okv && <>
            <line x1={x(c1.x)} y1={y(c1.y)} x2={x(r.x)} y2={y(r.y)} className="mth-dash" aria-hidden="true" />
            <line x1={x(c2.x)} y1={y(c2.y)} x2={x(r.x)} y2={y(r.y)} className="mth-dash" aria-hidden="true" />
            <Arrow x0={x(0)} y0={y(0)} x1={x(r.x)} y1={y(r.y)} cls="mth-arR" label="R 합력" />
            <Arrow x0={x(0)} y0={y(0)} x1={x(c1.x)} y1={y(c1.y)} cls="mth-ar1" label="F₁" />
            <Arrow x0={x(0)} y0={y(0)} x1={x(c2.x)} y1={y(c2.y)} cls="mth-ar2" label="F₂" />
            <Handle svgRef={svg} x={x(c1.x)} y={y(c1.y)} r={7} label="F₁ 화살표 끝" valueText={`${f(o.n.F1, 0)} N, ${f(o.n.d1, 0)}도`} color="var(--accent)"
              onDrag={(p) => setTip(1, x.inv(p.x), y.inv(p.y))} onKey={(dx, dy, big) => nudge(1, dx, dy, big)} />
            <Handle svgRef={svg} x={x(c2.x)} y={y(c2.y)} r={7} label="F₂ 화살표 끝" valueText={`${f(o.n.F2, 0)} N, ${f(o.n.d2, 0)}도`} color="var(--flame-fill)"
              onDrag={(p) => setTip(2, x.inv(p.x), y.inv(p.y))} onKey={(dx, dy, big) => nudge(2, dx, dy, big)} />
          </>}
        </Fig>
        <fieldset className="conv-box">
          <legend>힘 두 개 (각도는 가로축에서 시계 반대 방향)</legend>
          <div className="conv-row2">
            <NumField id="mth-v-f1" label="F₁ 크기" unit="N" value={o.d.F1} onChange={o.set('F1')} />
            <NumField id="mth-v-d1" label="F₁ 각도" unit="°" value={o.d.d1} onChange={o.set('d1')} />
            <NumField id="mth-v-f2" label="F₂ 크기" unit="N" value={o.d.F2} onChange={o.set('F2')} />
            <NumField id="mth-v-d2" label="F₂ 각도" unit="°" value={o.d.d2} onChange={o.set('d2')} />
          </div>
        </fieldset>
        {okv && <>
          <Out items={[
            { k: '합력 R', v: f(r.R, 1), u: 'N', id: 'mth-v-r' },
            { k: '방향', v: f(r.deg, 1), u: '°' },
            { k: 'Rx', v: f(r.x, 1), u: 'N' },
            { k: 'Ry', v: f(r.y, 1), u: 'N' },
          ]} />
          <p className="muted small" style={{ margin: 0 }}>그냥 더하면 {f(o.n.F1 + o.n.F2, 0)} N, 직각으로 보면 {f(Math.hypot(o.n.F1, o.n.F2), 0)} N — 둘 다 각도를 빼먹은 답이에요.</p>
          <Steps steps={r.steps} formula="Fx = F cos θ, Fy = F sin θ → R = √(Rx² + Ry²)" />
        </>}
      </section>
      <Sling />
    </>
  );
}

function Sling() {
  const [th, setTh] = useState(30);
  const o = useDraft({ W: 1000 });
  const s = sling(o.n.W, th);
  const cx = 170, top = 18, L = 110, rad = (th * Math.PI) / 180;
  const lx = cx - L * Math.sin(rad), rx = cx + L * Math.sin(rad), by = top + L * Math.cos(rad);
  return (
    <section className="mth-sec" aria-labelledby="mth-sl-h">
      <h2 id="mth-sl-h" className="mth-h">슬링 두 줄 — 벌어질수록 줄이 세게 당겨진다</h2>
      <fieldset className="conv-box">
        <legend>무게와 각도</legend>
        <NumField id="mth-sl-w" label="매단 무게" unit="N" value={o.d.W} onChange={o.set('W')} />
        <Range id="mth-sl-th" label="각 줄이 수직선에서 벌어진 각 θ" value={th} min={0} max={75} step={1} onChange={setTh} text={`${th}° (두 줄 사이 ${th * 2}°)`} />
      </fieldset>
      <figure className="mth-fig">
        <svg viewBox="0 0 340 170" role="img" aria-label={`슬링 그림, 각 줄 ${th}도, 장력 ${f(s.T, 0)} N`}>
          <circle cx={cx} cy={top} r={5} fill="var(--text)" />
          <line x1={cx} y1={top} x2={lx} y2={by} stroke="var(--accent)" strokeWidth={3} />
          <line x1={cx} y1={top} x2={rx} y2={by} stroke="var(--accent)" strokeWidth={3} />
          <line x1={cx} y1={top} x2={cx} y2={by + 8} className="mth-dash" />
          <rect x={Math.min(lx, cx - 30) - 6} y={by} width={Math.max(rx - lx, 60) + 12} height={26} rx={4} fill="var(--panel-2)" stroke="var(--text)" />
          <text x={cx} y={by + 18} textAnchor="middle" className="mth-lbl">{f(o.n.W, 0)} N</text>
          <text x={rx + 6} y={(top + by) / 2} className="mth-lbl">T = {f(s.T, 0)} N</text>
        </svg>
      </figure>
      {Number.isFinite(s.T) && <Out items={[
        { k: '각 줄 장력 T', v: f(s.T, 1), u: 'N', id: 'mth-sl-t' },
        { k: '무게의 몇 배', v: g(s.T / o.n.W, 3), u: '배' },
        { k: '안쪽으로 조이는 힘', v: f(s.squeeze, 0), u: 'N' },
        { k: '세로 성분(줄마다)', v: f(s.T * s.cos, 0), u: 'N' },
      ]} />}
      <table className="mth-table">
        <caption className="muted small">무게 {f(o.n.W, 0)} N 일 때 (MA14 현장 카드)</caption>
        <thead><tr><th scope="col">θ</th><th scope="col">두 줄 사이</th><th scope="col">각 줄 장력</th></tr></thead>
        <tbody>{[0, 30, 45, 60].map((t) => <tr key={t}><td>{t}°</td><td>{t * 2}°</td><td>{f(sling(o.n.W, t).T, 0)} N</td></tr>)}</tbody>
      </table>
    </section>
  );
}
