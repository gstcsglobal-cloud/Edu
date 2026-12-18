// 치수 읽기 퀴즈(DR03) — 치수 기호·척도·인치 환산·공차 누적. 문제와 채점은 dims.ts.
import { useId, useState } from 'react';
import { DIM_QUESTIONS, checkNum, type DimQ, type Shape } from './dims';
import { Steps } from './ui';

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

export default function TabDims() {
  const [order, setOrder] = useState(() => shuffle(DIM_QUESTIONS.map((_, i) => i)));
  const [pos, setPos] = useState(0);
  const [score, setScore] = useState({ right: 0, tried: 0 });
  const q = DIM_QUESTIONS[order[pos]];
  const next = () => {
    if (pos + 1 >= order.length) { setOrder(shuffle(DIM_QUESTIONS.map((_, i) => i))); setPos(0); }
    else setPos(pos + 1);
  };
  const onResult = (ok: boolean) => setScore((s) => ({ right: s.right + (ok ? 1 : 0), tried: s.tried + 1 }));
  return (
    <section className="dl-sec" aria-labelledby="dl-dim-h">
      <div className="dl-row-between">
        <h2 id="dl-dim-h" className="dl-h">문제 {pos + 1} / {order.length}</h2>
        <span className="small muted" aria-live="polite">맞힘 {score.right} / {score.tried}</span>
      </div>
      <figure className="dl-fig"><DimFigure shape={q.shape} label={q.label} /></figure>
      <QuestionBody key={`${q.id}-${pos}`} q={q} onResult={onResult} />
      <button type="button" className="btn btn-primary btn-wide" onClick={next}>다음 문제 →</button>
      <p className="small muted">숫자는 언제나 실물 크기 — «숫자가 그림을 이긴다». 그림은 자로 재지 않아요.</p>
    </section>
  );
}

