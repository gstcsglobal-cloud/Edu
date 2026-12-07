// 풀이 예제(kind 'example'): 문제 → 단계를 하나씩 → 답 강조. 단계 글은 InlineText(본문과 같은 화학식 아래첨자 규칙).
import { useState } from 'react';
import type { Card } from '../content/schema';
import { InlineText, RichText } from './RichText';

export function WorkedExample({ card }: { card: Card }) {
  const steps = Array.isArray(card.steps) ? card.steps.filter((s) => typeof s === 'string') : [];
  const [shown, setShown] = useState(0);
  const all = shown >= steps.length;
  return (
    <div className="example">
      <div className="ex-label">문제</div>
      <RichText text={card.body ?? ''} />
      {steps.length > 0 && (
        <ol className="ex-steps">
          {steps.slice(0, shown).map((s, i) => <li key={i} className="ex-step"><InlineText text={s} /></li>)}
        </ol>
      )}
      {!all && (
        <div className="ex-actions" data-noswipe>
          <button type="button" className="btn btn-primary" onClick={() => setShown((n) => n + 1)}>
            다음 단계 ({shown + 1}/{steps.length})
          </button>
          <button type="button" className="btn" onClick={() => setShown(steps.length)}>전부 보기</button>
        </div>
      )}
      {all && card.answer && (
        <div className="ex-answer" aria-live="polite"><span className="ex-label">답</span> <InlineText text={card.answer} /></div>
      )}
    </div>
  );
}
