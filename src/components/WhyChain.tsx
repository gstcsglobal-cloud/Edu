// «왜?» 꼬리물기 — 질문 칩을 누르면 답이 열리고, 답 아래 «그럼 왜?» 칩으로 한 단계씩 더 내려간다.
// 레슨 카드 아래와 모아 보기(#/whys) 가 같은 화면을 쓴다. 카드 좌우 밀기와 싸우지 않게 data-noswipe + 전파 차단.
import { useRef, useState } from 'react';
import type { Level, Why } from '../content/schema';
import { RichText, InlineText } from './RichText';
import { LevelChip } from './Chips';
import { LEVEL_CHIP } from '../lib/level';
import { splitWhysByLevel, whyAt, whyKey, whyTrail, type WhyPath } from '../lib/whys';
import { markWhyRead, useWhyRead } from '../lib/whyRead';

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

function QuestionChips({ list, level, base, lessonId, onPick }: {
  list: readonly Why[] | undefined; level: Level; base: WhyPath; lessonId: string; onPick: (p: WhyPath) => void;
}) {
  const read = useWhyRead();
  const [openFold, setOpenFold] = useState(false);
  const { shown, folded } = splitWhysByLevel(list, level);
  const chip = ({ why, i }: { why: Why; i: number }) => {
    const done = read.has(whyKey(lessonId, why.q));
    const tail = why.more?.length ?? 0;
    return (
      <li key={i}>
        <button type="button" className={`why-chip${done ? ' why-read' : ''}`} onClick={() => onPick([...base, i])}
          aria-label={`${why.q}${done ? ' (읽음)' : ''}`}>
          <span className="why-chip-q"><InlineText text={why.q} /></span>
          <span className="why-chip-meta" aria-hidden="true">
            <LevelChip level={why.level} />
            {tail > 0 && <span className="why-tail">+{tail}</span>}
            {done && <span className="why-tick">✓</span>}
          </span>
        </button>
      </li>
    );
  };
  if (!shown.length && !folded.length) return null;
  const foldLabel = folded.some((f) => f.why.level === 'expert') && !folded.some((f) => f.why.level === 'deep') ? LEVEL_CHIP.expert : LEVEL_CHIP.deep;
  return (
    <>
      {shown.length > 0 && <ul className="why-chips">{shown.map(chip)}</ul>}
      {folded.length > 0 && (openFold
        ? <ul className="why-chips why-folded">{folded.map(chip)}</ul>
        : (
          <button type="button" className="why-fold" onClick={() => setOpenFold(true)}>
            {foldLabel} 질문 {folded.length}개 더 ▾
          </button>
        ))}
    </>
  );
}

export function WhyChain({ whys, level, lessonId, initialPath = [], onCloseRoot, title = '왜?' }: {
  whys: readonly Why[];
  level: Level;
  lessonId: string;
  initialPath?: WhyPath;
  /** 모아 보기: 맨 위까지 올라가면 목록 대신 접어 버린다 */
  onCloseRoot?: () => void;
  title?: string;
}) {
  const [path, setPathRaw] = useState<WhyPath>(() => {
    const w = whyAt(whys, initialPath);
    if (w) markWhyRead(whyKey(lessonId, w.q));
    return w ? initialPath : [];
  });
  const boxRef = useRef<HTMLElement>(null);

  const setPath = (p: WhyPath) => {
    if (p.length === 0 && onCloseRoot) { onCloseRoot(); return; }
    const w = whyAt(whys, p);
    if (w) markWhyRead(whyKey(lessonId, w.q));
    setPathRaw(w ? p : []);
    // 답이 열리면 그 자리가 보이게(길게 내려간 카드에서 위가 안 보이는 일을 막는다)
    requestAnimationFrame(() => {
      try { boxRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch { /* 옛 브라우저 */ }
    });
  };

  if (!whys.length) return null;
  const cur = whyAt(whys, path);
  const trail = whyTrail(whys, path);

  return (
    <section ref={boxRef} className="whys no-print" data-noswipe aria-label="왜? 꼬리 질문"
      onPointerDown={stop} onPointerUp={stop} onTouchStart={stop} onTouchEnd={stop}>
      <div className="why-head">
        <span className="why-badge" aria-hidden="true">?</span>
        <span className="why-title">{title}</span>
        {cur && <button type="button" className="why-x" onClick={() => setPath([])} aria-label="질문 닫기">닫기</button>}
      </div>

      {!cur && <QuestionChips list={whys} level={level} base={[]} lessonId={lessonId} onPick={setPath} />}

      {cur && (
        <>
          {trail.length > 1 && (
            <ol className="why-trail" aria-label="지나온 질문">
              {trail.map((w, i) => (
                <li key={i} className={i === trail.length - 1 ? 'here' : ''}>
                  {i < trail.length - 1
                    ? <button type="button" className="why-crumb" onClick={() => setPath(path.slice(0, i + 1))}><InlineText text={w.q} /></button>
                    : <span className="why-crumb" aria-current="step"><InlineText text={w.q} /></span>}
                </li>
              ))}
            </ol>
          )}
          <div className="why-answer" key={path.join('.')}>
            <div className="why-q">
              <span className="why-step">{path.length}단계</span>
              <LevelChip level={cur.level} />
              <h3><InlineText text={cur.q} /></h3>
            </div>
            <RichText text={cur.a} />
            {cur.more && cur.more.length > 0 && (
              <div className="why-more">
                <div className="why-more-head">그럼 왜?</div>
                <QuestionChips list={cur.more} level={level} base={path} lessonId={lessonId} onPick={setPath} />
              </div>
            )}
          </div>
          <div className="why-nav">
            <button type="button" className="why-up" onClick={() => setPath(path.slice(0, -1))}>
              ‹ {path.length > 1 ? '앞 질문으로' : onCloseRoot ? '접기' : '질문 목록으로'}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
