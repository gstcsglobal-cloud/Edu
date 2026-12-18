// HAZOP 연습 표 — 노드 × 변수 × 가이드워드로 이탈을 만들고, 정답 줄이 있는 이탈은 항목을 칸에 나눠 본다. 데이터는 hazop.ts.
import { useMemo, useState } from 'react';
import { COL_LABEL, GUIDE_WORDS, KEY_ROWS, NODES, deviation, gradeSort, keyRow, rowsToText, type Col, type MyRow } from './hazop';
import { rng, shuffle } from './ppe';
import { ExportBar, Sec, Seg, SiteFirst, SeeAlso, ScoreLine, useStored } from './ui';

const COLS: Col[] = ['cause', 'conseq', 'guard', 'rec', 'trap'];
const KEY = 'safelab.hazop.v1';
const parse = (raw: string | null): MyRow[] => {
  if (!raw) return [];
  const v: unknown = JSON.parse(raw);
  return Array.isArray(v) ? v.filter((r): r is MyRow => !!r && typeof r.node === 'string' && typeof r.cause === 'string') : [];
};

export default function TabHazop() {
  const [node, setNode] = useState('quench');
  const n = NODES.find((x) => x.id === node)!;
  const [param, setParam] = useState(n.params[0].id);
  const p = n.params.find((x) => x.id === param) ?? n.params[0];
  const [word, setWord] = useState(p.words[0]);
  const g = GUIDE_WORDS.find((x) => x.id === word && p.words.includes(x.id)) ?? GUIDE_WORDS.find((x) => x.id === p.words[0])!;
  const key = keyRow(n.id, p.id, g.id);
  const [rows, setRows] = useStored<MyRow[]>(KEY, parse, () => []);
  const [draft, setDraft] = useState({ cause: '', conseq: '', guard: '', rec: '', risk: '' });

  const pickNode = (id: string) => { const nn = NODES.find((x) => x.id === id)!; setNode(id); setParam(nn.params[0].id); setWord(nn.params[0].words[0]); };
  const pickParam = (id: string) => { const pp = n.params.find((x) => x.id === id)!; setParam(id); setWord(pp.words[0]); };
  const jump = (r: (typeof KEY_ROWS)[number]) => { setNode(r.node); setParam(r.param); setWord(r.word); };

  return (
    <>
      <Sec id="hz-node" title="노드 · 변수 · 가이드워드">
        <Seg label="노드" value={node} cols={2} options={NODES.map((x) => ({ v: x.id, label: x.name }))} onChange={pickNode} />
        <p className="small"><b>설계 의도:</b> {n.intent}. <span className="muted">관련 태그 {n.tags}</span></p>
        <Seg label="변수" value={p.id} options={n.params.map((x) => ({ v: x.id, label: x.ko }))} onChange={pickParam} />
        <Seg label="가이드워드" value={g.id} cols={4} options={GUIDE_WORDS.filter((x) => p.words.includes(x.id)).map((x) => ({ v: x.id, label: x.ko }))} onChange={setWord} />
        <p className="sl-verdict" aria-live="polite">이탈: <b>{n.name} — {deviation(p, g)}</b> <span className="small muted">({g.en}: {g.meaning})</span></p>
        <p className="small muted">정답 줄이 있는 이탈: {KEY_ROWS.map((r, k) => {
          const nn = NODES.find((x) => x.id === r.node)!, pp = nn.params.find((x) => x.id === r.param)!, gg = GUIDE_WORDS.find((x) => x.id === r.word)!;
          return <button key={k} type="button" className="sl-link" onClick={() => jump(r)}>{nn.name} {deviation(pp, gg)}</button>;
        })}</p>
      </Sec>

      {key ? <SortGame key={`${key.node}-${key.param}-${key.word}`} row={key} /> : (
        <p className="small">이 이탈은 정답 줄이 없어요 — 아래 «내 HAZOP 표»에 직접 써 봐요.</p>
      )}

      <Sec id="hz-my" title="내 HAZOP 표">
        <p className="small">«{n.name} — {deviation(p, g)}» 한 줄. 결과는 <b>방호가 없다고 보고</b> 쓰고, 방호는 따로 칸에.</p>
        {(['cause', 'conseq', 'guard', 'rec'] as const).map((c) => (
          <label key={c} className="sl-field"><span className="calc-label">{COL_LABEL[c]}</span>
            <textarea className="sim-input sl-ta" rows={2} value={draft[c]} onChange={(e) => setDraft((d) => ({ ...d, [c]: e.target.value }))} /></label>
        ))}
        <label className="sl-field"><span className="calc-label">위험성(선택 — 위험성 평가 탭의 가능성 × 중대성)</span>
          <input className="sim-input" value={draft.risk} placeholder="예: 2 × 5 = 10 높음" onChange={(e) => setDraft((d) => ({ ...d, risk: e.target.value }))} /></label>
        <button type="button" className="btn btn-wide" disabled={!draft.cause && !draft.conseq}
          onClick={() => { setRows((rs) => [...rs, { id: String(Date.now()), node: n.id, param: p.id, word: g.id, ...draft }]); setDraft({ cause: '', conseq: '', guard: '', rec: '', risk: '' }); }}>표에 더하기</button>
        {rows.length > 0 && (
          <>
            <ul className="sl-list">
              {rows.map((r) => {
                const nn = NODES.find((x) => x.id === r.node), pp = nn?.params.find((x) => x.id === r.param), gg = GUIDE_WORDS.find((x) => x.id === r.word);
                return (
                  <li key={r.id}><b>{nn?.name} — {pp && gg ? deviation(pp, gg) : '?'}</b><br />
                    <span className="small">원인: {r.cause || '-'} / 결과: {r.conseq || '-'} / 안전장치: {r.guard || '-'} / 권고: {r.rec || '-'}{r.risk ? ` / 위험성: ${r.risk}` : ''}</span>
                    <br /><button type="button" className="sl-link" onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}>이 줄 지우기</button></li>
                );
              })}
            </ul>
            <ExportBar name="HAZOP연습표.txt" text={() => rowsToText(rows)} />
          </>
        )}
        <p className="small muted">이 기기에만 저장돼요.</p>
        <SeeAlso items={[{ href: '#/tool/pnid', label: '장비 지도(가상 P&ID)', sub: '노드의 태그·인터록을 그림에서 찾기(DR13)' }]} />
      </Sec>
      <SiteFirst>실제 HAZOP 은 그 장비의 최신 P&ID·인터록 원인–결과 매트릭스·제조사 자료로, 여러 분야가 함께 해요. 이 표의 정답 줄 둘(탱크 수위 감소·배기 부압 감소)은 연습용이에요.</SiteFirst>
    </>
  );
}

