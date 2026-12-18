// 응급 절차 카드 — 레슨이 적은 «첫 행동» 원칙만. 사이트 비상 연락처는 사용자가 이 기기에만 적어 둔다. 카드는 aid.ts.
import { useState } from 'react';
import { CARDS, CONTACT_KEY, DEFER, parseContacts, type Contact } from './aid';
import { Sec, useStored } from './ui';

export default function TabAid() {
  const [open, setOpen] = useState<string | null>(CARDS[0].id);
  const [contacts, setContacts] = useStored<Contact[]>(CONTACT_KEY, parseContacts, () => []);
  const [lb, setLb] = useState(''), [val, setVal] = useState('');

  return (
    <>
      <p className="sl-site" role="note"><b>먼저 읽어요.</b> {DEFER} 비상시에는 이 앱보다 <b>사이트 비상 번호·방재 센터</b>가 먼저예요.</p>

      <Sec id="ai-ct" title="내 사이트 비상 연락처">
        {contacts.length === 0 ? <p className="small muted">아직 없어요 — 작업 첫날 사이트에서 받은 번호를 적어 두세요. 이 기기에만 저장돼요.</p> : (
          <ul className="sl-contacts">
            {contacts.map((c, k) => (
              <li key={k}><b>{c.label}</b> <a href={`tel:${c.value.replace(/[^\d+]/g, '')}`}>{c.value}</a>
                <button type="button" className="sl-link" onClick={() => setContacts((cs) => cs.filter((_, j) => j !== k))}>지우기</button></li>
            ))}
          </ul>
        )}
        <div className="sl-row2">
          <label className="sl-field"><span className="calc-label">이름</span><input className="sim-input" value={lb} placeholder="예: 방재 센터" onChange={(e) => setLb(e.target.value)} /></label>
          <label className="sl-field"><span className="calc-label">번호</span><input className="sim-input" inputMode="tel" value={val} onChange={(e) => setVal(e.target.value)} /></label>
        </div>
        <button type="button" className="btn btn-wide" disabled={!lb.trim() || !val.trim()} onClick={() => { setContacts((cs) => [...cs, { label: lb.trim(), value: val.trim() }]); setLb(''); setVal(''); }}>연락처 더하기</button>
      </Sec>

      <Sec id="ai-cards" title="상황 카드">
        {CARDS.map((c) => {
          const on = open === c.id;
          return (
            <div key={c.id} className={`sl-aid${on ? ' on' : ''}`}>
              <button type="button" className="sl-aid-head" aria-expanded={on} onClick={() => setOpen(on ? null : c.id)}>
                <b>{c.title}</b><span className="small">{c.rule}</span>
              </button>
              {on && (
                <div className="sl-aid-body">
                  <ol className="sl-aid-steps">{c.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                  <p className="sl-h3">하지 않는 것</p>
                  <ul className="sl-list">{c.dont.map((s) => <li key={s}>{s}</li>)}</ul>
                  <p className="small muted">근거 레슨: {c.lessons.map((id, k) => <a key={id} href={`#/lesson/${id}`}>{k ? ' · ' : ''}{id}</a>)}</p>
                </div>
              )}
            </div>
          );
        })}
      </Sec>
      <p className="small muted">이 앱은 화면을 기기에 미리 담아 두어, 한 번 온라인에서 연 뒤로는 통신이 끊겨도 이 카드가 열려요. 그래도 사이트가 준 종이 카드·SDS 를 작업 자리에 두는 것이 먼저예요.</p>
    </>
  );
}
