// 탭 — 트렌드 퍼즐(IN20): 고장 장면 여섯 개의 트렌드 → 원인 맞히기 + 기록이 숨기는 것(에일리어싱·필터·평균)
import { useState } from 'react';
import { getLessonMeta } from '../../content/load';
import { alias, avgHide, filterTrip, maLag, PUZZLES } from './trend';
import { f } from './fmt';
import { Chart, COL, Errors, Legend, NumField, Out, Presets, Steps, useDraft } from './ui';

const LINE_COL = [COL.a, COL.b];

export default function TabTrend() {
  return (<><Puzzle /><Hidden /></>);
}

function Puzzle() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const p = PUZZLES[i];
  const answer = (k: number) => {
    if (pick !== null) return;
    setPick(k);
    setScore((s) => ({ right: s.right + (k === p.answer ? 1 : 0), done: s.done + 1 }));
  };
  const next = () => { setPick(null); setI((k) => (k + 1) % PUZZLES.length); };
  // 정답이 늘 같은 자리면 외워서 맞힌다 — 장면마다 보기 순서를 돌린다(정답 번호 k 는 원래 순서 그대로)
  const order = p.choices.map((_, j) => (j + i) % p.choices.length);
  const x0 = p.xs[0], x1 = p.xs[p.xs.length - 1];
  return (
    <section className="il-sec" aria-labelledby="il-tr-h">
      <h2 id="il-tr-h" className="il-h">트렌드 퍼즐 {i + 1} / {PUZZLES.length} — 이 모양의 원인은?</h2>
      <p className="il-story">{p.prompt}</p>
      {p.panels.map((pn, k) => {
        const all = pn.lines.flatMap((l) => l.ys).filter(Number.isFinite);
        const lo = pn.lo ?? Math.min(...all), hi = pn.hi ?? Math.max(...all);
        const pad = pn.lo === undefined ? (hi - lo) * 0.1 || 1 : 0;
        return (
          <figure key={k} className="il-fig">
            <Chart x={[x0, x1]} y={[lo - pad, hi + pad]} yLabel={`${pn.title} ${pn.unit}`} xLabel={p.xLabel} height={k === 0 ? 180 : 140}
              aria={`${pn.title} 트렌드(${p.xLabel} 단위). ${pn.lines.map((l) => l.label).join(', ')}`}
              series={pn.lines.map((l, j) => ({ xs: p.xs, ys: l.ys, color: LINE_COL[j] ?? COL.c, dash: l.dash ? '5 4' : undefined, width: 1.8 }))}
              hlines={pn.hlines?.map((h) => ({ y: h.y, label: h.label, color: COL.bad }))}
              vlines={p.events?.map((e) => ({ x: e.x, label: e.label }))} />
            {pn.lines.length > 1 && <Legend items={pn.lines.map((l, j) => ({ color: LINE_COL[j] ?? COL.c, label: l.label, dash: l.dash }))} />}
          </figure>
        );
      })}
      <div className="il-answers il-answers-1" role="group" aria-label="원인 고르기">
        {order.map((k) => {
          const c = p.choices[k];
          const cls = pick !== null ? (k === p.answer ? ' is-right' : k === pick ? ' is-wrong' : '') : '';
          return (
            <button key={c} type="button" className={`chip-btn il-ans${cls}`} aria-pressed={pick === k} onClick={() => answer(k)} disabled={pick !== null && k !== pick && k !== p.answer}>
              {c}{pick !== null && k === p.answer ? ' ✓' : pick === k ? ' ✗' : ''}
            </button>
          );
        })}
      </div>
      {pick !== null && (
        <div className={`il-feedback ${pick === p.answer ? 'is-ok' : 'is-bad'}`} role="status">
          <p><b>{pick === p.answer ? '맞았어요!' : `아쉬워요 — 정답은 «${p.choices[p.answer]}».`}</b> 모양: <b>{p.shape}</b>. {p.why}</p>
          <p className="small">
            더 읽기:{' '}
            {p.lessons.map((id, k) => { const m = getLessonMeta(id); return <span key={id}>{k > 0 && ' · '}<a href={`#/lesson/${id}`}>{id}{m ? ` ${m.title}` : ''}</a></span>; })}
          </p>
        </div>
      )}
      <div className="il-quiz-foot">
        <span className="small muted">맞힌 문제 {score.right} / {score.done}</span>
        <button type="button" className="btn" onClick={next} disabled={pick === null}>다음 장면</button>
      </div>
      <p className="muted small">첫 가름: 같은 공정을 보는 <b>다른 계기</b>도 같이 움직였나? 혼자만 움직였다면 센서·배선부터. 그림은 연습용으로 만든 모양이에요(실제 값 아님).</p>
    </section>
  );
}

