// 탭 — 다단 압축과 중간 냉각(TH14 · TH06): 단 수를 늘리면 P–v 계단이 등온선에 다가가고, 줄어든 넓이 = 아낀 일.
import { useState } from 'react';
import { GASES, multistage, twoStageWork, type StageOk } from './ideal';
import { f } from './fmt';
import { Axes, C, niceMax, scales, ticks, type Frame } from './plot';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Slider, Steps, useDraft } from './ui';

type Gas = (typeof GASES)[number];
const W = 340, H = 260;
const K0 = 273.15;

function Stair({ r, P1, P2, T1c, gas }: { r: StageOk; P1: number; P2: number; T1c: number; gas: Gas }) {
  const T1 = T1c + K0;
  const v = (T: number, P: number) => (gas.R * T) / (P * 100);
  const seg = (Pa: number, Pb: number, Tb: number, n = 24): [number, number][] => {
    const x = Math.log(Tb / T1) / Math.log(Pb / Pa); // 끝 온도를 맞춘 지수(효율 < 1 이면 실제 끝점으로 그린 모양)
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) { const P = Pa * (Pb / Pa) ** (i / n); pts.push([v(T1 * (P / Pa) ** x, P), P]); }
    return pts;
  };
  const one = seg(P1, P2, r.T1st, 48);
  const stair: [number, number][] = [];
  r.rows.forEach((row) => {
    stair.push(...seg(row.Pin, row.Pout, row.Tout));
    if (row.i < r.rows.length) stair.push([v(T1, row.Pout), row.Pout]); // 중간 냉각 = 압력 그대로 부피 줄기
  });
  const iso: [number, number][] = [];
  for (let i = 0; i <= 48; i++) { const P = P1 * (P2 / P1) ** (i / 48); iso.push([v(T1, P), P]); }
  const fr: Frame = { W, H, ML: 40, MR: 14, MT: 22, MB: 32, x0: 0, x1: niceMax(v(T1, P1) * 1.08), y0: 0, y1: niceMax(P2 * 1.12) };
  const { sx, sy, path } = scales(fr);
  const saved = r.rows.length > 1 ? `${path(one)} ${path([...stair].reverse()).replace(/^M/, 'L')} Z` : '';
  const work = `${path(stair)} L${sx(0)},${sy(P2)} L${sx(0)},${sy(P1)} Z`;
  const e1 = one[one.length - 1];
  return (
    <figure className="hl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`P–v 선도: ${r.rows.length}단 압축 계단, 1단 단열 곡선, 등온 곡선. 초록 넓이 = 아낀 일 ${f(r.w1 - r.w, 1)} kJ/kg.`}>
        <Axes fr={fr} xLabel="비체적 v [m³/kg]" yLabel="압력 P [bar]">
          <path d={work} fill={C.blue} fillOpacity="0.1" />
          {saved && <path d={saved} fill={C.green} fillOpacity="0.35" />}
          <path d={path(iso)} fill="none" stroke={C.blue} strokeWidth="1.6" strokeDasharray="6 3" />
          <path d={path(one)} fill="none" stroke={C.orange} strokeWidth="1.8" strokeDasharray="2 2" />
          <path d={path(stair)} fill="none" stroke={C.ink} strokeWidth="2.4" />
          <text x={sx(e1[0]) + 4} y={sy(e1[1]) + 4} fontSize="9.5" fill={C.orange} fontWeight="700">1단</text>
          <text x={sx(iso[iso.length - 1][0]) - 4} y={sy(P2) - 6} fontSize="9.5" fill={C.blue} fontWeight="700" textAnchor="end">등온</text>
          {r.rows.slice(0, -1).map((row) => (
            <text key={row.i} x={sx(v(T1, row.Pout)) - 3} y={sy(row.Pout) + 12} fontSize="9" fill={C.ink} textAnchor="end">냉각 {row.i}</text>
          ))}
        </Axes>
      </svg>
      <figcaption>굵은 계단 = {r.rows.length}단(단열로 누르고 → 압력 그대로 식히기). 곡선 왼쪽 넓이 = 넣는 일. 초록 = 1단(주황 점선)보다 아낀 일, 파란 점선 = 등온(단을 무한히 늘린 한계).</figcaption>
    </figure>
  );
}

