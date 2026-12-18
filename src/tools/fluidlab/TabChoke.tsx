// 탭 — 초크 오리피스(FL12): 가스·압력·온도·구멍 → 초크 판정·질량 유량·SLM, 그리고 조건이 바뀔 때 유량 비례.
import { useState } from 'react';
import { chokeOrifice, chokeScale, fx, g, GASES } from './fluid';
import { Errors, Hero, NumField, Out, Presets, Sec, Select, Steps, useDraft } from './ui';

export default function TabChoke() {
  const [gas, setGas] = useState('n2');
  const s = useDraft({ p0: 500, pb: 0, t: 20, d: 1, cd: 0.6, k: 1.4, M: 28.014 });
  const gd = GASES.find((x) => x.id === gas);
  const k = gd ? gd.k : s.n.k, M = gd ? gd.M : s.n.M / 1000;
  const r = chokeOrifice({ k, M, p0G: s.n.p0, pbG: s.n.pb, tC: s.n.t, dMm: s.n.d, cd: s.n.cd });
  return (
    <>
      <Sec id="fl-ch-h" title="초크 오리피스 — 작은 구멍의 가스 유량">
        <Presets items={[
          { label: 'N2 0.5 MPa, 1 mm 구멍', sub: 'FL12 풀이 ① → 31.6 SLM', on: () => { setGas('n2'); s.load({ p0: 500, pb: 0, t: 20, d: 1, cd: 0.6 }); } },
          { label: '0.25 MPa 로 감압', sub: 'FL12 현장 → 58 % 로', on: () => { setGas('n2'); s.load({ p0: 250, pb: 0, t: 20, d: 1, cd: 0.6 }); } },
          { label: '하류가 높으면', sub: '0.1 → 0.05 MPa: 초크 아님', on: () => { setGas('air'); s.load({ p0: 100, pb: 50, t: 20, d: 1, cd: 0.6 }); } },
        ]} />
        <fieldset className="conv-box">
          <legend>가스와 구멍</legend>
          <Select id="fl-ch-gas" label="가스" value={gas} onChange={setGas}
            options={[...GASES.map((x) => ({ v: x.id, label: `${x.label} (k ${fx(x.k, 3)})` })), { v: 'custom', label: '직접 넣기' }]} />
          {!gd && (
            <div className="conv-row2">
              <NumField id="fl-ch-k" label="비열비 k" unit="" value={s.d.k} onChange={s.set('k')} />
              <NumField id="fl-ch-m" label="몰질량" unit="g/mol" value={s.d.M} onChange={s.set('M')} />
            </div>
          )}
          <div className="conv-row2">
            <NumField id="fl-ch-p0" label="윗쪽 압력(게이지)" unit="kPa" value={s.d.p0} onChange={s.set('p0')} />
            <NumField id="fl-ch-pb" label="아랫쪽 압력(게이지)" unit="kPa" value={s.d.pb} onChange={s.set('pb')} />
          </div>
          <div className="conv-row2">
            <NumField id="fl-ch-t" label="가스 온도" unit="°C" value={s.d.t} onChange={s.set('t')} />
            <NumField id="fl-ch-d" label="구멍 지름" unit="mm" value={s.d.d} onChange={s.set('d')} />
          </div>
          <NumField id="fl-ch-cd" label="유량 계수 C_d (날카로운 구멍 약 0.6)" unit="" value={s.d.cd} onChange={s.set('cd')} />
          <p className="muted small conv-hint">0.5 MPa = 500 kPa. 대기로 새면 아랫쪽은 0(게이지).</p>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label={r.choked ? '초크 — 유량은 윗쪽 압력에만 비례' : '초크 아님 — 아랫쪽 압력도 영향'} value={fx(r.slm, 1)} unit="SLM"
              testId="fl-ch-slm" tone={r.choked ? 'bad' : undefined} sub={`${g(r.mdot, 3)} kg/s · ${fx(r.gph, 0)} g/h`} />
            <RatioBar ratio={r.ratio} rc={r.rc} />
            <Out items={[
              { k: '압력비 P_b/P₀', v: fx(r.ratio, 3), id: 'fl-ch-r' },
              { k: '임계비', v: fx(r.rc, 4) },
              { k: '그 온도의 음속', v: fx(r.c, 0), u: 'm/s' },
              { k: '목 온도(초크 시)', v: fx(r.tThroat, 1), u: '°C' },
            ]} />
            <Steps steps={r.steps} formula="초크: ṁ = C_d A P₀ √k (2/(k+1))^((k+1)/(2(k−1))) ÷ √(RT) · 임계비 (2/(k+1))^(k/(k−1))" />
          </>
        )}
      </Sec>
      <Scale />
    </>
  );
}

