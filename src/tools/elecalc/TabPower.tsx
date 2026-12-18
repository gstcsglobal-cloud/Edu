// 탭 3 — 전력 삼각형(P·Q·S·역률)과 역률 개선 콘덴서 (EL11) · 단상/3상 √3 (EL12)
import { useState } from 'react';
import { f, g, pfCorrection, powerTri, type Phase, type PqMode } from './elec';
import { Errors, Hero, NumField, Out, Presets, Seg, Steps, useDraft } from './ui';

const MODES: readonly { v: PqMode; label: string }[] = [
  { v: 'Ppf', label: 'P·역률' }, { v: 'VIP', label: '계기 V·I·P' }, { v: 'PS', label: 'P·S' }, { v: 'PQ', label: 'P·Q' },
];

export default function TabPower() {
  const [phase, setPhase] = useState<Phase>(1);
  const [mode, setMode] = useState<PqMode>('Ppf');
  const x = useDraft({ V: 220, P: 10, pf: 0.8, I: 12.5, S: 12.5, Q: 7.5, pf2: 0.95, hz: 60 });
  const r = powerTri({ phase, V: x.n.V, mode, P: x.n.P, pf: x.n.pf, I: x.n.I, S: x.n.S, Q: x.n.Q });
  const c = r.ok ? pfCorrection(phase, x.n.V, x.n.hz, r.P, Number(r.pf.toFixed(6)), x.n.pf2) : undefined;
  const load = (p: Phase, m: PqMode, v: Partial<Record<'V' | 'P' | 'pf' | 'I' | 'S' | 'Q' | 'pf2' | 'hz', number>>) => { setPhase(p); setMode(m); x.load(v); };

  return (
    <>
      <section className="ec-sec" aria-labelledby="ec-pq-h">
        <h2 id="ec-pq-h" className="ec-h">전력 삼각형 — P·Q·S 와 역률</h2>
        <Presets items={[
          { label: '10 kW·역률 0.8', sub: 'EL11 → 12.5 kVA·7.5 kvar', on: () => load(1, 'Ppf', { V: 220, P: 10, pf: 0.8, pf2: 0.95, hz: 60 }) },
          { label: '계기 220 V·12.5 A·2.2 kW', sub: 'EL11 풀이 ② → 0.8', on: () => load(1, 'VIP', { V: 220, I: 12.5, P: 2.2 }) },
          { label: '12.5 kVA 를 3상 380 V', sub: 'EL12 → 19.0 A', on: () => load(3, 'Ppf', { V: 380, P: 10, pf: 0.8 }) },
          { label: '3상 15 kW·역률 0.85', sub: 'EL12 풀이 ② → 26.8 A', on: () => load(3, 'Ppf', { V: 380, P: 15, pf: 0.85 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>전원과 부하</legend>
          <Seg label="상" value={phase} onChange={(p) => { setPhase(p); x.load({ V: p === 3 ? 380 : 220 }); }}
            options={[{ v: 1, label: '단상' }, { v: 3, label: '3상 (√3)' }]} />
          <NumField id="ec-pq-v" label={phase === 3 ? '선간 전압 V_L' : '전압 V'} unit="V" value={x.d.V} onChange={x.set('V')} />
          <Seg label="무엇을 아나요" value={mode} onChange={setMode} options={MODES} cols={2} />
          <div className="conv-row2">
            {mode === 'VIP' && <NumField id="ec-pq-i" label={phase === 3 ? '선전류 I' : '전류 I'} unit="A" value={x.d.I} onChange={x.set('I')} />}
            <NumField id="ec-pq-p" label="유효 전력 P" unit="kW" value={x.d.P} onChange={x.set('P')} />
            {mode === 'Ppf' && <NumField id="ec-pq-pf" label="역률 cos θ" unit="" value={x.d.pf} onChange={x.set('pf')} />}
            {mode === 'PS' && <NumField id="ec-pq-s" label="피상 전력 S" unit="kVA" value={x.d.S} onChange={x.set('S')} />}
            {mode === 'PQ' && <NumField id="ec-pq-q" label="무효 전력 Q" unit="kvar" value={x.d.Q} onChange={x.set('Q')} />}
          </div>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="역률 cos θ" value={f(r.pf, 4)} unit="" testId="ec-pq-pf"
              sub={`θ ≈ ${f(r.theta, 1)}° (지상) · ${phase === 3 ? '선전류' : '전류'} ${g(r.I, 4)} A`} />
            <Out items={[
              { k: '유효 P', v: g(r.P, 4), u: 'kW', id: 'ec-pq-P' },
              { k: '무효 Q', v: g(r.Q, 4), u: 'kvar', id: 'ec-pq-Q' },
              { k: '피상 S', v: g(r.S, 4), u: 'kVA', id: 'ec-pq-S' },
              { k: phase === 3 ? '선전류 I' : '전류 I', v: g(r.I, 4), u: 'A', id: 'ec-pq-I' },
            ]} />
            <Triangle P={r.P} Q={r.Q} S={r.S} />
            <Steps steps={r.steps} formula={phase === 3 ? 'S = √3 × V_L × I_L   ·   P = S × cos θ   ·   S² = P² + Q²' : 'S = V × I   ·   P = S × cos θ   ·   S² = P² + Q²'} />
          </>
        )}
      </section>

      <section className="ec-sec" aria-labelledby="ec-pfc-h">
        <h2 id="ec-pfc-h" className="ec-h">역률 개선 — 콘덴서 몇 kvar?</h2>
        <p className="muted small conv-hint">위 부하(P = {r.ok ? g(r.P, 4) : '—'} kW, 역률 {r.ok ? f(r.pf, 4) : '—'})에 진상 콘덴서를 병렬로 달아 목표 역률까지.</p>
        <fieldset className="conv-box">
          <legend>목표</legend>
          <div className="conv-row2">
            <NumField id="ec-pfc-2" label="목표 역률" unit="" value={x.d.pf2} onChange={x.set('pf2')} />
            <NumField id="ec-pfc-hz" label="주파수" unit="Hz" value={x.d.hz} onChange={x.set('hz')} />
          </div>
        </fieldset>
        {c && (!c.ok ? <Errors errors={c.errors} /> : (
          <>
            <Hero label="필요한 콘덴서 Q_C" value={f(c.Qc, 2)} unit="kvar" testId="ec-pfc-qc"
              sub={`전류 ${f(c.cut * 100, 1)} % 감소 · 전선 손실 ${f(c.lossRatio, 3)}배`} tone="ok" />
            <Out items={[
              { k: '피상 전력', v: `${f(c.S1, 2)} → ${f(c.S2, 2)}`, u: 'kVA' },
              { k: '전류', v: `${f(c.I1, 1)} → ${f(c.I2, 1)}`, u: 'A' },
              ...(c.C1 !== undefined ? [{ k: '커패시터', v: f(c.C1 * 1e6, 1), u: 'µF', id: 'ec-pfc-uf' }] : [
                { k: '한 상 (Y 결선)', v: f(c.CY! * 1e6, 1), u: 'µF' },
                { k: '한 상 (Δ 결선)', v: f(c.CD! * 1e6, 1), u: 'µF' },
              ]),
              { k: '역률 1.0 까지', v: f(c.Qto1, 2), u: 'kvar' },
            ]} />
            <Steps steps={c.steps} formula="Q_C = P × (tan θ₁ − tan θ₂)   ·   C = Q_C ÷ (2πfV²)" />
            <p className="muted small conv-hint">과보상(가벼운 부하에서 진상으로 넘어감)·고조파 공진·끊은 뒤 남는 전압에 주의해요(EL11).</p>
          </>
        ))}
      </section>
    </>
  );
}

/** 전력 삼각형 그림 — 밑변 P, 높이 Q, 빗변 S (글자로 값을 함께 적는다) */
function Triangle({ P, Q, S }: { P: number; Q: number; S: number }) {
  const W = 340, H = 150, pad = 30;
  const sc = Math.min((W - 2 * pad - 70) / P, (H - 2 * pad) / Math.max(Q, 1e-9));
  const px = P * sc, qy = Math.max(Q * sc, 1);
  const x0 = pad, y0 = H - pad;
  return (
    <figure className="ec-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`전력 삼각형: 밑변 P ${g(P, 4)} kW, 높이 Q ${g(Q, 4)} kvar, 빗변 S ${g(S, 4)} kVA`}>
        <polygon points={`${x0},${y0} ${x0 + px},${y0} ${x0 + px},${y0 - qy}`} fill="#eef2ff" stroke="#3730a3" strokeWidth="2" />
        <rect x={x0 + px - 10} y={y0 - 10} width="10" height="10" fill="none" stroke="#3730a3" />
        <text x={x0 + px / 2} y={y0 + 18} textAnchor="middle" fontSize="12" fill="#1f2937">P {g(P, 4)} kW</text>
        <text x={x0 + px + 6} y={y0 - qy / 2} fontSize="12" fill="#1f2937">Q {g(Q, 4)}</text>
        <text x={x0 + px + 6} y={y0 - qy / 2 + 14} fontSize="11" fill="#5b6472">kvar</text>
        <text x={x0 + px / 2 - 8} y={y0 - qy / 2 - 8} textAnchor="end" fontSize="12" fill="#1f2937">S {g(S, 4)} kVA</text>
        <text x={x0 + 26} y={y0 - 5} fontSize="11" fill="#5b6472">θ</text>
      </svg>
    </figure>
  );
}
