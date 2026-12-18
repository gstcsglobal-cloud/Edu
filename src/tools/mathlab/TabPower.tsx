// 탭 — 거듭제곱 밀대(MA04): 원인이 x % 바뀌면 결과는 (1 + x)ⁿ 배.
import { useRef, useState } from 'react';
import { f, g, powerChange } from './calc';
import { Axes, Fig, Handle, lin, PAD, W, H, clampStep } from './plot';
import { Errors, Hero, Presets, Range, Seg, Steps } from './ui';

const NS = [-3, 0.5, 1, 2, 3, 4] as const;
const NLBL: Record<number, string> = { [-3]: '−3', 0.5: '½', 1: '1', 2: '2', 3: '3', 4: '4' };
const XMIN = -50, XMAX = 100, YMAX = 4;

export default function TabPower() {
  const [pct, setPct] = useState(-10);
  const [n, setN] = useState<number>(3);
  const r = powerChange(pct, n);
  const svg = useRef<SVGSVGElement>(null);
  const x = lin(XMIN, XMAX, PAD.l, W - PAD.r, 6);
  const y = lin(0, YMAX, H - PAD.b, PAD.t, 4);
  const path = (k: number) => {
    const pts: string[] = [];
    for (let p = XMIN; p <= XMAX; p += 1) {
      const v = (1 + p / 100) ** k;
      if (v > YMAX * 1.02) continue;
      pts.push(`${pts.length ? 'L' : 'M'}${x(p).toFixed(1)},${y(v).toFixed(1)}`);
    }
    return pts.join('');
  };
  const ratio = r.ok ? r.ratio : NaN;
  const over = ratio > YMAX;
  const setP = (v: number) => setPct(clampStep(v, XMIN, XMAX, 1));

  return (
    <section className="mth-sec" aria-labelledby="mth-p-h">
      <h2 id="mth-p-h" className="mth-h">거듭제곱 — «10 % 바꾸면 몇 % 변하나»</h2>
      <Presets items={[
        { label: '펌프 회전수 −10 %', sub: 'n = 3 → 약 −27 %', on: () => { setPct(-10); setN(3); } },
        { label: '절대온도 2배', sub: '복사 n = 4 → 16배', on: () => { setPct(100); setN(4); } },
        { label: '베어링 하중 2배', sub: '수명 n = −3 → 1/8', on: () => { setPct(100); setN(-3); } },
        { label: '온도 1 % 오차', sub: 'n = 4 → 약 4 %', on: () => { setPct(1); setN(4); } },
      ]} />
      <fieldset className="conv-box">
        <legend>원인과 지수</legend>
        <Range id="mth-p-x" label="원인의 변화" value={pct} min={XMIN} max={XMAX} step={1} onChange={setPct} text={`${pct > 0 ? '+' : ''}${pct} %`} />
        <span className="calc-label">지수 n (결과 ∝ 원인ⁿ)</span>
        <Seg label="지수 n" value={n} options={NS.map((v) => ({ v, label: NLBL[v] }))} onChange={setN} cols={6} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="결과" value={`×${g(r.ratio, 4)}`} unit="" sub={`${r.changePct >= 0 ? '+' : ''}${f(r.changePct, 1)} % 변화`} testId="mth-p-ratio" />
          <Fig title={`결과 배수 그래프 — 지수 ${NLBL[n]}, 원인 ${pct} %`} svgRef={svg}
            caption="굵은 선이 고른 지수, 옅은 선은 다른 지수. 점을 끌어도 돼요.">
            <Axes x={x} y={y} xLabel="원인의 변화 (%)" yLabel="결과 배수" />
            <line x1={x(0)} x2={x(0)} y1={y(0)} y2={y(YMAX)} className="mth-dash" />
            {NS.filter((k) => k !== n).map((k) => <path key={k} d={path(k)} className="mth-faint" />)}
            <path d={path(n)} className="mth-curve" />
            {NS.map((k) => {
              const v = (1 + XMAX / 100) ** k;
              return v <= YMAX ? <text key={k} x={x(XMAX) - 2} y={y(v) - 4} textAnchor="end" className="mth-lbl">n={NLBL[k]}</text> : null;
            })}
            <Handle svgRef={svg} x={x(pct)} y={over ? y(YMAX) : y(ratio)} label="원인의 변화" valueText={`${pct} %, 결과 ×${g(ratio, 3)}`}
              now={pct} min={XMIN} max={XMAX} orientation="horizontal"
              onDrag={(p) => setP(x.inv(p.x))} onKey={(dx, dy, big) => setP(pct + (dx || dy) * (big ? 10 : 1))} />
            {over && <text x={x(pct)} y={y(YMAX) + 26} textAnchor="middle" className="mth-lbl">↑ ×{g(ratio, 3)}</text>}
          </Fig>
          <Steps steps={r.steps} formula="결과 배수 = (1 + 변화율)ⁿ" />
        </>
      )}
    </section>
  );
}
