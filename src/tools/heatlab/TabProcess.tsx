// 탭 — 압축 과정 비교(TH06): 등온·폴리트로픽·가역 단열·실제(η_s) 를 P–v 와 T–s 두 선도에 겹쳐 그린다.
import { useState } from 'react';
import { GASES, compare, procCurve, type ProcOk } from './ideal';
import { f } from './fmt';
import { Axes, C, Legend, niceMax, scales, ticks, type Frame } from './plot';
import { Errors, Hero, NumField, Presets, Sec, Seg, Slider, Steps, useDraft } from './ui';

type Gas = (typeof GASES)[number];
type AreaOf = 'iso' | 'poly' | 'ad';
const W = 340, H = 250;
const LINES = [
  { id: 'iso', label: '등온', color: C.blue, dash: '' },
  { id: 'poly', label: '폴리트로픽', color: C.green, dash: '7 3' },
  { id: 'ad', label: '가역 단열', color: C.orange, dash: '2 2' },
] as const;

function curves(r: ProcOk, P1: number, P2: number, gas: Gas) {
  return {
    iso: procCurve(r.T1K, P1, P2, 1, gas),
    poly: procCurve(r.T1K, P1, P2, r.poly.n, gas),
    ad: procCurve(r.T1K, P1, P2, gas.k, gas),
  };
}

function PvChart({ r, P1, P2, gas, area }: { r: ProcOk; P1: number; P2: number; gas: Gas; area: AreaOf }) {
  const cv = curves(r, P1, P2, gas);
  const v1 = cv.iso[0].v;
  const fr: Frame = { W, H, ML: 40, MR: 14, MT: 22, MB: 32, x0: 0, x1: niceMax(v1 * 1.1), y0: 0, y1: niceMax(P2 * 1.12) };
  const { sx, sy, path } = scales(fr);
  const a = cv[area];
  // 흐름 일 = ∫v dP = 곡선 왼쪽(압력축 쪽) 넓이
  const shade = `${path(a.map((p) => [p.v, p.P] as const))} L${sx(0)},${sy(P2)} L${sx(0)},${sy(P1)} Z`;
  const v2a = (gas.R * r.act.T2) / (P2 * 100);
  return (
    <figure className="hl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`P–v 선도: 같은 압력비로 세 과정. 색칠 = ${LINES.find((l) => l.id === area)!.label} 압축에 넣는 일.`}>
        <Axes fr={fr} xLabel="비체적 v [m³/kg]" yLabel="압력 P [bar]">
          <path d={shade} fill={LINES.find((l) => l.id === area)!.color} fillOpacity="0.16" />
          {LINES.map((l) => (
            <path key={l.id} d={path(cv[l.id].map((p) => [p.v, p.P] as const))} fill="none" stroke={l.color} strokeWidth="2" strokeDasharray={l.dash} />
          ))}
          <circle cx={sx(v2a)} cy={sy(P2)} r="4" fill={C.red} />
          <Legend x={W - 112} y={fr.MT + 12} items={[...LINES.map((l) => ({ label: l.label, color: l.color, dash: l.dash })), { label: '실제 끝점', color: C.red, dot: true }]} />
          <circle cx={sx(v1)} cy={sy(P1)} r="4.5" fill="#fff" stroke={C.ink} strokeWidth="2" />
          <text x={sx(v1) - 4} y={sy(P1) - 7} fontSize="11" fontWeight="700" textAnchor="end" fill={C.ink}>1</text>
        </Axes>
      </svg>
      <figcaption>색칠 = 곡선 왼쪽 넓이 ∫v dP = 압축기에 넣는 일. 등온 곡선이 가장 왼쪽 → 일이 가장 적어요.</figcaption>
    </figure>
  );
}

