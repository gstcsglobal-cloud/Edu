// TBM 대본 카드(SF16) — 작업 종류를 고르면 마디별 초안이 채워지고, 고쳐 쓴 글은 이 기기에 저장된다.
// 글 복사 · .txt · 인쇄가 모두 같은 scriptText 를 쓴다. 인쇄는 대본 종이만 찍힌다(body.sl-printing 동안만).
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { PHRASES, SECTIONS, TASKS, draftOf, parseStore, scriptText, template, type Header, type SectionKey } from './tbm';
import { ExportBar, Sec, Seg, SiteFirst, useStored } from './ui';

const KEY = 'safelab.tbm.v1';
const HKEY = 'safelab.tbm.head.v1';
const parseHead = (raw: string | null): Header => {
  const e = { place: '', when: '', leader: '', crew: '' };
  if (!raw) return e;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    return { place: String(v.place ?? ''), when: String(v.when ?? ''), leader: String(v.leader ?? ''), crew: String(v.crew ?? '') };
  } catch { return e; }
};

export default function TabTbm() {
  const [tid, setTid] = useState(TASKS[0].id);
  const [store, setStore] = useStored<ReturnType<typeof parseStore>>(KEY, parseStore, () => ({}));
  const [head, setHead] = useStored<Header>(HKEY, parseHead, () => parseHead(null));
  const [langs, setLangs] = useState(true);
  const t = TASKS.find((x) => x.id === tid)!;
  const d = draftOf(t, store[tid]);
  const edit = (k: SectionKey, v: string) => setStore((s) => ({ ...s, [tid]: { ...(s[tid] ?? {}), [k]: v } }));
  const reset = () => setStore((s) => { const n = { ...s }; delete n[tid]; return n; });
  const edited = SECTIONS.some((s) => d[s.key] !== template(t)[s.key]);
  const text = () => scriptText(t, d, head, langs);

  useEffect(() => {
    const off = () => document.body.classList.remove('sl-printing');
    window.addEventListener('afterprint', off);
    return () => { window.removeEventListener('afterprint', off); off(); };
  }, []);
  const print = () => { document.body.classList.add('sl-printing'); window.print(); };

  return (
    <>
      <p className="small">작업 전 5~10분, 현장에서 하는 짧은 회의 대본이에요. 작업을 고르면 초안이 채워지고, 고친 글은 이 기기에만 저장돼요.</p>
      <Sec id="tb-pick" title="어떤 작업?">
        <Seg label="작업 종류" value={tid} cols={2} options={TASKS.map((x) => ({ v: x.id, label: x.label }))} onChange={setTid} />
      </Sec>

      <Sec id="tb-head" title="머리말">
        <div className="sl-row2">
          <label className="sl-field"><span className="calc-label">장소</span><input className="sim-input" value={head.place} placeholder="예: 장비실" onChange={(e) => setHead({ ...head, place: e.target.value })} /></label>
          <label className="sl-field"><span className="calc-label">일시</span><input className="sim-input" value={head.when} placeholder="예: 오늘 아침" onChange={(e) => setHead({ ...head, when: e.target.value })} /></label>
          <label className="sl-field"><span className="calc-label">진행</span><input className="sim-input" value={head.leader} onChange={(e) => setHead({ ...head, leader: e.target.value })} /></label>
          <label className="sl-field"><span className="calc-label">참석</span><input className="sim-input" value={head.crew} onChange={(e) => setHead({ ...head, crew: e.target.value })} /></label>
        </div>
      </Sec>

      <Sec id="tb-body" title={`대본 — ${t.label}`}>
        {SECTIONS.map((s, i) => (
          <label key={s.key} className="sl-field sl-tbm-f">
            <span className="calc-label"><b>{i + 1}. {s.title}</b> <span className="muted small">{s.hint}</span></span>
            <textarea className="sim-input sl-ta" rows={Math.max(2, d[s.key].split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 24)), 0) + (s.key === 'goal' ? 0 : 1))}
              value={d[s.key]} onChange={(e) => edit(s.key, e.target.value)} />
          </label>
        ))}
        <label className="sl-check"><input type="checkbox" checked={langs} onChange={(e) => setLangs(e.target.checked)} /> 다국어 짧은 말 카드 붙이기</label>
        {langs && (
          <table className="sl-ptab">
            <caption className="small muted">짧은 말 카드(SF16 그대로)</caption>
            <thead><tr><th scope="col">한국어</th><th scope="col">영어</th><th scope="col">대만</th><th scope="col">일본</th></tr></thead>
            <tbody>{PHRASES.map((p) => <tr key={p[0]}>{p.map((x) => <td key={x}>{x}</td>)}</tr>)}</tbody>
          </table>
        )}
        <div className="sl-export">
          <button type="button" className="btn" onClick={print}>인쇄</button>
          <button type="button" className="btn" disabled={!edited} onClick={reset}>초안으로 되돌리기</button>
        </div>
        <ExportBar name={`TBM-${t.id}.txt`} text={text} />
      </Sec>

      <Sec id="tb-prev" title="미리 보기">
        <pre className="sl-tbm-sheet">{text()}</pre>
      </Sec>

      {createPortal(<pre className="sl-print-root">{text()}</pre>, document.body)}
      <SiteFirst>사이트 TBM 양식·언어 규정이 우선이에요. 대본은 «말할 거리»일 뿐 — 되말하기로 이해를 확인해요.</SiteFirst>
    </>
  );
}

