// 탭 — DRE(SE09) · 상충 지도(SE11, 정성) · CO2 환산(SE18·SE04·SE06).
import { useState } from 'react';
import { autoChem } from '../../components/Formula';
import { PFC_GASES, type PfcId } from '../../engine';
import {
  INDS, KNOBS, M, burnerCo2Kg, dre, dreBand, dreTau, f, g, gwpOf, ipccEmit, pfcMolar, slmToG, stackEmit, tracerDre, tradeLevels, type Knob,
} from './calc';
import { Errors, Hero, NumField, Out, Presets, Sec, SeeAlso, Slider, Steps, useDraft } from './ui';

export function TabDre() {
  const t = useDraft({ gasIn: 1.0, totalIn: 200, tracer: 0.2, tracerPpm: 200, gasPpm: 50 });
  const r = tracerDre(t.n);
  const k = useDraft({ tau1: 0.5, dre1: 90, tau2: 0.25 });
  const kr = dreTau(k.n.tau1, k.n.dre1, k.n.tau2);
  const u = useDraft({ d: 99, u: 20, inA: 0.1, outA: 0.12 });
  const band = dreBand(u.n.d, u.n.u);
  const neg = dre(u.n.inA, u.n.outA);
  return (
    <>
      <Sec id="sl-dre" title="DRE 는 «양»으로 — 추적자 가스로 출구 유량 재기">
        <Presets items={[{ label: 'CF4 1.0 SLM · 추적자 0.20 SLM', sub: 'SE09 풀이 ① → 95.0 %(농도만 99.0 %)', on: () => t.load({ gasIn: 1, totalIn: 200, tracer: 0.2, tracerPpm: 200, gasPpm: 50 }) }]} />
        <fieldset className="conv-box">
          <legend>입구·출구(같은 기준 상태)</legend>
          <div className="sl-row3">
            <NumField id="sl-dre-gi" label="입구 대상 가스" unit="SLM" value={t.d.gasIn} onChange={t.set('gasIn')} />
            <NumField id="sl-dre-ti" label="입구 전체 유량" unit="SLM" value={t.d.totalIn} onChange={t.set('totalIn')} />
            <NumField id="sl-dre-tr" label="넣은 추적자" unit="SLM" value={t.d.tracer} onChange={t.set('tracer')} />
            <NumField id="sl-dre-tp" label="출구 추적자 농도" unit="ppm" value={t.d.tracerPpm} onChange={t.set('tracerPpm')} />
            <NumField id="sl-dre-gp" label="출구 대상 가스 농도" unit="ppm" value={t.d.gasPpm} onChange={t.set('gasPpm')} />
          </div>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="DRE(양 기준)" value={f(r.dre, 2)} unit="%" testId="sl-dre" sub={`출구 ${g(r.qOut, 4)} SLM · 통과율 ${f(100 - r.dre, 2)} % · 농도만 비교하면 ${f(r.concOnly, 2)} %`} />
            <Steps steps={r.steps} formula="DRE = (1 − 나간 양 ÷ 들어간 양) × 100 % · 양 = 유량 × 농도" />
          </>
        )}
        <p className="muted small">추적자는 분해되지 않고 공정 배기에 없는 가스여야 해요. 농도 두 개는 같은 기준(예: 건가스)으로(SE09).</p>
      </Sec>
      <Sec id="sl-tau2" title="체류 시간이 바뀌면 — 통과율 = e^(−kτ)">
        <Presets items={[
          { label: '0.5 s 에서 90 % → 0.25 s', sub: 'SE09 풀이 ② → 약 68.4 %', on: () => k.load({ tau1: 0.5, dre1: 90, tau2: 0.25 }) },
          { label: '같은 장치, τ 2배(1.0 s)', sub: '통과율 제곱 → 99 %', on: () => k.load({ tau1: 0.5, dre1: 90, tau2: 1 }) },
        ]} />
        <div className="sl-row3">
          <NumField id="sl-k-t1" label="지금 체류 시간" unit="s" value={k.d.tau1} onChange={k.set('tau1')} />
          <NumField id="sl-k-d1" label="지금 DRE" unit="%" value={k.d.dre1} onChange={k.set('dre1')} />
          <NumField id="sl-k-t2" label="바뀐 체류 시간" unit="s" value={k.d.tau2} onChange={k.set('tau2')} />
        </div>
        {!kr.ok ? <Errors errors={kr.errors} /> : (
          <>
            <Out items={[{ k: '새 DRE', v: f(kr.dre2, 1), u: '%', id: 'sl-k-dre2' }, { k: '새 통과율', v: f(kr.p2 * 100, 1), u: '%' }]} />
            <Steps steps={kr.steps} formula="1차 반응·플러그 흐름: 통과율 = e^(−kτ), 온도는 그대로라고 가정" />
          </>
        )}
        <p className="muted small">⚠ 경향을 읽는 도구예요. 실제 반응실은 온도가 고르지 않고 지름길로 빠지는 가스도 있어요 — 공정 N2 ↑ 면 온도까지 함께 내려가 더 나빠져요. 숫자는 측정으로(SE09).</p>
      </Sec>
      <Sec id="sl-unc" title="음수 DRE · 측정 불확도">
        <div className="sl-row3">
          <NumField id="sl-u-in" label="들어간 CF4" unit="SLM" value={u.d.inA} onChange={u.set('inA')} />
          <NumField id="sl-u-out" label="나간 CF4" unit="SLM" value={u.d.outA} onChange={u.set('outA')} />
        </div>
        <Out items={[{ k: 'CF4 DRE', v: f(neg, 1), u: '%', id: 'sl-u-neg' }]} />
        <p className="small">{neg < 0 ? '음수예요 — 무거운 PFC(C2F6·C4F8) 처리에서 CF4 가 새로 생긴 것일 수 있어요. 0 으로 «정리»하지 않고 그대로 적고, 부산물 항에 넣어요(SE09).' : '양수예요.'}</p>
        <div className="sl-row3">
          <NumField id="sl-u-d" label="잰 DRE" unit="%" value={u.d.d} onChange={u.set('d')} />
          <NumField id="sl-u-u" label="출구 «양»의 상대 불확도 ±" unit="%" value={u.d.u} onChange={u.set('u')} />
        </div>
        <Out items={[{ k: 'DRE 범위', v: `${f(band.lo, 2)} ~ ${f(band.hi, 2)}`, u: '% (입구 오차 무시)', id: 'sl-u-band' }]} />
      </Sec>
      <SeeAlso items={[{ href: '#/pfc', label: 'PFC 처리 계산기', sub: '목표 온도까지 데우는 CH4·산화제(N2 유량별, L28)' }]} />
    </>
  );
}