function TsChart({ r, P1, P2, gas }: { r: ProcOk; P1: number; P2: number; gas: Gas }) {
  const cv = curves(r, P1, P2, gas);
  const sIso = cv.iso[cv.iso.length - 1].s;
  const xLo = Math.min(sIso, 0) * 1.15, xHi = Math.max(r.act.ds, 0.05) * 1.3 + 0.02;
  const Tmax = Math.max(r.act.T2, r.ad.T2);
  const yLo = Math.max(0, Math.floor((r.T1K - 0.12 * (Tmax - r.T1K)) / 50) * 50), yHi = niceMax(Tmax * 1.08);
  const yHi2 = yHi > Tmax * 1.4 ? Math.ceil((Tmax * 1.08) / 50) * 50 : yHi;
  const fr: Frame = { W, H, ML: 40, MR: 14, MT: 22, MB: 32, x0: xLo, x1: xHi, y0: yLo, y1: yHi2 };
  const { sx, sy, path } = scales(fr);
  // 등압선 P₁·P₂: s = c_p ln(T/T₁) − R ln(P/P₁)
  const isobar = (P: number) => {
    const pts: [number, number][] = [];
    for (let T = yLo || 1; T <= yHi2; T += (yHi2 - yLo) / 60) pts.push([gas.cp * Math.log(T / r.T1K) - gas.R * Math.log(P / P1), T]);
    return pts.filter(([s]) => s >= xLo && s <= xHi);
  };
  return (
    <figure className="hl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`T–s 선도: 단열은 수직, 등온은 수평 왼쪽, 실제 압축은 오른쪽으로 기운 점선(엔트로피 생성 ${f(r.act.ds, 4)} kJ/kg·K).`}>
        <Axes fr={fr} xLabel="s − s₁ [kJ/(kg·K)]" yLabel="온도 T [K]" xt={ticks(xLo, xHi, 4)}>
          {[P1, P2].map((P, i) => (
            <g key={i}>
              <path d={path(isobar(P))} fill="none" stroke={C.grey} strokeWidth="0.9" strokeDasharray="4 3" />
              {(() => { const pts = isobar(P); const e = pts[Math.floor(pts.length * (i ? 0.22 : 0.55))]; return e ? <text x={sx(e[0]) + 3} y={sy(e[1]) - 4} fontSize="9" fill={C.grey}>P{i ? '₂' : '₁'} {f(P, 2)} bar</text> : null; })()}
            </g>
          ))}
          {LINES.map((l) => (
            <path key={l.id} d={path(cv[l.id].map((p) => [p.s, p.T] as const))} fill="none" stroke={l.color} strokeWidth="2.2" strokeDasharray={l.dash} />
          ))}
          <line x1={sx(0)} y1={sy(r.T1K)} x2={sx(r.act.ds)} y2={sy(r.act.T2)} stroke={C.red} strokeWidth="1.8" strokeDasharray="5 4" />
          <circle cx={sx(r.act.ds)} cy={sy(r.act.T2)} r="4" fill={C.red} />
          <text x={sx(r.act.ds) - 6} y={sy(r.act.T2) - 6} fontSize="9.5" fill={C.red} fontWeight="700" textAnchor="end">실제 {f(r.act.T2 - 273.15, 0)} °C</text>
          <text x={sx(0) - 5} y={sy(r.ad.T2) + 4} fontSize="9.5" fill={C.orange} fontWeight="700" textAnchor="end">단열 {f(r.ad.T2 - 273.15, 0)} °C</text>
          <text x={sx(sIso / 2)} y={sy(r.T1K) - 6} fontSize="9.5" fill={C.blue} fontWeight="700" textAnchor="middle">등온</text>
          <circle cx={sx(0)} cy={sy(r.T1K)} r="4.5" fill="#fff" stroke={C.ink} strokeWidth="2" />
          <text x={sx(0) + 6} y={sy(r.T1K) + 14} fontSize="11" fontWeight="700" fill={C.ink}>1</text>
        </Axes>
      </svg>
      <figcaption>T–s: 가역 단열은 수직(열 0), 등온은 수평으로 왼쪽(열을 내보냄), 폴리트로픽은 그 사이. 실제 압축(빨간 점선)은 오른쪽으로 기울어요 — 엔트로피가 생겼다는 뜻(TH08).</figcaption>
    </figure>
  );
}

