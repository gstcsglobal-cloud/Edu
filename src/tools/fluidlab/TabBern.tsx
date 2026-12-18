// 탭 — 베르누이 관 시뮬레이터(FL05): 관 굵기를 끌면 구간마다 속도·정압·동압 막대가 바뀐다. 아래에 벤추리·피토관 거꾸로 풀기.
import { useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { bernoulli, fx, g, pitot, venturi, type BernSection } from './fluid';
import { Errors, NumField, Presets, Sec, Seg, Steps, useDraft } from './ui';

type Fluid = 'water' | 'air';
const CFG: Record<Fluid, { rho: number; qUnit: string; qToM3s: number; pUnit: string; pToPa: number; dMin: number; dMax: number; step: number; pv?: number }> = {
  water: { rho: 998.2, qUnit: 'L/s', qToM3s: 1 / 1000, pUnit: 'kPa(g)', pToPa: 1000, dMin: 10, dMax: 100, step: 1, pv: 2339 },
  air: { rho: 1.204, qUnit: 'm³/min', qToM3s: 1 / 60, pUnit: 'Pa(g)', pToPa: 1, dMin: 50, dMax: 500, step: 5 },
};
const NUM = ['①', '②', '③'];

// 그림 치수(viewBox 360 × 316)
const W = 360, CY = 72, HMAX = 56, TAPER = 18;
const SECW = W / 3;
const V_TOP = 166, V_H = 48; // 속도 막대
const P_TOP = 250, P_H = 52; // 압력 막대

export default function TabBern() {
  const [fluid, setFluid] = useState<Fluid>('water');
  const [ds, setDs] = useState<number[]>([50, 25, 50]);
  const s = useDraft({ q: 3.927, p1: 200 });
  const c = CFG[fluid];
  const q = s.n.q * c.qToM3s, p1 = s.n.p1 * c.pToPa;
  const r = bernoulli(ds, q, c.rho, p1);

  const setD = (k: number, v: number) => setDs((p) => p.map((x, i) => (i === k ? Math.min(c.dMax, Math.max(c.dMin, v)) : x)));
  const pickFluid = (fl: Fluid) => {
    setFluid(fl);
    if (fl === 'water') { setDs([50, 25, 50]); s.load({ q: 3.927, p1: 200 }); } else { setDs([300, 200, 300]); s.load({ q: 42.41, p1: -500 }); }
  };
  const load = (fl: Fluid, d: number[], qv: number, pv: number) => { setFluid(fl); setDs(d); s.load({ q: qv, p1: pv }); };

  return (
    <>
      <Sec id="fl-b-h" title="베르누이 관 — 굵기를 끌어 보세요">
        <Presets items={[
          { label: '물 2 → 8 m/s', sub: 'FL05 수평관 → 약 30 kPa 차', on: () => load('water', [50, 25, 50], 3.927, 200) },
          { label: '200 kPa, 2 → 6 m/s', sub: 'FL05 q5 → 184 kPa', on: () => load('water', [60, 34.64, 60], 5.655, 200) },
          { label: '덕트 공기 10 m/s', sub: 'FL05 동압 → 약 60 Pa', on: () => load('air', [300, 200, 300], 42.41, -500) },
          { label: '목을 아주 좁게', sub: '물이 끓는 곳(캐비테이션)', on: () => load('water', [50, 14, 50], 3.927, 50) },
        ]} />
        <fieldset className="conv-box">
          <legend>흐르는 것</legend>
          <Seg label="유체" value={fluid} onChange={pickFluid} options={[{ v: 'water', label: '물 (998 kg/m³)' }, { v: 'air', label: '공기 (1.20 kg/m³)' }]} />
          <div className="conv-row2">
            <NumField id="fl-b-q" label="유량 Q" unit={c.qUnit} value={s.d.q} onChange={s.set('q')} />
            <NumField id="fl-b-p" label="① 의 압력" unit={c.pUnit} value={s.d.p1} onChange={s.set('p1')} />
          </div>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <PipeFig fluid={fluid} ds={ds} secs={r.sections} pt={r.pt} c={c} onD={setD} />
            <div className="fl-sliders">
              {ds.map((d, k) => (
                <label key={k} className="sim-slider" htmlFor={`fl-b-d${k}`}>
                  <span>{NUM[k]} 안지름 <b className="num">{fx(d, 0)}</b> mm</span>
                  <input id={`fl-b-d${k}`} type="range" min={c.dMin} max={c.dMax} step={c.step} value={d}
                    onChange={(e) => setD(k, Number(e.target.value))} />
                </label>
              ))}
            </div>
            <BernTable secs={r.sections} c={c} />
            <Warn secs={r.sections} c={c} fluid={fluid} />
            <Steps closed steps={r.steps} formula="P + ½ρv² = 일정 (수평·손실 없음) · v = Q ÷ A" />
          </>
        )}
      </Sec>
      <Venturi />
      <Pitot />
    </>
  );
}

