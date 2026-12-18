// 탭 — %F.S. vs %R.D. 오차 띠(IN01)
import { useState } from 'react';
import { band, crossover } from './measure';
import { f } from './fmt';
import { Chart, COL, Errors, Legend, NumField, Out, Presets, Slider, Steps, useDraft } from './ui';

const CAP = 20; // 그래프 세로 끝(± % 읽음값)

export default function TabBand() {
  const s = useDraft({ fs: 100, aRd: 0, aFs: 1, bRd: 1, bFs: 0 });
  const [q, setQ] = useState(10);
  const FS = s.n.fs;
  const A = { rd: s.n.aRd, fs: s.n.aFs }, B = { rd: s.n.bRd, fs: s.n.bFs };
  const qq = Number.isFinite(FS) && FS > 0 ? Math.min(Math.max(q, FS / 200), FS) : q;
  const ra = band(qq, FS, A), rb = band(qq, FS, B);
  const load = (v: { fs: number; aRd: number; aFs: number; bRd: number; bFs: number }, flow: number) => { s.load(v); setQ(flow); };

  const okFs = Number.isFinite(FS) && FS > 0;
  const xs = okFs ? Array.from({ length: 121 }, (_, i) => FS * (0.02 + (0.98 * i) / 120)) : [];
  const pct = (sp: { rd: number; fs: number }) => xs.map((x) => { const r = band(x, FS, sp); return r.ok ? Math.min(CAP, r.pctRd) : NaN; });
  const pa = pct(A), pb = pct(B);
  const cx = crossover(FS, A);

  return (
    <section className="il-sec" aria-labelledby="il-band-h">
      <h2 id="il-band-h" className="il-h">같은 «±1 %» 가 왜 작은 유량에서 커질까</h2>
      <Presets items={[
        { label: '100 SLM · ±1 % FS', sub: 'IN01 → 10 SLM 에서 ±10 %', on: () => load({ fs: 100, aRd: 0, aFs: 1, bRd: 1, bFs: 0 }, 10) },
        { label: '50 SLM MFC 로 5 SLM', sub: 'IN01 현장 → ±0.5 SLM', on: () => load({ fs: 50, aRd: 0, aFs: 1, bRd: 1, bFs: 0 }, 5) },
        { label: '혼합 ±(0.5 % RD + 0.1 % FS)', sub: 'IN01 → 20 SLM 에서 같아짐', on: () => load({ fs: 100, aRd: 0.5, aFs: 0.1, bRd: 0, bFs: 1 }, 20) },
        { label: '200 SLM 에 40 SLM', sub: 'IN01 풀이 ① (A)·(C)', on: () => load({ fs: 200, aRd: 0, aFs: 1, bRd: 0.5, bFs: 0.2 }, 40) },
      ]} />
      <fieldset className="conv-box">
        <legend>계기와 두 사양</legend>
        <NumField id="il-b-fs" label="최대 눈금(풀스케일)" unit="SLM" value={s.d.fs} onChange={s.set('fs')} />
        <p className="il-spec-h"><span className="il-dot" style={{ background: COL.a }} aria-hidden="true" />사양 A — ±(읽음값 % + 풀스케일 %)</p>
        <div className="conv-row2">
          <NumField id="il-b-ard" label="A 읽음값" unit="% RD" value={s.d.aRd} onChange={s.set('aRd')} />
          <NumField id="il-b-afs" label="A 풀스케일" unit="% FS" value={s.d.aFs} onChange={s.set('aFs')} />
        </div>
        <p className="il-spec-h"><span className="il-dot" style={{ background: COL.b }} aria-hidden="true" />사양 B</p>
        <div className="conv-row2">
          <NumField id="il-b-brd" label="B 읽음값" unit="% RD" value={s.d.bRd} onChange={s.set('bRd')} />
          <NumField id="il-b-bfs" label="B 풀스케일" unit="% FS" value={s.d.bFs} onChange={s.set('bFs')} />
        </div>
      </fieldset>
      {okFs && <Slider id="il-b-q" label="지금 흘리는 유량" value={Number(qq.toPrecision(4))} min={FS / 200} max={FS} step={FS / 200} unit="SLM" onChange={setQ} fmt={(v) => f(v, 2)} />}
      {!ra.ok ? <Errors errors={ra.errors} /> : !rb.ok ? <Errors errors={rb.errors} /> : (
        <>
          <Out items={[
            { k: 'A 오차 폭', v: `±${f(ra.abs, 3)}`, u: 'SLM', id: 'il-band-a' },
            { k: 'A 읽음값 기준', v: `±${f(ra.pctRd, 2)}`, u: '%' },
            { k: 'B 오차 폭', v: `±${f(rb.abs, 3)}`, u: 'SLM' },
            { k: 'B 읽음값 기준', v: `±${f(rb.pctRd, 2)}`, u: '%' },
          ]} />
          <p className="il-say small">
            지금 {f(qq, 2)} SLM 에서 A 로는 <b>{f(qq - ra.abs, 3)}~{f(qq + ra.abs, 3)} SLM</b> 이 모두 «사양 안»이에요.
            {ra.pctRd > rb.pctRd * 1.05 ? ` 같은 유량에서 A 는 B 보다 ${f(ra.pctRd / rb.pctRd, 1)}배 넓어요.` : rb.pctRd > ra.pctRd * 1.05 ? ` 같은 유량에서 B 는 A 보다 ${f(rb.pctRd / ra.pctRd, 1)}배 넓어요.` : ''}
            {cx !== undefined && cx < FS ? ` A 의 두 몫은 ${f(cx, 2)} SLM(${f((cx / FS) * 100, 1)} % FS)에서 같아지고, 그 아래에서는 풀스케일 몫이 주인이에요.` : ''}
          </p>
          <figure className="il-fig">
            <Chart x={[0, FS]} y={[-CAP, CAP]} yLabel="± % 읽음값" xLabel="유량 SLM" height={210}
              aria={`유량에 따른 읽음값 기준 오차 띠. ${f(qq, 2)} SLM 에서 A ±${f(ra.pctRd, 2)} %, B ±${f(rb.pctRd, 2)} %`}
              areas={[{ xs, lo: pa.map((v) => -v), hi: pa, color: COL.band }]}
              series={[
                { xs, ys: pa, color: COL.a, width: 1.6 }, { xs, ys: pa.map((v) => -v), color: COL.a, width: 1.6 },
                { xs, ys: pb, color: COL.b, dash: '5 4' }, { xs, ys: pb.map((v) => -v), color: COL.b, dash: '5 4' },
              ]}
              vlines={[{ x: qq, label: `${f(qq, 1)}`, color: COL.ink }]}
              hlines={[{ y: 0, color: COL.axis, dash: '1 0' }]} />
            <Legend items={[{ color: COL.band, label: '사양 A 띠', fill: true }, { color: COL.b, label: '사양 B 경계', dash: true }]} />
            <figcaption className="muted small">세로축은 ±{CAP} % 에서 잘랐어요. 아주 작은 유량에서 % FS 띠는 끝없이 넓어져요.</figcaption>
          </figure>
          <Steps steps={[...ra.steps.map((l) => `A: ${l}`), ...rb.steps.map((l) => `B: ${l}`)]} formula="오차 폭 = 읽음값 × %RD + 최대 눈금 × %FS · 읽음값 기준 % = 오차 폭 ÷ 읽음값 × 100" />
        </>
      )}
    </section>
  );
}
