// 탭 — 센서별 PM 카드(MN09): 검색·묶음 거르기, 카드마다 무엇·주기·점검·흔한 고장·열화 지표, 세 카드엔 레슨 풀이 계산.
import { useState } from 'react';
import { PM_CARDS, PM_GROUPS, filterCards, RETURN_CHECKS, heaterCheck, mfcZero, flameTrend, type PmCard, type PmGroup } from './pmcard';
import { Sec, Seg, NumField, Steps, Errors, useDraft } from './ui';
import { fx } from './fmt';
import { getLessonMeta } from '../../content/load';

const nums = (s: string) => s.split(/[\s,·/]+/).map((x) => x.trim().replace(/[−–]/g, '-')).filter(Boolean).map(Number);

export default function TabPmCard() {
  const [q, setQ] = useState('');
  const [g, setG] = useState<PmGroup | 'all'>('all');
  const [done, setDone] = useState<boolean[]>(() => RETURN_CHECKS.map(() => false));
  const list = filterCards(q, g);

  return (
    <>
      <Sec id="mn-pm" title="센서별 PM 카드 — 깨끗하게, 그리고 «돌아왔나»">
        <p className="small muted">MN09 의 장치마다 무엇을 보고 무엇이 흔히 고장 나는지 모았어요. <b>주기는 사이트 절차·제조사 매뉴얼</b>을 따르고, 우리 설비의 추세로 맞춰요 — 이 카드는 고정 주기를 주지 않아요.</p>
        <label className="conv-field" htmlFor="mn-pm-q">
          <span className="calc-label">찾기(이름·증상·낱말)</span>
          <input id="mn-pm-q" className="mn-input" type="search" value={q} placeholder="예: 드리프트, Flame Fail, 영점" onChange={(e) => setQ(e.target.value)} />
        </label>
        <Seg label="묶음" value={g} options={PM_GROUPS} onChange={setG} cols={4} />
        <p className="small muted" aria-live="polite" data-testid="pm-count">카드 {list.length}장</p>
      </Sec>

      {list.length === 0 && <p className="small">맞는 카드가 없어요. 낱말을 줄이거나 묶음을 «전부»로 바꿔 보세요.</p>}
      <ul className="mn-seq">
        {list.map((c) => <li key={c.id}><Card c={c} /></li>)}
      </ul>

      <Sec id="mn-pm-ret" title="정비 후 «정상 복귀 확인»">
        <p className="small muted">«불 붙었으니 끝»이 아니라, 숫자가 정비 전 정상값으로 돌아온 것을 보고 끝내요. 목록과 기준값은 사이트 절차·제조사 매뉴얼 우선.</p>
        <ol className="mn-seq">
          {RETURN_CHECKS.map((r, i) => (
            <li key={i}>
              <label className="mn-check mn-retchk">
                <input type="checkbox" checked={done[i]} onChange={(e) => setDone((d) => d.map((x, j) => (j === i ? e.target.checked : x)))} />
                <span><b>{i + 1}.</b> {r}</span>
              </label>
            </li>
          ))}
        </ol>
        <p className="mn-score" aria-live="polite"><b>확인</b> {done.filter(Boolean).length} / {RETURN_CHECKS.length}{done.every(Boolean) ? ' — 모두 확인했어요. 값을 기록으로 남겨요.' : ''}</p>
        <button type="button" className="btn" onClick={() => setDone(RETURN_CHECKS.map(() => false))}>체크 지우기</button>
      </Sec>
    </>
  );
}

function Card({ c }: { c: PmCard }) {
  return (
    <article className="mn-card mn-pmcard" aria-labelledby={`mn-pm-${c.id}`}>
      <div className="mn-card-head">
        <b id={`mn-pm-${c.id}`}>{c.name}</b>
        <span className="mn-badge">{PM_GROUPS.find((x) => x.v === c.group)!.label}</span>
      </div>
      <p className="mn-p">{c.what}</p>
      <dl className="mn-pmdl">
        <dt>주기</dt><dd>{c.interval}</dd>
        <dt>추세로 맞추기</dt><dd>{c.trend}</dd>
        <dt>점검</dt><dd><ul>{c.check.map((x) => <li key={x}>{x}</li>)}</ul></dd>
        <dt>흔한 고장</dt><dd><ul>{c.faults.map((x) => <li key={x}>{x}</li>)}</ul></dd>
        {c.safety && <><dt>안전</dt><dd>⚠ {c.safety}</dd></>}
      </dl>
      {c.calc === 'heater' && <HeaterCalc />}
      {c.calc === 'mfc' && <MfcCalc />}
      {c.calc === 'flame' && <FlameCalc />}
      <p className="small mn-pmlinks">
        {c.lessons.map((id) => {
          const m = getLessonMeta(id);
          return m ? <a key={id} href={`#/lesson/${id}`}>{id} {m.title}</a> : null;
        })}
        {c.tool && <a href={c.tool.href}>{c.tool.label}</a>}
      </p>
    </article>
  );
}

