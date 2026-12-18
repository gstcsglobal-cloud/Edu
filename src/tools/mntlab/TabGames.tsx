// 탭 두 개 — 부품 → 보전 방식 분류 게임(MN01), 정비 절차 순서 맞추기(MN08 외)
import { useState } from 'react';
import { METHODS, sortRound, isCorrectSort, SEQUENCES, checkOrder, shuffledIdx, type Method } from './games';
import { newSeed } from './fmt';
import { Score, Sec, Seg } from './ui';

export function TabSort() {
  const [items, setItems] = useState(() => sortRound(newSeed()));
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<Method | null>(null);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const item = items[i];
  const done = i >= items.length;
  const choose = (m: Method) => {
    if (pick) return;
    setPick(m);
    setScore((s) => ({ right: s.right + (isCorrectSort(item, m) ? 1 : 0), done: s.done + 1 }));
  };
  const restart = () => { setItems(sortRound(newSeed())); setI(0); setPick(null); setScore({ right: 0, done: 0 }); };

  return (
    <Sec id="mn-so" title="부품 → 보전 방식 나누기">
      <p className="small muted">«무엇이 고장 나나»보다 «고장 나면 무슨 일이 일어나고, 미리 신호가 오나»가 방식을 정해요. 설비·이력에 따라 달라지는 <b>예시</b>예요.</p>
      <Score right={score.right} done={score.done} />
      {done ? (
        <div className="mn-feedback" aria-live="polite">
          <p><b>{items.length}개 중 {score.right}개 맞았어요.</b></p>
          <p className="small">기준 넷: 결과(영향) · 신호(탐지 가능성) · 나이 관계(β) · 비용 — 이것을 체계화한 것이 RCM(MN04).</p>
          <button type="button" className="btn btn-wide" onClick={restart}>새로 섞어 다시</button>
        </div>
      ) : (
        <>
          <div className="mn-card-q" aria-live="polite">
            <span className="small muted">{i + 1} / {items.length}</span>
            <b>{item.part}</b>
            <span className="small">{item.hint}</span>
          </div>
          <div className="mn-bin" role="group" aria-label="보전 방식 고르기">
            {METHODS.map((m) => {
              const ok = pick !== null && item.ok.includes(m.id);
              const bad = pick === m.id && !item.ok.includes(m.id);
              return (
                <button key={m.id} type="button" className={`mn-opt${ok ? ' right' : ''}${bad ? ' wrong' : ''}`} aria-pressed={pick === m.id} onClick={() => choose(m.id)}>
                  <b>{ok ? '✓ ' : bad ? '✗ ' : ''}{m.label}</b><small>{m.sub}</small>
                </button>
              );
            })}
          </div>
          {pick && (
            <div className="mn-feedback" aria-live="polite">
              <p><b>{isCorrectSort(item, pick) ? '맞았어요.' : `이 부품은 ${item.ok.join(' 또는 ')}.`}</b>{item.ok.length > 1 && isCorrectSort(item, pick) ? ` (${item.ok.join('·')} 둘 다 맞아요)` : ''}</p>
              <p className="small">{item.why} <a href={`#/lesson/${item.lesson}`}>{item.lesson}</a></p>
              <button type="button" className="btn btn-wide" onClick={() => { setI(i + 1); setPick(null); }}>{i + 1 < items.length ? '다음 부품' : '결과 보기'}</button>
            </div>
          )}
        </>
      )}
    </Sec>
  );
}

export function TabOrder() {
  const [sid, setSid] = useState(SEQUENCES[0].id);
  const seq = SEQUENCES.find((s) => s.id === sid)!;
  const [order, setOrder] = useState(() => shuffledIdx(seq, newSeed()));
  const [picked, setPicked] = useState<number[]>([]);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const full = picked.length === seq.steps.length;
  const res = checkOrder(seq, picked);
  const reset = (id = sid) => {
    const s = SEQUENCES.find((x) => x.id === id)!;
    setSid(id); setOrder(shuffledIdx(s, newSeed())); setPicked([]);
  };
  const tap = (idx: number) => {
    if (full || picked.includes(idx)) return;
    const next = [...picked, idx];
    setPicked(next);
    if (next.length === seq.steps.length) {
      const ok = checkOrder(seq, next).ok;
      setScore((s) => ({ right: s.right + (ok ? 1 : 0), done: s.done + 1 }));
    }
  };
  const correct = seq.steps.map((_, i) => i).sort((a, b) => seq.steps[a].rank - seq.steps[b].rank);

  return (
    <Sec id="mn-or" title="정비 절차 — 순서 맞추기">
      <Seg label="절차 고르기" value={sid} options={SEQUENCES.map((s) => ({ v: s.id, label: s.title }))} onChange={(v) => reset(v)} cols={2} />
      <Score right={score.right} done={score.done} label="맞힌 절차" />
      <p className="small">{seq.intro} <b>먼저 할 것부터 차례로 누르세요.</b></p>
      <ol className="mn-seq" aria-label="단계들(누른 순서대로 번호가 붙어요)">
        {order.map((idx) => {
          const pos = picked.indexOf(idx);
          const wrong = full && pos >= 0 && seq.steps[idx].rank !== seq.steps[correct[pos]].rank;
          return (
            <li key={idx}>
              <button type="button" className={`mn-opt${pos >= 0 ? ' done' : ''}${full ? (wrong ? ' wrong' : ' right') : ''}`} aria-pressed={pos >= 0} onClick={() => tap(idx)}>
                <span className="mn-num" aria-label={pos >= 0 ? `${pos + 1}번째` : '아직'}>{pos >= 0 ? pos + 1 : '·'}</span>
                <span>{seq.steps[idx].text}{full && wrong && <b> ✗</b>}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="mn-row">
        <button type="button" className="btn" onClick={() => setPicked((p) => p.slice(0, -1))} disabled={picked.length === 0 || full}>하나 되돌리기</button>
        <button type="button" className="btn" onClick={() => reset()}>새로 섞기</button>
      </div>
      {full && (
        <div className="mn-feedback" aria-live="polite">
          <p><b>{res.ok ? '순서가 맞아요.' : `${seq.steps.length}개 중 ${res.correctCount}개 자리가 맞아요 — ${res.firstWrong + 1}번째부터 어긋났어요.`}</b></p>
          <p className="small">레슨의 순서{seq.steps.some((s, i) => seq.steps.findIndex((x) => x.rank === s.rank) !== i) ? '(같은 번호끼리는 순서가 바뀌어도 돼요)' : ''}:</p>
          <ol>
            {correct.map((idx) => <li key={idx} className="small"><b>{seq.steps[idx].text}</b>{seq.steps[idx].why ? ` — ${seq.steps[idx].why}` : ''}</li>)}
          </ol>
          <p className="small muted">실제 작업은 사이트 절차·제조사 매뉴얼이 우선이에요. <a href={`#/lesson/${seq.lesson}`}>{seq.lesson}</a></p>
        </div>
      )}
    </Sec>
  );
}
