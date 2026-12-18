// 좌굴(MD10) · 얇은 관·압력 용기(MD11) · 모어 원(MD12) · 피로 S–N·굿맨(MD13)
import { useRef, useState, type PointerEvent as RPE } from 'react';
import { ENDS, MATS, buckling, mat, mohr, pipePN, rotate, section, shaftCombined, vessel, wallThickness } from './statics';
import { fatigue, kfOf, snStress } from './elements';
import { clamp, n, sci } from './fmt';
import { COL, Errors, Hero, NumField, Out, Plot, Presets, Sec, Seg, Slider, Steps, Verdict, pathOf, svgXY, useDraft } from './ui';
import { ShapeFields, shapeOf } from './TabsBasic';

// ─────────────────────────── 좌굴 ───────────────────────────
export function TabBuckle() {
  const [kind, setKind] = useState<'round' | 'pipe' | 'rect' | 'tube'>('round');
  const [K, setK] = useState(1);
  const [matId, setMatId] = useState('steel');
  const sx = useDraft({ b: 50, h: 10, d: 20, D: 40, di: 30, B: 50, H: 100, t: 3.2, bf: 100, tf: 20, tw: 20, hw: 80 });
  const x = useDraft({ L: 1000, sy: 275 });
  const m = mat(matId);
  const s = section(shapeOf(kind, sx.v));
  const r = s.ok ? buckling({ I: Math.min(s.Ix, s.Iy), A: s.A, L: x.v.L, K, E: m.E, sy: x.v.sy }) : s;
  const ld = (L: number, k: number) => { setKind('round'); sx.load({ d: 20 }); setK(k); setMatId('steel'); x.load({ L, sy: 275 }); };
  const sy = x.v.sy > 0 ? x.v.sy : 275;
  const Emat = m.E;
  return (
    <Sec id="ml-bk-h" title="좌굴 — 가늘고 긴 기둥이 옆으로 꺾이는 힘">
      <Presets items={[
        { label: 'Ø20 · 1 m · 핀–핀', sub: 'MD10 풀이 ① → 15,503 N · λ 200', on: () => ld(1000, 1) },
        { label: '같은 봉 · 고정–자유', sub: 'MD10 → 3,876 N (4분의 1)', on: () => ld(1000, 2) },
        { label: 'Ø20 · 0.2 m', sub: 'MD10 풀이 ② → λ 40 · 항복이 먼저', on: () => ld(200, 1) },
        { label: 'Ø20 · 0.5 m (λ 100)', sub: 'MD10 → 존슨 179.2 MPa', on: () => ld(500, 1) },
      ]} />
      <fieldset className="conv-box">
        <legend>기둥</legend>
        <Seg label="단면" value={kind} onChange={setKind} options={[{ v: 'round', label: '원형 봉' }, { v: 'pipe', label: '원형 관' }, { v: 'rect', label: '평강' }, { v: 'tube', label: '각관' }]} cols={4} />
        <ShapeFields kind={kind} x={sx} idp="ml-bk" />
        <div className="conv-row2">
          <NumField id="ml-bk-l" label="길이 L" unit="mm" value={x.d.L} onChange={x.set('L')} />
          <NumField id="ml-bk-sy" label="항복 강도 σ_y" unit="MPa" value={x.d.sy} onChange={x.set('sy')} />
        </div>
        <Seg label="끝 조건" value={K} onChange={setK} options={ENDS.map((e) => ({ v: e.K, label: `${e.label} (${e.sub})` }))} cols={2} />
        <Seg label="재료" value={matId} onChange={setMatId} options={MATS.map((q) => ({ v: q.id, label: q.label }))} cols={4} />
        <p className="muted small ml-p">평강·각관은 약한 쪽 축(작은 I)으로 꺾여요 — 그 I 를 써요.</p>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label={r.mode === 'euler' ? '좌굴 하중 P_cr (오일러)' : '버티는 하중 어림 (존슨)'} value={n(r.Pcr, 0)} unit="N" testId="ml-bk-p"
            sub={`약 ${n(r.Pcr / 1000, 2)} kN · 세장비 λ ${n(r.lam, 1)}`} />
          <Out items={[
            { k: '오일러 P_cr', v: n(r.Pe, 0), u: 'N', id: 'ml-bk-pe' },
            { k: '오일러 σ_cr', v: n(r.se, 1), u: 'MPa' },
            { k: '항복 하중 σ_y·A', v: n(r.Py, 0), u: 'N' },
            { k: '경계 λ (오일러↔존슨)', v: n(r.lamC, 1) },
          ]} />
          <Plot x0={0} x1={250} y0={0} y1={sy * 1.3} xTicks={[0, 50, 100, 150, 200, 250]} yTicks={[0, sy / 2, sy].map((v) => Math.round(v))}
            xLabel="세장비 λ = KL ÷ k" yLabel="좌굴 응력 MPa" title="기둥 곡선: 오일러·존슨·항복과 지금 기둥"
            caption="파랑 = 오일러 π²E/λ² · 보라 = 존슨 포물선 · 점선 = 항복 · 주황 점 = 지금 기둥">
            {(px, py) => {
              const eu: [number, number][] = [], jo: [number, number][] = [];
              for (let l = 5; l <= 250; l += 2.5) eu.push([l, Math.min((Math.PI ** 2 * Emat) / l ** 2, sy * 1.35)]);
              for (let l = 0; l <= r.lamC; l += 2) jo.push([l, sy - (sy ** 2 / (4 * Math.PI ** 2 * Emat)) * l ** 2]);
              const yNow = r.mode === 'euler' ? r.se : r.sj!;
              return (
                <>
                  <line x1={px(0)} x2={px(250)} y1={py(sy)} y2={py(sy)} stroke={COL.text} strokeDasharray="4 3" />
                  <path d={pathOf(eu, px, py)} fill="none" stroke={COL.a} strokeWidth={2} />
                  <path d={pathOf(jo, px, py)} fill="none" stroke={COL.d} strokeWidth={2} />
                  <line x1={px(r.lamC)} x2={px(r.lamC)} y1={py(0)} y2={py(sy * 1.3)} stroke={COL.grid} strokeDasharray="2 2" />
                  <circle cx={px(Math.min(r.lam, 249))} cy={py(yNow)} r={5} fill={COL.b} stroke="#fff" strokeWidth={1.5} />
                </>
              );
            }}
          </Plot>
          <Steps steps={r.steps} formula="P_cr = π²EI ÷ (KL)² · λ = KL ÷ k · σ = σ_y − (σ_y² ÷ 4π²E) λ²" />
        </>
      )}
    </Sec>
  );
}