function Hidden() {
  const a = useDraft({ per: 4, smp: 5 });
  const ft = useDraft({ y0: 50, y1: 100, trip: 90, tau: 10, N: 10, dt: 1 });
  const av = useDraft({ peak: 20, dur: 5, win: 60 });
  const al = alias(a.n.per, a.n.smp);
  const fr = filterTrip(ft.n.y0, ft.n.y1, ft.n.trip, ft.n.tau);
  return (
    <section className="il-sec" aria-labelledby="il-hd-h">
      <h2 id="il-hd-h" className="il-h">기록이 숨기는 것 — 샘플링·필터·평균</h2>
      <Presets items={[
        { label: '4 s 물결을 5 s 마다', sub: 'IN20 풀이 ① → 20 s 가짜 물결', on: () => a.load({ per: 4, smp: 5 }) },
        { label: 'τf 10 s · 트립 90 %', sub: 'IN20 풀이 ② → 16.1 s', on: () => ft.load({ y0: 50, y1: 100, trip: 90, tau: 10, N: 10, dt: 1 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>샘플링 — 나이퀴스트(f_s &gt; 2f)</legend>
        <div className="conv-row2">
          <NumField id="il-hd-per" label="실제 물결 주기" unit="s" value={a.d.per} onChange={a.set('per')} />
          <NumField id="il-hd-smp" label="기록 간격" unit="s" value={a.d.smp} onChange={a.set('smp')} />
        </div>
        {!al.ok ? <Errors errors={al.errors} /> : (
          <>
            <Out items={[{ k: '나이퀴스트', v: al.nyquistOk ? '만족' : '불만족' }, { k: '트렌드에 보이는 주기', v: Number.isFinite(al.period) ? f(al.period, 2) : '평평', u: Number.isFinite(al.period) ? 's' : '', id: 'il-hd-alias' }]} />
            <Steps steps={al.steps} />
          </>
        )}
      </fieldset>
      <fieldset className="conv-box">
        <legend>필터·이동평균 — 부드러운 만큼 늦다</legend>
        <div className="il-row3">
          <NumField id="il-hd-y0" label="처음" unit="%" value={ft.d.y0} onChange={ft.set('y0')} />
          <NumField id="il-hd-y1" label="계단 뒤" unit="%" value={ft.d.y1} onChange={ft.set('y1')} />
          <NumField id="il-hd-trip" label="트립 설정" unit="%" value={ft.d.trip} onChange={ft.set('trip')} />
        </div>
        <NumField id="il-hd-tau" label="1차 필터 시상수 τf" unit="s" value={ft.d.tau} onChange={ft.set('tau')} />
        {!fr.ok ? <Errors errors={fr.errors} /> : (
          <>
            <Out items={[{ k: '트립까지 늦음', v: f(fr.t, 1), u: 's', id: 'il-hd-ft' }, { k: '공정 안전 시간 30 s 의 기준 15 s', v: fr.t <= 15 ? '안' : '넘음' }]} />
            <Steps steps={fr.steps} formula="y = y₀ + (y₁ − y₀)(1 − e^(−t/τf)) → t = τf × ln((y₁ − y₀) ÷ (y₁ − 설정))" />
          </>
        )}
        <div className="conv-row2">
          <NumField id="il-hd-N" label="이동평균 점 수" unit="점" value={ft.d.N} onChange={ft.set('N')} />
          <NumField id="il-hd-dt" label="점 간격" unit="s" value={ft.d.dt} onChange={ft.set('dt')} />
        </div>
        <p className="il-say small">이동평균 늦음 ≈ ({f(ft.n.N, 0)} − 1) ÷ 2 × {f(ft.n.dt, 2)} = <b>{f(maLag(ft.n.N, ft.n.dt), 2)} s</b>. 안전 신호에는 필터를 최소로(IN19 반응 시간).</p>
      </fieldset>
      <fieldset className="conv-box">
        <legend>평균 저장이 짧은 사건을 흐린다</legend>
        <div className="il-row3">
          <NumField id="il-hd-pk" label="튄 높이" unit="%" value={av.d.peak} onChange={av.set('peak')} />
          <NumField id="il-hd-du" label="튄 시간" unit="s" value={av.d.dur} onChange={av.set('dur')} />
          <NumField id="il-hd-wi" label="평균 창" unit="s" value={av.d.win} onChange={av.set('win')} />
        </div>
        <p className="il-say small">평균에 남는 크기 = {f(av.n.peak, 2)} × {f(av.n.dur, 2)} ÷ {f(av.n.win, 2)} = <b>{f(avgHide(av.n.peak, av.n.dur, av.n.win), 2)} %</b> — 거의 안 보여요. 평균과 함께 최대·최소도 저장하고, 사건 분석은 원본으로.</p>
      </fieldset>
    </section>
  );
}
