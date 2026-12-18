// 탭 — 갈바닉 쌍 게임(어느 쪽이 녹나 · 면적비로 빠르기), 면적비 계산(MT12 풀이 ②), 전지 전압(표준 전위)
import { useMemo, useState } from 'react';
import { areaEffect, cell, E0, makeRound, metal, SERIES } from './galv';
import { f, g, rng, shuffle } from './fmt';
import { Errors, Hero, NumField, Presets, Sec, Steps, useDraft } from './ui';

const N = 6;

export default function TabGalv() {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const rounds = useMemo(() => { const r = rng(seed); return Array.from({ length: N }, () => makeRound(r)); }, [seed]);
  const [idx, setIdx] = useState(0);
  const [pick1, setPick1] = useState<string | null>(null);
  const [pick2, setPick2] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const q = rounds[idx];
  const done = idx >= N;
  const order = useMemo(() => (q ? shuffle([q.a, q.b], rng(seed + idx)) : []), [q, seed, idx]);
  const dangerOpts = useMemo(() => shuffle([true, false], rng(seed * 7 + idx)), [seed, idx]);
  const area = (id: string) => (id === q.a ? q.areaA : q.areaB);
  const answer1 = (id: string) => { if (pick1) return; setPick1(id); if (id === q.anode) setScore((s) => s + 1); };
  const answer2 = (v: boolean) => { if (pick2 !== null) return; setPick2(v); if (v === q.danger) setScore((s) => s + 1); };
  const next = () => { setIdx((i) => i + 1); setPick1(null); setPick2(null); };
  const restart = () => { setSeed(Math.floor(Math.random() * 1e9)); setIdx(0); setPick1(null); setPick2(null); setScore(0); };

  const ar = useDraft({ Ac: 10, Aa: 500, ic: 10 });
  const ra = areaEffect(ar.n.Ac, ar.n.Aa, ar.n.ic);
  const [ea, setEa] = useState('cu');
  const [eb, setEb] = useState('fe');
  const rc = cell(ea, eb);

  let feedback: { text: string; rate?: string } | null = null;
  if (q && pick1 && pick2 !== null) {
    const an = metal(q.anode), ca = metal(q.anode === q.a ? q.b : q.a);
    const Aa = area(an.id), Ac = area(ca.id);
    const r = areaEffect(Ac, Aa, 10, an.id === 'cs' || an.id === 'ci');
    feedback = {
      text: `${an.name}이(가) 계열에서 더 활성 쪽 → 애노드(녹음). 캐소드 ${ca.name} ${f(Ac)} cm² / 애노드 ${f(Aa)} cm² = ${g(Ac / Aa, 3)} → ${Ac > Aa ? '작은 애노드 + 큰 캐소드 = 빠르다(위험)' : '큰 애노드 + 작은 캐소드 = 느린 편'}.`,
      rate: r.ok ? (r.rate !== undefined ? `레슨 가정(캐소드 10 µA/cm²)이면 애노드 ${g(r.ia, 3)} µA/cm² ≈ ${g(r.rate, 2)} mm/년` : `레슨 가정이면 애노드 ${g(r.ia, 3)} µA/cm²(철이 아니라 mm/년 환산은 생략)`) : undefined,
    };
  }

  return (
    <>
      <Sec id="mt-gg" title="갈바닉 쌍 게임 — 어느 쪽이 녹나, 얼마나 빨리">
        <div className="mt-meta" aria-live="polite"><span>{done ? '끝' : `${idx + 1} / ${N} 판`}</span><span>점수 {score} / {N * 2}</span></div>
        {done ? (
          <div className="mt-res" role="status">
            <b>한 판 끝 — {N * 2}문제 중 {score}개 맞혔어요.</b>
            <p className="small">기억할 두 줄: ① 계열에서 활성 쪽이 녹는다(부동태 스테인리스·티타늄·흑연은 귀한 쪽) ② 작은 애노드 + 큰 캐소드 = 위험 — 애노드만 칠하지 않는다.</p>
            <button type="button" className="btn btn-wide" onClick={restart}>새 판</button>
          </div>
        ) : (
          <>
            <p className="small">물(세정수)이 묻은 곳에서 두 금속이 맞닿아 있어요.</p>
            <div className="mt-pair">
              {order.map((id) => (
                <div key={id} className="mt-metal"><b>{metal(id).name}</b><span className="small">{metal(id).part} · {f(area(id))} cm²</span></div>
              ))}
            </div>
            <p className="calc-label">① 어느 쪽이 녹나요(애노드)?</p>
            <div className="mt-quiz-opts">
              {order.map((id) => (
                <button key={id} type="button" className={`mt-opt${pick1 ? (id === q.anode ? ' right' : id === pick1 ? ' wrong' : '') : ''}`} aria-pressed={pick1 === id} disabled={!!pick1 && pick1 !== id && id !== q.anode}
                  onClick={() => answer1(id)}>{metal(id).name}{pick1 && id === q.anode ? ' — 정답(녹는 쪽)' : pick1 === id ? ' — 아니에요' : ''}</button>
              ))}
            </div>
            {pick1 && (
              <>
                <p className="calc-label">② 넓이를 보면, 녹는 쪽은 빠를까요?</p>
                <div className="mt-quiz-opts">
                  {dangerOpts.map((v) => (
                    <button key={String(v)} type="button" className={`mt-opt${pick2 !== null ? (v === q.danger ? ' right' : v === pick2 ? ' wrong' : '') : ''}`} aria-pressed={pick2 === v}
                      onClick={() => answer2(v)}>{v ? '빠르다 — 위험한 짝' : '느린 편 — 덜 위험'}{pick2 !== null && v === q.danger ? ' ✓' : ''}</button>
                  ))}
                </div>
              </>
            )}
            {feedback && (
              <div className="mt-res" role="status">
                <span className="small">{feedback.text}</span>
                {feedback.rate && <span className="small muted">{feedback.rate}</span>}
                <button type="button" className="btn btn-wide" onClick={next}>{idx + 1 < N ? '다음 판' : '결과 보기'}</button>
              </div>
            )}
          </>
        )}
        <details>
          <summary className="small">갈바닉 계열(대략, 흐르는 바닷물·상온)</summary>
          <ol className="small">
            {[...new Set(SERIES.map((m) => m.rank))].map((rk) => <li key={rk}>{SERIES.filter((m) => m.rank === rk).map((m) => m.name).join(' · ')}</li>)}
          </ol>
          <p className="small muted">위가 활성(녹기 쉬움), 아래가 귀한 쪽. 같은 줄끼리는 짝짓지 않았어요.</p>
        </details>
      </Sec>

      <Sec id="mt-ga" title="면적비가 만드는 차이(MT12 풀이 ②)">
        <Presets items={[
          { label: '경우 A', sub: '스테인리스 볼트 10 cm² + 탄소강 판 500 cm² → 0.0023', on: () => ar.load({ Ac: 10, Aa: 500, ic: 10 }) },
          { label: '경우 B', sub: '탄소강 볼트 10 cm² + 스테인리스 판 500 cm² → 5.8', on: () => ar.load({ Ac: 500, Aa: 10, ic: 10 }) },
        ]} />
        <div className="mt-row3">
          <NumField id="mt-ga-c" label="캐소드(귀한 쪽) 넓이" unit="cm²" value={ar.d.Ac} onChange={ar.set('Ac')} />
          <NumField id="mt-ga-a" label="애노드(탄소강) 넓이" unit="cm²" value={ar.d.Aa} onChange={ar.set('Aa')} />
          <NumField id="mt-ga-i" label="캐소드가 받는 전류 밀도(가정)" unit="µA/cm²" value={ar.d.ic} onChange={ar.set('ic')} />
        </div>
        {!ra.ok ? <Errors errors={ra.errors} /> : (
          <>
            <Hero label="탄소강 애노드가 얇아지는 속도" value={g(ra.rate!, 2)} unit="mm/년" sub={ra.danger ? '작은 애노드 + 큰 캐소드 — 위험' : '큰 애노드 + 작은 캐소드 — 덜 위험'} tone={ra.danger ? 'bad' : 'ok'} testId="mt-ga-rate" />
            <Steps steps={ra.steps} formula="애노드 전류 밀도 = (캐소드 전류 밀도 × 캐소드 넓이) ÷ 애노드 넓이 · 철 1 µA/cm² ≈ 0.0116 mm/년" />
          </>
        )}
      </Sec>

      <Sec id="mt-gv" title="두 금속을 이으면 생기는 전압(표준 전위)">
        <div className="mt-row3">
          {([['A', ea, setEa], ['B', eb, setEb]] as const).map(([k, v, set]) => (
            <label key={k} className="conv-field" htmlFor={`mt-gv-${k}`}>
              <span className="calc-label">금속 {k}</span>
              <select id={`mt-gv-${k}`} className="sim-input" value={v} onChange={(e) => set(e.target.value)}>
                {E0.map((x) => <option key={x.id} value={x.id}>{x.name} {x.E > 0 ? '+' : x.E < 0 ? '−' : ''}{f(Math.abs(x.E), 2)} V</option>)}
              </select>
            </label>
          ))}
        </div>
        {!rc.ok ? <Errors errors={rc.errors} /> : (
          <>
            <Hero label="전지 전압" value={f(rc.V, 2)} unit="V" sub={`${rc.anode}이(가) 애노드(녹음)`} testId="mt-gv-v" />
            <Steps steps={rc.steps} formula="E(전지) = E(캐소드) − E(애노드)" />
          </>
        )}
        <p className="muted small">표준 전위는 이온 1 mol/L·25 °C 의 이론값 — 현장 순서는 위의 갈바닉 계열(부동태 막 포함)로 봐요.</p>
      </Sec>
    </>
  );
}
