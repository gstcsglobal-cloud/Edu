// 5 Why · 피시본 작성기 — 이 기기에 저장하고 글로 내보낸다. 검사(사람에서 멈춤·추측·«조심하라» 대책)는 rca.ts.
import { useState } from 'react';
import { BAD_SAMPLE, BONES, SAMPLE, STORE_KEY, emptyDoc, lint, parseStore, toText, type Bone, type RcaDoc } from './rca';
import { ExportBar, Sec, Seg, SiteFirst, useStored } from './ui';

export default function TabRca() {
  const [docs, setDocs] = useStored<RcaDoc[]>(STORE_KEY, (raw) => { const d = parseStore(raw); return d.length ? d : [emptyDoc()]; }, () => [emptyDoc()]);
  const [cur, setCur] = useState(0);
  const i = Math.min(cur, docs.length - 1);
  const d = docs[i];
  const put = (p: Partial<RcaDoc>) => setDocs((ds) => ds.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const [bone, setBone] = useState<Bone>('사람');
  const [cause, setCause] = useState('');
  const warn = lint(d);

  return (
    <>
      <Sec id="rc-doc" title="분석 문서">
        <div className="sl-row2">
          <label className="sl-field"><span className="calc-label">열 문서</span>
            <select className="sim-input" value={i} onChange={(e) => setCur(Number(e.target.value))}>
              {docs.map((x, k) => <option key={k} value={k}>{x.title || `(제목 없음 ${k + 1})`}</option>)}
            </select></label>
          <button type="button" className="btn" onClick={() => { setDocs((ds) => [...ds, emptyDoc()]); setCur(docs.length); }}>새 문서</button>
        </div>
        <div className="calc-presets sl-presets">
          <button type="button" className="chip-btn" onClick={() => { setDocs((ds) => [...ds, structuredClone(BAD_SAMPLE)]); setCur(docs.length); }}><span>나쁜 5 Why 고쳐 보기</span><span className="chip-sub">SF15 풀이 ②</span></button>
          <button type="button" className="chip-btn" onClick={() => { setDocs((ds) => [...ds, structuredClone(SAMPLE)]); setCur(docs.length); }}><span>모범 예시 열기</span><span className="chip-sub">SF15 현장 카드</span></button>
        </div>
        <label className="sl-field"><span className="calc-label">제목</span>
          <input className="sim-input" value={d.title} onChange={(e) => put({ title: e.target.value })} /></label>
        <label className="sl-field"><span className="calc-label">현상(무엇이 일어났나 — 사실만)</span>
          <textarea className="sim-input sl-ta" rows={2} value={d.problem} onChange={(e) => put({ problem: e.target.value })} /></label>
        <p className="small muted">이 기기(브라우저)에만 저장돼요. 실명·고객사·사이트 이름은 적지 않아요.</p>
      </Sec>

      <Sec id="rc-why" title="5 Why — 한 줄을 깊게">
        {d.whys.map((w, k) => (
          <div key={k} className="sl-card">
            <label className="sl-field"><span className="calc-label">{k + 1}. 질문</span>
              <input className="sim-input" value={w.q} placeholder={k === 0 ? '왜 ○○가 일어났나?' : '왜 그랬나?'}
                onChange={(e) => put({ whys: d.whys.map((x, j) => (j === k ? { ...x, q: e.target.value } : x)) })} /></label>
            <label className="sl-field"><span className="calc-label">답</span>
              <input className="sim-input" value={w.a} onChange={(e) => put({ whys: d.whys.map((x, j) => (j === k ? { ...x, a: e.target.value } : x)) })} /></label>
            <label className="sl-check"><input type="checkbox" checked={w.fact} onChange={(e) => put({ whys: d.whys.map((x, j) => (j === k ? { ...x, fact: e.target.checked } : x)) })} /> 사실로 확인됨(기록·사진·인터뷰)</label>
          </div>
        ))}
        <div className="sl-row2">
          <button type="button" className="btn" disabled={d.whys.length >= 8} onClick={() => put({ whys: [...d.whys, { q: d.whys.at(-1)?.a ? `왜 ${d.whys.at(-1)!.a.replace(/[.다]$/, '')}?` : '', a: '', fact: false }] })}>«왜?» 더하기</button>
          <button type="button" className="btn" disabled={d.whys.length <= 1} onClick={() => put({ whys: d.whys.slice(0, -1) })}>마지막 빼기</button>
        </div>
        <p className="small muted">다섯 번은 정해진 횟수가 아니에요 — 고칠 수 있는 체계(절차·공구·점검표·설계)에 닿으면 멈춰요.</p>
      </Sec>

      <Sec id="rc-fish" title="피시본 — 여섯 갈래로 넓게">
        <Fish doc={d} />
        <Seg label="갈래" value={bone} cols={3} options={BONES.map((b) => ({ v: b, label: `${b} ${d.bones[b].length || ''}`.trim() }))} onChange={setBone} />
        <div className="sl-row2">
          <label className="sl-field"><span className="calc-label">«{bone}» 원인 후보</span>
            <input className="sim-input" value={cause} onChange={(e) => setCause(e.target.value)} /></label>
          <button type="button" className="btn" disabled={!cause.trim()} onClick={() => { put({ bones: { ...d.bones, [bone]: [...d.bones[bone], cause.trim()] } }); setCause(''); }}>더하기</button>
        </div>
        {d.bones[bone].length > 0 && (
          <ul className="sl-list">{d.bones[bone].map((c, k) => (
            <li key={k}>{c} <button type="button" className="sl-link" onClick={() => put({ bones: { ...d.bones, [bone]: d.bones[bone].filter((_, j) => j !== k) } })}>빼기</button></li>
          ))}</ul>
        )}
      </Sec>

      <Sec id="rc-root" title="근본 원인과 대책">
        <label className="sl-field"><span className="calc-label">근본 원인(고치면 같은 종류가 다시 안 생기는 체계의 빈틈)</span>
          <textarea className="sim-input sl-ta" rows={2} value={d.root} onChange={(e) => put({ root: e.target.value })} /></label>
        <label className="sl-field"><span className="calc-label">대책(«조심하라»보다 구조를 바꾸기)</span>
          <textarea className="sim-input sl-ta" rows={2} value={d.actions} onChange={(e) => put({ actions: e.target.value })} /></label>
        {warn.length > 0 ? (
          <ul className="sl-lint" aria-live="polite">{warn.map((w) => <li key={w.text} className={w.level}><b>{w.level === 'bad' ? '고칠 것' : '볼 것'}</b> {w.text}</li>)}</ul>
        ) : d.whys.some((w) => w.a) ? <p className="small" aria-live="polite">검사에 걸린 것이 없어요.</p> : null}
        <ExportBar name={`${d.title || '근본원인분석'}.txt`} text={() => toText(d)} />
        <button type="button" className="btn" disabled={docs.length < 2} onClick={() => { setDocs((ds) => ds.filter((_, k) => k !== i)); setCur(0); }}>이 문서 지우기</button>
      </Sec>
      <SiteFirst>사고 보고의 양식·기한은 사이트·회사 절차와 법령 원문이 정해요.</SiteFirst>
    </>
  );
}

/** 물고기 뼈 그림 — 갈래마다 후보 개수 */
function Fish({ doc }: { doc: RcaDoc }) {
  const top = BONES.slice(0, 3), bot = BONES.slice(3);
  const xs = [70, 160, 250];
  return (
    <svg viewBox="0 0 360 150" className="sl-fish" role="img" aria-label={`피시본: ${BONES.map((b) => `${b} ${doc.bones[b].length}개`).join(', ')}`}>
      <line x1="20" y1="75" x2="300" y2="75" stroke="#111827" strokeWidth="3" />
      <path d="M300 55L352 75L300 95z" fill="#fee2e2" stroke="#b91c1c" />
      <text x="322" y="79" textAnchor="middle" fontSize="10" fontWeight="800" fill="#991b1b">현상</text>
      {top.map((b, k) => <g key={b}><line x1={xs[k]} y1="18" x2={xs[k] + 40} y2="75" stroke="#374151" strokeWidth="2" /><text x={xs[k]} y="13" textAnchor="middle" fontSize="11" fontWeight="700">{b} {doc.bones[b].length}</text></g>)}
      {bot.map((b, k) => <g key={b}><line x1={xs[k]} y1="132" x2={xs[k] + 40} y2="75" stroke="#374151" strokeWidth="2" /><text x={xs[k]} y="146" textAnchor="middle" fontSize="11" fontWeight="700">{b} {doc.bones[b].length}</text></g>)}
    </svg>
  );
}