export default function TabProcess() {
  const s = useDraft({ T1: 20, P1: 1, P2: 7 });
  const [n, setN] = useState(1.3);
  const [eta, setEta] = useState(0.8);
  const [gid, setGid] = useState('air');
  const [area, setArea] = useState<AreaOf>('poly');
  const gas = GASES.find((x) => x.id === gid)!;
  const r = compare({ T1: s.n.T1, P1: s.n.P1, P2: s.n.P2, n, eta, gas });
  const pre = (v: { T1: number; P1: number; P2: number }, nn: number, e: number) => { s.load(v); setN(nn); setEta(e); setGid('air'); };
  return (
    <Sec id="hl-pr" title="압축 과정 비교 — 등온·폴리트로픽·단열·실제">
      <Presets items={[
        { label: '공기 20 °C 1→7 bar', sub: 'TH06 풀이 ①② → 163.7 · 206.7 · 219.1 · 실제 292 °C', on: () => pre({ T1: 20, P1: 1, P2: 7 }, 1.3, 0.8) },
        { label: '실린더 밸브 급개방', sub: 'TH06 현장 → 1→150 bar 약 954 °C', on: () => pre({ T1: 20, P1: 1, P2: 150 }, 1.3, 1) },
        { label: '27 °C 1→4 bar 단열', sub: 'TH06 q4 → 약 446 K', on: () => pre({ T1: 27, P1: 1, P2: 4 }, 1.3, 1) },
      ]} />
      <fieldset className="conv-box">
        <legend>압축 조건(절대 압력)</legend>
        <div className="hl-row3">
          <NumField id="hl-pr-t1" label="흡입 온도" unit="°C" value={s.d.T1} onChange={s.set('T1')} />
          <NumField id="hl-pr-p1" label="흡입 압력 P₁" unit="bar" value={s.d.P1} onChange={s.set('P1')} />
          <NumField id="hl-pr-p2" label="토출 압력 P₂" unit="bar" value={s.d.P2} onChange={s.set('P2')} />
        </div>
        <Slider id="hl-pr-n" label="폴리트로픽 지수 n" unit={`(1 = 등온, ${f(gas.k, 2)} = 단열)`} min={1.01} max={1.6} step={0.01} value={n} onChange={setN} />
        <Slider id="hl-pr-eta" label="등엔트로피 효율 η_s" unit="" min={0.5} max={1} step={0.01} value={eta} onChange={setEta} />
        <Seg label="기체" value={gid} options={GASES.map((x) => ({ v: x.id, label: `${x.label} (R ${f(x.R, 3)}, c_p ${f(x.cp, 3)}, k ${f(x.k, 2)})` }))} onChange={setGid} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="단열 ÷ 등온 일" value={f(r.ratio, 2)} unit="배" sub={`단열 토출 ${f(r.ad.T2 - 273.15, 0)} °C · 실제(η ${f(eta, 2)}) ${f(r.act.T2 - 273.15, 0)} °C`} testId="hl-pr-ratio" />
          <table className="hl-table">
            <caption>1 kg 당(정상유동 압축기) — 넣는 일 w, 들어온 열 q(− = 내보냄)</caption>
            <thead><tr><th scope="col">과정</th><th scope="col">토출 °C</th><th scope="col">w kJ/kg</th><th scope="col">q kJ/kg</th></tr></thead>
            <tbody>
              <tr><th scope="row">등온</th><td>{f(r.iso.T2 - 273.15, 1)}</td><td data-testid="hl-pr-wiso">{f(r.iso.w, 1)}</td><td>{f(r.iso.q, 1)}</td></tr>
              <tr><th scope="row">n = {f(n, 2)}</th><td>{f(r.poly.T2 - 273.15, 1)}</td><td data-testid="hl-pr-wn">{f(r.poly.w, 1)}</td><td>{f(r.poly.q, 1)}</td></tr>
              <tr><th scope="row">가역 단열</th><td>{f(r.ad.T2 - 273.15, 1)}</td><td data-testid="hl-pr-wad">{f(r.ad.w, 1)}</td><td>0</td></tr>
              <tr><th scope="row">실제 η {f(eta, 2)}</th><td>{f(r.act.T2 - 273.15, 1)}</td><td>{f(r.act.w, 1)}</td><td>0</td></tr>
            </tbody>
          </table>
          <Seg label="P–v 선도에 색칠할 일" value={area} options={LINES.map((l) => ({ v: l.id, label: `${l.label} 일` }))} onChange={setArea} cols={3} />
          <PvChart r={r} P1={s.n.P1} P2={s.n.P2} gas={gas} area={area} />
          <TsChart r={r} P1={s.n.P1} P2={s.n.P2} gas={gas} />
          <Steps steps={r.steps} formula="T₂/T₁ = (P₂/P₁)^((n−1)/n)   ·   등온 w = RT ln(P₂/P₁)   ·   단열 w = c_p ΔT   ·   폴리 w = n/(n−1)·R·ΔT" />
        </>
      )}
    </Sec>
  );
}
