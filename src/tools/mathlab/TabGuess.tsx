// 탭 — 어림 퀴즈(MA01): 레슨 양으로 만든 문제, 보기는 자릿수만 다르다.
import { useMemo, useState } from 'react';
import { makeRound, optLabel } from './quiz';
import { Verdict } from './ui';

const N = 8;

export default function TabGuess() {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const round = useMemo(() => makeRound(seed, N), [seed]);
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const score = picks.filter((p, i) => p === round[i].correct).length;
  const q = round[idx];
  const picked = picks[idx];

  const answer = (i: number) => { if (picked === undefined) setPicks((p) => { const c = [...p]; c[idx] = i; return c; }); };
  const again = () => { setSeed(Math.floor(Math.random() * 1e9)); setIdx(0); setPicks([]); };

  return (
    <section className="mth-sec" aria-labelledby="mth-g-h">
      <h2 id="mth-g-h" className="mth-h">어림 퀴즈 — 자릿수만 빠르게</h2>
      <p className="muted small" style={{ margin: 0 }}>계산기 없이, 둥근 수로 «대충 얼마?»를 먼저 잡아요. 0 하나 빠뜨리면 10배예요.</p>
      <div className="mth-meta" aria-live="polite"><span>{idx + 1} / {N} 문제</span><span>맞힌 수 {score}</span></div>
      <p className="mth-q" id="mth-g-q">{q.prompt}</p>
      <div className="mth-opts" role="group" aria-labelledby="mth-g-q">
        {q.options.map((o, i) => {
          const cls = picked === undefined ? '' : i === q.correct ? ' right' : i === picked ? ' wrong' : '';
          return (
            <button key={i} type="button" className={`mth-opt${cls}`} disabled={picked !== undefined} onClick={() => answer(i)}
              aria-label={`${optLabel(o)} ${q.unit}${picked !== undefined && i === q.correct ? ' (정답)' : ''}`}>
              {optLabel(o)}{q.unit && <small> {q.unit}</small>}
            </button>
          );
        })}
      </div>
      {picked !== undefined && (
        <>
          {picked === q.correct
            ? <Verdict tone="ok">맞아요 — 참값 {optLabel(q.exact)} {q.unit}</Verdict>
            : <Verdict tone="bad">{Math.abs(picked - q.correct) === 1 ? '10배' : Math.abs(picked - q.correct) === 2 ? '100배' : '1,000배'} 어긋났어요 — 참값 {optLabel(q.exact)} {q.unit}</Verdict>}
          <ol className="step-lines mth-steps">{q.rough.map((l, i) => <li key={i}>{l}</li>)}</ol>
          {idx < N - 1
            ? <button type="button" className="btn btn-wide" onClick={() => setIdx(idx + 1)}>다음 문제</button>
            : (
              <>
                <Verdict tone={score >= 6 ? 'ok' : score >= 4 ? 'mid' : 'bad'}>한 판 끝 — {N}문제 중 {score}개 맞혔어요.</Verdict>
                <button type="button" className="btn btn-wide" onClick={again}>새 판</button>
              </>
            )}
        </>
      )}
    </section>
  );
}
