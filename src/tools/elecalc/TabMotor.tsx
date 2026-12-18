// 탭 5 — 전동기: 동기 속도·슬립·토크·입력 전류(EL15) · 기동 방식(EL16) · 인버터 주파수 → rpm·V/f·팬 동력(EL17)
import { useState } from 'react';
import { f, g, motor, starting, vfd } from './elec';
import { Errors, Hero, NumField, Out, Presets, Seg, Steps, useDraft } from './ui';

const POLES = [2, 4, 6, 8] as const;

export default function TabMotor() {
  const [auto, setAuto] = useState(true);
  const [poles, setPoles] = useState(4);
  const m = useDraft({ hz: 60, N: 1740, P: 7.5, eff: 90, pf: 0.85, V: 380 });
  const r = motor({ freq: m.n.hz, poles, autoPoles: auto, N: m.n.N, PkW: m.n.P, eff: m.n.eff, pf: m.n.pf, VL: m.n.V });

  return (
    <>
      <section className="ec-sec" aria-labelledby="ec-m-h">
        <h2 id="ec-m-h" className="ec-h">명판으로 — 극수·슬립·토크·전류</h2>
        <Presets items={[
          { label: '7.5 kW·1,740 rpm 명판', sub: 'EL15 풀이 ① → 41.2 N·m·14.9 A', on: () => { setAuto(true); m.load({ hz: 60, N: 1740, P: 7.5, eff: 90, pf: 0.85, V: 380 }); } },
          { label: '4극을 50 Hz 에서', sub: 'EL15 → 1,500 rpm', on: () => { setAuto(false); setPoles(4); m.load({ hz: 50, N: NaN, P: NaN }); } },
        ]} />
        <fieldset className="conv-box">
          <legend>명판 값 (3상)</legend>
          <div className="conv-row2">
            <NumField id="ec-m-hz" label="주파수 f" unit="Hz" value={m.d.hz} onChange={m.set('hz')} />
            <NumField id="ec-m-n" label="정격 회전수 N" unit="rpm" value={m.d.N} onChange={m.set('N')} />
          </div>
          <label className="conv-toggle">
            <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
            <span>극수는 명판 rpm 으로 찾기</span>
          </label>
          {!auto && <Seg label="극수" value={poles} onChange={setPoles} options={POLES.map((p) => ({ v: p, label: `${p}극` }))} />}
          <div className="conv-row2">
            <NumField id="ec-m-p" label="축 출력 (명판 kW)" unit="kW" value={m.d.P} onChange={m.set('P')} />
            <NumField id="ec-m-eff" label="효율" unit="%" value={m.d.eff} onChange={m.set('eff')} />
          </div>
          <div className="conv-row2">
            <NumField id="ec-m-pf" label="역률 cos φ" unit="" value={m.d.pf} onChange={m.set('pf')} />
            <NumField id="ec-m-v" label="선간 전압" unit="V" value={m.d.V} onChange={m.set('V')} />
          </div>
          <p className="muted small conv-hint">비워 둔 칸은 건너뛰어요. 50/60 Hz 겸용 명판은 쓰는 주파수 줄의 값끼리만 짝지어요(EL15).</p>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label={`동기 속도 (${r.poles}극)`} value={f(r.Ns, 0)} unit="rpm" testId="ec-m-ns"
              sub={r.s !== undefined ? `슬립 ${f(r.s * 100, 2)} % · 회전자 ${f(r.f2!, 2)} Hz` : undefined} />
            {(r.T !== undefined || r.I !== undefined) && (
              <Out items={[
                ...(r.T !== undefined ? [{ k: '정격 토크', v: f(r.T, 1), u: 'N·m', id: 'ec-m-T' }] : []),
                ...(r.Pin !== undefined ? [{ k: '전기 입력', v: f(r.Pin, 3), u: 'kW' }] : []),
                ...(r.I !== undefined ? [{ k: '입력 전류', v: f(r.I, 1), u: 'A', id: 'ec-m-I' }] : []),
                ...(r.w !== undefined ? [{ k: '각속도 ω', v: f(r.w, 1), u: 'rad/s' }] : []),
              ]} />
            )}
            <Steps steps={r.steps} formula="Nₛ = 120f ÷ P   ·   s = (Nₛ − N) ÷ Nₛ   ·   T = P ÷ ω ≈ 9,550 × kW ÷ rpm" />
          </>
        )}
      </section>
      <Vfd />
      <Start />
    </>
  );
}

