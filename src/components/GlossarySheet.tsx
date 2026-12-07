import { useEffect, useRef } from 'react';
import { glossary, getLesson } from '../content/load';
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
  const entry = glossary.get(term);
  const from = entry?.lesson ? getLesson(entry.lesson) : undefined;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`용어: ${term}`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden="true" />
        <h3 className="sheet-term">{autoChem(term)}</h3>
        <p className="sheet-plain">{entry ? autoChem(entry.plain) : '용어집에 아직 설명이 없는 말이에요.'}</p>
        {entry?.lesson && (
          <p className="sheet-from">처음 나온 곳: {entry.lesson}{from ? ` ${from.title}` : ''}</p>
        )}
        <button ref={closeRef} type="button" className="btn btn-wide" onClick={onClose}>닫기</button>
      </div>
    </div>
  );
}
