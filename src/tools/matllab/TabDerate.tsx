// 탭 — 플라스틱 배관 온도–허용 압력(MT08·MT09): PN × 감소 계수(제품 표 값을 넣는다), SDR → PN, 선팽창
import { useState } from 'react';
import { allowable, expansion, factorAt, PLASTICS, pnFromSdr, type FPt } from './derate';
import { f } from './fmt';
import { Axes, C, Legend, scales, type Frame } from './plot';
import { Errors, Hero, NumField, Presets, Sec, Seg, Steps, useDraft } from './ui';

interface Preset { label: string; sub: string; mat: string; PN: number; pts: FPt[]; T: number; Pd: number }
const PRESETS: readonly Preset[] = [
  { label: 'PP PN 10 · 70 °C · 4 bar', sub: 'MT09 풀이 ① → 5.0 bar(1.25배)', mat: 'pp', PN: 10, pts: [{ T: 70, k: 0.5 }], T: 70, Pd: 4 },
  { label: 'PVDF PN 16 · 70 °C · 4 bar', sub: 'MT09 풀이 ① → 9.6 bar(2.4배)', mat: 'pvdf', PN: 16, pts: [{ T: 70, k: 0.6 }], T: 70, Pd: 4 },
  { label: 'PVC PN 10 · 70 °C', sub: 'MT09 풀이 ① — 온도에서 먼저 탈락', mat: 'pvc', PN: 10, pts: [{ T: 70, k: 0.5 }], T: 70, Pd: 4 },
  { label: 'PE100 SDR11 · 40 °C', sub: 'MT08 풀이 ① → 11.84 bar', mat: 'pe', PN: 16, pts: [{ T: 40, k: 0.74 }], T: 40, Pd: NaN },
  { label: 'PN 10 · 계수 0.45 · 5 bar', sub: 'MT09 q4 → 4.5 bar 부족', mat: 'pp', PN: 10, pts: [{ T: 60, k: 0.45 }], T: 60, Pd: 5 },
  { label: 'PVDF PN 16 · 80 °C', sub: 'MT09 기본 → 8.8 bar', mat: 'pvdf', PN: 16, pts: [{ T: 80, k: 0.55 }], T: 80, Pd: NaN },
];
const FR: Frame = { W: 340, H: 220, ML: 40, MR: 10, MT: 18, MB: 30, x0: 20, x1: 100, y0: 0, y1: 20 };