const LV = ['많이 낮아짐', '낮아짐', '기준', '높아짐', '많이 높아짐'];
const ARROW = ['⇊', '↓', '—', '↑', '⇈'];
export function TabTrade() {
  const [knob, setKnob] = useState<Knob>('temp');
  const [v, setV] = useState(1);
  const kb = KNOBS.find((x) => x.id === knob)!;
  const lv = tradeLevels(knob, v);
  return (
    <Sec id="sl-tr2" title="상충 지도 — 손잡이 하나가 네 숫자를 움직인다">
      <p className="small muted">정성 그림이에요 — 방향만 보여요. 얼마나 움직이는지는 장치·운전 조건마다 달라 숫자로 그리지 않았어요(SE11).</p>
      <div className="sl-chips" role="radiogroup" aria-label="움직일 손잡이">
        {KNOBS.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={knob === x.id} className={`sl-chip${knob === x.id ? ' on' : ''}`}
            onClick={() => { setKnob(x.id); setV(1); }}>{autoChem(x.label)}</button>
        ))}
      </div>
      <Slider id="sl-tr2-v" label={kb.label} unit="" min={kb.oneSided ? 0 : -2} max={2} step={1} value={v} onChange={setV}
        display={v === 0 ? '기준' : v > 0 ? `${kb.up}${v === 2 ? ' (크게)' : ''}` : `${kb.down}${v === -2 ? ' (크게)' : ''}`} />
      <div className="sl-gauges" aria-live="polite">
        {INDS.map((i) => {
          const L = lv[i.id];
          const bad = (i.good === 'up' && L < 0) || (i.good === 'down' && L > 0);
          return (
            <div key={i.id} className="sl-gauge" data-testid={`sl-g-${i.id}`}>
              <span className="sl-gauge-name">{autoChem(i.label)}</span>
              <span className="sl-gauge-bar" aria-hidden="true">
                {[-2, -1, 0, 1, 2].map((s) => <i key={s} className={`${s === 0 ? 'mid' : ''}${(L > 0 && s > 0 && s <= L) || (L < 0 && s < 0 && s >= L) ? (bad ? ' bad' : ' good') : ''}`} />)}
              </span>
              <span className={`sl-gauge-val${L === 0 ? '' : bad ? ' sl-bad' : ' sl-ok'}`}>{ARROW[L + 2]} {LV[L + 2]}{L !== 0 ? (bad ? ' (나빠짐)' : ' (좋아짐)') : ''}</span>
            </div>
          );
        })}
      </div>
      <p className="small">{autoChem(kb.why)}</p>
      <div className="sl-card small">
        <b>읽는 법</b> 한 숫자가 벗어났을 때 «그 숫자만 좋게 하는» 손잡이를 찾으면 다른 숫자가 벗어나기 쉬워요. 먼저 혼합·노즐 상태·공정 N2 변화처럼 상충이 적은 원인을 확인하고, 그다음 운전 창 안에서 조정해요.
        변경은 권한·절차(사이트 변경 관리)와 제조사 허용 범위 안에서 한 번에 하나씩, 네 숫자를 함께 기록하며 — 알람을 끄거나 인터록을 우회해 «범위를 넓히는» 일은 하지 않아요.
      </div>
      <SeeAlso items={[
        { href: '#/sim', label: '연소 시뮬레이터', sub: 'N2·산소를 바꾸며 화염 온도 보기(chem)' },
        { href: '#/tool/cases', label: '분기 사례', sub: 'CO 가 높다 — 공기를 더 넣으면 될까?' },
      ]} />
    </Sec>
  );
}

