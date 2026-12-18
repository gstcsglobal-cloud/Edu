// 탭 — 교체 주기 비용 곡선(MN10): β·비용비 슬라이더 → 1,000 h 당 비용 곡선과 최적 주기
import { useMemo, useState } from 'react';
import { interval, blockRate, ageRate, type IntervalOk } from './interval';
import { f, fx } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, Slider, Steps, useDraft } from './ui';

export default function TabInterval() {
  const [beta, setBeta] = useState(2);
  const [ratio, setRatio] = useState(10);
  const d = useDraft({ Cp: 50, eta: 10000 });
  const Cf = d.n.Cp * ratio;
  const cmp = [0.2, 0.5, 1].map((k) => Math.round(d.n.eta * k));
  const r = interval({ Cp: d.n.Cp, Cf, eta: d.n.eta, beta, compare: cmp });
  const load = (b: number, rt: number, Cp: number, eta: number) => { setBeta(b); setRatio(rt); d.load({ Cp, eta }); };

  return (
    <Sec id="mn-iv" title="교체 주기 비용 곡선">
      <Presets items={[
        { label: '베어링 β 2 · 50 / 500', sub: 'MN10 풀이 ① → 3,162 h', on: () => load(2, 10, 50, 10000) },
        { label: 'β 2 · 40 / 640 · η 8,000', sub: 'MN10 q4 → 2,000 h', on: () => load(2, 16, 40, 8000) },
        { label: 'β 4 로 올리면', sub: 'MN10 → 0.43η', on: () => load(4, 10, 50, 10000) },
        { label: 'β 1 (우발 고장)', sub: '최적 주기 없음', on: () => load(1, 10, 50, 10000) },
      ]} />
      <Slider id="mn-iv-b" label="형상 모수 β" unit="" min={0.5} max={5} step={0.1} value={beta} onChange={setBeta} />
      <Slider id="mn-iv-r" label="비용비 Cf ÷ Cp" unit="배" min={1} max={50} step={1} value={ratio} onChange={setRatio} />
      <div className="conv-row2">
        <NumField id="mn-iv-cp" label="계획 교체 Cp" unit="만 원" value={d.d.Cp} onChange={d.set('Cp')} />
        <NumField id="mn-iv-eta" label="척도 모수 η" unit="h" value={d.d.eta} onChange={d.set('eta')} />
      </div>
      <p className="small muted">고장 1회 Cf = {f(d.n.Cp)} × {ratio} = <b>{f(Cf)}만 원</b>(정지 손실 포함)</p>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="최적 교체 주기 T⋆" value={Number.isFinite(r.tStar) ? f(r.tStar, 0) : '없음'} unit={Number.isFinite(r.tStar) ? 'h' : ''}
            sub={Number.isFinite(r.tStar) ? `= ${fx(r.tStar / d.n.eta, 2)}η · ${fx(r.rateStar, 1)}만 원 / 1,000 h` : 'β ≤ 1 — 정기 교체로 아낄 수 없어요'} testId="mn-iv-t" tone={Number.isFinite(r.tStar) ? 'ok' : 'bad'} />
          <p className="small mn-feedback">{r.verdict}</p>
          <CostPlot r={r} Cp={d.n.Cp} Cf={Cf} eta={d.n.eta} beta={beta} />
          <Out items={[
            ...r.rows.map((x) => ({ k: `T = ${f(x.T)} h`, v: fx(x.rate, 1), u: '만 원/1,000 h' })),
            { k: '고장 때만 교체', v: fx(r.runToFail, 1), u: '만 원/1,000 h' },
          ]} />
          <Steps steps={r.steps} formula="C(T) = (Cp + Cf·(T/η)^β) ÷ T,  T⋆ = η·(Cp ÷ ((β − 1)·Cf))^(1/β)" />
        </>
      )}
    </Sec>
  );
}

const W = 340, H = 240, L = 44, Rm = 10, T = 12, B = 36;

