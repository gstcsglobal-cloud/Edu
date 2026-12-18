// 탭 — 사이트 이전 체크리스트(SE19). 목록·진행률·저장본 읽기는 move.ts, 여기는 화면만. 이 기기(localStorage)에만 저장.
import { useEffect, useState } from 'react';
import { getLessonMeta } from '../../content/load';
import { PHASES, SITE_FIRST, emptyItem, moveText, parseMove, progress, type ItemState, type MoveState } from './move';
import { Sec } from './ui';

const KEY = 'semilab.move.v1';

function Ref({ id }: { id: string }) {
  const m = getLessonMeta(id);
  return <a href={`#/lesson/${id}`} title={m?.title}>{id}</a>;
}

export function TabMove() {
  const [s, setS] = useState<MoveState>(() => { try { return parseMove(localStorage.getItem(KEY)); } catch { return {}; } });
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [fallback, setFallback] = useState('');
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장 못 해도 화면은 돈다 */ } }, [s]);
  const p = progress(s);
  const upd = (id: string, patch: Partial<ItemState>) => setS((o) => ({ ...o, [id]: { ...(o[id] ?? emptyItem()), ...patch } }));
  const reset = () => { if (window.confirm('체크와 적은 값을 모두 지울까요?')) { setS({}); setMsg(''); setFallback(''); } };
  const doCopy = async () => {
    const t = moveText(s);
    try { await navigator.clipboard.writeText(t); setMsg('체크리스트를 글로 복사했어요.'); setFallback(''); }
    catch { setMsg('복사가 막혀 있어요 — 아래 글을 길게 눌러 복사하세요.'); setFallback(t); }
  };

  return (
    <>
      <p className="warn small sl-move-first" role="note"><b>{SITE_FIRST}.</b> 이 목록은 SE19 레슨에서 뽑은 «확인할 것»이에요. 작업 방법·허가·기준값은 현지 사이트 절차와 제조사 매뉴얼을 따라요.</p>
      <Sec id="sl-move" title="사이트 이전 체크리스트">
        <p className="small">칸마다 <b>국내 값 · 현지 값 · 확인한 사람·방법·날짜</b>를 채우면 그게 체크리스트예요(SE19). 체크와 적은 값은 이 기기에 저장돼요.</p>
        <div className="sl-move-prog" aria-live="polite">
          <p className="small" data-testid="sl-move-prog"><b>{p.done} / {p.total}</b> 확인 ({p.pct} %){p.unproved > 0 ? ` · 확인 기록(누가·어떻게·언제)이 빈 칸 ${p.unproved}개` : ''}</p>
          <div className="sl-move-bar" role="progressbar" aria-label="전체 진행률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.pct}><i style={{ width: `${p.pct}%` }} /></div>
        </div>
        {PHASES.map((ph) => {
          const pp = p.per.find((x) => x.id === ph.id)!;
          return (
            <section key={ph.id} className="sl-move-phase" aria-labelledby={`sl-mv-${ph.id}`}>
              <h3 id={`sl-mv-${ph.id}`} className="sl-h3">{ph.title} <span className="muted small">{pp.done}/{pp.total}</span></h3>
              <p className="muted small sl-move-why">{ph.why}</p>
              <ul className="sl-move-list">
                {ph.items.map((it) => {
                  const st = s[it.id] ?? emptyItem();
                  const isOpen = open === it.id;
                  return (
                    <li key={it.id} className={`sl-move-item${st.done ? ' done' : ''}`}>
                      <label className="sl-move-check">
                        <input type="checkbox" checked={st.done} onChange={(e) => upd(it.id, { done: e.target.checked })} />
                        <span>{it.text}</span>
                      </label>
                      <p className="small sl-move-refs">
                        {st.done ? <span className="sl-ok">확인함</span> : <span className="muted">미확인</span>}
                        {' · '}{it.refs.map((r, i) => <span key={r}>{i > 0 && ' '}<Ref id={r} /></span>)}
                        {(st.home || st.here || st.who) && <span className="sl-move-vals"> · {[st.home && `국내 ${st.home}`, st.here && `현지 ${st.here}`, st.who && `확인 ${st.who}`].filter(Boolean).join(' · ')}</span>}
                      </p>
                      <button type="button" className="btn sl-move-more sl-noprint" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : it.id)}>
                        {isOpen ? '값 적기 닫기' : '국내·현지 값 적기'}
                      </button>
                      {isOpen && (
                        <div className="sl-move-fields sl-noprint">
                          <label className="conv-field"><span className="calc-label">국내 값</span>
                            <input className="sim-input conv-input sl-rec-in" value={st.home} onChange={(e) => upd(it.id, { home: e.target.value })} /></label>
                          <label className="conv-field"><span className="calc-label">현지 값</span>
                            <input className="sim-input conv-input sl-rec-in" value={st.here} onChange={(e) => upd(it.id, { here: e.target.value })} /></label>
                          <label className="conv-field"><span className="calc-label">확인한 사람·방법·날짜</span>
                            <input className="sim-input conv-input sl-rec-in" value={st.who} onChange={(e) => upd(it.id, { who: e.target.value })} /></label>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        <div className="sl-rec-btns sl-noprint">
          <button type="button" className="btn" onClick={() => window.print()}>인쇄</button>
          <button type="button" className="btn" onClick={doCopy}>글로 복사</button>
          <button type="button" className="btn" onClick={reset}>모두 지우기</button>
        </div>
        {msg && <p className="small sl-noprint" role="status">{msg}</p>}
        {fallback && <textarea className="sl-rec-fallback sl-noprint" readOnly value={fallback} aria-label="복사할 글" rows={8} />}
      </Sec>
    </>
  );
}