function SortGame({ row }: { row: (typeof KEY_ROWS)[number] }) {
  const [seed, setSeed] = useState(() => (Date.now() & 0xffff) + 3);
  const items = useMemo(() => shuffle(row.items, rng(seed)), [row, seed]);
  const [picks, setPicks] = useState<Record<string, Col | undefined>>({});
  const [res, setRes] = useState<ReturnType<typeof gradeSort> | null>(null);
  const all = items.every((it) => picks[it.text]);
  return (
    <Sec id="hz-sort" title="이 항목은 어느 칸?">
      <p className="small">출처: {row.source}. 항목마다 칸을 골라요. «표에 쓰면 안 됨»도 있어요.</p>
      {items.map((it) => {
        const k = row.items.indexOf(it);
        const ok = res ? res.at[k] : undefined;
        return (
          <fieldset key={it.text} className={`sl-q${ok === true ? ' ok' : ok === false ? ' bad' : ''}`}>
            <legend>{it.text}</legend>
            <Seg label={it.text} value={picks[it.text]} cols={3} options={COLS.map((c) => ({ v: c, label: COL_LABEL[c] }))}
              onChange={(c) => { if (!res) setPicks((p) => ({ ...p, [it.text]: c })); }} />
            {res && <p className="small sl-why">{ok ? '맞음' : `바른 칸: ${COL_LABEL[it.col]}`}{it.note ? ` — ${it.note}` : ''}</p>}
          </fieldset>
        );
      })}
      <div className="sl-row2">
        {!res ? <button type="button" className="btn btn-primary" disabled={!all} onClick={() => setRes(gradeSort(row, picks))}>확인</button>
          : <button type="button" className="btn btn-primary" onClick={() => { setPicks({}); setRes(null); setSeed((s) => s + 17); }}>다시 섞기</button>}
      </div>
      {res && <ScoreLine right={res.right} total={res.total} />}
    </Sec>
  );
}