export default function TabDerate() {
  const [mat, setMat] = useState('pp');
  const o = useDraft({ PN: 10, T: 70, Pd: 4, t1: 70, k1: 0.5, t2: NaN, k2: NaN, t3: NaN, k3: NaN });
  const s = useDraft({ mrs: 10, C: 1.25, sdr: 11 });
  const sp = pnFromSdr(s.n.mrs, s.n.C, s.n.sdr);
  const ex = useDraft({ a: 1.5e-4, L: 10, dT: 40 });
  const rx = expansion(ex.n.a, ex.n.L * 1000, ex.n.dT);
  const pts: FPt[] = [[o.n.t1, o.n.k1], [o.n.t2, o.n.k2], [o.n.t3, o.n.k3]].filter(([t, k]) => Number.isFinite(t) && Number.isFinite(k)).map(([T, k]) => ({ T, k }));
  const M = PLASTICS.find((p) => p.id === mat)!;
  const r = allowable(o.n.PN, pts, o.n.T, Number.isFinite(o.n.Pd) ? o.n.Pd : undefined, M);
  const load = (p: Preset) => { setMat(p.mat); o.load({ PN: p.PN, T: p.T, Pd: p.Pd, t1: p.pts[0].T, k1: p.pts[0].k, t2: NaN, k2: NaN, t3: NaN, k3: NaN }); };

  const tMax = Math.max(20, ...pts.map((p) => p.T));
  const x1 = Math.max(80, Math.ceil((Math.max(tMax, Number.isFinite(M.lim[1]) ? M.lim[1] : 0, Number.isFinite(o.n.T) ? o.n.T : 0) + 5) / 20) * 20);
  const y1 = Math.max(10, Math.ceil(((o.n.PN || 10) * 1.1) / 5) * 5);
  const fr = { ...FR, x1, y1 };
  const { sx, sy, path } = scales(fr);
  const curve: [number, number][] = [];
  for (let T = 20; T <= tMax + 1e-9; T += 0.5) { const k = factorAt(pts, T); if (Number.isFinite(k)) curve.push([T, o.n.PN * k]); }
  return (
    <>
      <Sec id="mt-dr" title="온도가 오르면 허용 압력이 줄어든다">
        <Presets items={PRESETS.map((p) => ({ label: p.label, sub: p.sub, on: () => load(p) }))} />
        <Seg label="재질" value={mat} options={PLASTICS.map((p) => ({ v: p.id, label: p.name }))} onChange={setMat} />
        <fieldset className="conv-box">
          <legend>배관과 운전</legend>
          <div className="mt-row3">
            <NumField id="mt-dr-pn" label="PN(20 °C 등급)" unit="bar" value={o.d.PN} onChange={o.set('PN')} />
            <NumField id="mt-dr-t" label="최고 온도" unit="°C" value={o.d.T} onChange={o.set('T')} />
            <NumField id="mt-dr-pd" label="설계 압력(비우면 생략)" unit="bar" value={o.d.Pd} onChange={o.set('Pd')} />
          </div>
        </fieldset>
        <fieldset className="conv-box">
          <legend>그 제품 표의 감소 계수(20 °C = 1.0)</legend>
          {([1, 2, 3] as const).map((i) => (
            <div key={i} className="mt-row3">
              <NumField id={`mt-dr-t${i}`} label={`온도 ${i}`} unit="°C" value={o.d[`t${i}`]} onChange={o.set(`t${i}`)} />
              <NumField id={`mt-dr-k${i}`} label={`계수 ${i}`} unit="" value={o.d[`k${i}`]} onChange={o.set(`k${i}`)} />
            </div>
          ))}
          <p className="muted small conv-hint">바로 넣기 값은 레슨의 연습용·예시 값이에요. 실제는 그 제품·제조사 표의 값을 넣어요 — 표 사이는 직선으로 이어요.</p>
        </fieldset>
        <figure className="mt-fig">
          <svg viewBox={`0 0 ${fr.W} ${fr.H}`} role="img" aria-label={`허용 압력 곡선. ${r.ok ? `${f(o.n.T)} °C 에서 ${f(r.Pa, 2)} bar` : '계산 불가'}`}>
            <Axes fr={fr} xLabel="온도 (°C)" yLabel="허용 압력 (bar)">
              {Number.isFinite(M.lim[1]) && M.lim[1] < x1 && <rect x={sx(M.lim[1])} y={fr.MT} width={sx(x1) - sx(M.lim[1])} height={fr.H - fr.MT - fr.MB} fill="#fdecec" />}
              {Number.isFinite(M.lim[0]) && M.lim[0] < M.lim[1] && <rect x={sx(M.lim[0])} y={fr.MT} width={sx(M.lim[1]) - sx(M.lim[0])} height={fr.H - fr.MT - fr.MB} fill="#fdf6e3" />}
              {curve.length > 1 && <path d={path(curve)} stroke={C.blue} strokeWidth="2.5" fill="none" />}
              {Number.isFinite(o.n.Pd) && o.n.Pd < y1 && <line x1={fr.ML} x2={fr.W - fr.MR} y1={sy(o.n.Pd)} y2={sy(o.n.Pd)} stroke={C.orange} strokeWidth="1.5" strokeDasharray="5 3" />}
              {pts.map((p) => <circle key={p.T} cx={sx(p.T)} cy={sy(o.n.PN * p.k)} r="3.5" fill={C.blue} />)}
              {r.ok && <circle cx={sx(o.n.T)} cy={sy(r.Pa)} r="6" fill="none" stroke={C.red} strokeWidth="2" />}
            </Axes>
            <Legend x={fr.W - fr.MR - 92} y={fr.MT + 10} items={[{ label: '허용 압력', color: C.blue }, { label: '설계 압력', color: C.orange, dash: '5 3' }, { label: '표 값', color: C.blue, dot: true }]} />
            {Number.isFinite(M.lim[1]) && M.lim[1] < x1 && <text x={sx(M.lim[1]) + 3} y={fr.H - fr.MB - 6} fontSize="9" fill={C.red}>{M.name} 대략 한계 넘음</text>}
          </svg>
          <figcaption>파란 선 = 넣은 표 값을 20 °C(1.0)부터 직선으로 이은 것. 붉은 칸 = 재질의 대략 무압 한계(MT09)를 넘는 온도, 노란 칸 = 한계 범위.</figcaption>
        </figure>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label={`${f(o.n.T)} °C 허용 압력`} value={f(r.Pa, 2)} unit="bar" testId="mt-dr-pa"
              sub={r.overTemp ? `${M.name} 온도 한계를 넘어 압력 계산 전에 탈락` : r.margin !== undefined ? `설계 ${f(o.n.Pd, 2)} bar 대비 ${f(r.margin, 2)}배 — ${r.pass ? '통과' : '부족'}` : `PN ${f(o.n.PN, 2)} × ${f(r.k, 3)}`}
              tone={r.pass === undefined ? undefined : r.pass ? 'ok' : 'bad'} />
            <Steps steps={r.steps} formula="온도 T 의 허용 압력 = PN(20 °C) × 감소 계수 f(T)" />
          </>
        )}
      </Sec>

      <Sec id="mt-sd" title="PN 은 어디서 오나 — MRS·SDR">
        <Presets items={[
          { label: 'PE100 SDR11', sub: 'MT08 풀이 ① → PN 16', on: () => s.load({ mrs: 10, C: 1.25, sdr: 11 }) },
          { label: 'PE100 SDR17', sub: 'MT08 q4 → PN 10', on: () => s.load({ mrs: 10, C: 1.25, sdr: 17 }) },
        ]} />
        <div className="mt-row3">
          <NumField id="mt-sd-m" label="MRS(PE100 = 10)" unit="MPa" value={s.d.mrs} onChange={s.set('mrs')} />
          <NumField id="mt-sd-c" label="설계 계수 C" unit="" value={s.d.C} onChange={s.set('C')} />
          <NumField id="mt-sd-s" label="SDR(지름 ÷ 두께)" unit="" value={s.d.sdr} onChange={s.set('sdr')} />
        </div>
        {!sp.ok ? <Errors errors={sp.errors} /> : (
          <>
            <Hero label="20 °C 압력 등급" value={f(sp.PN, 2)} unit="bar" testId="mt-sd-pn" />
            <Steps steps={sp.steps} formula="PN(bar) = 20 × σₛ(MPa) ÷ (SDR − 1),  σₛ = MRS ÷ C" />
            <button type="button" className="btn btn-wide" onClick={() => { setMat('pe'); o.load({ PN: Number(sp.PN.toFixed(2)) }); }}>이 PN 을 위 계산에 넣기</button>
          </>
        )}
      </Sec>

      <Sec id="mt-ex" title="데우면 늘어난다 — 선팽창">
        <Presets items={[
          { label: 'PP 10 m · 40 K', sub: '→ 60 mm', on: () => ex.load({ a: 1.5e-4, L: 10, dT: 40 }) },
          { label: '탄소강 10 m · 40 K', sub: '→ 4.8 mm', on: () => ex.load({ a: 1.2e-5, L: 10, dT: 40 }) },
          { label: 'PP 6 m · 50 K', sub: 'MT08 q5 → 45 mm', on: () => ex.load({ a: 1.5e-4, L: 6, dT: 50 }) },
        ]} />
        <div className="mt-row3">
          <NumField id="mt-ex-a" label="선팽창 계수 α" unit="1/K" value={ex.d.a} onChange={ex.set('a')} />
          <NumField id="mt-ex-l" label="길이" unit="m" value={ex.d.L} onChange={ex.set('L')} />
          <NumField id="mt-ex-t" label="온도 변화" unit="K" value={ex.d.dT} onChange={ex.set('dT')} />
        </div>
        {!rx.ok ? <Errors errors={rx.errors} /> : (
          <>
            <Hero label="늘어나는 길이" value={f(rx.dL, 1)} unit="mm" testId="mt-ex-dl" />
            <Steps steps={rx.steps} formula="ΔL = α × L × ΔT" />
            <p className="muted small">PP α ≈ 1.5 × 10⁻⁴ /K(제품마다 다름)는 탄소강(≈ 1.2 × 10⁻⁵)의 약 12배 — 신축 이음·루프·미끄럼 지지로 늘어날 자리를 줘요(MT08).</p>
          </>
        )}
      </Sec>
    </>
  );
}
