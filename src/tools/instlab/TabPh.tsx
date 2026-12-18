// 탭 — pH 전극 2점 교정(IN11): 버퍼 두 점 → 기울기 %·오프셋 mV 판정, 시료 pH
import { nernst, phCal, PH_DEFAULT } from './ph';
import { f, sf } from './fmt';
import { Badge, Chart, COL, Errors, Hero, Legend, NumField, Out, Presets, Steps, useDraft } from './ui';

export default function TabPh() {
  const p = useDraft({ ph1: 7, e1: -6, ph2: 4, e2: 165, t: 25, s: 60, lo: PH_DEFAULT.slopeLo, hi: PH_DEFAULT.slopeHi, rep: PH_DEFAULT.slopeReplace, off: PH_DEFAULT.offsetMax });
  const c = { slopeLo: p.n.lo, slopeHi: p.n.hi, slopeReplace: p.n.rep, offsetMax: p.n.off };
  const r = phCal(p.n.ph1, p.n.e1, p.n.ph2, p.n.e2, p.n.t, Number.isFinite(p.n.s) ? p.n.s : undefined, c);
  const th = Number.isFinite(p.n.t) ? nernst(p.n.t) : nernst(25);
  const xs = [0, 14];
  const ideal = xs.map((x) => -th * (x - 7));
  const cal = r.ok ? xs.map((x) => r.offset - r.slope * (x - 7)) : [NaN, NaN];
  const ex = (o: Partial<Record<'ph1' | 'e1' | 'ph2' | 'e2' | 't' | 's', number>>) => p.load(o);

  return (
    <section className="il-sec" aria-labelledby="il-ph-h">
      <h2 id="il-ph-h" className="il-h">pH 전극 2점 교정 — 기울기와 오프셋이 건강 진단서</h2>
      <Presets items={[
        { label: 'pH 7.00 −6.0 · 4.00 +165.0', sub: 'IN11 풀이 ① → 96.3 %, pH 5.84', on: () => ex({ ph1: 7, e1: -6, ph2: 4, e2: 165, t: 25, s: 60 }) },
        { label: 'pH 7.00 −8 · 4.01 +160', sub: 'MN09 풀이 ① → 95.0 %, pH 5.08', on: () => ex({ ph1: 7, e1: -8, ph2: 4.01, e2: 160, t: 25, s: 100 }) },
        { label: '오염·노화 전극', sub: '연습값 — 기울기 약 85 %', on: () => ex({ ph1: 7, e1: -4, ph2: 4, e2: 147, t: 25, s: 60 }) },
        { label: '오프셋 이동', sub: '연습값 — 기준 전극 의심', on: () => ex({ ph1: 7, e1: 32, ph2: 4, e2: 205, t: 25, s: 60 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>버퍼 두 점(교정 온도)</legend>
        <div className="conv-row2">
          <NumField id="il-p-ph1" label="버퍼 ① pH" unit="pH" value={p.d.ph1} onChange={p.set('ph1')} />
          <NumField id="il-p-e1" label="버퍼 ① 전압" unit="mV" value={p.d.e1} onChange={p.set('e1')} />
        </div>
        <div className="conv-row2">
          <NumField id="il-p-ph2" label="버퍼 ② pH" unit="pH" value={p.d.ph2} onChange={p.set('ph2')} />
          <NumField id="il-p-e2" label="버퍼 ② 전압" unit="mV" value={p.d.e2} onChange={p.set('e2')} />
        </div>
        <div className="conv-row2">
          <NumField id="il-p-t" label="온도" unit="°C" value={p.d.t} onChange={p.set('t')} />
          <NumField id="il-p-s" label="시료 전압" unit="mV" value={p.d.s} onChange={p.set('s')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="전극 기울기" value={f(r.slopePct, 1)} unit="%" tone={r.slopeVerdict === 'ok' && r.offsetOk ? 'ok' : r.slopeVerdict === 'replace' ? 'bad' : 'mid'}
            sub={<>{f(r.slope, 2)} mV/pH (이론 {f(r.theory, 2)}) · 오프셋 {sf(r.offset, 1)} mV</>} testId="il-ph-slope" />
          <p className="il-verdict">
            <Badge ok={r.slopeVerdict === 'ok'} yes="기울기 정상" no={r.slopeVerdict === 'clean' ? '기울기 낮음' : r.slopeVerdict === 'replace' ? '교체 검토' : '기울기 이상'} />
            <Badge ok={r.offsetOk} yes="오프셋 통과" no="오프셋 벗어남" />
          </p>
          <p className="il-say small">{r.verdict}</p>
          {r.samplePh !== undefined && (
            <Out items={[{ k: '시료 pH(교정 반영)', v: f(r.samplePh, 2), id: 'il-ph-sample' }, { k: '교정 없이 보면', v: f(r.rawPh!, 2) }]} />
          )}
          <figure className="il-fig">
            <Chart x={[0, 14]} y={[-450, 450]} yLabel="전압 mV" xLabel="pH" height={200}
              aria={`pH 와 전압 직선. 교정 직선 기울기 ${f(r.slope, 1)} mV/pH, 오프셋 ${f(r.offset, 1)} mV`}
              series={[{ xs, ys: ideal, color: COL.axis, dash: '5 4', width: 1.6 }, { xs, ys: cal, color: COL.a }]}
              hlines={[{ y: 0, color: COL.axis, dash: '1 0' }]}
              vlines={[{ x: 7, color: COL.axis }]}
              dots={[
                { x: p.n.ph1, y: p.n.e1, color: COL.b }, { x: p.n.ph2, y: p.n.e2, color: COL.b },
                ...(r.samplePh !== undefined ? [{ x: r.samplePh, y: p.n.s, color: COL.c, label: `시료 ${f(r.samplePh, 2)}` }] : []),
              ]} />
            <Legend items={[{ color: COL.a, label: '교정 직선' }, { color: COL.axis, label: `이상 전극(0 mV·${f(th, 2)})`, dash: true }]} />
          </figure>
          <Steps steps={r.steps} formula="기울기(%) = 실측 mV/pH ÷ 이론(25 °C 59.16) × 100 · pH = 7 − (E − E₇) ÷ 기울기" />
        </>
      )}
      <fieldset className="conv-box">
        <legend>판정 기준(제조사·사이트 기준으로 바꿔 넣어요)</legend>
        <div className="conv-row2">
          <NumField id="il-p-lo" label="정상 기울기 하한" unit="%" value={p.d.lo} onChange={p.set('lo')} />
          <NumField id="il-p-hi" label="정상 기울기 상한" unit="%" value={p.d.hi} onChange={p.set('hi')} />
        </div>
        <div className="conv-row2">
          <NumField id="il-p-rep" label="교체 검토 아래" unit="%" value={p.d.rep} onChange={p.set('rep')} />
          <NumField id="il-p-off" label="오프셋 허용 ±" unit="mV" value={p.d.off} onChange={p.set('off')} />
        </div>
        <p className="muted small conv-hint">기본값: 기울기 95~102 % 정상·90 % 아래 교체 검토(IN11·chem L17), 오프셋 ±15 mV(MN09 판정 예). MN09 는 95~105 %·±15~30 mV 를 예로 들어요 — 범위는 제조사 기준을 따라요.</p>
      </fieldset>
    </section>
  );
}
