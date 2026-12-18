// 탭 — 노즐 차압–유량(FL20): Q ∝ √ΔP 비례 · 현장 K(= Q/√ΔP)로 막힘 판정 · 구멍 식 Q = C_d A √(2ΔP/ρ).
import { useState } from 'react';
import { fx, nozzleDiag, nozzleFlow, nozzleScale } from './fluid';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, useDraft } from './ui';

export default function TabNozzle() {
  return (
    <>
      <Scale />
      <Diag />
      <Orifice />
    </>
  );
}

function Scale() {
  const [know, setKnow] = useState<'dp' | 'q'>('dp');
  const s = useDraft({ q1: 10, dp1: 0.2, dp2: 0.3, q2: 12.5 });
  const r = nozzleScale(s.n.q1, s.n.dp1, know, know === 'dp' ? s.n.dp2 : s.n.q2);
  return (
    <Sec id="fl-nz-h" title="차압을 바꾸면 유량은 — 제곱근">
      <Presets items={[
        { label: '0.2 → 0.3 MPa', sub: 'FL20 → 12.2 L/min', on: () => { setKnow('dp'); s.load({ q1: 10, dp1: 0.2, dp2: 0.3 }); } },
        { label: '12.5 L/min 로 늘리려면', sub: 'FL20 풀이 ① → 0.3125 MPa', on: () => { setKnow('q'); s.load({ q1: 10, dp1: 0.2, q2: 12.5 }); } },
        { label: '압력 2배', sub: '유량은 √2 = 1.41배뿐', on: () => { setKnow('dp'); s.load({ q1: 10, dp1: 0.2, dp2: 0.4 }); } },
      ]} />
      <fieldset className="conv-box">
        <legend>지금 노즐 (유량표·실측)</legend>
        <div className="conv-row2">
          <NumField id="fl-nz-q1" label="유량 Q₁" unit="L/min" value={s.d.q1} onChange={s.set('q1')} />
          <NumField id="fl-nz-dp1" label="차압 ΔP₁" unit="MPa" value={s.d.dp1} onChange={s.set('dp1')} />
        </div>
        <Seg label="무엇을 아나요" value={know} onChange={setKnow} options={[{ v: 'dp', label: '새 차압 → 유량' }, { v: 'q', label: '원하는 유량 → 차압' }]} />
        {know === 'dp'
          ? <NumField id="fl-nz-dp2" label="새 차압 ΔP₂" unit="MPa" value={s.d.dp2} onChange={s.set('dp2')} />
          : <NumField id="fl-nz-q2" label="원하는 유량 Q₂" unit="L/min" value={s.d.q2} onChange={s.set('q2')} />}
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          {know === 'dp'
            ? <Hero label="새 유량 Q₂" value={fx(r.q2, 2)} unit="L/min" testId="fl-nz-q2" sub={`${fx(r.q2 / s.n.q1, 3)}배 (차압은 ${fx(r.dp2 / s.n.dp1, 2)}배)`} />
            : <Hero label="필요한 차압 ΔP₂" value={fx(r.dp2, 4)} unit="MPa" testId="fl-nz-dp2" sub={`${fx(r.dp2 / s.n.dp1, 3)}배 · 펌프 수동력 ${fx((r.dp2 / s.n.dp1) * (r.q2 / s.n.q1), 3)}배`} />}
          <Steps steps={r.steps} formula="Q₂ ÷ Q₁ = √(ΔP₂ ÷ ΔP₁)" />
        </>
      )}
    </Sec>
  );
}

function Diag() {
  const s = useDraft({ qr: 10, dr: 2, qn: 8, dn: 2 });
  const r = nozzleDiag(s.n.qr, s.n.dr, s.n.qn, s.n.dn);
  return (
    <Sec id="fl-nd-h" title="막힘 진단 — 현장 K = Q ÷ √ΔP">
      <Presets items={[{ label: '차압 같은데 유량 10 → 8', sub: 'FL20 현장 → K 0.8배', on: () => s.load({ qr: 10, dr: 2, qn: 8, dn: 2 }) }]} />
      <fieldset className="conv-box">
        <legend>기준(새 노즐)과 지금</legend>
        <div className="conv-row2">
          <NumField id="fl-nd-qr" label="기준 유량" unit="L/min" value={s.d.qr} onChange={s.set('qr')} />
          <NumField id="fl-nd-dr" label="기준 차압" unit="bar" value={s.d.dr} onChange={s.set('dr')} />
        </div>
        <div className="conv-row2">
          <NumField id="fl-nd-qn" label="지금 유량" unit="L/min" value={s.d.qn} onChange={s.set('qn')} />
          <NumField id="fl-nd-dn" label="지금 차압" unit="bar" value={s.d.dn} onChange={s.set('dn')} />
        </div>
        <p className="muted small conv-hint">K 는 같은 단위끼리만 비교해요(여기는 L/min 과 bar).</p>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="지금 K ÷ 기준 K" value={fx(r.ratio, 2)} unit="배" testId="fl-nd-ratio" tone={r.ratio < 0.9 ? 'bad' : r.ratio > 1.1 ? 'bad' : 'ok'}
            sub={r.ratio < 0.9 ? '구멍이 좁아졌어요 — 부분 막힘·스케일' : r.ratio > 1.1 ? '구멍이 넓어졌어요 — 마모·노즐 빠짐' : '정상 범위'} />
          <Out items={[{ k: '기준 K', v: fx(r.kRef, 2) }, { k: '지금 K', v: fx(r.kNow, 2) }]} />
          <Steps steps={r.steps} formula="K = Q ÷ √ΔP = C_d A √(2/ρ) — K 가 바뀌었다 = 구멍(C_d × A)이 바뀌었다" />
          <p className="muted small conv-hint">노즐 4개 중 1개가 완전히 막히면 같은 차압에서 합계 유량은 0.75배(FL20).</p>
        </>
      )}
    </Sec>
  );
}

function Orifice() {
  const s = useDraft({ d: 3, cd: 0.7, dp: 0.2, sg: 1 });
  const r = nozzleFlow(s.n.d, s.n.cd, s.n.dp, s.n.sg);
  return (
    <Sec id="fl-no-h" title="구멍 크기로 유량 — Q = C_d A √(2ΔP/ρ)">
      <Presets items={[
        { label: '3 mm·C_d 0.7·0.2 MPa', sub: 'FL20 → 5.94 L/min', on: () => s.load({ d: 3, cd: 0.7, dp: 0.2, sg: 1 }) },
        { label: '같은 노즐, 비중 1.2 약품', sub: 'FL20 → 0.913배', on: () => s.load({ d: 3, cd: 0.7, dp: 0.2, sg: 1.2 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>노즐 구멍</legend>
        <div className="conv-row2">
          <NumField id="fl-no-d" label="구멍 지름" unit="mm" value={s.d.d} onChange={s.set('d')} />
          <NumField id="fl-no-cd" label="유량 계수 C_d" unit="" value={s.d.cd} onChange={s.set('cd')} />
        </div>
        <div className="conv-row2">
          <NumField id="fl-no-dp" label="노즐 앞뒤 차압" unit="MPa" value={s.d.dp} onChange={s.set('dp')} />
          <NumField id="fl-no-sg" label="액 비중" unit="" value={s.d.sg} onChange={s.set('sg')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Out items={[{ k: '유량', v: fx(r.q * 60000, 2), u: 'L/min', id: 'fl-no-q' }, { k: '분출 속도(이상)', v: fx(r.vj, 1), u: 'm/s' }]} />
          <Steps steps={r.steps} />
        </>
      )}
    </Sec>
  );
}
