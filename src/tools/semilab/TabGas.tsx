// 탭 — 가스 카드 사전(SE02·SE04·SE05)과 공정 흐름 지도(SE01). 글은 data.ts 한 곳.
import { useMemo, useState } from 'react';
import { autoChem } from '../../components/Formula';
import { getLessonMeta } from '../../content/load';
import { pfcOf } from '../../engine';
import { gwpOf } from './calc';
import { CLASSES, GASES, PROCS, gasOf, type HazClass } from './data';
import { Sec } from './ui';

const clsLabel = (c: HazClass) => CLASSES.find((x) => x.id === c)!.label;

export function LessonLinks({ ids }: { ids: string[] }) {
  return (
    <p className="small sl-lessons">
      {ids.map((id, i) => {
        const m = getLessonMeta(id);
        return <span key={id}>{i > 0 && ' · '}<a href={`#/lesson/${id}`}>{id}{m ? ` ${m.title.split(' — ')[0]}` : ''}</a></span>;
      })}
    </p>
  );
}

export function GasCard({ id, onCalc }: { id: string; onCalc?: () => void }) {
  const gas = gasOf(id);
  if (!gas) return null;
  return (
    <article className="sl-card sl-gas" aria-labelledby={`sl-gas-${gas.id}`} data-testid="sl-gas-card">
      <h3 id={`sl-gas-${gas.id}`} className="sl-gas-h">{autoChem(gas.id)} <span className="muted">{gas.name}</span></h3>
      <p className="sl-tags">
        {gas.classes.length ? gas.classes.map((c) => <span key={c} className={`sl-tag sl-tag-${c}`}>{clsLabel(c)}</span>) : <span className="sl-tag">다섯 칸 밖(반응 산물이 문제)</span>}
      </p>
      <dl className="sl-dl">
        <dt>대표 위험</dt><dd><ul>{gas.hazard.map((h) => <li key={h}>{autoChem(h)}</li>)}</ul></dd>
        <dt>어디서 오나</dt><dd>{autoChem(gas.where)}</dd>
        <dt>처리 방식</dt><dd><ul>{gas.treat.map((h) => <li key={h}>{autoChem(h)}</li>)}</ul></dd>
        {gas.eq && <><dt>반응</dt><dd><ul>{gas.eq.map((h) => <li key={h}>{autoChem(h)}</li>)}</ul></dd></>}
        {gas.expo && <><dt>노출 기준</dt><dd>{gas.expo}<br /><span className="muted small">참고용 — SE02 표(NIOSH REL·IDLH). 국내 고시 최신판·그 가스의 SDS 가 우선.</span></dd></>}
        {gas.gwp && <><dt>GWP-100</dt><dd>{gwpOf(gas.gwp).toLocaleString('en-US')} <span className="muted small">(IPCC AR6, chem PFC 표)</span></dd></>}
        {gas.gwp && (() => {
          const p = pfcOf(gas.gwp);
          return <><dt>분해 온도(연소식)</dt><dd data-testid="sl-gas-temp">
            {p.refRangeC ? `대략 ${p.refRangeC[0].toLocaleString('en-US')}~${p.refRangeC[1].toLocaleString('en-US')} °C` : '문헌 값 없음 — 장비 사양 확인'}
            <br /><span className="muted small">참고용 — 제조사 표 우선. 근거는 <a href="#/pfc">PFC 처리 계산기</a>.</span></dd></>;
        })()}
      </dl>
      {gas.calc && onCalc && <button type="button" className="btn btn-wide" onClick={onCalc}>이 가스로 생성량 계산 →</button>}
      <LessonLinks ids={gas.lessons} />
    </article>
  );
}

