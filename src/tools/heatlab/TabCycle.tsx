// 탭 — 에너지 수지(TH04)·카르노(TH07)·냉동 COP(TH12)·열 부하(TH13)
import { useState } from 'react';
import {
  energyBalance, FLOW_UNITS, GASES, carnot, refrig, RT_KW, USRT_KW, heatLoad, chiller, returnTemp,
  type FlowUnit, type Stream, type WaterUnit,
} from './cycle';
import { f, g } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, SeeAlso, Seg, Slider, Steps, parse, show, useDraft } from './ui';

/* ───────────── 에너지 수지 ───────────── */
type SDraft = { name: string; flow: string; unit: FlowUnit; M: string; cp: string; T: string; v: string };
const sd = (o: Partial<Stream> & { name: string }): SDraft => ({
  name: o.name, flow: show(o.flow ?? 1), unit: o.unit ?? 'kg/s', M: show(o.M ?? 28.96), cp: show(o.cp ?? 1.005), T: show(o.T ?? 25), v: show(o.v ?? 0),
});

export function TabEnergy() {
  const [streams, setStreams] = useState<SDraft[]>([sd({ name: 'N2 퍼지', flow: 1000, unit: 'SLM', M: 28.014, cp: 1.04, T: 25 })]);
  const [mode, setMode] = useState<'T' | 'Q'>('T');
  const o = useDraft({ Q: 3, Tout: 125, vOut: 0 });
  const set = (i: number, k: keyof SDraft) => (v: string) => setStreams((s) => s.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const r = energyBalance(
    streams.map((s) => ({ name: s.name, flow: parse(s.flow), unit: s.unit, M: parse(s.M), cp: parse(s.cp), T: parse(s.T), v: parse(s.v) })),
    mode, o.n.Q, o.n.Tout, o.n.vOut,
  );
  const load = (ss: SDraft[], m: 'T' | 'Q', v: Partial<Record<'Q' | 'Tout' | 'vOut', number>>) => { setStreams(ss); setMode(m); o.load({ Q: 0, Tout: 25, vOut: 0, ...v }); };

  return (
    <Sec id="hl-en" title="정상유동 에너지 수지 — 들어온 만큼 나간다">
      <Presets items={[
        { label: 'N2 1,000 SLM 에 3 kW', sub: 'TH04 현장 → 약 163 °C', on: () => load([sd({ name: 'N2 퍼지', flow: 1000, unit: 'SLM', M: 28.014, cp: 1.04, T: 25 })], 'T', { Q: 3 }) },
        { label: '400 °C 와 25 °C 섞기', sub: 'TH04 풀이 ① → 100 °C', on: () => load([sd({ name: '뜨거운 배기', flow: 0.2, T: 400 }), sd({ name: '찬 공기', flow: 0.8, T: 25 })], 'T', { Q: 0 }) },
        { label: '노즐 300 m/s', sub: 'TH04 풀이 ② → 44.8 K 낮아짐', on: () => load([sd({ name: '공기', flow: 1, T: 25 })], 'T', { Q: 0, vOut: 300 }) },
        { label: 'N2 500 SLM 25→125 °C', sub: 'TH04 q7 → 약 1.08 kW', on: () => load([sd({ name: 'N2', flow: 500, unit: 'SLM', M: 28.014, cp: 1.04, T: 25 })], 'Q', { Tout: 125 }) },
      ]} />
      {streams.map((s, i) => (
        <fieldset key={i} className="conv-box hl-card">
          <legend>들어오는 흐름 {i + 1}</legend>
          <div className="hl-card-head">
            <label className="conv-field" htmlFor={`hl-en-n${i}`} style={{ flex: 1, minWidth: 0 }}>
              <span className="calc-label">이름</span>
              <input id={`hl-en-n${i}`} className="sim-input conv-input" value={s.name} onChange={(e) => set(i, 'name')(e.target.value)} />
            </label>
            {streams.length > 1 && <button type="button" className="btn hl-del" onClick={() => setStreams((x) => x.filter((_, j) => j !== i))}>빼기</button>}
          </div>
          <Seg label={`흐름 ${i + 1} 유량 단위`} value={s.unit} options={FLOW_UNITS.map((u) => ({ v: u, label: u }))} onChange={(u) => set(i, 'unit')(u)} cols={4} />
          <div className="conv-row2">
            <NumField id={`hl-en-f${i}`} label="유량" unit={s.unit} value={s.flow} onChange={set(i, 'flow')} />
            <NumField id={`hl-en-t${i}`} label="온도" unit="°C" value={s.T} onChange={set(i, 'T')} />
          </div>
          <div className="conv-row2">
            <NumField id={`hl-en-c${i}`} label="비열 c_p" unit="kJ/kg·K" value={s.cp} onChange={set(i, 'cp')} />
            {s.unit === 'SLM'
              ? <NumField id={`hl-en-m${i}`} label="몰질량" unit="g/mol" value={s.M} onChange={set(i, 'M')} />
              : <NumField id={`hl-en-v${i}`} label="속도" unit="m/s" value={s.v} onChange={set(i, 'v')} />}
          </div>
          <div className="seg hl-seg" role="group" aria-label={`흐름 ${i + 1} 기체 값 넣기`}>
            {GASES.map((gs) => (
              <button key={gs.id} type="button" className="seg-btn" onClick={() => setStreams((x) => x.map((y, j) => (j === i ? { ...y, M: show(gs.M), cp: show(gs.cp) } : y)))}>
                {gs.label} 값 넣기
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <button type="button" className="btn hl-add" onClick={() => setStreams((s) => [...s, sd({ name: `흐름 ${s.length + 1}` })])}>+ 흐름 더하기(혼합)</button>
      <fieldset className="conv-box">
        <legend>나가는 흐름 하나</legend>
        <Seg label="무엇을 구하나" value={mode} options={[{ v: 'T', label: '출구 온도 구하기' }, { v: 'Q', label: '필요한 열 구하기' }]} onChange={setMode} />
        <div className="conv-row2">
          {mode === 'T'
            ? <NumField id="hl-en-q" label="넣는 열 Q(히터)" unit="kW" value={o.d.Q} onChange={o.set('Q')} />
            : <NumField id="hl-en-to" label="원하는 출구 온도" unit="°C" value={o.d.Tout} onChange={o.set('Tout')} />}
          <NumField id="hl-en-vo" label="나가는 속도" unit="m/s" value={o.d.vOut} onChange={o.set('vOut')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          {mode === 'T'
            ? <Hero label="출구 온도" value={f(r.Tout, 1)} unit="°C" sub={`질량 유량 합 ${g(r.mdot, 4)} kg/s`} testId="hl-en-out" />
            : <Hero label={r.Q >= 0 ? '넣어야 할 열' : '빼야 할 열'} value={g(Math.abs(r.Q), 4)} unit="kW" sub={`질량 유량 합 ${g(r.mdot, 4)} kg/s`} testId="hl-en-out" />}
          <Steps steps={r.steps} formula="Σ ṁᵢ(hᵢ + vᵢ²/2) + Q = ṁ(h_out + v_out²/2),   h = c_p T" />
        </>
      )}
      <SeeAlso items={[{ href: '#/tool/units', label: '단위 변환기', sub: 'SLM·kcal·kW 바꾸기' }]} />
    </Sec>
  );
}

/* ───────────── 카르노 ───────────── */
export function TabCarnot() {
  const t = useDraft({ TH: 1000, TL: 25 });
  const TH = t.n.TH, TL = t.n.TL;
  const setTH = (v: number) => t.load({ TH: v }), setTL = (v: number) => t.load({ TL: v });
  const o = useDraft({ QH: 100, act: 0 });
  const [kind, setKind] = useState<'eta' | 'copR' | 'copHP'>('eta');
  const r = carnot(TH, TL, o.n.QH, Number.isFinite(o.n.act) && o.n.act > 0 ? { kind, v: o.n.act } : undefined);
  const pre = (h: number, l: number, k: 'eta' | 'copR' | 'copHP', act = 0, QH = 100) => { setTH(h); setTL(l); setKind(k); o.load({ act, QH }); };
  return (
    <Sec id="hl-ca" title="카르노 효율 — 두 온도가 정하는 상한">
      <Presets items={[
        { label: '1,000 °C ↔ 25 °C', sub: 'TH07 → 76.6 %', on: () => pre(1000, 25, 'eta') },
        { label: '450 °C ↔ 20 °C, 100 kW', sub: 'TH07 풀이 ① → 59.5 kW', on: () => pre(450, 20, 'eta') },
        { label: '칠러 5 °C ↔ 35 °C', sub: 'TH07 → 9.27 · 실제 4 는 43 %', on: () => pre(35, 5, 'copR', 4) },
        { label: '−20 °C ↔ 30 °C', sub: 'TH07 풀이 ② → 5.06 · 6.06', on: () => pre(30, -20, 'copHP') },
      ]} />
      <fieldset className="conv-box">
        <legend>두 열원</legend>
        <Slider id="hl-ca-th" label="뜨거운 쪽 T_H" unit="°C" min={-50} max={1500} step={1} value={TH} onChange={setTH} />
        <Slider id="hl-ca-tl" label="찬 쪽 T_L" unit="°C" min={-100} max={200} step={1} value={TL} onChange={setTL} />
        <div className="conv-row2">
          <NumField id="hl-ca-thn" label="T_H 직접" unit="°C" value={t.d.TH} onChange={t.set('TH')} />
          <NumField id="hl-ca-tln" label="T_L 직접" unit="°C" value={t.d.TL} onChange={t.set('TL')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="카르노 효율" value={f(r.eta * 100, 1)} unit="%" sub={`냉동기 COP ${f(r.copR, 2)} · 열펌프 COP ${f(r.copHP, 2)}`} testId="hl-ca-eta" />
          {Number.isFinite(r.etaWrongC) && (
            <p className="warn small" role="note">°C 로 그냥 넣으면 1 − {f(TL, 0)}/{f(TH, 0)} = {f(r.etaWrongC * 100, 1)} % — 틀린 값이에요. 켈빈으로 바꿔 계산해요.</p>
          )}
          <fieldset className="conv-box">
            <legend>더 보기 — 일과 실제 기계</legend>
            <NumField id="hl-ca-qh" label="뜨거운 쪽에서 받는 열" unit="kW" value={o.d.QH} onChange={o.set('QH')} />
            <Seg label="실제 값의 종류" value={kind} options={[{ v: 'eta', label: '효율' }, { v: 'copR', label: '냉동 COP' }, { v: 'copHP', label: '열펌프 COP' }]} onChange={setKind} />
            <NumField id="hl-ca-act" label={kind === 'eta' ? '실제 효율(0–1, 예 0.35)' : '실제 COP'} unit="" value={o.d.act} onChange={o.set('act')} />
          </fieldset>
          <Steps steps={r.steps} formula="η = 1 − T_L/T_H   ·   COP_R = T_L/(T_H − T_L)   ·   COP_HP = T_H/(T_H − T_L)   (T 는 K)" />
        </>
      )}
    </Sec>
  );
}

/* ───────────── 냉동 COP (p–h) ───────────── */
type QUnit = 'kW' | 'RT' | 'USRT';
export function TabRefrig() {
  const o = useDraft({ h1: 401.5, h2: 423.7, h3: 256.4, QL: 10, eta: 1, Te: 5, Tc: 40, pL: 0.350, pH: 1.017 });
  const [qu, setQu] = useState<QUnit>('kW');
  const QLkW = qu === 'kW' ? o.n.QL : qu === 'RT' ? o.n.QL * RT_KW : o.n.QL * USRT_KW;
  const r = refrig({ h1: o.n.h1, h2: o.n.h2, h3: o.n.h3, QL: QLkW, etaS: o.n.eta, Te: o.n.Te, Tc: o.n.Tc });
  const base = { h1: 401.5, h2: 423.7, h3: 256.4, eta: 1, Te: 5, Tc: 40, pL: 0.350, pH: 1.017, QL: 10 };
  return (
    <Sec id="hl-rf" title="증기 압축 냉동 사이클 — 네 점의 엔탈피로 COP">
      <Presets items={[
        { label: 'R-134a 5/40 °C, 10 kW', sub: 'TH12 풀이 ① → COP 6.54', on: () => { setQu('kW'); o.load(base); } },
        { label: '응축 50 °C(고압 트립 전)', sub: 'TH12 현장 → 4.72', on: () => { setQu('kW'); o.load({ ...base, h2: 429.0, h3: 271.6, Tc: 50, pH: 1.318 }); } },
        { label: '과냉 5 K', sub: 'TH12 → 6.87', on: () => { setQu('kW'); o.load({ ...base, h3: 249.0 }); } },
        { label: '압축기 효율 0.7', sub: 'TH12 → 4.58 (카르노의 58 %)', on: () => { setQu('kW'); o.load({ ...base, eta: 0.7 }); } },
      ]} />
      <fieldset className="conv-box">
        <legend>엔탈피(냉매 물성표에서) [kJ/kg]</legend>
        <div className="hl-row3">
          <NumField id="hl-rf-h1" label="h₁ 증발기 출구" unit="" value={o.d.h1} onChange={o.set('h1')} />
          <NumField id="hl-rf-h2" label="h₂ 압축 출구(이상)" unit="" value={o.d.h2} onChange={o.set('h2')} />
          <NumField id="hl-rf-h3" label="h₃ = h₄ 응축 출구" unit="" value={o.d.h3} onChange={o.set('h3')} />
        </div>
        <Seg label="냉동 능력 단위" value={qu} options={[{ v: 'kW', label: 'kW' }, { v: 'RT', label: 'RT(3.86 kW)' }, { v: 'USRT', label: 'USRT' }]} onChange={setQu} />
        <div className="conv-row2">
          <NumField id="hl-rf-ql" label="냉동 능력 Q_L" unit={qu} value={o.d.QL} onChange={o.set('QL')} />
          <NumField id="hl-rf-eta" label="압축기 효율 η" unit="(1 = 이상)" value={o.d.eta} onChange={o.set('eta')} />
        </div>
        <div className="conv-row2">
          <NumField id="hl-rf-te" label="증발 온도" unit="°C" value={o.d.Te} onChange={o.set('Te')} />
          <NumField id="hl-rf-tc" label="응축 온도" unit="°C" value={o.d.Tc} onChange={o.set('Tc')} />
        </div>
        <div className="conv-row2">
          <NumField id="hl-rf-pl" label="증발 압력(그림용)" unit="MPa" value={o.d.pL} onChange={o.set('pL')} />
          <NumField id="hl-rf-ph" label="응축 압력(그림용)" unit="MPa" value={o.d.pH} onChange={o.set('pH')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="COP" value={f(r.cop, 2)} unit="" sub={`압축기 ${g(r.W, 3)} kW · 응축기 ${g(r.QH, 4)} kW${r.ofCarnot ? ` · 카르노의 ${f(r.ofCarnot * 100, 0)} %` : ''}`} testId="hl-rf-cop" />
          <PhFig h1={o.n.h1} h2={r.h2a} h3={o.n.h3} pL={o.n.pL} pH={o.n.pH} />
          <Out items={[
            { k: '냉동 효과 q_L', v: f(r.qL, 1), u: 'kJ/kg' }, { k: '압축 일 w', v: f(r.w, 1), u: 'kJ/kg' },
            { k: '냉매 유량', v: g(r.m, 3), u: 'kg/s' }, { k: 'Q_L', v: g(QLkW, 4), u: 'kW' },
          ]} />
          <Steps steps={r.steps} formula="COP = (h₁ − h₄) ÷ (h₂ − h₁),   h₄ = h₃,   Q_H = Q_L + W" />
        </>
      )}
    </Sec>
  );
}

/** p–h 그림: 가로 h(눈금), 세로 log p. 네 점과 화살표만 — 포화선은 그리지 않는다 */
function PhFig({ h1, h2, h3, pL, pH }: { h1: number; h2: number; h3: number; pL: number; pH: number }) {
  const W = 340, H = 200, L = 46, R = 12, T = 14, B = 32;
  const okP = pL > 0 && pH > pL;
  const pl = okP ? pL : 1, ph = okP ? pH : 3;
  const hmin = Math.min(h3, h1) - 30, hmax = Math.max(h2, h1) + 30;
  const X = (h: number) => L + ((h - hmin) / (hmax - hmin)) * (W - L - R);
  const lmin = Math.log10(pl) - 0.25, lmax = Math.log10(ph) + 0.25;
  const Y = (p: number) => T + (1 - (Math.log10(p) - lmin) / (lmax - lmin)) * (H - T - B);
  const pts: [string, number, number][] = [['1', X(h1), Y(pl)], ['2', X(h2), Y(ph)], ['3', X(h3), Y(ph)], ['4', X(h3), Y(pl)]];
  const ticks = [hmin + 30, (hmin + hmax) / 2, hmax - 30].map((v) => Math.round(v / 10) * 10);
  return (
    <figure className="hl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`p–h 선도: 1 증발기 출구 h ${f(h1, 1)}, 2 압축기 출구 ${f(h2, 1)}, 3 응축기 출구 ${f(h3, 1)}, 4 팽창 밸브 출구 같은 h`}>
        <defs><marker id="hl-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#2563eb" /></marker></defs>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="#5b6472" />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="#5b6472" />
        {ticks.map((t) => <text key={t} x={X(t)} y={H - B + 14} fontSize="10" textAnchor="middle" fill="#5b6472">{t}</text>)}
        <text x={(L + W - R) / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="#5b6472">엔탈피 h [kJ/kg]</text>
        <text x={L - 4} y={Y(pl) + 3} fontSize="10" textAnchor="end" fill="#5b6472">{okP ? f(pl, 3) : '저압'}</text>
        <text x={L - 4} y={Y(ph) + 3} fontSize="10" textAnchor="end" fill="#5b6472">{okP ? f(ph, 3) : '고압'}</text>
        <text x={12} y={T + 8} fontSize="10" fill="#5b6472">p{okP ? ' MPa' : ''}</text>
        {pts.map((p, i) => {
          const q = pts[(i + 1) % 4];
          return <line key={i} x1={p[1]} y1={p[2]} x2={q[1]} y2={q[2]} stroke="#2563eb" strokeWidth="2.5" markerEnd="url(#hl-ar)" />;
        })}
        {pts.map(([n, x, y]) => (
          <g key={n}><circle cx={x} cy={y} r="4" fill="#fff" stroke="#2563eb" strokeWidth="2" />
            <text x={x + (n === '1' || n === '2' ? 6 : -6)} y={y + (n === '2' || n === '3' ? -6 : 14)} fontSize="12" fontWeight="700" textAnchor={n === '1' || n === '2' ? 'start' : 'end'} fill="#1f2937">{n}</text></g>
        ))}
        <text x={(X(h3) + X(h1)) / 2} y={Y(pl) + 14} fontSize="10" textAnchor="middle" fill="#15803d">증발 q_L</text>
        <text x={(X(h3) + X(h2)) / 2} y={Y(ph) - 6} fontSize="10" textAnchor="middle" fill="#b91c1c">응축 q_H</text>
      </svg>
      <figcaption>네 점만 그렸어요(가로 눈금은 실제 h, 세로는 로그 눈금). 포화선(돔)은 냉매 물성표가 있어야 그려요.</figcaption>
    </figure>
  );
}

/* ───────────── 열 부하 ───────────── */
const WU: readonly { v: WaterUnit; label: string }[] = [{ v: 'L/min', label: 'L/min' }, { v: 'm3/h', label: 'm³/h' }, { v: 'kg/s', label: 'kg/s' }];
export function TabLoad() {
  const [u, setU] = useState<WaterUnit>('L/min');
  const a = useDraft({ flow: 40, dT: 6 });
  const ra = heatLoad(a.n.flow, u, a.n.dT);
  const c = useDraft({ QL: 16.72, cop: 4, dTc: 5 });
  const rc = chiller(c.n.QL, c.n.cop, c.n.dTc);
  const [u2, setU2] = useState<WaterUnit>('kg/s');
  const d = useDraft({ Q: 10, flow: 0.5, Ts: 18 });
  const rd = returnTemp(d.n.Q, d.n.flow, u2, d.n.Ts);
  return (
    <>
      <Sec id="hl-ld" title="열 부하 Q = ṁ c_p ΔT — 물이 실어 가는 열">
        <Presets items={[
          { label: '1 m³/h × 5 K', sub: 'TH13 어림 → 약 5.8 kW', on: () => { setU('m3/h'); a.load({ flow: 1, dT: 5 }); } },
          { label: '20 L/min × 5 K', sub: 'TH13 → 약 6.97 kW', on: () => { setU('L/min'); a.load({ flow: 20, dT: 5 }); } },
          { label: '세정수 40 L/min × 6 K', sub: 'TH13 풀이 ① → 16.72 kW', on: () => { setU('L/min'); a.load({ flow: 40, dT: 6 }); } },
          { label: 'PCW 30 L/min × 3 K', sub: 'TH13 → 6.27 kW', on: () => { setU('L/min'); a.load({ flow: 30, dT: 3 }); } },
        ]} />
        <fieldset className="conv-box">
          <legend>물 흐름</legend>
          <Seg label="유량 단위" value={u} options={WU} onChange={setU} />
          <div className="conv-row2">
            <NumField id="hl-ld-f" label="유량" unit={u === 'm3/h' ? 'm³/h' : u} value={a.d.flow} onChange={a.set('flow')} />
            <NumField id="hl-ld-dt" label="입·출구 온도 차 ΔT" unit="K" value={a.d.dT} onChange={a.set('dT')} />
          </div>
        </fieldset>
        {!ra.ok ? <Errors errors={ra.errors} /> : (
          <>
            <Hero label="열 부하" value={g(ra.Q, 4)} unit="kW" sub={`≈ ${f(ra.RT, 2)} RT`} testId="hl-ld-q" />
            <Steps steps={ra.steps} formula="Q = ṁ × c_p × ΔT   (물 c_p 4.18 kJ/kg·K)" />
          </>
        )}
      </Sec>
      <Sec id="hl-ch" title="칠러 — 빼는 열 + 압축기 일 = 응축기가 버리는 열">
        <Presets items={[{ label: '16.72 kW, COP 4, 응축 ΔT 5 K', sub: 'TH13 풀이 ① → 20.90 kW · 60 L/min', on: () => c.load({ QL: 16.72, cop: 4, dTc: 5 }) }]} />
        <fieldset className="conv-box">
          <legend>칠러</legend>
          <div className="hl-row3">
            <NumField id="hl-ch-ql" label="빼는 열 Q_L" unit="kW" value={c.d.QL} onChange={c.set('QL')} />
            <NumField id="hl-ch-cop" label="COP" unit="" value={c.d.cop} onChange={c.set('cop')} />
            <NumField id="hl-ch-dt" label="응축수 ΔT" unit="K" value={c.d.dTc} onChange={c.set('dTc')} />
          </div>
        </fieldset>
        {!rc.ok ? <Errors errors={rc.errors} /> : (
          <>
            <Out items={[{ k: '압축기 일 W', v: g(rc.W, 4), u: 'kW' }, { k: '응축기 Q_H', v: g(rc.QH, 4), u: 'kW' }, { k: '응축 냉각수', v: f(rc.lpm, 1), u: 'L/min' }]} />
            <Steps steps={rc.steps} formula="W = Q_L ÷ COP,   Q_H = Q_L + W" />
          </>
        )}
      </Sec>
      <Sec id="hl-rt" title="유량이 줄면 회수 온도가 오른다">
        <Presets items={[
          { label: '10 kW, 0.5 kg/s', sub: 'TH13 풀이 ② → 22.8 °C', on: () => { setU2('kg/s'); d.load({ Q: 10, flow: 0.5, Ts: 18 }); } },
          { label: '10 kW, 0.25 kg/s', sub: 'TH13 풀이 ② → 27.6 °C', on: () => { setU2('kg/s'); d.load({ Q: 10, flow: 0.25, Ts: 18 }); } },
        ]} />
        <fieldset className="conv-box">
          <legend>같은 열을 실어 가면</legend>
          <Seg label="유량 단위" value={u2} options={WU} onChange={setU2} />
          <div className="hl-row3">
            <NumField id="hl-rt-q" label="열 부하" unit="kW" value={d.d.Q} onChange={d.set('Q')} />
            <NumField id="hl-rt-f" label="유량" unit={u2 === 'm3/h' ? 'm³/h' : u2} value={d.d.flow} onChange={d.set('flow')} />
            <NumField id="hl-rt-ts" label="공급 온도" unit="°C" value={d.d.Ts} onChange={d.set('Ts')} />
          </div>
        </fieldset>
        {!rd.ok ? <Errors errors={rd.errors} /> : <><Out items={[{ k: 'ΔT', v: f(rd.dT, 2), u: 'K' }, { k: '회수 온도', v: f(rd.Tret, 1), u: '°C', id: 'hl-rt-out' }]} /><Steps steps={rd.steps} /></>}
      </Sec>
      <SeeAlso items={[
        { href: '#/tool/dilution', label: '희석·혼합 계산기', sub: '세정수 물수지·증발·농축 배수(TH11)' },
        { href: '#/tool/units', label: '단위 변환기', sub: 'kcal/h·RT·kW' },
      ]} />
    </>
  );
}