const pText = (pa: number, c: (typeof CFG)[Fluid]) => (c.pToPa === 1000 ? `${fx(pa / 1000, 1)} kPa` : `${fx(pa, 0)} Pa`);

function PipeFig({ fluid, ds, secs, pt, c, onD }: {
  fluid: Fluid; ds: number[]; secs: BernSection[]; pt: number; c: (typeof CFG)[Fluid]; onD: (k: number, v: number) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const hh = ds.map((d) => Math.max(4, (d / c.dMax) * HMAX));

  // 관 윤곽: 구간마다 평평하고, 경계에서 TAPER 만큼 비스듬히 이어진다
  const top: [number, number][] = [];
  ds.forEach((_, k) => {
    const x0 = k * SECW + (k === 0 ? 0 : TAPER / 2), x1 = (k + 1) * SECW - (k === 2 ? 0 : TAPER / 2);
    top.push([x0, CY - hh[k]], [x1, CY - hh[k]]);
  });
  const outline = `M${top.map(([x, y]) => `${x},${y}`).join(' L')} L${[...top].reverse().map(([x, y]) => `${x},${2 * CY - y}`).join(' L')} Z`;

  const vmax = Math.max(...secs.map((s) => s.v));
  const pmin = Math.min(0, ...secs.map((s) => s.ps)), pmax = Math.max(pt, 0);
  const py = (p: number) => P_TOP + P_H - ((p - pmin) / (pmax - pmin || 1)) * P_H;

  const toD = (e: RPointerEvent<SVGElement>) => {
    const box = svgRef.current!.getBoundingClientRect();
    const y = ((e.clientY - box.top) / box.height) * 316;
    const h = Math.min(HMAX, Math.max(2, CY - y));
    return Math.round(((h / HMAX) * c.dMax) / c.step) * c.step;
  };

  return (
    <figure className="fl-fig">
      <svg ref={svgRef} viewBox="0 0 360 316" role="img"
        aria-label={`관 구간 셋: ${secs.map((s, k) => `${NUM[k]} ${fx(ds[k], 0)} mm 에서 ${fx(s.v, 2)} m/s, 정압 ${pText(s.ps, c)}`).join(' · ')}`}>
        <defs>
          <pattern id="fl-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#ffedd5" /><line x1="0" y1="0" x2="0" y2="6" stroke="#f97316" strokeWidth="2.5" />
          </pattern>
        </defs>
        <path d={outline} fill={fluid === 'water' ? '#dbeafe' : '#eef2f7'} stroke="#1f2937" strokeWidth="2" strokeLinejoin="round" />
        {secs.map((s, k) => {
          const x0 = k * SECW + 10, x1 = (k + 1) * SECW - 10;
          const dur = Math.min(8, (0.5 * vmax) / s.v);
          return (
            <g key={k}>
              <line x1={x0} y1={CY} x2={x1} y2={CY} className="fl-flow" stroke={fluid === 'water' ? '#2563eb' : '#64748b'}
                strokeWidth="3" strokeDasharray="7 9" style={{ animationDuration: `${dur}s` }} />
              <text x={k * SECW + SECW / 2} y={CY + hh[k] + 16} textAnchor="middle" fontSize="12" fill="#1f2937">{NUM[k]} {fx(ds[k], 0)} mm</text>
            </g>
          );
        })}
        <text x="4" y="12" fontSize="11" fill="#5b6472">흐름 →</text>
        {ds.map((_, k) => {
          const cx = k * SECW + SECW / 2, cy = CY - hh[k];
          return (
            <g key={k} className={`fl-handle${drag === k ? ' on' : ''}`} style={{ touchAction: 'none' }}
              onPointerDown={(e) => { (e.currentTarget as Element).setPointerCapture(e.pointerId); setDrag(k); onD(k, toD(e)); }}
              onPointerMove={(e) => { if (drag === k) onD(k, toD(e)); }}
              onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
              <circle cx={cx} cy={cy} r="20" fill="transparent" />
              <circle cx={cx} cy={cy} r="9" fill="#fff" stroke="#2563eb" strokeWidth="3" />
              <path d={`M${cx - 4},${cy - 2} l4,-4 l4,4 M${cx - 4},${cy + 2} l4,4 l4,-4`} stroke="#2563eb" strokeWidth="1.6" fill="none" />
            </g>
          );
        })}

        <text x="4" y={V_TOP - 8} fontSize="12" fontWeight="700" fill="#1f2937">속도 v</text>
        {secs.map((s, k) => {
          const h = (s.v / vmax) * V_H, x = k * SECW + SECW / 2 - 18;
          return (
            <g key={k}>
              <rect x={x} y={V_TOP + V_H - h} width="36" height={h} fill="#f97316" rx="3" />
              <text x={x + 18} y={V_TOP + V_H - h - 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#c2410c">{fx(s.v, 2)} m/s</text>
            </g>
          );
        })}
        <line x1="0" x2={W} y1={V_TOP + V_H} y2={V_TOP + V_H} stroke="#c9d0d9" />

        <text x="4" y={P_TOP - 22} fontSize="12" fontWeight="700" fill="#1f2937">압력 — 정압(파랑) + 동압(빗금) = 전압</text>
        <line x1="0" x2={W} y1={py(pt)} y2={py(pt)} stroke="#6d28d9" strokeDasharray="5 4" />
        <text x={W - 2} y={py(pt) - 3} textAnchor="end" fontSize="10.5" fill="#6d28d9">전압 {pText(pt, c)} 일정</text>
        {pmin < 0 && <><line x1="0" x2={W} y1={py(0)} y2={py(0)} stroke="#1f2937" /><text x="2" y={py(0) - 3} fontSize="10" fill="#5b6472">0 (대기압)</text></>}
        {secs.map((s, k) => {
          const x = k * SECW + SECW / 2 - 18;
          const y0 = py(0), ys = py(s.ps), yt = py(pt);
          const bad = c.pv !== undefined && s.pAbs < c.pv;
          return (
            <g key={k}>
              <rect x={x} y={Math.min(y0, ys)} width="36" height={Math.abs(y0 - ys)} fill={bad ? '#b91c1c' : '#2563eb'} />
              <rect x={x} y={yt} width="36" height={Math.max(0, ys - yt)} fill="url(#fl-hatch)" stroke="#f97316" strokeWidth="1" />
              <text x={x + 18} y={P_TOP + P_H + 14} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={bad ? '#b91c1c' : '#1f2937'}>
                {bad ? '⚠ ' : ''}{pText(s.ps, c)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="muted small">파란 손잡이(↕)를 위아래로 끌거나 아래 막대로 굵기를 바꿔요. 굵기가 반이면 넓이는 ¼, 속도는 4배예요.</figcaption>
    </figure>
  );
}

function BernTable({ secs, c }: { secs: BernSection[]; c: (typeof CFG)[Fluid] }) {
  return (
    <table className="fl-table">
      <caption className="muted small">구간별 값 (정압은 게이지)</caption>
      <thead><tr><th scope="col">구간</th><th scope="col">안지름</th><th scope="col">속도</th><th scope="col">동압</th><th scope="col">정압</th></tr></thead>
      <tbody>
        {secs.map((s, k) => (
          <tr key={k}>
            <th scope="row">{NUM[k]}</th>
            <td>{fx(s.d * 1000, 0)} mm</td>
            <td>{fx(s.v, 2)} m/s</td>
            <td>{pText(s.pd, c)}</td>
            <td>{pText(s.ps, c)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Warn({ secs, c, fluid }: { secs: BernSection[]; c: (typeof CFG)[Fluid]; fluid: Fluid }) {
  const msgs: string[] = [];
  const low = secs.map((s, k) => ({ s, k })).filter(({ s }) => (c.pv !== undefined ? s.pAbs < c.pv : s.pAbs <= 0));
  if (low.length && fluid === 'water') msgs.push(`${low.map(({ k }) => NUM[k]).join('·')} 에서 절대 압력이 물의 증기압(20 °C 약 2.3 kPa)보다 낮아요 — 물이 끓어 기포가 생기고(캐비테이션) 이 식은 더 맞지 않아요(FL16).`);
  if (low.length && fluid === 'air') msgs.push('절대 압력이 0 아래로 나왔어요 — 실제로는 불가능한 조건이에요. 유량을 줄이거나 목을 넓혀요.');
  const vmax = Math.max(...secs.map((s) => s.v));
  if (fluid === 'air' && vmax > 100) msgs.push(`가장 빠른 곳이 ${fx(vmax, 0)} m/s — 음속의 약 30 %를 넘어 공기가 눌리는 효과(압축성)를 무시할 수 없어요(FL12).`);
  if (!msgs.length) return null;
  return <p className="warn small" role="status">{msgs.join(' ')}</p>;
}

function Venturi() {
  const s = useDraft({ dp: 14832.7, d1: 100, d2: 50, rho: 1000 });
  const r = venturi(s.n.dp, s.n.d1, s.n.d2, s.n.rho);
  return (
    <Sec id="fl-v-h" title="거꾸로 — 벤추리 차압으로 유량">
      <Presets items={[{ label: '수은 0.12 m, 100 → 50 mm', sub: 'FL05 풀이 ① → 11 L/s', on: () => s.load({ dp: 14832.7, d1: 100, d2: 50, rho: 1000 }) }]} />
      <fieldset className="conv-box">
        <legend>벤추리관</legend>
        <NumField id="fl-v-dp" label="입구–목 차압 ΔP" unit="Pa" value={s.d.dp} onChange={s.set('dp')} />
        <div className="conv-row2">
          <NumField id="fl-v-d1" label="입구 지름" unit="mm" value={s.d.d1} onChange={s.set('d1')} />
          <NumField id="fl-v-d2" label="목 지름" unit="mm" value={s.d.d2} onChange={s.set('d2')} />
        </div>
        <NumField id="fl-v-rho" label="유체 밀도" unit="kg/m³" value={s.d.rho} onChange={s.set('rho')} />
        <p className="muted small conv-hint">수은 마노미터면 ΔP = (13.6 − 1) × 1,000 × g × 읽음 — «마노미터» 탭에서 구해요.</p>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <dl className="calc-out fl-out">
            <div><dt>목 속도 v₂</dt><dd data-testid="fl-v-v2">{fx(r.v2, 2)}<small> m/s</small></dd></div>
            <div><dt>유량 Q</dt><dd>{fx(r.q * 1000, 2)}<small> L/s</small></dd></div>
            <div><dt>입구 속도 v₁</dt><dd>{fx(r.v1, 2)}<small> m/s</small></dd></div>
            <div><dt>분당</dt><dd>{fx(r.q * 60000, 0)}<small> L/min</small></dd></div>
          </dl>
          <Steps closed steps={r.steps} formula="v₂ = √(2ΔP ÷ (ρ(1 − β⁴))), β = d₂/d₁ · Q = v₂ A₂" />
        </>
      )}
    </Sec>
  );
}

function Pitot() {
  const s = useDraft({ dp: 24, rho: 1.204 });
  const r = pitot(s.n.dp, s.n.rho);
  return (
    <Sec id="fl-pt-h" title="피토관 — 동압으로 풍속">
      <Presets items={[
        { label: '24 Pa, 20 °C 공기', sub: 'FL05 → 6.31 m/s', on: () => s.load({ dp: 24, rho: 1.204 }) },
        { label: '24 Pa, 200 °C 배기', sub: 'FL05 → 8.02 m/s', on: () => s.load({ dp: 24, rho: 0.7459 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>피토관 읽음</legend>
        <div className="conv-row2">
          <NumField id="fl-pt-dp" label="동압(전압 − 정압)" unit="Pa" value={s.d.dp} onChange={s.set('dp')} />
          <NumField id="fl-pt-rho" label="그 온도의 밀도" unit="kg/m³" value={s.d.rho} onChange={s.set('rho')} />
        </div>
        <p className="muted small conv-hint">배기 온도가 높으면 밀도가 작아 같은 동압에서 더 빨라요 — 밀도는 «물성» 탭(공기) 또는 1.292 × 273.15 ÷ T.</p>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <dl className="calc-out fl-out"><div><dt>풍속</dt><dd data-testid="fl-pt-v">{fx(r.v, 2)}<small> m/s</small></dd></div><div><dt>동압</dt><dd>{g(s.n.dp, 3)}<small> Pa</small></dd></div></dl>
          <Steps closed steps={r.steps} />
        </>
      )}
    </Sec>
  );
}