function HeaterCalc() {
  const d = useDraft({ V: 220, P: 2000 });
  const [ms, setMs] = useState('24.0, 24.4, 28.0');
  const r = heaterCheck(d.n.V, d.n.P, nums(ms));
  return (
    <details className="mn-guide">
      <summary className="small"><b>계산 — 명판으로 정상 저항, 같은 것끼리 비교</b></summary>
      <div className="mn-row3">
        <NumField id="mn-pm-v" label="명판 전압" unit="V" value={d.d.V} onChange={d.set('V')} />
        <NumField id="mn-pm-p" label="명판 전력" unit="W" value={d.d.P} onChange={d.set('P')} />
      </div>
      <label className="conv-field" htmlFor="mn-pm-ms"><span className="calc-label">잰 저항들(쉼표로, 차단·LOTO 후)</span>
        <input id="mn-pm-ms" className="mn-input" inputMode="decimal" value={ms} onChange={(e) => setMs(e.target.value)} /></label>
      {r.ok ? (
        <>
          <Steps steps={r.steps} formula="R = V² ÷ P · 차이 % = (측정 − 기준) ÷ 기준 × 100" />
          <ul className="small">{r.rows.map((x, i) => <li key={i}>{x.r} Ω{x.flag ? ` — ${x.flag}` : ''}</li>)}</ul>
        </>
      ) : <Errors errors={r.errors} />}
      <p className="small muted">OL(무한대) = 단선 — 숫자 칸에는 넣지 말고 그 자체로 판정해요. 허용 범위는 제조사 자료.</p>
    </details>
  );
}

function MfcCalc() {
  const d = useDraft({ off: 0.2 });
  const [qs, setQs] = useState('2, 20');
  const r = mfcZero(d.n.off, nums(qs));
  return (
    <details className="mn-guide">
      <summary className="small"><b>계산 — 영점 이동이 주는 % 오차</b></summary>
      <NumField id="mn-pm-off" label="영점 이동(흐름을 막고 읽은 값)" unit="SLM" value={d.d.off} onChange={d.set('off')} />
      <label className="conv-field" htmlFor="mn-pm-qs"><span className="calc-label">흘리는 유량들(쉼표로)</span>
        <input id="mn-pm-qs" className="mn-input" inputMode="decimal" value={qs} onChange={(e) => setQs(e.target.value)} /></label>
      {r.ok ? <Steps steps={r.steps} formula="% 오차 = 영점 이동 ÷ 유량 × 100" /> : <Errors errors={r.errors} />}
      <p className="small muted">고정된 양이라 작은 유량에서 % 가 커져요. 조정 전 값(as-found)을 먼저 적어요.</p>
    </details>
  );
}

function FlameCalc() {
  const d = useDraft({ trip: 30, clean: 50 });
  const [ss, setSs] = useState('80, 75, 70, 65, 60');
  const r = flameTrend(nums(ss), d.n.trip, d.n.clean);
  return (
    <details className="mn-guide">
      <summary className="small"><b>계산 — 화염 신호 추세로 청소 주기(MN09 풀이 ②)</b></summary>
      <label className="conv-field" htmlFor="mn-pm-ss"><span className="calc-label">청소 직후부터 주마다 잰 화염 신호(%, 쉼표로)</span>
        <input id="mn-pm-ss" className="mn-input" inputMode="decimal" value={ss} onChange={(e) => setSs(e.target.value)} /></label>
      <div className="mn-row3">
        <NumField id="mn-pm-trip" label="차단 기준(설비 설정)" unit="%" value={d.d.trip} onChange={d.set('trip')} />
        <NumField id="mn-pm-cl" label="청소할 신호" unit="%" value={d.d.clean} onChange={d.set('clean')} />
      </div>
      {r.ok ? <Steps steps={r.steps} /> : <Errors errors={r.errors} />}
      {r.ok && <p className="small">가장 빨랐던 Flame Fail 이력보다 충분히 짧은지 확인하고({fx(r.interval, 1)}주), 다른 정기 정비와 묶을 수 있으면 묶어요.</p>}
      <p className="small muted">처음과 끝 두 점을 잇는 직선 어림(레슨 방법)이에요. 오염 속도가 바뀌면(공정 변경 등) 다시 정해요.</p>
    </details>
  );
}