function MidCurve({ P1, P2, T1c, gas, eta, Pm }: { P1: number; P2: number; T1c: number; gas: Gas; eta: number; Pm: number }) {
  const pts: [number, number][] = [];
  const lo = P1 * 1.02, hi = P2 * 0.98;
  for (let i = 0; i <= 80; i++) { const p = lo + ((hi - lo) * i) / 80; pts.push([p, twoStageWork(P1, p, P2, T1c, gas, eta)]); }
  const opt = Math.sqrt(P1 * P2), wOpt = twoStageWork(P1, opt, P2, T1c, gas, eta), wNow = twoStageWork(P1, Pm, P2, T1c, gas, eta);
  const wMax = Math.max(...pts.map((p) => p[1]));
  const y0 = Math.floor((wOpt * 0.97) / 5) * 5, y1 = Math.ceil((wMax * 1.02) / 5) * 5;
  const fr: Frame = { W, H: 210, ML: 40, MR: 14, MT: 22, MB: 32, x0: P1, x1: P2, y0, y1 };
  const { sx, sy, path } = scales(fr);
  return (
    <figure className="hl-fig">
      <svg viewBox={`0 0 ${W} 210`} role="img" aria-label={`2단 합 일과 중간 압력. 최소 ${f(wOpt, 1)} kJ/kg 는 중간 압력 ${f(opt, 3)} bar. 지금 ${f(Pm, 2)} bar 에서 ${f(wNow, 1)} kJ/kg.`}>
        <Axes fr={fr} xLabel="중간 압력 [bar]" yLabel="2단 합 일 [kJ/kg]" xt={ticks(P1, P2, 6)} yt={ticks(y0, y1, 4)}>
          <path d={path(pts)} fill="none" stroke={C.ink} strokeWidth="2" />
          <line x1={sx(opt)} y1={sy(y0)} x2={sx(opt)} y2={sy(wOpt)} stroke={C.green} strokeDasharray="4 3" />
          <circle cx={sx(opt)} cy={sy(wOpt)} r="4.5" fill={C.green} />
          <text x={sx(opt) + 6} y={sy(wOpt) + 14} fontSize="9.5" fill={C.green} fontWeight="700">√(P₁P₂) = {f(opt, 3)}</text>
          <circle cx={sx(Pm)} cy={sy(wNow)} r="6" fill="#fff" stroke={C.red} strokeWidth="2.5" />
          <text x={sx(Pm)} y={sy(wNow) - 10} fontSize="9.5" fill={C.red} fontWeight="700" textAnchor={sx(Pm) > W - 70 ? 'end' : 'middle'}>지금 {f(wNow, 1)}</text>
        </Axes>
      </svg>
      <figcaption>곡선 바닥이 압력비를 똑같이 나눈 √(P₁ × P₂). 산술 평균((P₁ + P₂)/2)에 두면 앞 단이 더 많이 눌러 일이 늘어요.</figcaption>
    </figure>
  );
}

