// 탭 — 교정 기록표 판정(IN02): as-found·as-left, 허용 오차, 합격/불합격, 영점·스팬 짐작, 교정 주기
import { useState } from 'react';
import { calibrate, driftInterval } from './measure';
import { f, sf } from './fmt';
import { Badge, Chart, COL, Errors, Hero, Legend, NumField, Presets, Seg, Steps, parse, show, useDraft } from './ui';

const UNITS = [{ v: 'kPa', label: 'kPa' }, { v: 'Pa', label: 'Pa' }, { v: '°C', label: '°C' }, { v: '%', label: '%' }] as const;
type Unit = (typeof UNITS)[number]['v'];
interface Row { ref: string; found: string; left: string }
const fivePoints = (lo: number, hi: number): Row[] => [0, 0.25, 0.5, 0.75, 1].map((p) => ({ ref: show(lo + (hi - lo) * p), found: '', left: '' }));

export default function TabCal() {
  const r = useDraft({ lrv: 0, urv: 200, tol: 0.5 });
  const [unit, setUnit] = useState<Unit>('kPa');
  const [rows, setRows] = useState<Row[]>(() => fivePoints(0, 200).map((x, i) => ({ ...x, found: ['0.3', '50.9', '101.5', '152.1', '202.7'][i] })));
  const setCell = (i: number, k: keyof Row) => (v: string) => setRows((p) => p.map((row, j) => (j === i ? { ...row, [k]: v } : row)));

  const pts = rows.map((x) => ({ ref: parse(x.ref), found: parse(x.found), left: x.left.trim() === '' ? undefined : parse(x.left) }));
  const res = calibrate(r.n.lrv, r.n.urv, r.n.tol, pts, unit);
  const byRef = new Map(res.ok ? res.rows.map((x) => [x.ref, x]) : []);

  const example1 = () => { r.load({ lrv: 0, urv: 200, tol: 0.5 }); setUnit('kPa'); setRows(fivePoints(0, 200).map((x, i) => ({ ...x, found: ['0.3', '50.9', '101.5', '152.1', '202.7'][i] }))); };
  const example1Left = () => { example1(); setRows((p) => p.map((x, i) => ({ ...x, left: ['0.0', '50.1', '100.1', '149.9', '200.2'][i] }))); };
  const exampleDp = () => { r.load({ lrv: -50, urv: 50, tol: 1 }); setUnit('Pa'); setRows(fivePoints(-50, 50).map((x, i) => ({ ...x, found: ['-49.6', '-24.4', '0.5', '25.6', '50.4'][i] }))); };

  return (
    <>
      <section className="il-sec" aria-labelledby="il-cal-h">
        <h2 id="il-cal-h" className="il-h">교정 기록표 — 적고, 판정하고, 원인 짐작</h2>
        <Presets items={[
          { label: '0~200 kPa · ±0.5 %', sub: 'IN02 풀이 ① as-found', on: example1 },
          { label: '같은 계기 + as-left', sub: '조정 뒤 값(연습값)', on: example1Left },
          { label: '−50~+50 Pa 차압', sub: '스팬 100 Pa(연습값)', on: exampleDp },
          { label: '빈 5점 표', sub: '0·25·50·75·100 %', on: () => setRows(fivePoints(r.n.lrv, r.n.urv)) },
        ]} />
        <fieldset className="conv-box">
          <legend>계기 범위와 허용</legend>
          <Seg label="단위" value={unit} options={UNITS} onChange={setUnit} />
          <div className="il-row3">
            <NumField id="il-c-lrv" label="하한" unit={unit} value={r.d.lrv} onChange={r.set('lrv')} />
            <NumField id="il-c-urv" label="상한" unit={unit} value={r.d.urv} onChange={r.set('urv')} />
            <NumField id="il-c-tol" label="허용 ±" unit="% 스팬" value={r.d.tol} onChange={r.set('tol')} />
          </div>
          <button type="button" className="btn btn-wide" onClick={() => setRows(fivePoints(r.n.lrv, r.n.urv))}>범위로 5점 기준 다시 채우기(지시값 지움)</button>
        </fieldset>

        <div className="il-table-wrap">
          <table className="il-table il-cal-table">
            <caption className="muted small">지시값을 넣으면 그 줄이 바로 판정돼요. as-left 는 조정 뒤에 적어요(비워 둬도 돼요).</caption>
            <thead><tr><th scope="col">기준({unit})</th><th scope="col">as-found</th><th scope="col">as-left</th><th scope="col">% 스팬</th></tr></thead>
            <tbody>
              {rows.map((row, i) => {
                const rr = byRef.get(parse(row.ref));
                const hasFound = Number.isFinite(parse(row.found));
                return (
                  <tr key={i}>
                    <td><input className="il-cell" aria-label={`${i + 1}번 점 기준값`} inputMode="decimal" value={row.ref} onChange={(e) => setCell(i, 'ref')(e.target.value)} /></td>
                    <td><input className="il-cell" aria-label={`${i + 1}번 점 as-found 지시값`} inputMode="decimal" value={row.found} onChange={(e) => setCell(i, 'found')(e.target.value)} /></td>
                    <td><input className="il-cell" aria-label={`${i + 1}번 점 as-left 지시값`} inputMode="decimal" value={row.left} onChange={(e) => setCell(i, 'left')(e.target.value)} /></td>
                    <td className="il-cal-v">
                      {rr && hasFound ? (
                        <>
                          <span className="il-num">{sf(rr.errPct, 2)}</span> <Badge ok={rr.pass} yes="합격" no="불합격" />
                          {rr.leftPct !== undefined && <span className="il-left small">left {sf(rr.leftPct, 2)} {rr.leftPass ? '✓' : '✗'}</span>}
                        </>
                      ) : <span className="muted small">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!res.ok ? <Errors errors={res.errors} /> : (
          <>
            <Hero label="as-found 판정" value={res.foundPass ? '합격' : '불합격'} unit="" tone={res.foundPass ? 'ok' : 'bad'}
              sub={<>허용 ±{f(res.tolAbs, 4)} {unit}{res.leftPass !== undefined && <> · as-left {res.leftPass ? '합격' : '불합격'}</>}</>} testId="il-cal-verdict" />
            <p className="il-say small"><b>짐작.</b> {res.advice}</p>
            <figure className="il-fig">
              <Chart x={[r.n.lrv, r.n.urv]} y={yRange(res.rows.flatMap((x) => [x.errPct, x.leftPct ?? 0]), r.n.tol)} yLabel="오차 % 스팬" xLabel={`기준 ${unit}`} height={190}
                aria={`점마다의 오차. 허용 ±${f(r.n.tol, 2)} % 스팬. as-found ${res.rows.map((x) => sf(x.errPct, 2)).join(', ')} %`}
                areas={[{ xs: [r.n.lrv, r.n.urv], lo: [-r.n.tol, -r.n.tol], hi: [r.n.tol, r.n.tol], color: '#dcfce7' }]}
                hlines={[{ y: r.n.tol, label: `+${f(r.n.tol, 2)}`, color: COL.c }, { y: -r.n.tol, label: `−${f(r.n.tol, 2)}`, color: COL.c }, { y: 0, color: COL.axis, dash: '1 0' }]}
                series={[
                  { xs: [...res.rows].sort((a, b) => a.ref - b.ref).map((x) => x.ref), ys: [...res.rows].sort((a, b) => a.ref - b.ref).map((x) => x.errPct), color: COL.b },
                  ...(res.leftPass !== undefined ? [{ xs: [...res.rows].sort((a, b) => a.ref - b.ref).map((x) => x.ref), ys: [...res.rows].sort((a, b) => a.ref - b.ref).map((x) => x.leftPct ?? NaN), color: COL.a, dash: '5 4' }] : []),
                ]}
                dots={res.rows.map((x) => ({ x: x.ref, y: x.errPct, color: x.pass ? COL.b : COL.bad }))} />
              <Legend items={[{ color: '#dcfce7', label: '허용 띠', fill: true }, { color: COL.b, label: 'as-found' }, ...(res.leftPass !== undefined ? [{ color: COL.a, label: 'as-left', dash: true }] : [])]} />
            </figure>
            <Steps steps={res.steps} formula="오차(% 스팬) = (지시 − 기준) ÷ 스팬 × 100 · 스팬 = 상한 − 하한" />
          </>
        )}
      </section>
      <Drift />
    </>
  );
}

function yRange(vals: number[], tol: number): [number, number] {
  const m = Math.max(tol * 1.6, ...vals.filter(Number.isFinite).map((v) => Math.abs(v) * 1.15));
  return [-m, m];
}

function Drift() {
  const d = useDraft({ y1: 0.15, y2: 0.14, y3: 0.16, tol: 0.5 });
  const r = driftInterval([d.n.y1, d.n.y2, d.n.y3], d.n.tol);
  return (
    <section className="il-sec" aria-labelledby="il-drift-h">
      <h2 id="il-drift-h" className="il-h">as-found 추세로 교정 주기 정하기</h2>
      <Presets items={[
        { label: '0.15·0.14·0.16 %', sub: 'IN02 풀이 ② → 약 3.3 년', on: () => d.load({ y1: 0.15, y2: 0.14, y3: 0.16, tol: 0.5 }) },
        { label: '해마다 0.6 %', sub: 'IN02 풀이 ② (3) → 약 10 개월', on: () => d.load({ y1: 0.6, y2: 0.6, y3: 0.6, tol: 0.5 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>해마다 교정, as-left 를 0 으로 맞춰 왔을 때 50 % 점의 as-found</legend>
        <div className="il-row3">
          <NumField id="il-d-1" label="1년 차" unit="%" value={d.d.y1} onChange={d.set('y1')} />
          <NumField id="il-d-2" label="2년 차" unit="%" value={d.d.y2} onChange={d.set('y2')} />
          <NumField id="il-d-3" label="3년 차" unit="%" value={d.d.y3} onChange={d.set('y3')} />
        </div>
        <NumField id="il-d-tol" label="허용 ±" unit="% 스팬" value={d.d.tol} onChange={d.set('tol')} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="허용에 닿는 시간" value={r.years >= 2 ? `약 ${f(r.years, 1)}` : `약 ${f(r.months, 0)}`} unit={r.years >= 2 ? '년' : '개월'}
            tone={r.years >= 1 ? 'ok' : 'bad'} sub={r.years >= 1 ? '1년 주기면 여유가 있어요(늘리는 것은 위험도·불확도와 같이 판단).' : '1년 주기면 as-found 가 매번 허용 밖 — 주기를 이보다 짧게, 또는 드리프트 원인을 고쳐요.'} />
          <Steps steps={r.steps} />
        </>
      )}
    </section>
  );
}