function Vfd() {
  const [poles, setPoles] = useState(4);
  const v = useDraft({ fb: 60, Vr: 380, fr: 45, P: 15, h: 8000 });
  const r = vfd(v.n.fb, v.n.Vr, poles, v.n.fr, v.n.P, v.n.h);
  return (
    <section className="ec-sec" aria-labelledby="ec-vf-h">
      <h2 id="ec-vf-h" className="ec-h">인버터 — 주파수를 바꾸면</h2>
      <Presets items={[
        { label: '블로워 60 → 45 Hz', sub: 'EL17 풀이 ① → 1,350 rpm·6.33 kW', on: () => { setPoles(4); v.load({ fb: 60, Vr: 380, fr: 45, P: 15, h: 8000 }); } },
        { label: '30 Hz 로', sub: 'EL17 → 190 V', on: () => { setPoles(4); v.load({ fb: 60, Vr: 380, fr: 30 }); } },
      ]} />
      <fieldset className="conv-box">
        <legend>전동기와 운전 주파수</legend>
        <Seg label="극수" value={poles} onChange={setPoles} options={POLES.map((p) => ({ v: p, label: `${p}극` }))} />
        <div className="conv-row2">
          <NumField id="ec-vf-fb" label="기준 주파수" unit="Hz" value={v.d.fb} onChange={v.set('fb')} />
          <NumField id="ec-vf-vr" label="정격 전압" unit="V" value={v.d.Vr} onChange={v.set('Vr')} />
        </div>
        <NumField id="ec-vf-fr" label="운전 주파수" unit="Hz" value={v.d.fr} onChange={v.set('fr')} />
        <div className="conv-row2">
          <NumField id="ec-vf-p" label="기준 주파수의 축동력 (선택)" unit="kW" value={v.d.P} onChange={v.set('P')} />
          <NumField id="ec-vf-h" label="연 운전 시간 (선택)" unit="h" value={v.d.h} onChange={v.set('h')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="동기 속도" value={f(r.Ns, 0)} unit="rpm" testId="ec-vf-ns"
            sub={`출력 전압 ${f(r.Vout, 1)} V${r.capped ? ' (정격에서 멈춤)' : ''} · 실제 회전은 슬립만큼 조금 낮아요`} />
          {r.P !== undefined && (
            <Out items={[
              { k: '팬·펌프 축동력 (어림)', v: f(r.P, 2), u: 'kW', id: 'ec-vf-p' },
              { k: '줄어든 동력', v: f(r.saved!, 2), u: 'kW' },
              ...(r.kWh !== undefined ? [{ k: '연 절감 (상한)', v: f(r.kWh, 0), u: 'kWh' }] : []),
            ]} />
          )}
          {r.capped && <p className="warn small" role="status">기준 주파수 위에서는 전압을 더 못 올려 자속이 줄고 토크가 약해져요. 기계적 최고 회전수도 제조사 자료로 확인해요.</p>}
          <Steps steps={r.steps} formula="V = V정격 × f ÷ f기준 (V/f 일정)   ·   Nₛ = 120f ÷ P   ·   동력 ∝ (f ÷ f기준)³" />
        </>
      )}
    </section>
  );
}

function Start() {
  const s = useDraft({ In: 28, k: 6, T: 200, soft: 60 });
  const r = starting(s.n.In, s.n.k, s.n.T, s.n.soft / 100);
  return (
    <section className="ec-sec" aria-labelledby="ec-st-h">
      <h2 id="ec-st-h" className="ec-h">기동 방식별 전류·토크 (EL16)</h2>
      <fieldset className="conv-box">
        <legend>전동기 (Δ 운전)</legend>
        <div className="conv-row2">
          <NumField id="ec-st-in" label="명판 전류" unit="A" value={s.d.In} onChange={s.set('In')} />
          <NumField id="ec-st-k" label="직입 기동 배수" unit="배" value={s.d.k} onChange={s.set('k')} />
        </div>
        <div className="conv-row2">
          <NumField id="ec-st-t" label="직입 기동 토크" unit="%" value={s.d.T} onChange={s.set('T')} />
          <NumField id="ec-st-soft" label="소프트 시작 전압" unit="%" value={s.d.soft} onChange={s.set('soft')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <table className="ec-table">
            <caption className="small muted">전압이 k 배면 전류 ≈ k 배, 토크 ≈ k² 배 — Y–Δ 는 둘 다 1/3</caption>
            <thead><tr><th scope="col">기동 방식</th><th scope="col">기동 전류</th><th scope="col">기동 토크</th></tr></thead>
            <tbody>
              {r.rows.map((x) => (
                <tr key={x.id}><th scope="row">{x.label}</th><td data-testid={`ec-st-i-${x.id}`}>{f(x.I, 1)} A</td><td>{f(x.T, 1)} %</td></tr>
              ))}
            </tbody>
          </table>
          <Steps steps={r.steps} />
          <p className="muted small conv-hint">기동할 때 부하 토크가 기동 토크보다 크면 속도가 안 올라요. Y–Δ 는 Δ 운전 전압 = 전원 전압일 때만 써요({g(1 / 3, 3)} 배).</p>
        </>
      )}
    </section>
  );
}
