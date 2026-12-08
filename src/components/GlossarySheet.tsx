import { useEffect, useRef } from 'react';
import { getLessonMeta } from '../content/load';
import { useGlossary } from '../content/useContent';
import { autoChem } from './Formula';

export function GlossarySheet({ term, onClose }: { term: string | null; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!term) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [term, onClose]);
  if (!term) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`용어: ${term}`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden="true" />
        <h3 className="sheet-term">{autoChem(term)}</h3>
        <TermBody term={term} />
        <button ref={closeRef} type="button" className="btn btn-wide" onClick={onClose}>닫기</button>
      </div>
    </div>
  );
}

/** 용어집은 처음 용어를 누를 때 받는다(첫 화면 묶음에 싣지 않는다). */
function TermBody({ term }: { term: string }) {
  const { data, loading, error } = useGlossary();
  if (loading) return <p className="sheet-plain muted">불러오는 중…</p>;
  if (error || !data) return <p className="sheet-plain">용어집을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>;
  const entry = data.map.get(term);
  const from = entry?.lesson ? getLessonMeta(entry.lesson) : undefined;
  return (
    <>
      <p className="sheet-plain">{entry ? autoChem(entry.plain) : '용어집에 아직 설명이 없는 말이에요.'}</p>
      {entry?.lesson && (
        <p className="sheet-from">처음 나온 곳: {entry.lesson}{from ? ` ${from.title}` : ''}</p>
      )}
    </>
  );
}
