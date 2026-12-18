// 탭 — 오리피스 계산기(IN07): 지름비·차압 → 유량, √ 관계, 낮은 유량 오차, 로타미터 압력 보정
import { dpForFlow, flowErrPct, flowPctFromMa, orificeFlow, rotameter } from './flow';
import { f } from './fmt';
import { Chart, COL, Errors, Hero, NumField, Out, Presets, Steps, useDraft } from './ui';

export default function TabOrifice() {
  return (<><Orifice /><SqrtErr /><Rota /></>);
}

function Orifice() {
  const o = useDraft({ D: 80, d: 40, C: 0.62, rho: 998, dp: 20, q2: 10 });
  const r = orificeFlow(o.n.D, o.n.d, o.n.C, o.n.rho, o.n.dp * 1000);
  const dpMax = Number.isFinite(o.n.dp) && o.n.dp > 0 ? o.n.dp * 1.5 : 30;
  const xs = Array.from({ length: 61 }, (_, i) => (dpMax * i) / 60);
  const qs = xs.map((x) => { const k = orificeFlow(o.n.D, o.n.d, o.n.C, o.n.rho, x * 1000); return k.ok ? k.qh : NaN; });
  const q2ok = r.ok && Number.isFinite(o.n.q2) && o.n.q2 > 0;
  return (
    <section className="il-sec" aria-labelledby="il-or-h">
      <h2 id="il-or-h" className="il-h">오리피스 — 지름비·차압 → 유량</h2>
      <Presets items={[
        { label: '세정수 D 80 · d 40', sub: 'IN07 풀이 ① → 17.76 m³/h', on: () => o.load({ D: 80, d: 40, C: 0.62, rho: 998, dp: 20, q2: 10 }) },
        { label: '차압 5 kPa 로', sub: 'IN07 풀이 ① (3) → 절반', on: () => o.load({ D: 80, d: 40, C: 0.62, rho: 998, dp: 5, q2: 10 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>관·판·유체</legend>
        <div className="conv-row2">
          <NumField id="il-o-D" label="관 지름 D" unit="mm" value={o.d.D} onChange={o.set('D')} />
          <NumField id="il-o-d" label="구멍 지름 d" unit="mm" value={o.d.d} onChange={o.set('d')} />
        </div>
        <div className="conv-row2">
          <NumField id="il-o-C" label="유출 계수 C" unit="" value={o.d.C} onChange={o.set('C')} />
          <NumField id="il-o-rho" label="밀도 ρ" unit="kg/m³" value={o.d.rho} onChange={o.set('rho')} />
        </div>
        <NumField id="il-o-dp" label="차압 ΔP" unit="kPa" value={o.d.dp} onChange={o.set('dp')} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="유량" value={f(r.qh, 2)} unit="m³/h" sub={`β = ${f(r.beta, 3)} · 구멍 속도 ${f(r.v, 2)} m/s(C 적용 전)`} testId="il-or-q" />
          <Steps steps={r.steps} formula="Q = C × A × √(2ΔP ÷ ρ) → Q ∝ √ΔP" />
          <figure className="il-fig">
            <Chart x={[0, dpMax]} y={[0, Math.max(...qs.filter(Number.isFinite)) * 1.08 || 1]} yLabel="유량 m³/h" xLabel="차압 kPa" height={180}
              aria={`차압과 유량의 제곱근 관계. ${f(o.n.dp, 1)} kPa 에서 ${f(r.qh, 2)} m³/h`}
              series={[{ xs, ys: qs, color: COL.a }]} dots={[{ x: o.n.dp, y: r.qh, color: COL.b, label: `${f(r.qh, 1)}` }]} />
          </figure>
          <fieldset className="conv-box">
            <legend>같은 판에서 다른 유량이면 차압은?</legend>
            <NumField id="il-o-q2" label="원하는 유량" unit="m³/h" value={o.d.q2} onChange={o.set('q2')} />
            {q2ok && <Out items={[{ k: '필요한 차압', v: f(dpForFlow(o.n.dp, r.qh, o.n.q2), 2), u: 'kPa' }, { k: '유량 비 → 차압 비', v: `${f(o.n.q2 / r.qh, 3)} → ${f((o.n.q2 / r.qh) ** 2, 3)}` }]} />}
            <p className="muted small conv-hint">ΔP₂ = ΔP₁ × (Q₂ ÷ Q₁)² — 유량 절반이면 차압은 4분의 1, 유량 10 % 면 차압 1 %.</p>
          </fieldset>
        </>
      )}
    </section>
  );
}

function SqrtErr() {
  const s = useDraft({ mA: 12, e: 0.1 });
  const pctFlow = flowPctFromMa(s.n.mA);
  const flows = [100, 50, 20, 10];
  const ok = Number.isFinite(s.n.mA) && s.n.mA >= 4 && s.n.mA <= 20;
  return (
    <section className="il-sec" aria-labelledby="il-sq-h">
      <h2 id="il-sq-h" className="il-h">개평 연산과 낮은 유량의 오차</h2>
      <Presets items={[
        { label: '12 mA · ±0.1 % 스팬', sub: 'IN07 풀이 ② → 70.7 % · ±5 %', on: () => s.load({ mA: 12, e: 0.1 }) },
      ]} />
      <div className="conv-row2">
        <NumField id="il-s-ma" label="개평 없는 출력" unit="mA" value={s.d.mA} onChange={s.set('mA')} />
        <NumField id="il-s-e" label="차압 전송기 오차 ±" unit="% 스팬" value={s.d.e} onChange={s.set('e')} />
      </div>
      {!ok ? <Errors errors={['출력은 4~20 mA 로 넣어 주세요.']} /> : (
        <Out items={[{ k: '차압', v: f(((s.n.mA - 4) / 16) * 100, 2), u: '%' }, { k: '유량(√)', v: f(pctFlow, 1), u: '%', id: 'il-sq-flow' }]} />
      )}
      <table className="il-table">
        <caption className="muted small">같은 ±{f(s.n.e, 3)} % 스팬 차압 오차가 유량에서는 (1차 어림, √ 로 반)</caption>
        <thead><tr><th scope="col">유량</th><th scope="col">차압</th><th scope="col">출력</th><th scope="col">유량 오차</th></tr></thead>
        <tbody>
          {flows.map((p) => (
            <tr key={p}><th scope="row">{p} %</th><td>{f(p * p / 100, 2)} %</td><td>{f(4 + 16 * (p / 100) ** 2, 2)} mA</td><td>±{f(flowErrPct(s.n.e, p), 2)} %</td></tr>
          ))}
        </tbody>
      </table>
      <p className="il-say small">그래서 차압식은 턴다운이 대략 10 : 1 이에요. 개평은 전송기나 제어기 <b>한 곳</b>에서만(두 번 씌우지 않기). mA 환산 자체는 <a href="#/tool/ma420">4–20 mA 환산기</a>의 «개평»으로도 돼요.</p>
    </section>
  );
}

function Rota() {
  const r = useDraft({ scale: 50, pc: 0, pa: 200 });
  const res = rotameter(r.n.scale, r.n.pc, r.n.pa);
  return (
    <section className="il-sec" aria-labelledby="il-ro-h">
      <h2 id="il-ro-h" className="il-h">로타미터를 다른 압력에 옮겨 달면</h2>
      <Presets items={[{ label: 'N2 50 L/min, 0 → 200 kPa(게이지)', sub: 'IN07 현장 → 약 86 SL/min', on: () => r.load({ scale: 50, pc: 0, pa: 200 }) }]} />
      <fieldset className="conv-box">
        <legend>눈금과 압력(게이지)</legend>
        <NumField id="il-ro-s" label="눈금 읽음" unit="L/min" value={r.d.scale} onChange={r.set('scale')} />
        <div className="conv-row2">
          <NumField id="il-ro-pc" label="눈금 교정 압력" unit="kPa(g)" value={r.d.pc} onChange={r.set('pc')} />
          <NumField id="il-ro-pa" label="실제 운전 압력" unit="kPa(g)" value={r.d.pa} onChange={r.set('pa')} />
        </div>
      </fieldset>
      {!res.ok ? <Errors errors={res.errors} /> : (
        <>
          <Out items={[{ k: '보정 배수', v: f(res.factor, 3) }, { k: '표준 유량', v: f(res.qStd, 1), u: 'SL/min', id: 'il-ro-q' }]} />
          <Steps steps={res.steps} formula="표준 유량 = 눈금 × √(P실제 ÷ P교정) (절대압, 온도 같고 부자가 기체보다 훨씬 무거울 때)" />
        </>
      )}
    </section>
  );
}
