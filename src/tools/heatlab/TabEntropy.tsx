// 탭 — 엔트로피와 T–s 넓이(TH08): Δs 계산 · 열이 흐를 때 생기는 엔트로피 · T–s 선도 넓이 = 열(그중 엑서지).
import { useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { GASES, entropyChange, exergy, heatFlowSgen } from './ideal';
import { f, g, K } from './fmt';
import { Axes, C, niceMax, scales, type Frame } from './plot';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Slider, Steps, useDraft } from './ui';

const W = 340, H = 280;

/** 정압 냉각선 위의 뜨거운 점을 끌어 T 를 바꾼다. 넓이: T₀ 위 = 엑서지, T₀ 아래 직사각형 = 버리는 몫 */
function ExChart({ T, T0, cp, after, onT }: { T: number; T0: number; cp: number; after?: number; onT: (c: number) => void }) {
  const ref = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const [lockY, setLockY] = useState<number | null>(null);
  const sMax = cp * Math.log(T / T0);
  const y1 = lockY ?? niceMax(T * 1.12);
  const x1 = lockY ? Math.max(cp * Math.log(y1 / T0), sMax) * 1.02 : sMax * 1.12;
  const fr: Frame = { W, H, ML: 42, MR: 14, MT: 22, MB: 32, x0: 0, x1, y0: 0, y1 };
  const { sx, sy, iy, path } = scales(fr);
  const line: [number, number][] = [];
  for (let i = 0; i <= 60; i++) { const TT = T0 + ((T - T0) * i) / 60; line.push([cp * Math.log(TT / T0), TT]); }
  const exArea = `${path(line)} L${sx(sMax)},${sy(T0)} Z`;
  const anArea = `M${sx(0)},${sy(T0)} L${sx(sMax)},${sy(T0)} L${sx(sMax)},${sy(0)} L${sx(0)},${sy(0)} Z`;
  const setFrom = (e: RPointerEvent<SVGSVGElement>) => {
    const m = ref.current?.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const TT = Math.min(y1 * 0.98, Math.max(T0 + 5, iy(p.y)));
    onT(Math.round(TT - 273.15));
  };
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    const d = e.key === 'ArrowUp' ? 10 : e.key === 'ArrowDown' ? -10 : 0;
    if (!d) return;
    e.preventDefault();
    onT(Math.max(Math.round(T0 - 273.15) + 5, Math.round(T - 273.15) + d));
  };
  const sA = after ? cp * Math.log(after / T0) : undefined;
  return (
    <figure className="hl-fig">
      <svg ref={ref} className="hl-drag" viewBox={`0 0 ${W} ${H}`} tabIndex={0} role="img"
        aria-label={`T–s 선도. 뜨거운 점 ${f(T - 273.15, 0)} °C 에서 주위 ${f(T0 - 273.15, 0)} °C 까지 압력 일정으로 식는 선. 위 주황 넓이 = 엑서지, 아래 회색 = 버리는 몫. 점을 위아래로 끌거나 화살표 키로 온도를 바꿔요.`}
        onPointerDown={(e) => { drag.current = true; setLockY(y1); e.currentTarget.setPointerCapture(e.pointerId); setFrom(e); }}
        onPointerMove={(e) => { if (drag.current) setFrom(e); }}
        onPointerUp={() => { drag.current = false; setLockY(null); }} onPointerCancel={() => { drag.current = false; setLockY(null); }}
        onKeyDown={key}>
        <Axes fr={fr} xLabel="s − s₀ [kJ/(kg·K)]" yLabel="온도 T [K]">
          <path d={anArea} fill={C.grey} fillOpacity="0.2" />
          <path d={exArea} fill={C.orange} fillOpacity="0.28" />
          <line x1={sx(0)} y1={sy(T0)} x2={W - fr.MR} y2={sy(T0)} stroke={C.blue} strokeWidth="1.6" strokeDasharray="6 3" />
          <text x={W - fr.MR - 2} y={sy(T0) - 4} fontSize="9.5" fill={C.blue} textAnchor="end" fontWeight="700">주위 T₀ = {f(T0, 1)} K</text>
          <path d={path(line)} fill="none" stroke={C.ink} strokeWidth="2.2" />
          {sA !== undefined && after && (
            <g>
              <line x1={sx(sA)} y1={sy(after)} x2={sx(sA)} y2={sy(0)} stroke={C.green} strokeWidth="1.4" strokeDasharray="3 3" />
              <circle cx={sx(sA)} cy={sy(after)} r="4" fill={C.green} />
              <text x={sx(sA) + 5} y={sy(after) + 14} fontSize="9.5" fill={C.green} fontWeight="700">퀜치 뒤</text>
            </g>
          )}
          <text x={sx(sMax * 0.62)} y={sy((T + T0) / 2 + (T - T0) * 0.12)} fontSize="10.5" fontWeight="700" fill={C.orange} textAnchor="middle">엑서지</text>
          <text x={sx(sMax / 2)} y={sy(T0 / 2) + 4} fontSize="10.5" fontWeight="700" fill={C.ink} textAnchor="middle">버리는 몫 T₀Δs</text>
          <circle cx={sx(sMax)} cy={sy(T)} r="11" fill={C.orange} fillOpacity="0.2" />
          <circle cx={sx(sMax)} cy={sy(T)} r="6" fill="#fff" stroke={C.ink} strokeWidth="2.5" />
          <text x={sx(sMax) - 9} y={sy(T) - 9} fontSize="10.5" fontWeight="700" textAnchor="end" fill={C.ink}>{f(T - 273.15, 0)} °C</text>
        </Axes>
      </svg>
      <figcaption>세로축이 0 K 부터라 선 아래 넓이 전체 = 식으며 내놓는 열 q. 그중 T₀ 선 위(주황) = 엑서지(일로 꺼낼 수 있는 몫), 아래(회색) = 어떤 기계로도 주위에 버려야 하는 몫. 점을 위아래로 끌어 봐요.</figcaption>
    </figure>
  );
}