const GWP_IDS = PFC_GASES.map((x) => x.id);
export function TabCo2() {
  const [gas, setGas] = useState<PfcId>('CF4');
  const [mode, setMode] = useState<'mass' | 'flow'>('flow');
  const o = useDraft({ kg: 2.0, slm: 0.1, min: 60, dre: 0 });
  const gwp = gwpOf(gas), Mx = pfcMolar(gas);
  const massG = mode === 'mass' ? o.n.kg * 1000 : slmToG(o.n.slm, o.n.min, Mx);
  const outG = massG * (1 - o.n.dre / 100);
  const co2 = (outG * gwp) / 1000; // kg
  const steps = [
    ...(mode === 'flow' ? [`${gas} 질량 = ${g(o.n.slm)} L/min × ${g(o.n.min)} min ÷ 22.414 × ${f(Mx, 3)} g/mol = ${g(massG, 4)} g`] : [`${gas} 질량 = ${g(o.n.kg)} kg = ${g(massG, 4)} g`]),
    ...(o.n.dre > 0 ? [`나가는 몫 = ${g(massG, 4)} × (1 − ${g(o.n.dre)} %) = ${g(outG, 4)} g`] : []),
    `CO2 환산 = ${g(outG, 4)} g × ${gwp.toLocaleString('en-US')} = ${g(outG * gwp, 5)} g = ${g(co2, 4)} kg CO2-eq`,
  ];
  const ip = useDraft({ inL: 10, util: 95, conn: 100, up: 100, dre: 95, per: 24 });
  const ipIn = slmToG(ip.n.inL, 1, pfcMolar('NF3'));
  const ipr = ipccEmit(ipIn, ip.n.util, ip.n.conn, ip.n.up, ip.n.dre);
  const b = useDraft({ ch4: 20, days: 365 });
  const st = useDraft({ ppm: 12.0, h2o: 7.3, q: 1500 });
  const sr = stackEmit(st.n.ppm, st.n.h2o, st.n.q, M.HF);
  return (
    <>
      <Sec id="sl-co2" title="CO2 환산 — 질량 × GWP">
        <Presets items={[
          { label: 'CF4 2.0 kg', sub: 'SE18 → 14.76 t CO2-eq', on: () => { setGas('CF4'); setMode('mass'); o.load({ kg: 2, dre: 0 }); } },
          { label: 'CF4 0.1 SLM × 1 h, 미처리', sub: 'SE04 풀이 ② → 173.9 kg', on: () => { setGas('CF4'); setMode('flow'); o.load({ slm: 0.1, min: 60, dre: 0 }); } },
          { label: '같은 흐름, DRE 90 %', sub: 'SE04 풀이 ② → 17.4 kg', on: () => { setGas('CF4'); setMode('flow'); o.load({ slm: 0.1, min: 60, dre: 90 }); } },
          { label: 'CF4 240 kg/년, DRE 95 %', sub: 'SE18 풀이 ② → 88.6 t', on: () => { setGas('CF4'); setMode('mass'); o.load({ kg: 240, dre: 95 }); } },
        ]} />
        <label className="conv-field" htmlFor="sl-co2-g">
          <span className="calc-label">가스(GWP-100, IPCC AR6)</span>
          <select id="sl-co2-g" className="sim-input conv-input" value={gas} onChange={(e) => setGas(e.target.value as PfcId)}>
            {GWP_IDS.map((id) => <option key={id} value={id}>{id} — {gwpOf(id).toLocaleString('en-US')}</option>)}
          </select>
        </label>
        <div className="seg sl-seg" role="radiogroup" aria-label="양을 넣는 방법">
          {([['flow', '유량 × 시간'], ['mass', '질량']] as const).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={mode === v} className={`seg-btn${mode === v ? ' on' : ''}`} onClick={() => setMode(v)}>{l}</button>
          ))}
        </div>
        <div className="sl-row3">
          {mode === 'mass'
            ? <NumField id="sl-co2-kg" label="들어온 질량" unit="kg" value={o.d.kg} onChange={o.set('kg')} />
            : <>
              <NumField id="sl-co2-q" label="유량(0 °C 기준)" unit="SLM" value={o.d.slm} onChange={o.set('slm')} />
              <NumField id="sl-co2-t" label="시간" unit="min" value={o.d.min} onChange={o.set('min')} />
            </>}
          <NumField id="sl-co2-d" label="DRE(없으면 0)" unit="%" value={o.d.dre} onChange={o.set('dre')} />
        </div>
        <Hero label="CO2 환산 배출" value={co2 >= 1000 ? g(co2 / 1000, 4) : g(co2, 4)} unit={co2 >= 1000 ? 't CO2-eq' : 'kg CO2-eq'} testId="sl-co2" sub={`나간 ${gas} ${g(outG, 4)} g`} />
        <Steps steps={steps} formula="CO2 환산(t) = 질량(t) × GWP" />
        <p className="muted small">보고에 쓰는 GWP 판(AR 차수)은 제도가 정해요 — 판이 다르면 환산값이 달라져요. 보고서에는 판을 밝혀요(SE18).</p>
      </Sec>
      <Sec id="sl-ip" title="장부 꼴 — 사용률 · 연결 · 가동률 · DRE">
        <Presets items={[
          { label: 'NF3 세정 10 L, 사용률 95 %, DRE 95 %', sub: 'SE06 → 0.0792 g · 1.38 kg', on: () => ip.load({ inL: 10, util: 95, conn: 100, up: 100, dre: 95, per: 24 }) },
          { label: '연결·가동 98 %', sub: 'SE18 → 통과 몫 0.069(1.38배)', on: () => ip.load({ inL: 10, util: 95, conn: 98, up: 100, dre: 95, per: 24 }) },
        ]} />
        <div className="sl-row3">
          <NumField id="sl-ip-l" label="NF3 투입(0 °C)" unit="L" value={ip.d.inL} onChange={ip.set('inL')} />
          <NumField id="sl-ip-u" label="공정 사용률" unit="%" value={ip.d.util} onChange={ip.set('util')} />
          <NumField id="sl-ip-c" label="연결 비율" unit="%" value={ip.d.conn} onChange={ip.set('conn')} />
          <NumField id="sl-ip-up" label="장치 가동률" unit="%" value={ip.d.up} onChange={ip.set('up')} />
          <NumField id="sl-ip-d" label="DRE" unit="%" value={ip.d.dre} onChange={ip.set('dre')} />
          <NumField id="sl-ip-n" label="하루 횟수" unit="번" value={ip.d.per} onChange={ip.set('per')} />
        </div>
        <Out items={[
          { k: '투입 NF3', v: g(ipIn, 4), u: 'g' },
          { k: '저감 장치 통과 몫', v: g(ipr.pass, 3), u: `(늘 켜짐 대비 ${g(ipr.pass / (1 - ip.n.dre / 100), 3)}배)` },
          { k: '나가는 NF3', v: g(ipr.out, 3), u: 'g', id: 'sl-ip-out' },
          { k: 'CO2 환산(한 번)', v: g((ipr.out * gwpOf('NF3')) / 1000, 4), u: 'kg CO2-eq' },
          { k: `하루 ${g(ip.n.per)}번`, v: g((ipr.out * gwpOf('NF3') * ip.n.per) / 1000, 3), u: 'kg CO2-eq' },
        ]} />
        <p className="small sl-formula">배출 = 투입 × (1 − 사용률) × (1 − 연결 × 가동률 × DRE) (+ 부산물 CF4) — IPCC 2006 전자 산업 Tier 2 꼴(L28). 사용률·DRE 는 가정하지 말고 장비 자료·측정으로, 장부 값은 제도의 기본값·검증 자료로.</p>
        <p className="muted small">스크러버가 멈추거나 바이패스된 동안은 처리 없이 나가요 — 보전 기록(정지 시간·원인)이 곧 환경 장부의 자료예요(SE18).</p>
      </Sec>
      <Sec id="sl-bn" title="버너 연료의 CO2 · 굴뚝 배출량">
        <div className="sl-row3">
          <NumField id="sl-bn-q" label="버너 메탄(0 °C)" unit="SLM" value={b.d.ch4} onChange={b.set('ch4')} />
          <NumField id="sl-bn-d" label="기간" unit="일" value={b.d.days} onChange={b.set('days')} />
        </div>
        <Out items={[{ k: '연료 CO2', v: g(burnerCo2Kg(b.n.ch4, b.n.days * 1440) / 1000, 3), u: 't CO2 (CH4 1 mol → CO2 1 mol)', id: 'sl-bn' }]} />
        <p className="muted small">SE18 풀이 ②: 메탄 20 SLM 1년 ≈ 20.6 t — 막은 CF4 1,683 t 의 약 1.2 %. 장부에는 둘을 따로 적어요.</p>
        <h3 className="sl-h3">출구 농도 → 같은 잣대 → g/h (HF)</h3>
        <Presets items={[{ label: 'HF 12.0 ppm(습)·수분 7.3 %·1,500 Sm³/h', sub: 'SE18 풀이 ① → 16.1 g/h', on: () => st.load({ ppm: 12, h2o: 7.3, q: 1500 }) }]} />
        <div className="sl-row3">
          <NumField id="sl-st-c" label="출구 HF(습가스)" unit="ppm" value={st.d.ppm} onChange={st.set('ppm')} />
          <NumField id="sl-st-w" label="수분" unit="%" value={st.d.h2o} onChange={st.set('h2o')} />
          <NumField id="sl-st-q" label="배기(습, 0 °C)" unit="Sm³/h" value={st.d.q} onChange={st.set('q')} />
        </div>
        <Out items={[
          { k: '건가스', v: g(sr.dry, 4), u: 'ppm' },
          { k: '건가스', v: g(sr.mg, 4), u: 'mg/Sm³' },
          { k: '배출량', v: g(sr.gh, 4), u: 'g/h', id: 'sl-st-gh' },
        ]} />
        <p className="muted small">습 → 건(÷ (1 − 수분)) → (기준에 붙어 있으면) 산소 보정 → mg/Sm³(× M ÷ 22.414). 산소 보정은 <a href="#/convert">단위 변환</a>·chem L31 에서.</p>
      </Sec>
    </>
  );
}