function QuestionBody({ q, onResult }: { q: DimQ; onResult: (ok: boolean) => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const [input, setInput] = useState('');
  const [done, setDone] = useState<boolean | null>(null);
  const id = useId();
  if (q.type === 'choice') {
    return (
      <>
        <p className="dl-q">{q.question}</p>
        <div className="dl-choices" role="radiogroup" aria-label="보기">
          {q.options.map((o, i) => {
            const st = pick === null ? '' : i === q.answer ? ' is-ok' : i === pick ? ' is-bad' : ' is-dim';
            return (
              <button key={i} type="button" role="radio" aria-checked={pick === i} className={`dl-choice${st}`}
                onClick={() => { if (pick === null) { setPick(i); onResult(i === q.answer); } }}>{o}</button>
            );
          })}
        </div>
        {pick !== null && <p className={`dl-verdict ${pick === q.answer ? 'is-ok' : 'is-bad'}`} role="status"><b>{pick === q.answer ? '✓ 맞아요. ' : '✗ 정답은 «' + q.options[q.answer] + '». '}</b>{q.why}</p>}
      </>
    );
  }
  const submit = () => {
    if (done !== null) return;
    const r = checkNum(q, input);
    if (r === null) return;
    setDone(r); onResult(r);
  };
  const empty = checkNum(q, input) === null;
  return (
    <>
      <p className="dl-q">{q.question}</p>
      <div className="dl-answer">
        <label className="conv-field" htmlFor={id}>
          <span className="calc-label">내 답</span>
          <span className="conv-input-wrap">
            <input id={id} className="sim-input conv-input" inputMode="decimal" value={input} disabled={done !== null}
              onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />
            <span className="conv-unit">{q.unit}</span>
          </span>
        </label>
        <button type="button" className="btn btn-primary" disabled={done !== null || empty} onClick={submit}>확인</button>
      </div>
      {done !== null && (
        <>
          <p className={`dl-verdict ${done ? 'is-ok' : 'is-bad'}`} role="status"><b>{done ? '✓ 맞아요.' : '✗ 다시 봐요.'}</b> 정답 {q.answer} {q.unit}</p>
          <Steps steps={q.steps} />
        </>
      )}
    </>
  );
}

/** 문제 옆 작은 도면 조각 — 치수선·치수 보조선·화살표(가는 실선) + 치수 글자 */
function DimFigure({ shape, label }: { shape: Shape; label: string }) {
  const ink = '#111827';
  const arrow = (x: number, y: number, dir: 1 | -1, vert = false) => vert
    ? <path d={`M${x},${y} L${x - 3},${y + 8 * dir} L${x + 3},${y + 8 * dir} z`} fill={ink} />
    : <path d={`M${x},${y} L${x + 8 * dir},${y - 3} L${x + 8 * dir},${y + 3} z`} fill={ink} />;
  const hDim = (x1: number, x2: number, y: number, yFrom: number) => (
    <g stroke={ink} strokeWidth="0.9">
      <line x1={x1} y1={yFrom} x2={x1} y2={y - 4} /><line x1={x2} y1={yFrom} x2={x2} y2={y - 4} />
      <line x1={x1} y1={y} x2={x2} y2={y} />
      {arrow(x1, y, 1)}{arrow(x2, y, -1)}
      <text x={(x1 + x2) / 2} y={y - 5} fontSize="14" fontWeight="700" textAnchor="middle" stroke="none" fill={ink}>{label}</text>
    </g>
  );
  const box = (
    <svg viewBox="0 0 240 120" className="dl-dimfig" role="img" aria-label={`도면 조각: ${label}`}>
      {shape === 'hole' && <>
        <rect x="40" y="40" width="160" height="70" fill="none" stroke={ink} strokeWidth="2.4" />
        <circle cx="120" cy="75" r="22" fill="none" stroke={ink} strokeWidth="2.4" />
        <line x1="90" y1="75" x2="150" y2="75" stroke={ink} strokeWidth="0.8" strokeDasharray="10 2 2 2" />
        <line x1="120" y1="45" x2="120" y2="105" stroke={ink} strokeWidth="0.8" strokeDasharray="10 2 2 2" />
        {hDim(98, 142, 22, 75)}
      </>}
      {shape === 'arc' && <>
        <path d="M40,110 L40,40 L150,40 A40,40 0 0 1 190,80 L190,110 Z" fill="none" stroke={ink} strokeWidth="2.4" />
        <g stroke={ink} strokeWidth="0.9"><line x1="150" y1="80" x2="178" y2="52" />{<path d="M178,52 L170,55 L174,59 z" fill={ink} />}</g>
        <text x="190" y="40" fontSize="14" fontWeight="700" fill={ink}>{label}</text>
        <circle cx="150" cy="80" r="1.8" fill={ink} />
      </>}
      {shape === 'ball' && <>
        <circle cx="120" cy="72" r="34" fill="none" stroke={ink} strokeWidth="2.4" />
        {hDim(86, 154, 22, 72)}
      </>}
      {shape === 'square' && <>
        <rect x="40" y="52" width="160" height="40" fill="none" stroke={ink} strokeWidth="2.4" />
        <line x1="40" y1="52" x2="80" y2="92" stroke={ink} strokeWidth="0.8" /><line x1="80" y1="52" x2="40" y2="92" stroke={ink} strokeWidth="0.8" />
        {hDim(40, 200, 30, 52)}
        <text x="120" y="112" fontSize="11" textAnchor="middle" fill="#5b6472">(긴 막대 — 끝 단면이 정사각형)</text>
      </>}
      {shape === 'plate' && <>
        <rect x="30" y="60" width="180" height="14" fill="none" stroke={ink} strokeWidth="2.4" />
        <g stroke={ink} strokeWidth="0.9"><line x1="120" y1="60" x2="150" y2="30" /><line x1="150" y1="30" x2="180" y2="30" /></g>
        <path d="M120,60 L122,51 L128,56 z" fill={ink} />
        <text x="165" y="25" fontSize="14" fontWeight="700" textAnchor="middle" fill={ink}>{label}</text>
      </>}
      {shape === 'chamfer' && <>
        <path d="M40,110 L40,40 L176,40 L200,64 L200,110" fill="none" stroke={ink} strokeWidth="2.4" />
        <g stroke={ink} strokeWidth="0.9"><line x1="188" y1="52" x2="208" y2="30" /><line x1="208" y1="30" x2="232" y2="30" /></g>
        <path d="M188,52 L190,43 L196,48 z" fill={ink} />
        <text x="220" y="25" fontSize="14" fontWeight="700" textAnchor="middle" fill={ink}>{label}</text>
      </>}
      {(shape === 'ref' || shape === 'line') && <>
        <rect x="40" y="56" width="160" height="50" fill="none" stroke={ink} strokeWidth="2.4" />
        {hDim(40, 200, 34, 56)}
      </>}
    </svg>
  );
  return box;
}
