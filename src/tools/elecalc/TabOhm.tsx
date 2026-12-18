// 탭 1 — 옴의 법칙·전력(EL02·EL04) + 전선 저항(EL02)
import { useState } from 'react';
import {
  energy, f, g, MATERIALS, ohm, OHM_NAME, OHM_UNIT, tempFromR, voltageScale, wire,
  type OhmKey, type OhmPair,
} from './elec';
import { Errors, Hero, NumField, Out, Presets, Seg, Steps, useDraft } from './ui';

const PAIR_OPTS: readonly { v: OhmPair; label: string }[] = [
  { v: 'VI', label: 'V·I' }, { v: 'VR', label: 'V·R' }, { v: 'VP', label: 'V·P' },
  { v: 'IR', label: 'I·R' }, { v: 'IP', label: 'I·P' }, { v: 'RP', label: 'R·P' },
];

export default function TabOhm() {
  const [pair, setPair] = useState<OhmPair>('VI');
  const o = useDraft({ V: 220, I: 13.6, R: 16, P: 3000, h: 8 });
  const [a, b] = pair.split('') as [OhmKey, OhmKey];
  const r = ohm(pair, o.n[a], o.n[b]);
  const others = (['V', 'I', 'R', 'P'] as OhmKey[]).filter((k) => k !== a && k !== b);
  const e = r.ok && Number.isFinite(o.n.h) && o.n.h > 0 ? energy(r.P, o.n.h) : undefined;

  const pick = (p: OhmPair, vals: Partial<Record<OhmKey, number>>) => { setPair(p); o.load(vals); };

  return (
    <>
      <section className="ec-sec" aria-labelledby="ec-ohm-h">
        <h2 id="ec-ohm-h" className="ec-h">옴의 법칙·전력 — 둘을 알면 나머지 둘</h2>
        <Presets items={[
          { label: '24 V 코일 48 Ω', sub: 'EL02 → 0.5 A', on: () => pick('VR', { V: 24, R: 48 }) },
          { label: '히터 220 V·13.6 A', sub: 'EL02 → 약 16 Ω', on: () => pick('VI', { V: 220, I: 13.6 }) },
          { label: '16 Ω 를 220 V 에', sub: 'EL04 → 약 3 kW', on: () => pick('VR', { V: 220, R: 16 }) },
          { label: '밸브 24 V·0.5 A', sub: 'EL04 → 12 W', on: () => pick('VI', { V: 24, I: 0.5 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>무엇을 아나요</legend>
          <Seg label="아는 두 값" value={pair} options={PAIR_OPTS} onChange={setPair} cols={3} />
          <div className="conv-row2">
            <NumField id="ec-o-a" label={OHM_NAME[a]} unit={OHM_UNIT[a]} value={o.d[a]} onChange={o.set(a)} />
            <NumField id="ec-o-b" label={OHM_NAME[b]} unit={OHM_UNIT[b]} value={o.d[b]} onChange={o.set(b)} />
          </div>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Out items={others.map((k) => ({ k: OHM_NAME[k], v: g(r[k], 4), u: OHM_UNIT[k], id: `ec-ohm-${k}` }))} />
            <Steps steps={r.steps} formula={r.formula} />
            <fieldset className="conv-box">
              <legend>전력량 — 얼마 동안 썼나</legend>
              <NumField id="ec-o-h" label="사용 시간" unit="h" value={o.d.h} onChange={o.set('h')} />
              {e && <Out items={[{ k: '전력량', v: g(e.kWh, 4), u: 'kWh' }, { k: '열량', v: g(e.MJ, 4), u: 'MJ' }]} />}
              <p className="muted small conv-hint">1 kWh = 1,000 W × 3,600 s = 3.6 MJ (EL04)</p>
            </fieldset>
          </>
        )}
      </section>
      <VoltScale />
      <Wire />
    </>
  );
}

function VoltScale() {
  const s = useDraft({ P: 3000, Vr: 220, V2: 198 });
  const r = voltageScale(s.n.P, s.n.Vr, s.n.V2);
  return (
    <section className="ec-sec" aria-labelledby="ec-vs-h">
      <h2 id="ec-vs-h" className="ec-h">저항 히터의 전압이 바뀌면 (P ∝ V²)</h2>
      <Presets items={[
        { label: '220 V → 198 V', sub: 'EL04 풀이 ① → 2.43 kW', on: () => s.load({ P: 3000, Vr: 220, V2: 198 }) },
        { label: '220 V 히터를 380 V 에', sub: 'EL04 현장 → 약 3배', on: () => s.load({ P: 3000, Vr: 220, V2: 380 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>명판과 실제 전압</legend>
        <div className="conv-row2">
          <NumField id="ec-vs-p" label="정격 전력" unit="W" value={s.d.P} onChange={s.set('P')} />
          <NumField id="ec-vs-vr" label="정격 전압" unit="V" value={s.d.Vr} onChange={s.set('Vr')} />
        </div>
        <NumField id="ec-vs-v2" label="실제로 걸린 전압" unit="V" value={s.d.V2} onChange={s.set('V2')} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="실제 출력" value={g(r.P2, 4)} unit="W" sub={`정격의 ${f(r.ratio, 3)}배 · 전류 ${g(r.I2, 3)} A`}
            tone={r.ratio > 1.1 ? 'bad' : undefined} testId="ec-vs-p2" />
          {r.ratio > 1.1 && <p className="warn small" role="status">정격보다 훨씬 큰 출력이에요 — 히터선이 정격 온도를 넘어 소손될 수 있어요. 명판 정격 전압을 도면과 대조해요(EL04).</p>}
          <Steps steps={r.steps} formula="P = V² ÷ R — 저항이 그대로면 출력은 전압의 제곱" />
        </>
      )}
    </section>
  );
}

function Wire() {
  const [mat, setMat] = useState('cu');
  const [round, setRound] = useState(true);
  const m = MATERIALS.find((x) => x.id === mat)!;
  const w = useDraft({ rho: m.rho20 * 1e8, alpha: m.alpha, L: 50, A: 2.5, T: 20, I: 13.6, V: 220, h: 8 });
  const pickMat = (id: string) => {
    setMat(id);
    const n = MATERIALS.find((x) => x.id === id)!;
    if (id !== 'custom') w.load({ rho: n.rho20 * 1e8, alpha: n.alpha });
  };
  const rho20 = mat === 'custom' ? w.n.rho * 1e-8 : m.rho20;
  const alpha = mat === 'custom' ? w.n.alpha : m.alpha;
  const r = wire({ rho20, alpha, lengthM: w.n.L, roundTrip: round, areaMm2: w.n.A, tempC: w.n.T, I: w.n.I, V: w.n.V, hours: w.n.h });
  const t = useDraft({ R0: 2, T0: 20, R1: 2.4 });
  const tr = tempFromR(t.n.R0, t.n.T0, t.n.R1, alpha);

  return (
    <section className="ec-sec" aria-labelledby="ec-w-h">
      <h2 id="ec-w-h" className="ec-h">전선 저항 — 길이·굵기·재료·온도</h2>
      <Presets items={[
        { label: '50 m 떨어진 히터', sub: 'EL02 풀이 ① → 0.69 Ω', on: () => { pickMat('cu'); setRound(true); w.load({ L: 50, A: 2.5, T: 20, I: 13.6, V: 220, h: 8 }); } },
      ]} />
      <fieldset className="conv-box">
        <legend>전선</legend>
        <label className="conv-field" htmlFor="ec-w-mat">
          <span className="calc-label">재료</span>
          <select id="ec-w-mat" className="conv-select" value={mat} onChange={(e) => pickMat(e.target.value)}>
            {MATERIALS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </label>
        {mat === 'custom' ? (
          <div className="conv-row2">
            <NumField id="ec-w-rho" label="ρ (20 °C)" unit="×10⁻⁸ Ω·m" value={w.d.rho} onChange={w.set('rho')} />
            <NumField id="ec-w-al" label="α (20 °C)" unit="/K" value={w.d.alpha} onChange={w.set('alpha')} />
          </div>
        ) : <p className="muted small conv-hint">{m.note}</p>}
        <div className="conv-row2">
          <NumField id="ec-w-l" label="길이 (편도)" unit="m" value={w.d.L} onChange={w.set('L')} />
          <NumField id="ec-w-a" label="단면적" unit="mm²" value={w.d.A} onChange={w.set('A')} />
        </div>
        <label className="conv-toggle">
          <input type="checkbox" checked={round} onChange={(e) => setRound(e.target.checked)} />
          <span>왕복으로 세기 (가는 선 + 오는 선, × 2)</span>
        </label>
        <NumField id="ec-w-t" label="전선 온도" unit="°C" value={w.d.T} onChange={w.set('T')} />
        <div className="conv-row2">
          <NumField id="ec-w-i" label="흐르는 전류 (선택)" unit="A" value={w.d.I} onChange={w.set('I')} />
          <NumField id="ec-w-v" label="공칭 전압 (선택)" unit="V" value={w.d.V} onChange={w.set('V')} />
        </div>
        <NumField id="ec-w-h" label="사용 시간 (선택)" unit="h" value={w.d.h} onChange={w.set('h')} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label={round ? '전선 저항 (왕복)' : '전선 저항'} value={g(r.R, 4)} unit="Ω" testId="ec-w-r"
            sub={r.drop !== undefined ? `전압 강하 ${g(r.drop, 3)} V${r.dropPct !== undefined ? ` (${f(r.dropPct, 2)} %)` : ''}` : undefined} />
          {r.loss !== undefined && (
            <Out items={[
              { k: '전선 손실 I²R', v: g(r.loss, 4), u: 'W' },
              ...(r.kWh !== undefined ? [{ k: '그 시간의 손실', v: g(r.kWh, 3), u: 'kWh' }] : []),
            ]} />
          )}
          <Steps steps={r.steps} formula="R = ρ × L ÷ A   ·   ρ(T) = ρ₂₀ × (1 + α × (T − 20))" />
          {r.dropPct !== undefined && <p className="muted small conv-hint">강하율 한도(KEC 232.3.9)는 «전압 강하» 탭에서 봐요(EL28).</p>}
        </>
      )}
      <fieldset className="conv-box">
        <legend>거꾸로 — 저항으로 권선 온도 재기 (EL02 풀이 ②)</legend>
        <div className="conv-row2">
          <NumField id="ec-t-r0" label="처음 저항 R₀" unit="Ω" value={t.d.R0} onChange={t.set('R0')} />
          <NumField id="ec-t-t0" label="그때 온도 T₀" unit="°C" value={t.d.T0} onChange={t.set('T0')} />
        </div>
        <NumField id="ec-t-r1" label="운전 직후 저항 R" unit="Ω" value={t.d.R1} onChange={t.set('R1')} />
        <p className="muted small conv-hint">α = {alpha} /K (위에서 고른 재료). 저항은 반드시 전원을 끊고 잠근(LOTO) 뒤에 재요.</p>
        {!tr.ok ? <Errors errors={tr.errors} /> : (
          <>
            <Out items={[{ k: '평균 온도', v: f(tr.T, 1), u: '°C', id: 'ec-t-T' }, { k: '온도 상승', v: f(tr.dT, 1), u: 'K' }]} />
            <Steps steps={tr.steps} formula="T = T₀ + (R ÷ R₀ − 1) ÷ α" />
          </>
        )}
      </fieldset>
    </section>
  );
}