function CostPlot({ r, Cp, Cf, eta, beta }: { r: IntervalOk; Cp: number; Cf: number; eta: number; beta: number }) {
  const N = 70;
  const xs = useMemo(() => Array.from({ length: N }, (_, i) => eta * (0.04 + (1.46 * i) / (N - 1))), [eta]);
  const blk = xs.map((t) => blockRate(Cp, Cf, t, eta, beta));
  const age = useMemo(() => xs.map((t) => ageRate(Cp, Cf, t, eta, beta)), [xs, Cp, Cf, eta, beta]);
  const finite = [...blk, ...age, r.runToFail].filter(Number.isFinite);
  const yMin = 0;
  const ref = Number.isFinite(r.rateStar) ? r.rateStar : Math.min(...finite);
  const yMax = Math.min(Math.max(...finite), Math.max(ref * 3, r.runToFail * 1.4));
  const X = (t: number) => L + ((t - xs[0]) / (xs[N - 1] - xs[0])) * (W - L - Rm);
  const Y = (v: number) => T + (1 - (Math.min(v, yMax) - yMin) / (yMax - yMin)) * (H - T - B);
  const path = (vs: number[]) => vs.map((v, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)},${Y(v).toFixed(1)}`).join('');
  const yt = [0, 0.25, 0.5, 0.75, 1].map((k) => yMax * k);
  return (
    <figure className="mn-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`1,000 시간당 비용 곡선. 최적 ${Number.isFinite(r.tStar) ? `${f(r.tStar, 0)} 시간` : '없음'}`}>
        {yt.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - Rm} y1={Y(v)} y2={Y(v)} stroke="var(--line)" />
            <text x={L - 4} y={Y(v) + 3} fontSize="10" textAnchor="end" fill="var(--muted)">{f(v, v < 10 ? 1 : 0)}</text>
          </g>
        ))}
        {[0.25, 0.5, 0.75, 1, 1.25, 1.5].map((k) => (
          <text key={k} x={X(k * eta)} y={H - B + 14} fontSize="10" textAnchor="middle" fill="var(--muted)">{k}η</text>
        ))}
        <line x1={L} x2={W - Rm} y1={Y(r.runToFail)} y2={Y(r.runToFail)} stroke="var(--muted)" strokeDasharray="5 4" />
        <text x={W - Rm} y={Y(r.runToFail) - 4} fontSize="10" textAnchor="end" fill="var(--muted)">고장 때만</text>
        <path d={path(age)} fill="none" stroke="var(--deep)" strokeWidth="1.5" strokeDasharray="2 3" />
        <path d={path(blk)} fill="none" stroke="var(--accent)" strokeWidth="2.2" />
        {Number.isFinite(r.tStar) && r.tStar <= xs[N - 1] && (
          <g>
            <line x1={X(r.tStar)} x2={X(r.tStar)} y1={Y(r.rateStar)} y2={H - B} stroke="var(--ok)" strokeDasharray="3 3" />
            <circle cx={X(r.tStar)} cy={Y(r.rateStar)} r="5" fill="var(--ok)" />
            <text x={X(r.tStar) + 6} y={Y(r.rateStar) + 14} fontSize="10" fill="var(--ok)">T⋆</text>
          </g>
        )}
        <text x={(L + W - Rm) / 2} y={H - 6} fontSize="11" textAnchor="middle" fill="var(--text)">교체 주기 T</text>
        <text x={12} y={(T + H - B) / 2} fontSize="11" textAnchor="middle" fill="var(--text)" transform={`rotate(-90 12 ${(T + H - B) / 2})`}>만 원 / 1,000 h</text>
      </svg>
      <figcaption>실선: 최소 수리 주기 교체(레슨 식) · 점선(보라): 연령 교체(고장 나면 새것) · 회색 파선: 고장 때만 교체. 바닥이 평평하면 주기를 다른 정비에 맞춰 옮겨도 손해가 작아요.</figcaption>
    </figure>
  );
}
