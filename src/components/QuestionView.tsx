// 문항 하나 — 보기를 누르면 바로 정오와 그 보기의 해설, 틀렸으면 정답 해설까지.
import { useCallback, useState } from 'react';
import type { Quiz } from '../content/schema';
import { InlineText } from './RichText';
import { CertChips, LevelChip } from './Chips';
import { Sheet } from './Sheet';
import { Calculator } from './Calculator';

export function QuestionView({ quiz, onAnswer, onNext, nextLabel = '다음' }: {
  quiz: Quiz;
  onAnswer: (correct: boolean) => void;
  onNext: () => void;
  nextLabel?: string;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);
  const closeCalc = useCallback(() => setCalcOpen(false), []);
  const answered = picked !== null;
  const correct = picked === quiz.answer;

  const pick = (i: number) => {
    if (answered) return;
    setPicked(i);
    onAnswer(i === quiz.answer);
  };

  return (
    <div className="question">
      <LevelChip level={quiz.level} />
      <p className="q-text"><InlineText text={quiz.question} /></p>
      <CertChips cert={quiz.cert} />
      {quiz.calc === true && (
        <button type="button" className="btn btn-calc" onClick={() => setCalcOpen(true)}>계산기 열기</button>
      )}
      <div className="options">
        {quiz.options.map((o, i) => {
          let cls = 'option';
          if (answered && i === quiz.answer) cls += ' option-right';
          else if (answered && i === picked) cls += ' option-wrong';
          else if (answered) cls += ' option-dim';
          return (
            <button key={i} type="button" className={cls} onClick={() => pick(i)} disabled={answered && i !== picked && i !== quiz.answer}
              aria-pressed={picked === i}>
              <span className="opt-mark" aria-hidden="true">{answered && i === quiz.answer ? '○' : answered && i === picked ? '×' : String.fromCharCode(65 + i)}</span>
              <span><InlineText text={o.text} /></span>
            </button>
          );
        })}
      </div>
      {answered && picked !== null && (
        <div className={`feedback ${correct ? 'fb-right' : 'fb-wrong'}`} aria-live="polite">
          <div className="fb-title">{correct ? '정답이에요' : '아쉬워요, 오답이에요'}</div>
          <p><InlineText text={quiz.options[picked].why} /></p>
          {!correct && (
            <div className="fb-correct">
              <div className="fb-sub">정답: <InlineText text={quiz.options[quiz.answer].text} /></div>
              <p><InlineText text={quiz.options[quiz.answer].why} /></p>
            </div>
          )}
          <button type="button" className="btn btn-primary btn-wide" onClick={onNext}>{nextLabel}</button>
        </div>
      )}
      {calcOpen && <Sheet title="연소 계산기" onClose={closeCalc}><Calculator /></Sheet>}
    </div>
  );
}
