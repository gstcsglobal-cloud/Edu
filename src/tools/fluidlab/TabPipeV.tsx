// 탭 — 관 지름–유속(FL04): Q = A v. 기체는 실제/표준(Nm³·SLM) 전환을 같이 한다.
import { useState } from 'react';
import { fx, FLOW_UNITS, g, pipeVelocity, type FlowUnit } from './fluid';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Select, Steps, useDraft } from './ui';

export default function TabPipeV() {
  const [unit, setUnit] = useState<FlowUnit>('Lmin');
  const [gas, setGas] = useState(false);
  const [mode, setMode] = useState<'v' | 'd'>('v');
  const s = useDraft({ q: 200, d: 50, v: 10, t: 20, pg: 0 });
  const r = pipeVelocity({ q: s.n.q, unit, gas, tC: s.n.t, pG: s.n.pg, mode, dMm: s.n.d, vTarget: s.n.v });
  const units = FLOW_UNITS.filter((u) => gas || !u.std).map((u) => ({ v: u.id, label: u.std ? `${u.label} (표준)` : `${u.label} (실제)` }));
  const set = (o: { u: FlowUnit; gas: boolean; mode: 'v' | 'd'; q: number; d?: number; v?: number; t?: number; pg?: number }) => {
    setUnit(o.u); setGas(o.gas); setMode(o.mode);
    s.load({ q: o.q, ...(o.d !== undefined ? { d: o.d } : {}), ...(o.v !== undefined ? { v: o.v } : {}), ...(o.t !== undefined ? { t: o.t } : {}), ...(o.pg !== undefined ? { pg: o.pg } : {}) });
  };
  const pickGas = (on: boolean) => {
    setGas(on);
    if (!on && FLOW_UNITS.find((u) => u.id === unit)!.std) setUnit('m3h');
  };

  return (
    <Sec id="fl-pv-h" title="관 지름–유속 — 들어온 만큼 나간다">
      <Presets items={[
        { label: '50 mm, 200 L/min', sub: 'FL04 q3 → 1.70 m/s', on: () => set({ u: 'Lmin', gas: false, mode: 'v', q: 200, d: 50 }) },
        { label: '100 Nm³/h, 800 °C', sub: 'FL04 풀이 ① → 6.18 m/s', on: () => set({ u: 'Nm3h', gas: true, mode: 'v', q: 100, d: 150, t: 800, pg: 0 }) },
        { label: '4.5 m³/min 를 10 m/s 로', sub: 'FL04 풀이 ② → 97.7 mm', on: () => set({ u: 'm3min', gas: false, mode: 'd', q: 4.5, v: 10 }) },
        { label: 'N2 100 SLM, 1/4" 튜브', sub: 'FL07 풀이 ② → 약 18 m/s', on: () => set({ u: 'SLM', gas: true, mode: 'v', q: 100, d: 4.572, t: 20, pg: 500 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>유량</legend>
        <label className="conv-toggle">
          <input type="checkbox" checked={gas} onChange={(e) => pickGas(e.target.checked)} />
          <span>기체 — 온도·압력으로 실제/표준 바꾸기</span>
        </label>
        <div className="conv-row2">
          <NumField id="fl-pv-q" label="유량" unit="" value={s.d.q} onChange={s.set('q')} />
          <Select id="fl-pv-u" label="단위" value={unit} onChange={setUnit} options={units} />
        </div>
        {gas && (
          <div className="conv-row2">
            <NumField id="fl-pv-t" label="관 속 온도" unit="°C" value={s.d.t} onChange={s.set('t')} />
            <NumField id="fl-pv-pg" label="관 속 압력(게이지)" unit="kPa" value={s.d.pg} onChange={s.set('pg')} />
          </div>
        )}
      </fieldset>
      <fieldset className="conv-box">
        <legend>무엇을 구하나요</legend>
        <Seg label="구할 값" value={mode} onChange={setMode} options={[{ v: 'v', label: '지름 → 유속' }, { v: 'd', label: '유속 → 필요한 지름' }]} />
        {mode === 'v'
          ? <NumField id="fl-pv-d" label="관 안지름" unit="mm" value={s.d.d} onChange={s.set('d')} />
          : <NumField id="fl-pv-v" label="목표 유속" unit="m/s" value={s.d.v} onChange={s.set('v')} />}
        <p className="muted small conv-hint">안지름이에요 — 1/4" 튜브(두께 0.035")의 안지름은 4.572 mm, 공칭 지름과 달라요(FL07·FL21).</p>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          {mode === 'v'
            ? <Hero label="평균 유속" value={fx(r.v, 2)} unit="m/s" testId="fl-pv-v" sub={`안지름 ${fx(r.d * 1000, 2)} mm · 넓이 ${g(r.A, 4)} m²`} />
            : <Hero label="필요한 안지름" value={fx(r.d * 1000, 1)} unit="mm" testId="fl-pv-dd" sub={`유속 ${fx(r.v, 2)} m/s 기준 — 이보다 큰 규격을 골라요`} />}
          <Out items={[
            { k: '실제 유량', v: g(r.qAct * 3600, 4), u: 'm³/h', id: 'fl-pv-qa' },
            { k: '실제 유량', v: g(r.qAct * 60000, 4), u: 'L/min' },
            ...(r.qStd !== undefined ? [{ k: '표준 유량', v: g(r.qStd * 3600, 4), u: 'Nm³/h' }, { k: '실제 ÷ 표준', v: fx(r.ratio!, 3), u: '배' }] : []),
          ]} />
          <Steps steps={r.steps} formula="Q = A × v · A = πD²/4 · 실제 = 표준 × (T/273.15) × (101.325/P절대)" />
          {gas && r.ratio !== undefined && r.ratio > 2 && <p className="muted small conv-hint">뜨거운 배기는 같은 Nm³ 라도 실제 부피가 {fx(r.ratio, 1)}배 — 덕트 속도·손실(∝ v²)을 표준 유량으로 계산하면 크게 틀려요(FL04).</p>}
        </>
      )}
    </Sec>
  );
}
