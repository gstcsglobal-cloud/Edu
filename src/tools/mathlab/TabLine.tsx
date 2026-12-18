// 탭 — 직선 맞추기(MA08·MA10): 점 위에 직선을 손으로 끌어 맞추고, 최소제곱 답과 견준다.
import { useRef, useState } from 'react';
import { f, g, leastSquares, LINE_SETS, reachX, sseOf } from './calc';
import { Axes, Fig, Handle, lin, logs, PAD, W, H } from './plot';
import { Out, Seg, Steps, Verdict } from './ui';

export default function TabLine() {
  const [sid, setSid] = useState(LINE_SETS[0].id);
  const s = LINE_SETS.find((z) => z.id === sid)!;
  const ll = !!s.loglog;
  const T = (v: number) => (ll ? Math.log10(v) : v);
  const X = s.xs.map(T), Y = s.ys.map(T);
  const xLo = ll ? 800 : 0;
  const XL = T(ll ? 800 : 0), XR = T(s.xMax);
  const ybar = Y.reduce((a, b) => a + b, 0) / Y.length;
  const [ends, setEnds] = useState<[number, number]>([ybar, ybar]);
  const [show, setShow] = useState(false);
  const svg = useRef<SVGSVGElement>(null);

  const x = ll ? logs(xLo, s.xMax, PAD.l, W - PAD.r) : lin(0, s.xMax, PAD.l, W - PAD.r, 7);
  const y = ll ? logs(s.yMin, s.yMax, H - PAD.b, PAD.t) : lin(s.yMin, s.yMax, H - PAD.b, PAD.t, 5);
  const Ymin = T(s.yMin), Ymax = T(s.yMax);
  const clampY = (v: number) => Math.min(Ymax, Math.max(Ymin, v));
  const pxX = (Xv: number) => x(ll ? 10 ** Xv : Xv);
  const pxY = (Yv: number) => y(ll ? 10 ** Yv : Yv);
  const invY = (py: number) => T(y.inv(py));

  const a = (ends[1] - ends[0]) / (XR - XL);
  const b = ends[0] - a * XL;
  const fit = leastSquares(X, Y)!;
  const mine = sseOf(X, Y, a, b);
  const score = Math.min(100, (fit.sse / Math.max(mine, 1e-12)) * 100);

  const pick = (id: string) => {
    const z = LINE_SETS.find((q) => q.id === id)!;
    const ZY = z.ys.map((v) => (z.loglog ? Math.log10(v) : v));
    const m = ZY.reduce((p, q) => p + q, 0) / ZY.length;
    setSid(id); setEnds([m, m]); setShow(false);
  };
  const setEnd = (i: 0 | 1, v: number) => setEnds((e) => (i === 0 ? [clampY(v), e[1]] : [e[0], clampY(v)]));
  const stepY = (Ymax - Ymin) / 100;
  const yTxt = (Yv: number) => `${g(ll ? 10 ** Yv : Yv, 3)} ${s.yUnit}`;
  const slopeName = ll ? '기울기(지수 n)' : '기울기';
  const slopeUnit = ll ? '' : `${s.yUnit}/${s.xUnit}`;

  return (
    <section className="mth-sec" aria-labelledby="mth-ln-h">
      <h2 id="mth-ln-h" className="mth-h">직선 맞추기 — 끌어서 기울기 읽기</h2>
      <Seg label="자료 고르기" value={sid} options={LINE_SETS.map((z) => ({ v: z.id, label: z.label }))} onChange={pick} cols={1} />
      <p className="muted small" style={{ margin: 0 }}>{s.sub}. 양 끝 점을 위아래로 끌어(또는 화살표 키) 점들 한가운데를 지나게 맞춰 보세요.</p>
      <Fig title={`${s.label} 그래프와 내 직선`} svgRef={svg}
        caption={ll ? '양로그 눈금: 가로·세로가 모두 10배씩 같은 간격이에요.' : show ? '파란 선 = 내 직선, 초록 선 = 최소제곱 직선.' : '파란 선 = 내 직선.'}>
        <Axes x={x} y={y} xLabel={`${s.xName} (${s.xUnit})`} yLabel={`${s.yName} (${s.yUnit})`} />
        {s.alarm !== undefined && (
          <g aria-hidden="true">
            <line x1={x(xLo)} x2={x(s.xMax)} y1={y(s.alarm)} y2={y(s.alarm)} className="mth-bad" />
            <text x={x(xLo) + 4} y={y(s.alarm) - 4} className="mth-lbl">경보 {s.alarm} {s.yUnit}</text>
          </g>
        )}
        {show && <line x1={pxX(XL)} x2={pxX(XR)} y1={pxY(fit.a * XL + fit.b)} y2={pxY(fit.a * XR + fit.b)} className="mth-good" />}
        <line x1={pxX(XL)} x2={pxX(XR)} y1={pxY(ends[0])} y2={pxY(ends[1])} className="mth-curve" />
        {s.xs.map((xv, i) => <circle key={i} cx={x(xv)} cy={y(s.ys[i])} r={4} className="mth-pt" />)}
        <Handle svgRef={svg} x={pxX(XL)} y={pxY(ends[0])} label="내 직선 왼쪽 끝" valueText={yTxt(ends[0])} orientation="vertical"
          onDrag={(p) => setEnd(0, invY(p.y))} onKey={(dx, dy, big) => setEnd(0, ends[0] + (dy || dx) * stepY * (big ? 10 : 1))} />
        <Handle svgRef={svg} x={pxX(XR)} y={pxY(ends[1])} label="내 직선 오른쪽 끝" valueText={yTxt(ends[1])} orientation="vertical"
          onDrag={(p) => setEnd(1, invY(p.y))} onKey={(dx, dy, big) => setEnd(1, ends[1] + (dy || dx) * stepY * (big ? 10 : 1))} />
      </Fig>
      <Out items={[
        { k: `내 ${slopeName}`, v: g(a, 3), u: slopeUnit, id: 'mth-ln-a' },
        ll ? { k: '내 계수 k (y = k·xⁿ)', v: g(10 ** b, 3) } : { k: '내 절편', v: g(b, 3), u: s.yUnit },
        { k: '잔차 제곱합(내 직선)', v: g(mine, 3) },
        { k: '맞춤 점수', v: f(score, 0), u: '/ 100' },
      ]} />
      {s.alarm !== undefined && a > 0 && <p className="muted small" style={{ margin: 0 }}>내 직선으로는 {s.alarm} {s.yUnit} 에 <b>{f(reachX(a, b, s.alarm), 1)}{s.xUnit}째</b> 닿아요.</p>}
      <button type="button" className="btn btn-wide" aria-expanded={show} onClick={() => setShow(!show)}>{show ? '최소제곱 직선 숨기기' : '최소제곱 직선 보기'}</button>
      {show && (
        <>
          <p className="calc-ref small mth-formula" data-testid="mth-ln-ls"><b>최소제곱</b> {ll ? `n = ${fit.a.toFixed(2)}, k = ${g(10 ** fit.b, 3)} ${s.yUnit}` : `y = ${g(fit.a, 4)}x ${fit.b < 0 ? '−' : '+'} ${g(Math.abs(fit.b), 4)}`} · R² = {f(fit.r2, 4)}</p>
          {score >= 90
            ? <Verdict tone="ok">손으로 거의 맞췄어요 — 맞춤 점수 {f(score, 0)}</Verdict>
            : <Verdict tone="mid">내 직선의 잔차 제곱합이 최소제곱의 {g(mine / Math.max(fit.sse, 1e-12), 2)}배예요 — 초록 선 쪽으로 더 끌어 보세요.</Verdict>}
          {s.alarm !== undefined && <p className="muted small" style={{ margin: 0 }}>최소제곱 직선으로는 <b>{f(reachX(fit.a, fit.b, s.alarm), 1)}{s.xUnit}째</b>(지금 추세가 이어지면).</p>}
          <table className="mth-table">
            <caption className="muted small">점마다 잔차(실제 − 최소제곱 직선){ll ? ' — log₁₀ 값' : ''}</caption>
            <thead><tr><th scope="col">{s.xName}</th><th scope="col">{s.yName}</th><th scope="col">잔차</th></tr></thead>
            <tbody>{s.xs.map((xv, i) => <tr key={i}><td>{g(xv, 4)}</td><td>{g(s.ys[i], 4)}</td><td>{fit.residuals[i] >= 0 ? '+' : '−'}{g(Math.abs(fit.residuals[i]) < 1e-12 ? 0 : Math.abs(fit.residuals[i]), 2)}</td></tr>)}</tbody>
          </table>
          <Steps formula={ll ? 'log y = n·log x + log k — 양로그 기울기 = 지수' : 'a = Σ(x − x̄)(y − ȳ) ÷ Σ(x − x̄)², b = ȳ − a·x̄'} steps={[
            `${ll ? 'log₁₀ x 의 ' : ''}평균 x̄ = ${g(fit.xbar, 4)}, ${ll ? 'log₁₀ y 의 ' : ''}평균 ȳ = ${g(fit.ybar, 4)}`,
            `Σ(x − x̄)(y − ȳ) = ${g(fit.sxy, 4)}, Σ(x − x̄)² = ${g(fit.sxx, 4)}`,
            `a = ${g(fit.sxy, 4)} ÷ ${g(fit.sxx, 4)} = ${g(fit.a, 4)}`,
            `b = ${g(fit.ybar, 4)} − ${g(fit.a, 4)} × ${g(fit.xbar, 4)} = ${g(fit.b, 4)}`,
            `잔차 제곱합 = ${g(fit.sse, 3)} (이보다 작게 맞추는 직선은 없어요)`,
          ]} />
        </>
      )}
    </section>
  );
}