export default function TabStage() {
  const s = useDraft({ P1: 1, P2: 7, T1: 20, flow: 10, rho: 1.292 });
  const [N, setN] = useState(2);
  const [eta, setEta] = useState(1);
  const [gid, setGid] = useState('air');
  const gas = GASES.find((x) => x.id === gid)!;
  const r = multistage({ P1: s.n.P1, P2: s.n.P2, T1: s.n.T1, N, eta, flow: s.n.flow, gas, rho: s.n.rho });
  const opt = Math.sqrt(s.n.P1 * s.n.P2);
  const [pmFrac, setPmFrac] = useState<number | null>(null); // null = √ 자리
  const Pm = pmFrac === null ? opt : s.n.P1 + (s.n.P2 - s.n.P1) * pmFrac;
  const pre = (v: { P1: number; P2: number; T1: number; flow: number }, n: number, e: number) => { s.load({ ...v, rho: 1.292 }); setN(n); setEta(e); setGid('air'); setPmFrac(null); };
  return (
    <>
      <Sec id="hl-st" title="다단 압축 — 단 사이를 식히면 일이 준다">
        <Presets items={[
          { label: '10 Nm³/min, 1→7 bar', sub: 'TH14 풀이 ① → 47.2 → 40.6 kW · 13.8 %', on: () => pre({ P1: 1, P2: 7, T1: 20, flow: 10 }, 2, 1) },
          { label: '1→9 bar 2단', sub: 'TH14 q4 → 중간 3 bar', on: () => pre({ P1: 1, P2: 9, T1: 20, flow: 10 }, 2, 1) },
          { label: '1단, 효율 0.8', sub: 'TH14 누설 카드 → 273.9 kJ/kg', on: () => pre({ P1: 1, P2: 7, T1: 20, flow: 10 }, 1, 0.8) },
        ]} />
        <Seg label="단 수" value={N} options={[1, 2, 3, 4].map((n) => ({ v: n, label: `${n}단` }))} onChange={setN} cols={4} />
        <fieldset className="conv-box">
          <legend>압축 조건(절대 압력)</legend>
          <div className="hl-row3">
            <NumField id="hl-st-p1" label="흡입 P₁" unit="bar" value={s.d.P1} onChange={s.set('P1')} />
            <NumField id="hl-st-p2" label="토출 P₂" unit="bar" value={s.d.P2} onChange={s.set('P2')} />
            <NumField id="hl-st-t1" label="흡입·냉각 후 온도" unit="°C" value={s.d.T1} onChange={s.set('T1')} />
            <NumField id="hl-st-q" label="유량" unit="Nm³/min" value={s.d.flow} onChange={s.set('flow')} />
          </div>
          <Slider id="hl-st-eta" label="단마다 등엔트로피 효율 η_s" unit="" min={0.5} max={1} step={0.01} value={eta} onChange={setEta} />
          <Seg label="기체" value={gid} options={GASES.map((x) => ({ v: x.id, label: `${x.label} (c_p ${f(x.cp, 3)}, k ${f(x.k, 2)})` }))} onChange={setGid} />
          <p className="muted small conv-hint">표준 밀도 {f(s.n.rho, 3)} kg/Nm³ = 공기 28.96 ÷ 22.414(0 °C·1 atm). N2 로 바꿔도 이 칸은 그대로라, N2 면 28.014 ÷ 22.414 ≈ 1.250 을 넣어요.</p>
          <NumField id="hl-st-rho" label="표준 밀도" unit="kg/Nm³" value={s.d.rho} onChange={s.set('rho')} />
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label={`${N}단 동력`} value={f(r.P, 2)} unit="kW" sub={N > 1 ? `1단 ${f(r.P1st, 2)} kW 보다 ${f(r.save * 100, 1)} % (약 ${f(r.saveKW, 1)} kW) 적어요` : `토출 약 ${f(r.T1st - K0, 0)} °C`} testId="hl-st-p" />
            <Out items={[
              { k: `${N}단 합 일`, v: f(r.w, 1), u: 'kJ/kg', id: 'hl-st-w' },
              { k: '1단 일', v: f(r.w1, 1), u: 'kJ/kg' },
              { k: '등온 한계', v: f(r.wIso, 1), u: 'kJ/kg' },
              { k: '질량 유량', v: f(r.m, 4), u: 'kg/s' },
            ]} />
            <table className="hl-table">
              <caption>단마다(압력비 {f(r.rs, 3)})</caption>
              <thead><tr><th scope="col">단</th><th scope="col">bar</th><th scope="col">토출 °C</th><th scope="col">일 kJ/kg</th><th scope="col">냉각 kW</th></tr></thead>
              <tbody>
                {r.rows.map((row) => (
                  <tr key={row.i}><th scope="row">{row.i}</th><td>{f(row.Pin, 2)}→{f(row.Pout, 2)}</td><td data-testid={`hl-st-t${row.i}`}>{f(row.Tout - K0, 1)}</td><td>{f(row.w, 1)}</td><td>{f(r.m * row.qCool, 1)}</td></tr>
                ))}
              </tbody>
            </table>
            <Stair r={r} P1={s.n.P1} P2={s.n.P2} T1c={s.n.T1} gas={gas} />
            <Steps steps={r.steps} formula="단마다 w = c_p T₁[(r_단)^((k−1)/k) − 1] ÷ η_s   ·   r_단 = (P₂/P₁)^(1/N)" />
          </>
        )}
      </Sec>
      {r.ok && (
        <Sec id="hl-mid" title="2단이면 중간 압력은 어디가 좋나">
          <Slider id="hl-mid-p" label="중간 압력" unit="bar" min={0.02} max={0.98} step={0.005} value={pmFrac ?? (opt - s.n.P1) / (s.n.P2 - s.n.P1)}
            onChange={setPmFrac} display={f(Pm, 2)} />
          <MidCurve P1={s.n.P1} P2={s.n.P2} T1c={s.n.T1} gas={gas} eta={eta} Pm={Pm} />
          <div className="seg hl-seg" role="group" aria-label="중간 압력 바로 놓기">
            <button type="button" className="seg-btn" onClick={() => setPmFrac(null)}>√(P₁P₂) = {f(opt, 3)} bar</button>
            <button type="button" className="seg-btn" onClick={() => setPmFrac(0.5)}>산술 평균 {f((s.n.P1 + s.n.P2) / 2, 2)} bar</button>
          </div>
          <Out items={[
            { k: '지금 2단 합 일', v: f(twoStageWork(s.n.P1, Pm, s.n.P2, s.n.T1, gas, eta), 1), u: 'kJ/kg', id: 'hl-mid-w' },
            { k: '√ 자리보다 더', v: f(twoStageWork(s.n.P1, Pm, s.n.P2, s.n.T1, gas, eta) - twoStageWork(s.n.P1, opt, s.n.P2, s.n.T1, gas, eta), 2), u: 'kJ/kg' },
          ]} />
        </Sec>
      )}
    </>
  );
}