function RatioBar({ ratio, rc }: { ratio: number; rc: number }) {
  const W = 340, x = (v: number) => 10 + Math.min(1, Math.max(0, v)) * (W - 20);
  return (
    <figure className="fl-fig">
      <svg viewBox={`0 0 ${W} 58`} role="img" aria-label={`압력비 ${fx(ratio, 3)}, 임계비 ${fx(rc, 3)} — ${ratio <= rc ? '초크' : '초크 아님'}`}>
        <rect x={x(0)} y="14" width={x(rc) - x(0)} height="16" fill="#fee2e2" />
        <rect x={x(rc)} y="14" width={x(1) - x(rc)} height="16" fill="#dbeafe" />
        <text x={(x(0) + x(rc)) / 2} y="26" textAnchor="middle" fontSize="11" fill="#1f2937">초크 (음속에 막힘)</text>
        <text x={(x(rc) + x(1)) / 2} y="26" textAnchor="middle" fontSize="11" fill="#1f2937">아음속</text>
        <line x1={x(ratio)} x2={x(ratio)} y1="8" y2="36" stroke="#1f2937" strokeWidth="3" />
        <text x={Math.min(W - 30, Math.max(30, x(ratio)))} y="50" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1f2937">지금 {fx(ratio, 3)}</text>
        <text x={x(rc)} y="9" textAnchor="middle" fontSize="9.5" fill="#5b6472">{fx(rc, 3)}</text>
        <text x={x(0)} y="50" fontSize="9.5" fill="#5b6472">0</text><text x={x(1)} y="50" textAnchor="end" fontSize="9.5" fill="#5b6472">1</text>
      </svg>
    </figure>
  );
}

function Scale() {
  const s = useDraft({ q1: 20, p1: 200, t1: 20, p2: 250, t2: 40 });
  const r = chokeScale(s.n.q1, s.n.p1, s.n.t1, s.n.p2, s.n.t2);
  return (
    <Sec id="fl-cs-h" title="초크인 채로 조건이 바뀌면">
      <Presets items={[
        { label: '0.20 → 0.25 MPa(g)', sub: 'FL12 풀이 ② → 23.3 SLM', on: () => s.load({ q1: 20, p1: 200, t1: 20, p2: 250, t2: 20 }) },
        { label: '+ 온도 20 → 40 °C', sub: 'FL12 풀이 ② → 22.6 SLM', on: () => s.load({ q1: 20, p1: 200, t1: 20, p2: 250, t2: 40 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>처음 → 나중</legend>
        <NumField id="fl-cs-q1" label="처음 유량" unit="SLM" value={s.d.q1} onChange={s.set('q1')} />
        <div className="conv-row2">
          <NumField id="fl-cs-p1" label="처음 압력(게이지)" unit="kPa" value={s.d.p1} onChange={s.set('p1')} />
          <NumField id="fl-cs-t1" label="처음 온도" unit="°C" value={s.d.t1} onChange={s.set('t1')} />
        </div>
        <div className="conv-row2">
          <NumField id="fl-cs-p2" label="나중 압력(게이지)" unit="kPa" value={s.d.p2} onChange={s.set('p2')} />
          <NumField id="fl-cs-t2" label="나중 온도" unit="°C" value={s.d.t2} onChange={s.set('t2')} />
        </div>
        <p className="muted small conv-hint">게이지 비율(250/200 = 1.25)로 계산하면 틀려요 — 절대 압력 비율이에요.</p>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Out items={[{ k: '나중 유량', v: fx(r.q2, 2), u: 'SLM', id: 'fl-cs-q2' }, { k: '처음의', v: fx(r.q2 / s.n.q1, 3), u: '배' }]} />
          <Steps steps={r.steps} formula="Q₂ = Q₁ × (P₂/P₁)절대 × √(T₁/T₂)" />
        </>
      )}
    </Sec>
  );
}
