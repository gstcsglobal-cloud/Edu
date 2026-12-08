// 레슨·복습 플레이어 — 한 화면에 한 문항, 바로 피드백(한국어 설명), 틀린 문항은 끝에 한 번 더. 하트 없음.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Step } from '../engine/quiz';
import { XP_CORRECT } from '../engine/stats';
import { answer } from '../store';
import { stopSpeaking } from '../audio';
import { ChoiceView, ItemView, LearnView, type Verdict } from './items';
import { Bar, Inline, T } from './common';

export interface PlayResult { right: number; wrong: number; total: number }

const CHEERS = ['좋아요!', '정확해요!', '잘했어요!', '맞았어요!', '훌륭해요!'];

export function Player({ steps, onFinish, end, exitHref }: {
  steps: Step[];
  /** 마지막 화면에 들어가기 직전 한 번 */
  onFinish: (r: PlayResult) => void;
  /** 끝 화면 */
  end: (r: PlayResult) => ReactNode;
  exitHref: string;
}) {
  const [queue, setQueue] = useState<Step[]>(steps);
  const [idx, setIdx] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [retried] = useState(() => new Set<number>());
  const [result, setResult] = useState<PlayResult | null>(null);
  const graded = useMemo(() => steps.filter((s) => s.kind === 'card' || (s.kind === 'item' && ['listen', 'read', 'build', 'fill'].includes(s.item.type))).length, [steps]);

  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => { window.scrollTo?.(0, 0); }, [idx]);

  if (result) return <>{end(result)}</>;
  const step = queue[idx];
  if (!step) return null;

  const next = (sc = score) => {
    stopSpeaking();
    setVerdict(null);
    if (idx + 1 >= queue.length) {
      const r = { right: sc.right, wrong: sc.wrong, total: graded };
      onFinish(r);
      setResult(r);
    } else setIdx(idx + 1);
  };
  const onResult = (v: Verdict) => {
    if (v.ok === null) { next(); return; }
    const itemId = step.kind === 'card' ? step.q.itemId : step.item.id;
    const first = !retried.has(idx);
    if (first) answer(itemId, v.ok, XP_CORRECT);
    const sc = first ? { right: score.right + (v.ok ? 1 : 0), wrong: score.wrong + (v.ok ? 0 : 1) } : score;
    setScore(sc);
    if (!v.ok && first) {
      // 틀린 문항은 끝에 한 번 더(그때는 점수에 넣지 않는다)
      retried.add(queue.length);
      setQueue([...queue, step]);
    }
    setVerdict(v);
  };

  return (
    <div className="lg-player">
      <div className="lg-player-top">
        <a className="lg-x" href={exitHref} aria-label="그만하기">×</a>
        <Bar value={idx} max={queue.length} label="진행" />
        <span className="lg-count">{idx + 1}/{queue.length}</span>
      </div>
      <div key={idx} className="lg-step">
        {step.kind === 'learn' && <LearnView item={step.item} onResult={onResult} />}
        {step.kind === 'card' && <ChoiceView q={step.q} onResult={onResult} locked={!!verdict} />}
        {step.kind === 'item' && <ItemView item={step.item} onResult={onResult} locked={!!verdict} />}
      </div>
      {verdict && verdict.ok !== null && (
        <div className={`lg-feedback ${verdict.ok ? 'ok' : 'no'}`} role="status" aria-live="polite">
          <p className="lg-fb-title">{verdict.ok ? CHEERS[idx % CHEERS.length] : '아쉬워요 — 끝에서 한 번 더 나와요'}</p>
          {!verdict.ok && verdict.answer && <p>정답: <b><T>{verdict.answer}</T></b></p>}
          {verdict.explain && <p className="lg-fb-ex"><Inline text={verdict.explain} /></p>}
          <button type="button" className="lg-btn lg-primary lg-wide" onClick={() => next()} autoFocus>계속</button>
        </div>
      )}
    </div>
  );
}
