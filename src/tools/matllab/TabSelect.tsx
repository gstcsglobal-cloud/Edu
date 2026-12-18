// 탭 — 재질 선택 도우미(온도·약품 → 후보·주의·제외)와 MT09 풀이 ② 가상 표(«가장 나쁜 칸이 답»)
import { useState } from 'react';
import { CHEMS, hotNotes, judge, MARK_TXT, VCOLS, VTABLE, vtablePick, type Chem, type Mark, type Verdict } from './select';
import { NumField, Presets, Sec, SeeAlso, useDraft } from './ui';

const tagCls = (m: Mark) => `mt-tag mt-${m}`;
const GROUPS: readonly { title: string; test: (v: Verdict) => boolean }[] = [
  { title: '후보 — 고른 조건 모두 ○', test: (v) => v.worst === 'o' },
  { title: '확인 필요 — △ 조건부 또는 레슨에 자료 없음', test: (v) => v.worst === 'c' || v.worst === 'n' },
  { title: '피함 — × 가 하나라도 있음', test: (v) => v.worst === 'x' },
];

export default function TabSelect() {
  const o = useDraft({ T: 70 });
  const [chems, setChems] = useState<Chem[]>(['hf']);
  const [kinds, setKinds] = useState<string[]>(['플라스틱', '금속', '유리·세라믹']);
  const toggle = (c: Chem) => setChems((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));
  const T = o.n.T;
  const vs = judge(T, chems).filter((v) => kinds.includes(v.m.kind));
  const hot = hotNotes(T, chems);
  const [vcols, setVcols] = useState<number[]>([0, 1, 2, 3]);
  const vp = vtablePick(vcols);
  return (
    <>
      <Sec id="mt-se" title="재질 선택 도우미 — 온도·약품을 넣으면">
        <p className="warn small"><b>참고용 — 제조사 표 우선.</b> 레슨이 말한 경향으로 «어느 쪽을 먼저 의심할지»만 보여 줘요. 최종 재질은 제조사 내약품성 표와 사이트 사양으로 정해요.</p>
        <Presets items={[
          { label: '세정수 70 °C, 약품 양호', sub: 'MT09 풀이 ① — PVC 온도 탈락', on: () => { o.load({ T: 70 }); setChems([]); } },
          { label: 'HF 세정수 40 °C', sub: '티타늄·유리·스테인리스 ×', on: () => { o.load({ T: 40 }); setChems(['hf']); } },
          { label: 'NaOH 80 °C', sub: 'PVDF △ · 알루미늄 ×', on: () => { o.load({ T: 80 }); setChems(['naoh']); } },
          { label: '차아염소산 40 °C', sub: 'PP × · 티타늄 ○', on: () => { o.load({ T: 40 }); setChems(['ox']); } },
        ]} />
        <fieldset className="conv-box">
          <legend>조건</legend>
          <NumField id="mt-se-t" label="그 구간의 최고 온도(고장 때 포함)" unit="°C" value={o.d.T} onChange={o.set('T')} />
          <p className="calc-label" id="mt-se-chem">닿는 약품(여러 개 고르기)</p>
          <div className="mt-chips" role="group" aria-labelledby="mt-se-chem">
            {CHEMS.map((c) => (
              <button key={c.id} type="button" className="mt-chip" aria-pressed={chems.includes(c.id)} onClick={() => toggle(c.id)}>
                {c.label}<small>{c.sub}</small>
              </button>
            ))}
          </div>
          <p className="calc-label" id="mt-se-kind">보여 줄 재료</p>
          <div className="mt-chips" role="group" aria-labelledby="mt-se-kind">
            {['플라스틱', '금속', '유리·세라믹'].map((k) => (
              <button key={k} type="button" className="mt-chip" aria-pressed={kinds.includes(k)}
                onClick={() => setKinds((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))}>{k}</button>
            ))}
          </div>
        </fieldset>
        {hot.length > 0 && <div className="warn small" role="status"><b>고온 구간</b><ul className="mt-list">{hot.map((h) => <li key={h}>{h}</li>)}</ul></div>}
        <div aria-live="polite" className="mt-panel" style={{ gap: 10 }}>
          {GROUPS.map((g) => {
            const list = vs.filter(g.test);
            return (
              <div key={g.title} style={{ display: 'grid', gap: 6 }}>
                <h3 className="mt-grp">{g.title} <span className="muted small">({list.length})</span></h3>
                {list.length === 0 && <p className="muted small">없음</p>}
                {list.map((v) => (
                  <div key={v.m.id} className="mt-res" data-testid={`mt-se-${v.m.id}`}>
                    <div className="mt-res-head"><b>{v.m.name}</b><span className={tagCls(v.worst)}>{MARK_TXT[v.worst]}</span></div>
                    {v.lines.length > 0 && (
                      <ul>
                        {v.lines.map((l) => (
                          <li key={l.what + l.why}><span className={tagCls(l.mark)}>{MARK_TXT[l.mark].split(' ')[0]}</span> <b>{l.what}</b> — {l.why}{l.lesson && <span className="muted"> ({l.lesson})</span>}</li>
                        ))}
                      </ul>
                    )}
                    {v.lines.length === 0 && <p className="muted small">고른 조건이 없어요 — 온도·약품을 넣어 보세요.</p>}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <p className="muted small">네 질문에 모두 «예»여야 해요: 최고 온도 &lt; 재질 한계 · 약품 칸 양호 · 그 온도의 허용 압력 ≥ 설계 압력(«허용 압력» 탭) · 정전기·불·자외선·지지 간격(MT09).</p>
      </Sec>

      <Sec id="mt-vt" title="가상 내약품성 표로 한 재질 고르기(MT09 풀이 ②)">
        <p className="small">한 배관에 운전 넷이 번갈아 흘러요. <b>연습용 가상 표</b>예요(○ 양호 · △ 조건부 · × 불가). 열을 눌러 그 배관에 오는 운전을 고르세요 — «× 가 하나라도 있으면 못 쓴다».</p>
        <div className="mt-scroll">
          <table className="mt-ctable">
            <thead>
              <tr>
                <th scope="col">재질</th>
                {VCOLS.map((c, i) => (
                  <th key={c} scope="col">
                    <button type="button" className="mt-chip" style={{ minHeight: 44, padding: '2px 4px', fontSize: '0.72rem', borderRadius: 10 }} aria-pressed={vcols.includes(i)}
                      onClick={() => setVcols((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i].sort()))}>{c}</button>
                  </th>
                ))}
                <th scope="col">판정</th>
              </tr>
            </thead>
            <tbody>
              {VTABLE.map((r, ri) => (
                <tr key={r.name}>
                  <th scope="row">{r.name}</th>
                  {r.cells.map((m, i) => <td key={i} className={vcols.includes(i) ? 'mt-pick' : ''}><span className={`mt-${m}`}>{MARK_TXT[m].split(' ')[0]}</span></td>)}
                  <td><span className={tagCls(vp[ri].worst)} data-testid={`mt-vt-${r.name}`}>{vp[ri].worst === 'x' ? '탈락' : vp[ri].worst === 'c' ? '조건부' : '가능'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small" role="status">
          {vcols.length === 0 ? '운전을 하나 이상 골라 주세요.' : `× 없이 덮는 재질: ${vp.filter((r) => r.worst !== 'x').map((r) => r.name).join(' · ') || '없음'}`}
          {vcols.length === 4 && ' — 한 재질이면 PFA(대개 금속·FRP 관 안쪽 라이닝). 다른 길: 라인을 나눠 ⓒ 는 PP, ⓓ 는 PVDF.'}
        </p>
        <SeeAlso items={[
          { href: '#/tool/matllab/derate', label: '허용 압력 탭', sub: '온도 × 감소 계수로 압력까지 확인' },
          { href: '#/tool/matllab/elast', label: '고무·O링 탭', sub: '가스켓·O링은 따로 호환표로' },
          { href: '#/tool/heatlab/pipe', label: '배관·결로(열 계산기)', sub: '덕트 벽이 노점 아래로 내려가는 곳 찾기(MT14)' },
        ]} />
      </Sec>
    </>
  );
}
