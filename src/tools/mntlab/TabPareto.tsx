// 탭 — 파레토 차트(MN12): 고장 기록 붙여 넣기 → 건수·정지 시간 파레토 · 대당 비교
import { useState } from 'react';
import { parseRecords, pareto, compareSites, SAMPLE_SUMMARY, SAMPLE_RECORDS, type PasteMode, type ParetoOk } from './pareto';
import { f, fx } from './fmt';
import { Errors, Hero, NumField, Presets, Sec, Seg, Steps, useDraft } from './ui';

export default function TabPareto() {
  const [mode, setMode] = useState<PasteMode>('summary');
  const [txt, setTxt] = useState(SAMPLE_SUMMARY);
  const [by, setBy] = useState<'count' | 'hours'>('count');
  const p = parseRecords(txt, mode);
  const useBy = by === 'hours' && !p.hasHours ? 'count' : by;
  const r = pareto(p.cats, useBy, useBy === 'count' ? '건' : 'h');
  const c = useDraft({ na: 60, ua: 40, nb: 20, ub: 10 });
  const cs = compareSites({ n: c.n.na, uy: c.n.ua }, { n: c.n.nb, uy: c.n.ub });

  return (
    <>
      <Sec id="mn-pa" title="파레토 — 무엇부터 줄일까">
        <Presets items={[
          { label: '설비군 1년 BM 120건', sub: 'MN12 풀이 ① (요약표)', on: () => { setMode('summary'); setTxt(SAMPLE_SUMMARY); } },
          { label: '고장 기록 10줄', sub: '한 줄 = 1건(가상)', on: () => { setMode('records'); setTxt(SAMPLE_RECORDS); } },
        ]} />
        <Seg label="붙여 넣는 모양" value={mode} options={[{ v: 'summary', label: '요약: 이름, 건수, 건당 h' }, { v: 'records', label: '기록: 이름, 정지 h' }]} onChange={setMode} />
        <label className="conv-field" htmlFor="mn-pa-in">
          <span className="calc-label">{mode === 'summary' ? '한 줄에 «고장 종류, 건수, 건당 정지 시간(없어도 됨)»' : '한 줄에 고장 한 건 «고장 종류, 정지 시간(없어도 됨)» — 같은 이름끼리 모아요'}. 스프레드시트에서 복사해도 돼요.</span>
          <textarea id="mn-pa-in" className="mn-text" value={txt} onChange={(e) => setTxt(e.target.value)} rows={7} spellCheck={false} />
        </label>
        {p.bad.length > 0 && <Errors errors={[`읽지 못한 줄 ${p.bad.length}개(머리줄이면 괜찮아요): ${p.bad.slice(0, 3).join(' / ')}`]} />}
        <Seg label="무엇으로 줄 세우나" value={useBy} options={[{ v: 'count', label: '건수' }, { v: 'hours', label: p.hasHours ? '정지 시간' : '정지 시간(값 없음)' }]} onChange={(v) => p.hasHours || v === 'count' ? setBy(v) : undefined} />
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label={`1등 — ${r.rows[0].name}`} value={fx(r.rows[0].pct, 1)} unit="%" sub={`${useBy === 'count' ? '건수' : '정지 시간'} 합 ${f(r.total, 2)} ${useBy === 'count' ? '건' : 'h'} · 누적 80 % 까지 ${r.vitalCount}종류`} testId="mn-pa-top" />
            <ParetoChart r={r} unit={useBy === 'count' ? '건' : 'h'} />
            <Steps steps={r.steps} />
            {p.hasHours && <p className="small mn-feedback">건수와 정지 시간의 1등이 다를 수 있어요 — «건수» 목표면 잦은 것, «가동률» 목표면 오래 멈추게 하는 것부터.</p>}
          </>
        )}
      </Sec>

      <Sec id="mn-cmp" title="두 사이트 비교 — 대당·기간당으로">
        <Presets items={[{ label: 'A 40대 60건 · B 10대 20건', sub: 'MN12 → 1.5 vs 2.0, 흔들림 0.49', on: () => c.load({ na: 60, ua: 40, nb: 20, ub: 10 }) }]} />
        <div className="conv-row2">
          <NumField id="mn-cmp-na" label="A 고장 건수" unit="건" value={c.d.na} onChange={c.set('na')} />
          <NumField id="mn-cmp-ua" label="A 대·년" unit="대·년" value={c.d.ua} onChange={c.set('ua')} />
        </div>
        <div className="conv-row2">
          <NumField id="mn-cmp-nb" label="B 고장 건수" unit="건" value={c.d.nb} onChange={c.set('nb')} />
          <NumField id="mn-cmp-ub" label="B 대·년" unit="대·년" value={c.d.ub} onChange={c.set('ub')} />
        </div>
        {!cs.ok ? <Errors errors={cs.errors} /> : (
          <>
            <p className="small mn-feedback" aria-live="polite">
              {cs.sigmas < 2 ? `차이가 우연 흔들림의 ${fx(cs.sigmas, 1)}배 — 이 정도는 우연일 수 있어요. 기간을 늘려 더 모아요.` : `차이가 우연 흔들림의 ${fx(cs.sigmas, 1)}배 — 우연만으로 보기는 어려워요. 원인을 찾아볼 만해요.`}
            </p>
            <Steps steps={cs.steps} formula="대당 고장 = 건수 ÷ (대수 × 년), 우연 흔들림 ≈ ±√건수" />
          </>
        )}
      </Sec>
    </>
  );
}

