// 인장 시험 (MD05) — 곡선 위 점을 끌어 보며 탄성·항복(0.2 % 오프셋)·인장 강도·넥킹·파단을 보고, 시험 결과·영구 변형·진응력을 계산.
// 계산·풀이 문장은 tensile.ts.
import { useRef, useState, type PointerEvent as RPE } from 'react';
import { TMATS, REGION_LABEL, curve, offsetYield, pointAt, slopeE, tensileTest, tmat, trueStress, unload, type TMat } from './tensile';
import { clamp, n } from './fmt';
import { COL, Errors, Hero, NumField, Out, Plot, Presets, Sec, Seg, Slider, Steps, Verdict, svgX, useDraft } from './ui';

const STYLE: Record<TMat['id'], { color: string; dash?: string; name: string }> = {
  steel: { color: COL.a, name: '실선' },
  sus: { color: COL.b, dash: '7 4', name: '긴 점선' },
  al: { color: COL.c, dash: '2 3', name: '짧은 점선' },
};

export function TabTensile() {
  const [sel, setSel] = useState<TMat['id']>('steel');
  const [show, setShow] = useState<Record<TMat['id'], boolean>>({ steel: true, sus: true, al: true });
  const [zoom, setZoom] = useState<'all' | 'start'>('all');
  const c = curve(tmat(sel));
  const [epsPct, setEpsPct] = useState(() => 8);
  const eps = clamp(epsPct / 100, 0, c.epsF);
  const p = pointAt(c, eps);
  const y02 = offsetYield(c);
  const sE = slopeE(c);
  const drag = useRef(false);

  const pickMat = (id: TMat['id']) => { setSel(id); setShow((s) => ({ ...s, [id]: true })); setEpsPct((e) => Math.min(e, curve(tmat(id)).epsF * 100)); };

  const x1 = zoom === 'all' ? 0.45 : 0.01;
  const xTicks = zoom === 'all' ? [0, 0.1, 0.2, 0.3, 0.4] : [0, 0.002, 0.004, 0.006, 0.008, 0.01];
  const xFmt = (v: number) => `${Number((v * 100).toPrecision(3))}`;

  const t = useDraft({ d0: 10, L0: 50, Fy: 21.6, Fmax: 34.6, Lf: 61.5, df: 6, S: 2 });
  const tr = tensileTest(t.v);
  const u = useDraft({ sigma: 700, eps: 0.6, E: 200, L: 50, sy: 640 });
  const ur = unload({ sigma: u.v.sigma, eps: u.v.eps / 100, E: u.v.E * 1000, L: u.v.L, sy: u.v.sy > 0 ? u.v.sy : undefined });
  const ts = useDraft({ sigma: 440, eps: 0.2 });
  const tsr = trueStress(ts.v.sigma, ts.v.eps);

  return (
    <>
      <Sec id="ml-ts-h" title="응력–변형률 곡선 — 점을 끌어 보세요">
        <Seg label="끌어 볼 재료" value={sel} onChange={pickMat} cols={3}
          options={TMATS.map((m) => ({ v: m.id, label: m.label }))} />
        <div className="ml-checks" role="group" aria-label="겹쳐 볼 재료">
          {TMATS.map((m) => (
            <label key={m.id} className="conv-toggle ml-check">
              <input type="checkbox" checked={show[m.id]} disabled={m.id === sel}
                onChange={(e) => setShow((s) => ({ ...s, [m.id]: e.target.checked }))} />
              <span><svg width="26" height="8" aria-hidden="true"><line x1="1" x2="25" y1="4" y2="4" stroke={STYLE[m.id].color} strokeWidth="2.5" strokeDasharray={STYLE[m.id].dash} /></svg> {m.label}</span>
            </label>
          ))}
        </div>
        <Seg label="가로 범위" value={zoom} onChange={setZoom} options={[{ v: 'all', label: '끝까지(파단)' }, { v: 'start', label: '처음 1 % 확대' }]} />
        <Plot w={360} h={250} x0={0} x1={x1} y0={0} y1={600} xTicks={xTicks} yTicks={[0, 100, 200, 300, 400, 500, 600]} xFmt={xFmt}
          xLabel="변형률 ε (%)" yLabel="공칭 응력 σ (MPa)"
          title={`${c.mat.label} 응력–변형률 곡선, 지금 점 ε ${n(p.eps * 100, 2)} %, σ ${n(p.sigma, 0)} MPa`}
          caption={<>{TMATS.filter((m) => show[m.id] || m.id === sel).map((m) => `${STYLE[m.id].name} = ${m.label}`).join(' · ')}. 회색 점선 = 0.2 % 오프셋 선, 보라 점선 = 지금 놓으면 내려오는 길(기울기 E). 점 또는 그림 아무 곳이나 끌어요.</>}>
          {(px, py) => {
            const toEps = (ux: number) => ((ux - px(0)) / (px(x1) - px(0))) * x1;
            const move = (e: RPE<SVGRectElement>) => {
              const svg = e.currentTarget.ownerSVGElement; if (!svg) return;
              setEpsPct(clamp(toEps(svgX(svg, e.clientX, e.clientY)), 0, c.epsF) * 100);
            };
            const pathFor = (m: TMat) => {
              const cc = curve(m);
              const N = 600, pts: string[] = [];
              const end = Math.min(cc.epsF, x1);
              // 처음 직선 끝을 정확히 넣고, 나머지는 고르게
              const xs = [...Array.from({ length: N + 1 }, (_, i) => (end * i) / N), cc.epsY, ...(cc.epsL ? [cc.epsL] : [])].filter((x) => x <= end).sort((a, b) => a - b);
              xs.forEach((x, i) => pts.push(`${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(cc.sigma(x)).toFixed(1)}`));
              if (cc.epsF <= x1) pts.push(`L${px(cc.epsF).toFixed(1)} ${py(0).toFixed(1)}`);
              return pts.join('');
            };
            const lineE = (e0: number, sTop: number) => `M${px(e0).toFixed(1)} ${py(0).toFixed(1)}L${px(e0 + sTop / c.mat.E).toFixed(1)} ${py(sTop).toFixed(1)}`;
            return (
              <>
                {TMATS.filter((m) => m.id !== sel && show[m.id]).map((m) => (
                  <path key={m.id} d={pathFor(m)} fill="none" stroke={STYLE[m.id].color} strokeOpacity={0.55} strokeWidth={1.6} strokeDasharray={STYLE[m.id].dash} />
                ))}
                <path d={lineE(0.002, Math.min(600, y02.sigma * 1.25))} stroke={COL.text} strokeDasharray="3 3" fill="none" />
                <path d={pathFor(c.mat)} fill="none" stroke={STYLE[sel].color} strokeWidth={2.6} strokeDasharray={STYLE[sel].dash} />
                {p.perm > 1e-6 && p.region !== 'break' && <path d={lineE(p.perm, p.sigma)} stroke={COL.d} strokeDasharray="4 3" fill="none" strokeWidth={1.4} />}
                {/* 이정표 */}
                <circle cx={px(y02.eps)} cy={py(y02.sigma)} r={4} fill="#fff" stroke={COL.ink} strokeWidth={1.5} />
                <text x={px(y02.eps) + 6} y={py(y02.sigma) + 14} fontSize="9" fill={COL.ink}>항복 {n(y02.sigma, 0)}</text>
                {c.epsU <= x1 && <><rect x={px(c.epsU) - 4} y={py(c.mat.su) - 4} width={8} height={8} fill="#fff" stroke={COL.ink} strokeWidth={1.5} />
                  <text x={px(c.epsU)} y={py(c.mat.su) - 8} fontSize="9" textAnchor="middle" fill={COL.ink}>인장 강도 {String(Number(c.mat.su.toFixed(1)))}</text></>}
                {c.epsF <= x1 && <text x={px(c.epsF) - 2} y={py(c.sf) - 8} fontSize="9" textAnchor="end" fill={COL.ink}>파단 ✕</text>}
                {zoom === 'start' && <text x={px(0.002) + 3} y={py(0) - 4} fontSize="9" fill={COL.text}>0.2 %</text>}
                <rect x={px(0)} y={py(600)} width={px(x1) - px(0)} height={py(0) - py(600)} fill="transparent" className="ml-drag"
                  onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); move(e); }}
                  onPointerMove={(e) => { if (drag.current) move(e); }}
                  onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }} />
                {p.eps <= x1 && <circle cx={px(p.eps)} cy={py(p.sigma)} r={7} fill={COL.d} stroke="#fff" strokeWidth={2} pointerEvents="none" />}
              </>
            );
          }}
        </Plot>
        <Slider label="변형률 ε (점 옮기기)" unit="%" value={Number((eps * 100).toFixed(2))} min={0} max={Number((c.epsF * 100).toFixed(2))} step={0.01} digits={2} onChange={setEpsPct} />
        <div className="ml-presets calc-presets" aria-label="이정표로 점 옮기기">
          {[
            { label: '탄성 중간', e: c.epsY / 2 },
            { label: '0.2 % 내력', e: y02.eps },
            { label: '인장 강도', e: c.epsU },
            { label: '파단', e: c.epsF },
          ].map((b) => <button key={b.label} type="button" className="chip-btn" onClick={() => setEpsPct(b.e * 100)}>{b.label}</button>)}
        </div>
        <Hero label="지금 점의 응력" value={n(p.sigma, 1)} unit="MPa" testId="ml-ts-sigma" sub={REGION_LABEL[p.region]} />
        <Out items={[
          { k: '변형률 ε', v: n(p.eps * 100, 3), u: '%' },
          { k: '놓으면 되돌아오는 몫 σ ÷ E', v: n(p.elasticPart * 100, 3), u: '%' },
          { k: '놓으면 남는 영구 변형', v: n(p.perm * 100, 3), u: '%', id: 'ml-ts-perm' },
          { k: '0.2 % 내력(작도)', v: n(y02.sigma, 1), u: 'MPa', id: 'ml-ts-y' },
          { k: '인장 강도', v: n(c.mat.su, 1), u: 'MPa' },
          { k: '연신율(파단 뒤)', v: n(c.mat.elong * 100, 0), u: '%' },
          { k: '탄성 계수 E', v: n(c.mat.E / 1000, 0), u: 'GPa' },
        ]} />
        <Verdict ok={p.region === 'elastic'}>
          {p.region === 'elastic' ? '여기서 놓으면 처음 길이로 돌아와요. 설계는 이 구간 안(허용 응력 = 항복 ÷ 안전율)에서 써요.'
            : p.region === 'break' ? `끊어졌어요. 두 조각을 맞대어 재면 ${n(c.mat.elong * 100, 0)} % 늘어나 있어요(탄성 몫은 돌아가요).`
              : `여기서 놓으면 보라 점선을 따라 기울기 E 로 내려와 ${n(p.perm * 100, 2)} % 가 영구히 남아요 — 볼트라면 재사용하지 않아요(MD05 현장).`}
        </Verdict>
        <Steps steps={[
          ...sE.steps,
          `0.2 % 오프셋 작도: ε = 0.002 에서 기울기 E 로 그은 선이 곡선과 만나는 점 → σ = **${n(y02.sigma, 1)} MPa** (ε ${n(y02.eps * 100, 3)} %)`,
          `지금 점: σ = ${n(p.sigma, 1)} MPa, ε = ${n(p.eps * 100, 3)} % → 놓으면 남는 몫 ε − σ ÷ E = ${n(p.eps * 100, 3)} − ${n(p.elasticPart * 100, 3)} = ${n(p.perm * 100, 3)} %`,
          `${c.mat.label}: ${c.mat.src}(E ${n(c.mat.E / 1000, 0)} GPa · 항복 ${n(c.mat.sy, 0)} · 인장 강도 ${n(c.mat.su, 1)} MPa · 연신율 ${n(c.mat.elong * 100, 0)} %)`,
        ]} formula="σ = F ÷ A₀ · ε = ΔL ÷ L₀ · E = Δσ ÷ Δε · 0.2 % 내력: σ = E(ε − 0.002) 와 곡선의 교점" />
      </Sec>

      <Sec id="ml-tt-h" title="시험 결과 정리 — 하중·길이 → 강도·연신율">
        <Presets items={[
          { label: 'Ø10 · 21.6 / 34.6 kN', sub: 'MD05 풀이 ① → 275.0 · 440.5 MPa · 23.0 · 64.0 %', on: () => t.load({ d0: 10, L0: 50, Fy: 21.6, Fmax: 34.6, Lf: 61.5, df: 6, S: 2 }) },
          { label: '끊어진 뒤 62 mm', sub: 'MD05 q4 → 연신율 24 %', on: () => t.load({ Lf: 62 }) },
          { label: '끊어진 자리 Ø7', sub: 'MD05 q5 → 단면 수축률 51 %', on: () => t.load({ df: 7 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>시험편과 기록</legend>
          <div className="conv-row2">
            <NumField id="ml-tt-d0" label="처음 지름 d₀" unit="mm" value={t.d.d0} onChange={t.set('d0')} />
            <NumField id="ml-tt-L0" label="표점 거리 L₀" unit="mm" value={t.d.L0} onChange={t.set('L0')} />
            <NumField id="ml-tt-fy" label="0.2 % 내력 하중" unit="kN" value={t.d.Fy} onChange={t.set('Fy')} />
            <NumField id="ml-tt-fm" label="최대 하중" unit="kN" value={t.d.Fmax} onChange={t.set('Fmax')} />
            <NumField id="ml-tt-lf" label="끊어진 뒤 표점 거리" unit="mm" value={t.d.Lf} onChange={t.set('Lf')} />
            <NumField id="ml-tt-df" label="끊어진 자리 지름" unit="mm" value={t.d.df} onChange={t.set('df')} />
            <NumField id="ml-tt-s" label="안전율 S" unit="" value={t.d.S} onChange={t.set('S')} />
          </div>
        </fieldset>
        {!tr.ok ? <Errors errors={tr.errors} /> : (
          <>
            <Out items={[
              { k: '0.2 % 내력', v: n(tr.sy, 1), u: 'MPa', id: 'ml-tt-sy' },
              { k: '인장 강도', v: n(tr.su, 1), u: 'MPa', id: 'ml-tt-su' },
              { k: '연신율', v: n(tr.elong, 1), u: '%', id: 'ml-tt-el' },
              { k: '단면 수축률', v: n(tr.ra, 1), u: '%', id: 'ml-tt-ra' },
              { k: '허용 응력', v: n(tr.sa, 1), u: 'MPa', id: 'ml-tt-sa' },
            ]} />
            <Steps steps={tr.steps} formula="σ = F ÷ A₀ · 연신율 = (L_f − L₀) ÷ L₀ · 단면 수축률 = 1 − (d_f ÷ d₀)² · σ_a = σ_y ÷ S" />
          </>
        )}
      </Sec>

      <Sec id="ml-tu-h" title="힘을 빼면 — 남는 영구 늘음">
        <Presets items={[
          { label: '과토크 볼트 700 MPa · 0.60 %', sub: 'MD05 풀이 ② → 0.25 % · 0.125 mm', on: () => u.load({ sigma: 700, eps: 0.6, E: 200, L: 50, sy: 640 }) },
          { label: '300 MPa · 0.60 %', sub: 'MD05 q6 → 0.45 %', on: () => u.load({ sigma: 300, eps: 0.6, E: 200, L: 50, sy: 0 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>당겼던 자리</legend>
          <div className="conv-row2">
            <NumField id="ml-tu-s" label="응력 σ" unit="MPa" value={u.d.sigma} onChange={u.set('sigma')} />
            <NumField id="ml-tu-e" label="변형률 ε" unit="%" value={u.d.eps} onChange={u.set('eps')} />
            <NumField id="ml-tu-E" label="탄성 계수 E" unit="GPa" value={u.d.E} onChange={u.set('E')} />
            <NumField id="ml-tu-L" label="길이(죔 길이)" unit="mm" value={u.d.L} onChange={u.set('L')} />
            <NumField id="ml-tu-sy" label="항복 강도(모르면 0)" unit="MPa" value={u.d.sy} onChange={u.set('sy')} />
          </div>
        </fieldset>
        {!ur.ok ? <Errors errors={ur.errors} /> : (
          <>
            <Hero label="남는 영구 변형률" value={n(ur.perm * 100, 2)} unit="%" testId="ml-tu-perm" tone={ur.perm > 1e-9 ? 'bad' : 'ok'}
              sub={Number.isFinite(ur.dL) ? `영구 늘음 ${ur.dL.toFixed(3)} mm` : undefined} />
            <Steps steps={ur.steps} formula="되돌아오는 몫 = σ ÷ E · 남는 몫 = ε − σ ÷ E · 영구 늘음 = 남는 몫 × L" />
          </>
        )}
        <h3 className="ml-h3">(전문) 진응력 — 넥킹 전</h3>
        <Presets items={[
          { label: '440 MPa · ε 0.20', sub: 'MD05 전문 카드 → 528 MPa · 0.182', on: () => ts.load({ sigma: 440, eps: 0.2 }) },
          { label: '400 MPa · ε 0.25', sub: 'MD05 q7 → 500 MPa', on: () => ts.load({ sigma: 400, eps: 0.25 }) },
        ]} />
        <div className="conv-row2">
          <NumField id="ml-tv-s" label="공칭 응력 σ" unit="MPa" value={ts.d.sigma} onChange={ts.set('sigma')} />
          <NumField id="ml-tv-e" label="공칭 변형률 ε (소수)" unit="" value={ts.d.eps} onChange={ts.set('eps')} />
        </div>
        {!tsr.ok ? <Errors errors={tsr.errors} /> : (
          <>
            <Out items={[{ k: '진응력 σ_t', v: n(tsr.st, 0), u: 'MPa', id: 'ml-tv-st' }, { k: '진변형률 ε_t', v: tsr.et.toFixed(3) }]} />
            <Steps steps={tsr.steps} formula="σ_t = σ(1 + ε) · ε_t = ln(1 + ε) (부피 일정, 넥킹 전)" />
          </>
        )}
      </Sec>
    </>
  );
}