export default function TabEntropy() {
  const d = useDraft({ T1: 20, T2: 120, P1: 1, P2: 5 });
  const [gid, setGid] = useState('air');
  const gas = GASES.find((x) => x.id === gid)!;
  const r = entropyChange(d.n.T1, d.n.T2, d.n.P1, d.n.P2, gas);
  const x = useDraft({ T: 1000, T0: 25, cp: 1.005, after: 60 });
  const ex = exergy(x.n.T, x.n.T0, x.n.cp, Number.isFinite(x.n.after) ? x.n.after : undefined);
  const h = useDraft({ Q: 1, TH: 1000, TL: 300 });
  const sg = heatFlowSgen(h.n.Q, h.n.TH, h.n.TL);
  return (
    <>
      <Sec id="hl-ts" title="T–s 선도 — 넓이 = 열, 그중 일로 쓸 수 있는 몫">
        <Presets items={[
          { label: '1,000 °C 배기 → 퀜치 60 °C', sub: 'TH08 → 엑서지 544.9 → 1.92 · 99 % 파괴', on: () => x.load({ T: 1000, T0: 25, cp: 1.005, after: 60 }) },
          { label: '300 °C 배기', sub: '온도가 낮을수록 엑서지 몫이 작아요', on: () => x.load({ T: 300, T0: 25, cp: 1.005, after: 60 }) },
        ]} />
        {ex.ok && <ExChart T={ex.T} T0={ex.T0} cp={x.n.cp} after={ex.after ? K(x.n.after) : undefined} onT={(c) => x.load({ T: c })} />}
        <fieldset className="conv-box">
          <legend>흐르는 기체(압력 = 주위, c_p 일정)</legend>
          <Slider id="hl-ts-t" label="뜨거운 온도 T" unit="°C" min={50} max={1500} step={5} value={x.n.T} onChange={(v) => x.load({ T: v })} />
          <div className="hl-row3">
            <NumField id="hl-ts-tn" label="T 직접" unit="°C" value={x.d.T} onChange={x.set('T')} />
            <NumField id="hl-ts-t0" label="주위 T₀" unit="°C" value={x.d.T0} onChange={x.set('T0')} />
            <NumField id="hl-ts-cp" label="c_p" unit="kJ/kg·K" value={x.d.cp} onChange={x.set('cp')} />
            <NumField id="hl-ts-af" label="퀜치 뒤(비우면 생략)" unit="°C" value={x.d.after} onChange={x.set('after')} />
          </div>
        </fieldset>
        {!ex.ok ? <Errors errors={ex.errors} /> : (
          <>
            <Hero label="엑서지 ψ" value={f(ex.psi, 1)} unit="kJ/kg" sub={`열 ${f(ex.q, 1)} kJ/kg 중 약 ${f(ex.frac * 100, 0)} %`} testId="hl-ts-psi" />
            <Out items={[
              { k: '내놓는 열 q', v: f(ex.q, 1), u: 'kJ/kg' },
              { k: '버리는 몫 T₀Δs', v: f(ex.anergy, 1), u: 'kJ/kg' },
              ...(ex.after ? [{ k: '퀜치 뒤 엑서지', v: f(ex.after.psi, 2), u: 'kJ/kg' }, { k: '파괴된 몫', v: f(ex.after.destroyed * 100, 1), u: '%', id: 'hl-ts-destroyed' }] : []),
            ]} />
            <Steps steps={ex.steps} formula="ψ = c_p[(T − T₀) − T₀ ln(T/T₀)]   ·   엑서지 파괴 = T₀ × S_gen" />
          </>
        )}
      </Sec>

      <Sec id="hl-ds" title="이상기체 엔트로피 변화 Δs">
        <Presets items={[
          { label: '20 → 120 °C, 1 → 5 bar', sub: 'TH08 풀이 ① → −0.167', on: () => d.load({ T1: 20, T2: 120, P1: 1, P2: 5 }) },
          { label: '20 → 120 °C 압력 일정', sub: 'TH08 → 0.295', on: () => d.load({ T1: 20, T2: 120, P1: 1, P2: 1 }) },
          { label: '밸브로 7 → 1 bar(교축)', sub: 'TH08 풀이 ② → 0.5585 · 잃은 일 163.7', on: () => d.load({ T1: 20, T2: 20, P1: 7, P2: 1 }) },
          { label: '27 → 327 °C 압력 일정', sub: 'TH08 q4 → 0.696', on: () => d.load({ T1: 27, T2: 327, P1: 1, P2: 1 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>처음 → 나중(압력은 같은 단위의 절대 압력)</legend>
          <div className="hl-row3">
            <NumField id="hl-ds-t1" label="T₁" unit="°C" value={d.d.T1} onChange={d.set('T1')} />
            <NumField id="hl-ds-t2" label="T₂" unit="°C" value={d.d.T2} onChange={d.set('T2')} />
            <NumField id="hl-ds-p1" label="P₁" unit="bar" value={d.d.P1} onChange={d.set('P1')} />
            <NumField id="hl-ds-p2" label="P₂" unit="bar" value={d.d.P2} onChange={d.set('P2')} />
          </div>
          <Seg label="기체" value={gid} options={GASES.map((x2) => ({ v: x2.id, label: `${x2.label} (c_p ${f(x2.cp, 3)}, R ${f(x2.R, 3)})` }))} onChange={setGid} />
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="Δs" value={f(r.ds, 4)} unit="kJ/(kg·K)" sub={r.ds < 0 ? '음수 — 이 동안 열을 내보냈어요(주위까지 합치면 ≥ 0)' : r.ds > 0 ? '양수 — 열을 받았거나 비가역성이 생겼어요' : '변화 없음'} testId="hl-ds-out" />
            <Steps steps={r.steps} formula="Δs = c_p ln(T₂/T₁) − R ln(P₂/P₁)" />
          </>
        )}
      </Sec>

      <Sec id="hl-sg" title="열이 흐르기만 해도 엔트로피가 생긴다">
        <Presets items={[
          { label: '1 kJ, 1,000 K → 300 K', sub: 'TH08 → +0.00233 kJ/K', on: () => h.load({ Q: 1, TH: 1000, TL: 300 }) },
          { label: '1 kJ, 301 K → 300 K', sub: 'TH08 → 0.000011 (거의 가역)', on: () => h.load({ Q: 1, TH: 301, TL: 300 }) },
        ]} />
        <div className="hl-row3">
          <NumField id="hl-sg-q" label="흐른 열 Q" unit="kJ" value={h.d.Q} onChange={h.set('Q')} />
          <NumField id="hl-sg-th" label="뜨거운 쪽 T_H" unit="K" value={h.d.TH} onChange={h.set('TH')} />
          <NumField id="hl-sg-tl" label="찬 쪽 T_L" unit="K" value={h.d.TL} onChange={h.set('TL')} />
        </div>
        {!sg.ok ? <Errors errors={sg.errors} /> : (
          <>
            <Out items={[{ k: '생성 S_gen', v: g(sg.sgen, 3), u: 'kJ/K', id: 'hl-sg-out' }, { k: '20 °C 기준 잃은 일 T₀S_gen', v: g(293.15 * sg.sgen, 3), u: 'kJ' }]} />
            <Steps steps={sg.steps} formula="S_gen = Q/T_L − Q/T_H ≥ 0" />
          </>
        )}
      </Sec>
    </>
  );
}