export function TabDict({ sel, onSel, onCalc }: { sel: string; onSel: (id: string) => void; onCalc: (id: string) => void }) {
  const [cls, setCls] = useState<HazClass | 'all'>('all');
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return GASES.filter((x) => (cls === 'all' || x.classes.includes(cls)) && (!t || x.id.toLowerCase().includes(t) || x.name.includes(t)));
  }, [cls, q]);
  return (
    <Sec id="sl-dict" title="가스 카드 사전 — 무엇이, 왜 위험하고, 어떻게 처리하나">
      <p className="small muted">«이 가스는 무엇 무엇이 동시에 위험한가»로 읽어요. 한 가스가 여러 칸에 들어가요(SE02).</p>
      <div className="sl-chips" role="group" aria-label="위험 분류로 거르기">
        <button type="button" aria-pressed={cls === 'all'} className={`sl-chip${cls === 'all' ? ' on' : ''}`} onClick={() => setCls('all')}>전체</button>
        {CLASSES.map((c) => (
          <button key={c.id} type="button" aria-pressed={cls === c.id} className={`sl-chip${cls === c.id ? ' on' : ''}`} onClick={() => setCls(c.id)}>{c.label}</button>
        ))}
      </div>
      <label className="conv-field" htmlFor="sl-dict-q">
        <span className="calc-label">찾기(화학식·이름)</span>
        <input id="sl-dict-q" className="sim-input conv-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="예: NF3, 실레인" />
      </label>
      <div className="sl-gaslist" role="group" aria-label="가스 고르기">
        {list.map((x) => (
          <button key={x.id} type="button" aria-pressed={sel === x.id} className={`sl-gasbtn${sel === x.id ? ' on' : ''}`} onClick={() => onSel(x.id)}>
            <b>{autoChem(x.id)}</b><span>{x.classes.map((c) => CLASSES.find((k) => k.id === c)!.short).join('·') || '—'}</span>
          </button>
        ))}
        {!list.length && <p className="small muted">맞는 가스가 없어요.</p>}
      </div>
      <GasCard id={sel} onCalc={() => onCalc(sel)} />
    </Sec>
  );
}

export function TabFlow({ onGas }: { onGas: (id: string) => void }) {
  const [p, setP] = useState('etch');
  const cur = PROCS.find((x) => x.id === p)!;
  return (
    <Sec id="sl-flow" title="공정 흐름 지도 — 배기는 어디서 오나">
      <p className="small muted">칩은 아래 단계를 수백 번 되풀이해서 만들어요(순서는 제품마다 달라요). 공정을 누르면 대표 배기 가스가 나와요.</p>
      <ol className="sl-flow" aria-label="공정 단계">
        {PROCS.map((x) => (
          <li key={x.id}>
            <button type="button" aria-pressed={p === x.id} className={`sl-flowbtn${p === x.id ? ' on' : ''}`} onClick={() => setP(x.id)}>
              {x.label}{x.gases.length ? <small> 가스 {x.gases.length}</small> : <small> 가스 거의 없음</small>}
            </button>
          </li>
        ))}
      </ol>
      <div className="sl-card" aria-live="polite">
        <h3 className="sl-gas-h">{cur.label}</h3>
        <p className="small">{autoChem(cur.what)}</p>
        <p className="small"><b>스크러버 부하</b> {autoChem(cur.load)}</p>
        {cur.gases.length > 0 && (
          <div className="sl-chips" role="group" aria-label={`${cur.label} 대표 가스 — 누르면 가스 카드`}>
            {cur.gases.map((id) => <button key={id} type="button" className="sl-chip" onClick={() => onGas(id)}>{autoChem(id)} 카드 →</button>)}
          </div>
        )}
        <LessonLinks ids={cur.lessons} />
      </div>
      <div className="sl-card">
        <h3 className="sl-gas-h">가스의 길</h3>
        <p className="small">공정 챔버(진공) → 드라이 펌프(퍼지 N2 를 많이 넣음) → <b>스크러버</b> → 배기 덕트.</p>
        <p className="small">그래서 스크러버 입구 = 공정 잔여 가스 + 부산물 + 펌프 퍼지 N2. 대부분이 N2 이고, N2 를 더 넣어도 <b>양은 그대로</b>, 농도만 묽어져요.</p>
        <p className="small">입구 농도(ppm) = 가스 ÷ (가스 + N2) × 10⁶ — 예: SiH4 0.5 SLM + N2 50 SLM ≈ 9,901 ppm. 직접 계산은 <a href="#/tool/dilution">희석·혼합 계산기</a>.</p>
        <p className="small"><b>고장 모양</b> 증착 라인은 막힘, 식각 라인은 부식·산, 세정 시간대는 불소 봉우리 — 고장을 보면 «이 스크러버는 어떤 공정 뒤에 있나»부터 물어요.</p>
      </div>
    </Sec>
  );
}