// ─────────────────────────── 압력 용기 ───────────────────────────
export function TabVessel() {
  const v = useDraft({ P: 0.7, D: 50, t: 2, allow: 205 });
  const r = vessel(v.v.P, v.v.D, v.v.t, v.v.allow);
  const w = useDraft({ P: 1.0, D: 1000, sa: 100, eta: 0.85, C: 1 });
  const q = wallThickness(w.v.P, w.v.D, w.v.sa, w.v.eta, w.v.C);
  const p = useDraft({ ss: 8, SDR: 11 });
  const pn = pipePN(p.v.ss, p.v.SDR);
  return (
    <>
      <Sec id="ml-pv-h" title="얇은 관·압력 용기 — 벽에 걸리는 응력">
        <Presets items={[
          { label: 'SUS 관 Ø50 · 2 mm · 0.7 MPa', sub: 'MD11 → 8.75 / 4.375 MPa', on: () => v.load({ P: 0.7, D: 50, t: 2, allow: 205 }) },
          { label: '탱크 Ø600 · 6 mm · 0.8 MPa', sub: 'MD11 풀이 ② → 40 / 20 MPa', on: () => v.load({ P: 0.8, D: 600, t: 6, allow: 0 }) },
          { label: '두꺼운 관 a 20 · b 30 · 100 MPa', sub: 'MD11 라메 → 260 MPa', on: () => v.load({ P: 100, D: 40, t: 10, allow: 0 }) },
          { label: 'Ø100 · 5 mm · 2 MPa', sub: 'MD11 q2 → 20 MPa', on: () => v.load({ P: 2, D: 100, t: 5, allow: 0 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>관·용기</legend>
          <div className="conv-row2">
            <NumField id="ml-pv-p" label="내압 P" unit="MPa" value={v.d.P} onChange={v.set('P')} />
            <NumField id="ml-pv-d" label="안지름 D" unit="mm" value={v.d.D} onChange={v.set('D')} />
            <NumField id="ml-pv-t" label="벽 두께 t" unit="mm" value={v.d.t} onChange={v.set('t')} />
            <NumField id="ml-pv-a" label="견줄 강도 (선택)" unit="MPa" value={v.d.allow} onChange={v.set('allow')} />
          </div>
          <p className="muted small ml-p">1 MPa = 10 bar · 0.7 MPa ≈ 7 bar</p>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="원주(후프) 응력 σ_h = PD ÷ 2t" value={n(r.hoop, 2)} unit="MPa" testId="ml-pv-hoop" sub={`축 방향 ${n(r.axial, 3)} MPa (절반) · r/t ${n(r.rt, 1)}`} />
            <Out items={[
              { k: '축 방향 σ_a', v: n(r.axial, 3), u: 'MPa' },
              { k: '구형이면', v: n(r.sphere, 3), u: 'MPa' },
              { k: '라메 안쪽 σ_h', v: n(r.lameIn, 1), u: 'MPa' },
              { k: '라메 바깥 σ_h', v: n(r.lameOut, 1), u: 'MPa' },
            ]} />
            <Verdict ok={r.thin}>{r.thin ? `r/t ${n(r.rt, 0)} ≥ 10 — 얇은 벽 식이 잘 맞아요(라메 값과 차이 작음).` : `r/t ${n(r.rt, 1)} < 10 — 두꺼운 벽이에요. 안쪽 응력은 라메 값 ${n(r.lameIn, 0)} MPa 로 보세요.`}</Verdict>
            <Steps steps={r.steps} formula="σ_h = PD ÷ 2t · σ_a = PD ÷ 4t (D: 안지름)" />
          </>
        )}
      </Sec>
      <Sec id="ml-pt-h" title="필요한 벽 두께">
        <Presets items={[
          { label: 'Ø1,000 · 1.0 MPa · 100 MPa · η 0.85', sub: 'MD11 풀이 ① → 5.88 + 1 → 7 mm', on: () => w.load({ P: 1.0, D: 1000, sa: 100, eta: 0.85, C: 1 }) },
          { label: 'Ø800 · 1.5 MPa · 120 MPa · η 1', sub: 'MD11 q5 → 6 mm', on: () => w.load({ P: 1.5, D: 800, sa: 120, eta: 1, C: 1 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>설계 조건</legend>
          <div className="conv-row2">
            <NumField id="ml-pt-p" label="설계 압력 P" unit="MPa" value={w.d.P} onChange={w.set('P')} />
            <NumField id="ml-pt-d" label="안지름 D" unit="mm" value={w.d.D} onChange={w.set('D')} />
            <NumField id="ml-pt-s" label="허용 응력 σ_a" unit="MPa" value={w.d.sa} onChange={w.set('sa')} />
            <NumField id="ml-pt-e" label="용접 효율 η" unit="" value={w.d.eta} onChange={w.set('eta')} />
            <NumField id="ml-pt-c" label="부식 여유 C" unit="mm" value={w.d.C} onChange={w.set('C')} />
          </div>
        </fieldset>
        {!q.ok ? <Errors errors={q.errors} /> : (
          <>
            <Hero label="고를 판 두께" value={String(q.tn)} unit="mm" testId="ml-pt-tn" sub={`계산 ${n(q.ts, 2)} + 부식 여유 = ${n(q.tr, 2)} mm`} tone="ok" />
            <Steps steps={q.steps} formula="t = PD ÷ (2σ_a η) + C" />
          </>
        )}
      </Sec>
      <Sec id="ml-pn-h" title="플라스틱 관 압력 등급 PN">
        <fieldset className="conv-box">
          <legend>관</legend>
          <div className="conv-row2">
            <NumField id="ml-pn-s" label="설계 응력 σ_s" unit="MPa" value={p.d.ss} onChange={p.set('ss')} />
            <NumField id="ml-pn-sdr" label="SDR (바깥지름 ÷ 두께)" unit="" value={p.d.SDR} onChange={p.set('SDR')} />
          </div>
        </fieldset>
        {!pn.ok ? <Errors errors={pn.errors} /> : <><Out items={[{ k: 'PN', v: n(pn.PN, 1), u: 'bar', id: 'ml-pn' }]} /><Steps steps={pn.steps} /></>}
      </Sec>
    </>
  );
}

// ─────────────────────────── 모어 원 ───────────────────────────
export function TabMohr() {
  const [sx, setSx] = useState(50), [sy, setSy] = useState(-30), [t, setT] = useState(30), [th, setTh] = useState(0);
  const [syield, setSyield] = useState(275);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const r = mohr(sx, sy, t);
  const sh = useDraft({ d: 30, M: 150, T: 100 });
  const sc = shaftCombined(sh.v.d, sh.v.M, sh.v.T);
  const set3 = (a: number, b: number, c: number) => { setSx(a); setSy(b); setT(c); setTh(0); };
  const rot = rotate(sx, sy, t, th);

  const S = 340, cx = S / 2, cy = 150;
  const C = r.ok ? r.C : 0, R = r.ok ? r.R : 1;
  const span = Math.max(Math.abs(C) + R, R * 1.1, 10) * 1.15;
  const k = (S / 2 - 16) / span;
  const X = (s: number) => cx + s * k, Y = (tau: number) => cy + tau * k; // τ 는 아래가 +
  const onPtr = (e: RPE<SVGSVGElement>) => {
    if (!dragging.current || !svgRef.current || !r.ok || R === 0) return;
    const p = svgXY(svgRef.current, e.clientX, e.clientY);
    const psi = Math.atan2(p.y - Y(0), p.x - X(C));
    const psi0 = Math.atan2(t, (sx - sy) / 2);
    let d = ((psi0 - psi) / 2) * (180 / Math.PI);
    while (d > 90) d -= 180;
    while (d < -90) d += 180;
    setTh(Math.round(d));
  };
  return (
    <>
    <Sec id="ml-mo-h" title="모어 원 — 돌려 보면 응력이 바뀐다">
      <Presets items={[
        { label: 'σx 50 · σy −30 · τ 30', sub: 'MD12 풀이 ① → 60 / −40 · θ 18.43°', on: () => set3(50, -30, 30) },
        { label: '굽힘 60 + 비틀림 40', sub: 'MD12 → 80 / −20 · τ 50', on: () => set3(60, 0, 40) },
        { label: '80 · 0 · 30', sub: 'MD12 q2·q5 → 90 · vM 95.4', on: () => set3(80, 0, 30) },
        { label: '압력 용기 40 · 20 · 0', sub: 'MD12 → 진짜 τ_max 20', on: () => set3(40, 20, 0) },
        { label: '순수 비틀림 τ 40', sub: '45° 면에 σ = 40', on: () => set3(0, 0, 40) },
      ]} />
      <fieldset className="conv-box">
        <legend>응력 상태 (인장 +)</legend>
        <Slider label="σx" unit="MPa" value={sx} min={-150} max={150} step={1} onChange={setSx} />
        <Slider label="σy" unit="MPa" value={sy} min={-150} max={150} step={1} onChange={setSy} />
        <Slider label="τxy" unit="MPa" value={t} min={-100} max={100} step={1} onChange={setT} />
        <Slider label="요소를 돌린 각 θ (반시계 +)" unit="°" value={th} min={-90} max={90} step={1} onChange={setTh} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <figure className="ml-fig">
            <svg ref={svgRef} viewBox={`0 0 ${S} 300`} role="img" aria-label={`모어 원: 중심 ${n(C, 1)}, 반지름 ${n(R, 1)}, 주응력 ${n(r.s1, 1)}과 ${n(r.s2, 1)} MPa`}
              onPointerMove={onPtr} onPointerUp={() => { dragging.current = false; }} onPointerCancel={() => { dragging.current = false; }}>
              <line x1={8} x2={S - 8} y1={cy} y2={cy} stroke={COL.axis} />
              <line x1={X(0)} x2={X(0)} y1={8} y2={292} stroke={COL.axis} />
              <text x={S - 10} y={cy - 4} fontSize="10" textAnchor="end" fill={COL.text}>σ</text>
              <text x={X(0) + 4} y={290} fontSize="10" fill={COL.text}>τ (아래 +)</text>
              <circle cx={X(C)} cy={cy} r={R * k} fill={COL.a} fillOpacity={0.06} stroke={COL.a} strokeWidth={2} />
              <line x1={X(sx)} y1={Y(t)} x2={X(sy)} y2={Y(-t)} stroke={COL.text} strokeDasharray="4 3" />
              <circle cx={X(sx)} cy={Y(t)} r={4} fill={COL.ink} /><text x={X(sx) + 6} y={Y(t) + 4} fontSize="9.5" fill={COL.ink}>X</text>
              <circle cx={X(sy)} cy={Y(-t)} r={4} fill={COL.ink} /><text x={X(sy) + 6} y={Y(-t) + 4} fontSize="9.5" fill={COL.ink}>Y</text>
              <circle cx={X(r.s1)} cy={cy} r={4} fill={COL.c} /><text x={X(r.s1)} y={cy + 15} fontSize="9.5" textAnchor="middle" fill={COL.c} fontWeight={700}>σ₁ {n(r.s1, 1)}</text>
              <circle cx={X(r.s2)} cy={cy} r={4} fill={COL.c} /><text x={X(r.s2)} y={cy - 8} fontSize="9.5" textAnchor="middle" fill={COL.c} fontWeight={700}>σ₂ {n(r.s2, 1)}</text>
              <line x1={X(C)} y1={cy} x2={X(rot.s)} y2={Y(rot.tau)} stroke={COL.b} strokeWidth={2} />
              <g className="ml-drag" onPointerDown={(e) => { e.preventDefault(); dragging.current = true; (e.currentTarget as Element).setPointerCapture?.(e.pointerId); }}>
                <circle cx={X(rot.s)} cy={Y(rot.tau)} r={18} fill="transparent" />
                <circle cx={X(rot.s)} cy={Y(rot.tau)} r={8} fill={COL.b} stroke="#fff" strokeWidth={2} />
              </g>
              <text x={X(C)} y={cy + 28} fontSize="9" textAnchor="middle" fill={COL.a}>C {n(C, 1)} · R {n(R, 1)}</text>
              <g transform={`translate(${S - 46} 46) rotate(${-th})`}>
                <rect x={-16} y={-16} width={32} height={32} fill="#fff7ed" stroke={COL.b} strokeWidth={1.5} />
                <line x1={16} x2={16 + clamp(rot.s / 8, -14, 14)} y1={0} y2={0} stroke={COL.b} strokeWidth={2.5} />
                <line x1={-16} x2={-16 - clamp(rot.s / 8, -14, 14)} y1={0} y2={0} stroke={COL.b} strokeWidth={2.5} />
              </g>
              <text x={S - 46} y={88} fontSize="9" textAnchor="middle" fill={COL.b}>θ {th}°</text>
            </svg>
            <figcaption className="muted small">주황 점을 원 둘레로 끌면 요소를 돌려요. 주황 점 = 돌린 면 (σ {n(rot.s, 1)}, τ {n(rot.tau, 1)}). 원 위에서는 2θ 만큼 돌아요.</figcaption>
          </figure>
          <Hero label="최대 주응력 σ₁" value={n(r.s1, 2)} unit="MPa" testId="ml-mo-s1" sub={`σ₂ ${n(r.s2, 2)} · θ_p ${n(r.thp, 2)}° · 진짜 τ_max ${n(r.tauAbs, 2)} MPa`} />
          <Out items={[
            { k: '면 안 τ_max = R', v: n(r.R, 2), u: 'MPa' },
            { k: '폰 미제스 σ_vM', v: n(r.vm, 1), u: 'MPa', id: 'ml-mo-vm' },
            { k: '트레스카 σ_T', v: n(r.tresca, 1), u: 'MPa' },
            { k: `돌린 면 θ ${th}°`, v: `${n(rot.s, 1)} / ${n(rot.tau, 1)}`, u: 'σ / τ' },
          ]} />
          <Slider label="항복 강도 (안전율 보기)" unit="MPa" value={syield} min={100} max={1000} step={5} onChange={setSyield} />
          <Verdict ok={syield / r.vm >= 1.5}>폰 미제스 안전율 n = {n(syield, 0)} ÷ {n(r.vm, 1)} = {n(syield / r.vm, 2)} · 트레스카 {n(syield / r.tresca, 2)}</Verdict>
          <Steps steps={r.steps} formula="C = (σx + σy)/2 · R = √(((σx − σy)/2)² + τ²) · σ₁,₂ = C ± R" />
        </>
      )}
    </Sec>
      <Sec id="ml-mo2-h" title="축의 굽힘 + 비틀림 → 모어 원으로">
        <Presets items={[{ label: 'Ø30 · M 150 · T 100 N·m', sub: 'MD12 풀이 ② → vM 65.3 · n 4.2', on: () => sh.load({ d: 30, M: 150, T: 100 }) }]} />
        <fieldset className="conv-box">
          <legend>축</legend>
          <div className="ml-row3">
            <NumField id="ml-mo-d" label="지름" unit="mm" value={sh.d.d} onChange={sh.set('d')} />
            <NumField id="ml-mo-m" label="굽힘 M" unit="N·m" value={sh.d.M} onChange={sh.set('M')} />
            <NumField id="ml-mo-t" label="비틀림 T" unit="N·m" value={sh.d.T} onChange={sh.set('T')} />
          </div>
        </fieldset>
        {!sc.ok ? <Errors errors={sc.errors} /> : (
          <>
            <Out items={[{ k: '굽힘 σ', v: n(sc.sigma, 2), u: 'MPa' }, { k: '비틀림 τ', v: n(sc.tau, 2), u: 'MPa' }, { k: '상당 비틀림 T_e', v: n(sc.Te, 2), u: 'N·m' }, { k: '상당 굽힘 M_e', v: n(sc.Me, 2), u: 'N·m' }]} />
            <button type="button" className="btn btn-wide" onClick={() => { set3(Math.round(sc.sigma * 100) / 100, 0, Math.round(sc.tau * 100) / 100); setSyield(275); }}>이 σ·τ 를 위 모어 원에 넣기</button>
            <Steps steps={sc.steps} formula="σ = 32M ÷ πd³ · τ = 16T ÷ πd³" />
          </>
        )}
      </Sec>
    </>
  );
}

// ─────────────────────────── 피로 ───────────────────────────
export function TabFatigue() {
  const [seMode, setSeMode] = useState<'auto' | 'direct'>('auto');
  const [kfMode, setKfMode] = useState<'kf' | 'ktq'>('kf');
  const x = useDraft({ Su: 600, Sy: 0, kProd: 0.6, SeDirect: 200, sa: 60, sm: 100, Kf: 1, Kt: 2, q: 0.8 });
  const Kf = kfMode === 'kf' ? x.v.Kf : kfOf(x.v.Kt, x.v.q);
  const r = fatigue({ Su: x.v.Su, Sy: x.v.Sy > 0 ? x.v.Sy : 0, seMode, kProd: x.v.kProd, SeDirect: x.v.SeDirect, sa: x.v.sa, sm: x.v.sm, Kf });
  const ld = (m: 'auto' | 'direct', km: 'kf' | 'ktq', v: Partial<typeof x.v>) => { setSeMode(m); setKfMode(km); x.load({ Sy: 0, Kf: 1, ...v }); };
  return (
    <Sec id="ml-fa-h" title="피로 — 굿맨 선도와 S–N 곡선 위 운전점">
      <Presets items={[
        { label: 'S_u 600 · σ_a 60 · σ_m 100', sub: 'MD13 풀이 ① → n 2.0', on: () => ld('auto', 'kf', { Su: 600, kProd: 0.6, sa: 60, sm: 100 }) },
        { label: '키 홈 Kf 1.8 · ±40 MPa', sub: 'MD13 풀이 ② → 72 MPa · n 2.5', on: () => ld('auto', 'ktq', { Su: 600, kProd: 0.6, sa: 40, sm: 0, Kt: 2, q: 0.8 }) },
        { label: '불평형 ±110 MPa', sub: 'MD13 풀이 ② → 198 MPa · n 0.91', on: () => ld('auto', 'ktq', { Su: 600, kProd: 0.6, sa: 110, sm: 0, Kt: 2, q: 0.8 }) },
        { label: 'S_e 200 · 50 / 120', sub: 'MD13 q4 → n 2.22', on: () => ld('direct', 'kf', { Su: 600, SeDirect: 200, sa: 50, sm: 120 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>재료</legend>
        <div className="conv-row2">
          <NumField id="ml-fa-su" label="인장 강도 S_u" unit="MPa" value={x.d.Su} onChange={x.set('Su')} />
          <NumField id="ml-fa-sy" label="항복 σ_y (선택)" unit="MPa" value={x.d.Sy} onChange={x.set('Sy')} />
        </div>
        <Seg label="피로 한도" value={seMode} onChange={setSeMode} options={[{ v: 'auto', label: '어림 0.5 S_u × 수정 계수' }, { v: 'direct', label: 'S_e 직접' }]} />
        {seMode === 'auto' ? <NumField id="ml-fa-k" label="수정 계수의 곱 (표면·크기·하중…)" unit="" value={x.d.kProd} onChange={x.set('kProd')} />
          : <NumField id="ml-fa-se" label="부품 피로 한도 S_e" unit="MPa" value={x.d.SeDirect} onChange={x.set('SeDirect')} />}
      </fieldset>
      <fieldset className="conv-box">
        <legend>걸리는 응력 (공칭)</legend>
        <div className="conv-row2">
          <NumField id="ml-fa-sa" label="진폭 σ_a" unit="MPa" value={x.d.sa} onChange={x.set('sa')} />
          <NumField id="ml-fa-sm" label="평균 σ_m" unit="MPa" value={x.d.sm} onChange={x.set('sm')} />
        </div>
        <p className="muted small ml-p">최대·최소를 알면: 진폭 = (최대 − 최소) ÷ 2, 평균 = (최대 + 최소) ÷ 2</p>
        <Seg label="홈(노치)" value={kfMode} onChange={setKfMode} options={[{ v: 'kf', label: 'Kf 직접' }, { v: 'ktq', label: 'Kt · 노치 민감도 q' }]} />
        {kfMode === 'kf' ? <NumField id="ml-fa-kf" label="피로 노치 계수 Kf (홈 없으면 1)" unit="" value={x.d.Kf} onChange={x.set('Kf')} /> : (
          <div className="conv-row2">
            <NumField id="ml-fa-kt" label="Kt" unit="" value={x.d.Kt} onChange={x.set('Kt')} />
            <NumField id="ml-fa-q" label="q" unit="" value={x.d.q} onChange={x.set('q')} />
          </div>
        )}
        {kfMode === 'ktq' && <p className="muted small ml-p">Kf = 1 + q(Kt − 1) = {n(Kf, 2)}</p>}
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="피로 안전율 n (굿맨)" value={Number.isFinite(r.n) ? n(r.n, 2) : '∞'} unit="" testId="ml-fa-n" tone={r.n >= 1 && r.yieldOk ? 'ok' : 'bad'}
            sub={Number.isFinite(r.life) ? `S–N 어림: 약 ${sci(r.life, 1)}번에 끊어질 수준` : '무한 수명 쪽'} />
          <Out items={[{ k: '부품 피로 한도 S_e', v: n(r.Se, 0), u: 'MPa' }, { k: '홈 자리 진폭', v: n(r.saK, 1), u: 'MPa' }, { k: '홈 자리 평균', v: n(r.smK, 1), u: 'MPa' }, { k: '같은 손상 완전 반복', v: n(r.sar, 1), u: 'MPa' }]} />
          <Plot x0={0} x1={x.v.Su} y0={0} y1={Math.max(r.Se, r.saK) * 1.25} xTicks={[0, x.v.Su / 2, x.v.Su].map(Math.round)} yTicks={[0, Math.round(r.Se)]}
            xLabel="평균 응력 σ_m (MPa)" yLabel="진폭 σ_a" title="굿맨 선도와 운전점"
            caption="파랑 선 아래 = 무한 수명. 주황 점 = 지금 운전점(홈 자리 값).">
            {(px, py) => (
              <>
                <path d={`M${px(0)} ${py(r.Se)} L${px(x.v.Su)} ${py(0)} L${px(0)} ${py(0)} Z`} fill={COL.c} fillOpacity={0.08} />
                <line x1={px(0)} y1={py(r.Se)} x2={px(x.v.Su)} y2={py(0)} stroke={COL.a} strokeWidth={2} />
                {x.v.Sy > 0 && <line x1={px(0)} y1={py(x.v.Sy)} x2={px(Math.min(x.v.Sy, x.v.Su))} y2={py(Math.max(0, x.v.Sy - Math.min(x.v.Sy, x.v.Su)))} stroke={COL.text} strokeDasharray="4 3" />}
                <line x1={px(0)} y1={py(0)} x2={px(Math.max(r.smK, 0))} y2={py(r.saK)} stroke={COL.b} strokeDasharray="2 2" />
                <circle cx={px(clamp(Math.max(r.smK, 0), 0, x.v.Su))} cy={py(r.saK)} r={5.5} fill={COL.b} stroke="#fff" strokeWidth={1.5} />
              </>
            )}
          </Plot>
          <Plot x0={3} x1={8} y0={0} y1={x.v.Su} xTicks={[3, 4, 5, 6, 7, 8]} yTicks={[0, Math.round(r.Se), Math.round(0.9 * x.v.Su)]} xFmt={(v) => `10${'⁰¹²³⁴⁵⁶⁷⁸⁹'[v]}`}
            xLabel="반복 횟수 N (로그)" yLabel="진폭 S (MPa)" title="S–N 곡선 어림과 운전점"
            caption="10³번 0.9 S_u 와 10⁶번 S_e 를 잇는 어림 직선(강) — 그 아래 평평한 구간이 피로 한도.">
            {(px, py) => {
              const pts: [number, number][] = [];
              for (let e = 3; e <= 8; e += 0.1) pts.push([e, snStress(10 ** e, x.v.Su, r.Se)]);
              const lx = Number.isFinite(r.life) ? clamp(Math.log10(Math.max(r.life, 1e3)), 3, 8) : 8;
              return (
                <>
                  <path d={pathOf(pts, px, py)} fill="none" stroke={COL.a} strokeWidth={2} />
                  <line x1={px(3)} x2={px(8)} y1={py(r.sar)} y2={py(r.sar)} stroke={COL.b} strokeDasharray="4 3" />
                  <circle cx={px(lx)} cy={py(Math.min(r.sar, x.v.Su))} r={5.5} fill={COL.b} stroke="#fff" strokeWidth={1.5} />
                </>
              );
            }}
          </Plot>
          {!r.yieldOk && <Verdict ok={false}>최대 응력 {n(r.smax, 0)} MPa 가 항복을 넘어요 — 피로 전에 첫 하중에서 변형돼요.</Verdict>}
          <Steps steps={r.steps} formula="σ_a ÷ S_e + σ_m ÷ S_u = 1/n · Kf = 1 + q(Kt − 1)" />
        </>
      )}
    </Sec>
  );
}
