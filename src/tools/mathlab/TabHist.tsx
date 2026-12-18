// 탭 — 히스토그램(MA22): 값 붙여 넣기 → 평균·중앙값·s·정규 곡선, 그리고 «오늘 값이 평소 폭 안인가».
import { useMemo, useState } from 'react';
import { autoWidth, bins, f, g, normalPdf, parseValues, stats, statSteps } from './calc';
import { Axes, Fig, lin, PAD, W, H } from './plot';
import { NumField, Out, Presets, Steps, useDraft, Verdict } from './ui';

const CO = '48, 52, 50, 47, 53, 49, 51, 50, 46, 54';

export default function TabHist() {
  const [text, setText] = useState(CO);
  const [auto, setAuto] = useState(true);
  const o = useDraft({ w: 2, nv: 54 });
  const { xs, bad } = useMemo(() => parseValues(text), [text]);
  const st = stats(xs);
  const width = auto ? autoWidth(xs) : o.n.w;
  const bs = bins(xs, width);

  let fig = null;
  if (st && bs.length) {
    const lo = Math.min(bs[0].lo, st.mean - 3 * st.s), hi = Math.max(bs[bs.length - 1].hi, st.mean + 3 * st.s);
    const peak = st.s > 0 ? xs.length * width * normalPdf(st.mean, st.mean, st.s) : 0;
    const cmax = Math.max(...bs.map((b) => b.count), peak) * 1.15;
    const x = lin(lo, hi, PAD.l, W - PAD.r, 6);
    const y = lin(0, cmax, H - PAD.b, PAD.t, 4);
    let d = '';
    if (st.s > 0) for (let i = 0; i <= 100; i++) { const v = lo + ((hi - lo) * i) / 100; d += `${i ? 'L' : 'M'}${x(v).toFixed(1)},${y(xs.length * width * normalPdf(v, st.mean, st.s)).toFixed(1)}`; }
    const nv = o.n.nv;
    fig = (
      <Fig title={`히스토그램 — ${st.n}개, 평균 ${g(st.mean, 4)}, s ${g(st.s, 3)}`}
        caption="막대 = 칸마다 개수, 곡선 = 같은 평균·s 의 정규 분포, 점선 = 평균 ± 2s, 빨간 선 = 판정할 값.">
        <Axes x={x} y={y} xLabel="값" yLabel="개수" />
        {bs.map((b) => (
          <g key={b.lo}>
            <rect x={x(b.lo) + 1} y={y(b.count)} width={Math.max(0, x(b.hi) - x(b.lo) - 2)} height={y(0) - y(b.count)} fill="#93c5fd" stroke="var(--accent)" />
            {b.count > 0 && <text x={(x(b.lo) + x(b.hi)) / 2} y={y(b.count) - 3} textAnchor="middle" className="mth-lbl">{b.count}</text>}
          </g>
        ))}
        {d && <path d={d} className="mth-flame" />}
        <line x1={x(st.mean)} x2={x(st.mean)} y1={y(0)} y2={y(cmax)} stroke="var(--text)" strokeWidth={1.5} />
        <text x={x(st.mean) + 3} y={PAD.t + 10} className="mth-lbl">x̄</text>
        {[st.lo2, st.hi2].map((v) => <line key={v} x1={x(v)} x2={x(v)} y1={y(0)} y2={y(cmax)} className="mth-dash" />)}
        <text x={x(st.lo2) + 3} y={PAD.t + 24} className="mth-lbl">−2s</text>
        <text x={x(st.hi2) - 3} y={PAD.t + 24} textAnchor="end" className="mth-lbl">+2s</text>
        {Number.isFinite(nv) && nv >= lo && nv <= hi && <line x1={x(nv)} x2={x(nv)} y1={y(0)} y2={y(cmax)} className="mth-bad" />}
      </Fig>
    );
  }
  const nv = o.n.nv;
  const inside = st && Number.isFinite(nv) ? nv >= st.lo2 && nv <= st.hi2 : undefined;

  return (
    <section className="mth-sec" aria-labelledby="mth-hs-h">
      <h2 id="mth-hs-h" className="mth-h">히스토그램 — 평균·산포·분포</h2>
      <Presets items={[
        { label: '배기 CO 10개', sub: 'MA22 → 평균 50.0, s 2.58', on: () => { setText(CO); setAuto(true); o.load({ nv: 54 }); } },
      ]} />
      <fieldset className="conv-box">
        <legend>측정값</legend>
        <label className="conv-field" htmlFor="mth-hs-text">
          <span className="calc-label">값 붙여 넣기(쉼표·공백·줄바꿈으로 나눔 — 천 단위 쉼표는 빼고)</span>
          <textarea id="mth-hs-text" className="mth-text" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <label className="conv-toggle"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> 칸 너비 저절로({f(autoWidth(xs), 4)})</label>
        {!auto && <NumField id="mth-hs-w" label="칸 너비" unit="" value={o.d.w} onChange={o.set('w')} />}
        <NumField id="mth-hs-nv" label="판정할 새 값" unit="" value={o.d.nv} onChange={o.set('nv')} />
      </fieldset>
      {bad.length > 0 && <p className="warn small" role="alert">숫자가 아닌 {bad.length}개는 뺐어요: {bad.slice(0, 5).join(', ')}{bad.length > 5 ? ' …' : ''}</p>}
      {!st ? <p className="warn small" role="alert">값을 두 개 이상 넣어 주세요.</p> : (
        <>
          <Out items={[
            { k: '개수 n', v: String(st.n) },
            { k: '평균 x̄', v: g(st.mean, 4), id: 'mth-hs-mean' },
            { k: '중앙값', v: g(st.median, 4) },
            { k: '표준편차 s', v: g(st.s, 3), id: 'mth-hs-s' },
            { k: '범위', v: `${g(st.min, 4)} ~ ${g(st.max, 4)}` },
            { k: '평소 폭 x̄ ± 2s', v: `${g(st.lo2, 3)} ~ ${g(st.hi2, 3)}` },
          ]} />
          {inside !== undefined && (inside
            ? <Verdict tone="ok">{g(nv, 4)} 은 평소 폭 안이에요 — 한 번으로는 «올랐다»고 말할 수 없어요.</Verdict>
            : <Verdict tone="mid">{g(nv, 4)} 은 평소 폭(± 2s) 밖이에요 — 다시 재 보고, 같은 시각의 다른 값(O₂·유량)과 함께 봐요.</Verdict>)}
          {fig}
          <Steps steps={statSteps(st)} formula="x̄ = Σx ÷ n, s = √(Σ(x − x̄)² ÷ (n − 1))" />
        </>
      )}
    </section>
  );
}
