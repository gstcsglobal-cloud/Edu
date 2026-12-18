// 탭 — 측온 저항체 선식별 오차(IN06): 2·3·4선, 선 길이·굵기, Pt100·Pt1000
import { useState } from 'react';
import { ptRcvd, RHO_CU, rtdWiring } from './temp';
import { f, sf } from './fmt';
import { Chart, COL, Errors, Hero, Legend, NumField, Out, Presets, Seg, Slider, Steps, useDraft } from './ui';

export default function TabRtd() {
  const [r0, setR0] = useState<100 | 1000>(100);
  const [wires, setWires] = useState<2 | 3 | 4>(2);
  const [tTrue, setT] = useState(30);
  const w = useDraft({ len: 15, area: 0.5, imb: 0.1 });
  const base = { r0, lengthM: w.n.len, areaMm2: w.n.area, rho: RHO_CU, imbalance: w.n.imb, tTrue };
  const r = rtdWiring({ ...base, wires });
  const pick = (o: { r0: 100 | 1000; wires: 2 | 3 | 4; len: number; area: number; imb: number }) => { setR0(o.r0); setWires(o.wires); w.load({ len: o.len, area: o.area, imb: o.imb }); };

  // 길이에 따른 오차 — 세 결선 비교
  const xs = Array.from({ length: 51 }, (_, i) => i * 2);
  const errAt = (n: 2 | 3 | 4) => xs.map((L) => { const x = rtdWiring({ ...base, wires: n, lengthM: Math.max(L, 1e-6) }); return x.ok ? x.err : NaN; });
  const e2 = errAt(2), e3 = errAt(3), e4 = errAt(4);
  const yMax = Math.max(1, ...e2.filter(Number.isFinite)) * 1.1;

  return (
    <section className="il-sec" aria-labelledby="il-rtd-h">
      <h2 id="il-rtd-h" className="il-h">선 저항이 센서 저항에 더해지면</h2>
      <Presets items={[
        { label: 'Pt100 · 2선 · 15 m', sub: 'IN06 풀이 ① → 약 2.7 °C 높게', on: () => pick({ r0: 100, wires: 2, len: 15, area: 0.5, imb: 0.1 }) },
        { label: '3선 · 두 선 차 0.1 Ω', sub: 'IN06 풀이 ① → 약 0.26 °C', on: () => pick({ r0: 100, wires: 3, len: 15, area: 0.5, imb: 0.1 }) },
        { label: 'Pt1000 · 2선 · 15 m', sub: 'IN06 풀이 ① → 약 0.27 °C', on: () => pick({ r0: 1000, wires: 2, len: 15, area: 0.5, imb: 0.1 }) },
        { label: '4선', sub: '선 저항이 거의 완전히 빠짐', on: () => pick({ r0: 100, wires: 4, len: 15, area: 0.5, imb: 0.1 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>센서와 결선</legend>
        <Seg label="센서" value={r0} options={[{ v: 100, label: 'Pt100' }, { v: 1000, label: 'Pt1000' }]} onChange={setR0} />
        <Seg label="결선" value={wires} options={[{ v: 2, label: '2선' }, { v: 3, label: '3선' }, { v: 4, label: '4선' }]} onChange={setWires} />
        <div className="conv-row2">
          <NumField id="il-r-len" label="선 길이(편도)" unit="m" value={w.d.len} onChange={w.set('len')} />
          <NumField id="il-r-area" label="구리선 굵기" unit="mm²" value={w.d.area} onChange={w.set('area')} />
        </div>
        {wires === 3 && <NumField id="il-r-imb" label="3선: 두 선의 저항 차(단자 녹·길이 차)" unit="Ω" value={w.d.imb} onChange={w.set('imb')} />}
        <Slider id="il-r-t" label="실제 온도" value={tTrue} min={0} max={150} step={1} unit="°C" onChange={setT} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="계기가 읽은 온도" value={f(r.tRead, 2)} unit="°C" tone={r.err < 0.3 ? 'ok' : r.err < 1 ? 'mid' : 'bad'}
            sub={r.err > 0 ? `실제보다 ${sf(r.err, 2)} °C 높게` : '선 저항 오차 없음'} testId="il-rtd-read" />
          <Out items={[
            { k: '선 한 가닥', v: f(r.rLead, 3), u: 'Ω' },
            { k: '더해진 저항', v: f(r.added, 3), u: 'Ω' },
            { k: '센서 실제 저항', v: f(r.rTrue, 3), u: 'Ω' },
            { k: '감도', v: f(r.sens, 3), u: 'Ω/°C' },
          ]} />
          <Steps steps={r.steps} formula="R(t) ≈ R₀ (1 + 0.00385 t) · 오차 = 더해진 저항 ÷ (0.00385 × R₀)" />
          <figure className="il-fig">
            <Chart x={[0, 100]} y={[0, yMax]} yLabel="오차 °C" xLabel="선 길이(편도) m" height={190}
              aria={`선 길이에 따른 오차. ${f(w.n.len, 0)} m 에서 2선 ${f(e2[Math.round(w.n.len / 2)] ?? NaN, 2)} °C`}
              series={[{ xs, ys: e2, color: COL.b }, { xs, ys: e3, color: COL.a, dash: '5 4' }, { xs, ys: e4, color: COL.c, dash: '2 3' }]}
              vlines={Number.isFinite(w.n.len) && w.n.len <= 100 ? [{ x: w.n.len, label: `${f(w.n.len, 0)} m`, color: COL.ink }] : []} />
            <Legend items={[{ color: COL.b, label: '2선' }, { color: COL.a, label: '3선(두 선 차)', dash: true }, { color: COL.c, label: '4선', dash: true }]} />
          </figure>
          <p className="il-say small">다른 흔한 원인: 단자 녹·헐거움(접촉 저항↑ → 높게), 센서 머리에 물(두 선 사이 누설 → 낮게). 0 °C 저항이 10배(Pt1000)면 같은 선 저항 오차는 10분의 1이에요.</p>
        </>
      )}
      <p className="muted small">직선식 50 °C = 119.25 Ω, 정밀식(IEC 60751) = {f(ptRcvd(50), 2)} Ω — 0~100 °C 사이에서 최대 약 0.4 °C 어긋나요.</p>
    </section>
  );
}