function ParetoChart({ r, unit }: { r: ParetoOk; unit: string }) {
  const W = 340, rowH = 30, top = 22, L = 96, Rm = 12;
  const H = top + r.rows.length * rowH + 8;
  const max = Math.max(...r.rows.map((x) => x.value));
  const bw = W - L - Rm;
  const X = (v: number) => L + (v / max) * bw;
  const C = (pct: number) => L + (pct / 100) * bw;
  const pts = r.rows.map((x, i) => `${C(x.cum).toFixed(1)},${(top + i * rowH + rowH / 2).toFixed(1)}`).join(' ');
  return (
    <figure className="mn-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`파레토: ${r.rows.map((x) => `${x.name} ${f(x.value, 2)}${unit} 누적 ${fx(x.cum, 1)}%`).join(', ')}`}>
        <text x={4} y={12} fontSize="10" fill="var(--muted)">누적 →</text>
        {[0, 50, 80, 100].map((p) => (
          <g key={p}>
            <line x1={C(p)} x2={C(p)} y1={top - 4} y2={H - 6} stroke={p === 80 ? 'var(--flame-fill)' : 'var(--line)'} strokeDasharray={p === 80 ? '4 3' : undefined} />
            <text x={C(p)} y={12} fontSize="10" textAnchor={p === 100 ? 'end' : 'middle'} fill={p === 80 ? 'var(--flame)' : 'var(--muted)'}>{p}%</text>
          </g>
        ))}
        {r.rows.map((x, i) => {
          const y = top + i * rowH;
          return (
            <g key={x.name}>
              <text x={L - 6} y={y + rowH / 2 + 4} fontSize="11" textAnchor="end" fill="var(--text)" fontWeight={x.vital ? 700 : 400}>{x.name.length > 8 ? x.name.slice(0, 8) + '…' : x.name}</text>
              <rect x={L} y={y + 5} width={Math.max(1, X(x.value) - L)} height={rowH - 10} rx="3" fill={x.vital ? 'var(--accent)' : 'var(--line-strong)'} />
              <text x={Math.min(X(x.value) + 4, W - 70)} y={y + rowH / 2 + 4} fontSize="10" fill="var(--text)">{f(x.value, 1)}{unit}</text>
            </g>
          );
        })}
        <polyline points={pts} fill="none" stroke="var(--flame-fill)" strokeWidth="1.6" />
        {r.rows.map((x, i) => (
          <g key={`c${i}`}>
            <circle cx={C(x.cum)} cy={top + i * rowH + rowH / 2} r="3.5" fill="var(--panel)" stroke="var(--flame)" strokeWidth="1.6" />
          </g>
        ))}
      </svg>
      <figcaption>막대: 종류별 {unit === '건' ? '건수' : '정지 시간'}(큰 것부터, 진한 막대 = 누적 80 % 까지) · 주황 선과 ○: 누적 %. «기타»는 관례대로 맨 아래.</figcaption>
    </figure>
  );
}
