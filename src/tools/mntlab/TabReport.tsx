// 탭 — 보고서 템플릿(MN14 · L35 확장): 정비 보고서/개선 제안서 칸 채우기, 빠진 칸·말투 점검, 이 기기에 저장, 인쇄·글 복사, 근거 숫자 도우미.
import { useEffect, useState } from 'react';
import { KINDS, AUDIENCE, CAUSE_TAGS, STORE_REPORT, fieldsOf, emptyReport, loadReport, checkReport, reportText, EXAMPLE_REPAIR, EXAMPLE_PROPOSAL, payback, zeroChance, type ReportState, type Kind, type CauseTag } from './report';
import { Sec, Seg, NumField, Steps, Errors, useDraft } from './ui';
import { fx, f } from './fmt';

const read = (): ReportState => { try { return loadReport(localStorage.getItem(STORE_REPORT)); } catch { return emptyReport(); } };
const LEVEL = { miss: '빠짐', warn: '주의', tip: '길잡이' } as const;

export default function TabReport() {
  const [st, setSt] = useState<ReportState>(read);
  const [msg, setMsg] = useState('');
  useEffect(() => { try { localStorage.setItem(STORE_REPORT, JSON.stringify(st)); } catch { /* 저장 못 해도 화면은 돈다 */ } }, [st]);

  const fs = fieldsOf(st.kind);
  const chk = checkReport(st);
  const setF = (id: string, v: string) => setSt((s) => ({ ...s, fields: { ...s.fields, [id]: v } }));
  const append = (id: string, line: string) => setSt((s) => ({ ...s, fields: { ...s.fields, [id]: [s.fields[id]?.trim(), line].filter(Boolean).join('\n') } }));
  const aud = AUDIENCE.find((a) => a.v === st.audience);

  const switchKind = (k: Kind) => {
    if (k === st.kind) return;
    const filled = Object.values(st.fields).some((v) => v.trim());
    if (filled && !confirm('종류를 바꾸면 지금 칸이 비워져요(제목·설비·날짜는 남아요). 바꿀까요?')) return;
    setSt((s) => ({ ...emptyReport(k), title: s.title, equip: s.equip, date: s.date, audience: s.audience }));
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(reportText(st)); setMsg('보고서 글을 복사했어요.'); }
    catch { setMsg('복사가 막혀 있어요(브라우저 설정).'); }
  };
  const loadEx = () => {
    if (Object.values(st.fields).some((v) => v.trim()) && !confirm('레슨 예(가상)로 바꿀까요? 지금 쓴 칸은 지워져요.')) return;
    setSt(st.kind === 'repair' ? EXAMPLE_REPAIR : EXAMPLE_PROPOSAL);
  };
  const jump = (id: string) => document.getElementById(`mn-rp-${id}`)?.focus();

  return (
    <>
      <div className="mn-screen mn-panel">
        <Sec id="mn-rp" title="보고서 템플릿 — 첫 세 줄에 결론">
          <p className="small muted">MN14 의 정비 보고서 뼈대에 L35 의 «숫자의 기준·가설과 판별·검증»을 더했어요. 이 기기에만 저장돼요. 실명·고객사·S/N 은 넣지 않아요.</p>
          <Seg label="보고서 종류" value={st.kind} options={KINDS} onChange={switchKind} />
          <label className="conv-field" htmlFor="mn-rp-title"><span className="calc-label">제목</span>
            <input id="mn-rp-title" className="mn-input" value={st.title} onChange={(e) => setSt((s) => ({ ...s, title: e.target.value }))} /></label>
          <div className="mn-row3">
            <label className="conv-field" htmlFor="mn-rp-equip"><span className="calc-label">설비(가상 이름·위치)</span>
              <input id="mn-rp-equip" className="mn-input" value={st.equip} onChange={(e) => setSt((s) => ({ ...s, equip: e.target.value }))} /></label>
            <label className="conv-field" htmlFor="mn-rp-date"><span className="calc-label">날짜</span>
              <input id="mn-rp-date" type="date" className="mn-input" value={st.date} onChange={(e) => setSt((s) => ({ ...s, date: e.target.value }))} /></label>
          </div>
          <p className="calc-label" id="mn-rp-aud-l">읽는 사람 — 앞에 둘 것이 달라요(숫자는 같게)</p>
          <Seg label="읽는 사람" value={st.audience || 'none'} options={[{ v: 'none', label: '고르기 전' }, ...AUDIENCE]}
            onChange={(v) => setSt((s) => ({ ...s, audience: v === 'none' ? '' : v }))} cols={4} />
          {aud && <ul className="small mn-tips">{aud.tips.map((t) => <li key={t}>{t}</li>)}</ul>}
        </Sec>

        <Sec id="mn-rp-f" title={st.kind === 'repair' ? '정비 보고서 칸' : '개선 제안서 한 장'}>
          {fs.map((x) => (
            <div key={x.id} className="mn-rpf">
              <label className="conv-field" htmlFor={`mn-rp-${x.id}`}>
                <span className="calc-label">{x.title} <span className={`mn-badge${x.need === 'must' ? ' bad' : ''}`}>{x.need === 'must' ? '필수' : x.need === 'should' ? '권장' : '선택'}</span> <span className="small muted">{x.src}</span></span>
                <span className="small muted">{x.hint}</span>
                <textarea id={`mn-rp-${x.id}`} className="mn-text mn-rp-text" rows={x.rows ?? 3} value={st.fields[x.id] ?? ''} onChange={(e) => setF(x.id, e.target.value)} />
              </label>
              {x.id === 'cause' && (
                <Seg label="원인 꼬리표" value={st.causeTag || 'none'} options={[{ v: 'none', label: '꼬리표?' }, ...CAUSE_TAGS]}
                  onChange={(v) => setSt((s) => ({ ...s, causeTag: (v === 'none' ? '' : v) as CauseTag }))} cols={5} />
              )}
            </div>
          ))}
        </Sec>

        <Sec id="mn-rp-chk" title={`점검 — 필수 ${chk.mustDone} / ${chk.mustTotal}`}>
          <p className={`mn-score ${chk.ready ? 'mn-ok' : 'mn-bad'}`} aria-live="polite" data-testid="rp-ready">
            {chk.ready ? '✓ 필수 칸이 다 찼어요.' : '✕ 빠진 필수 칸이 있어요.'} 주의 {chk.findings.filter((x) => x.level === 'warn').length}개
          </p>
          {chk.findings.length > 0 && (
            <ul className="mn-findings">
              {chk.findings.map((x, i) => (
                <li key={i} className={`lv-${x.level}`}>
                  <span className={`mn-badge${x.level === 'miss' ? ' bad' : x.level === 'warn' ? ' warn' : ''}`}>{LEVEL[x.level]}</span>{' '}
                  {fs.some((y) => y.id === x.field) || x.field === 'equip'
                    ? <button type="button" className="mn-linkbtn" onClick={() => jump(x.field)}>{x.msg}</button>
                    : x.msg}
                </li>
              ))}
            </ul>
          )}
        </Sec>

        <div className="mn-row">
          <button type="button" className="btn" onClick={copy}>글 복사</button>
          <button type="button" className="btn" onClick={() => window.print()}>인쇄</button>
          <button type="button" className="btn" onClick={loadEx}>레슨 예(가상) 넣기</button>
          <button type="button" className="btn" onClick={() => { if (confirm('모든 칸을 지울까요?')) setSt(emptyReport(st.kind)); }}>새로 쓰기</button>
        </div>
        {msg && <p className="small" role="status">{msg}</p>}

        <details className="mn-card">
          <summary><b>미리 보기(복사·인쇄될 글)</b></summary>
          <pre className="mn-pre">{reportText(st)}</pre>
        </details>

        <ReportHelpers kind={st.kind} append={append} />
      </div>
      <pre className="mn-print mn-pre" aria-hidden="true">{reportText(st)}</pre>
    </>
  );
}

function ReportHelpers({ kind, append }: { kind: Kind; append: (id: string, line: string) => void }) {
  const pb = useDraft({ yearly: 42, pb: 7, pa: 2, cost: 30, inv: 1800 });
  const zc = useDraft({ db: 30, nb: 12, da: 14 });
  const p = payback({ yearly: pb.n.yearly, pilotBefore: pb.n.pb, pilotAfter: pb.n.pa, costPer: pb.n.cost, invest: pb.n.inv });
  const z = zeroChance(zc.n.db, zc.n.nb, zc.n.da);
  return (
    <details className="mn-card mn-helpers">
      <summary><b>근거 숫자 도우미(MN14 풀이)</b> — 회수 기간 · «조치 뒤 0건»</summary>
      <Sec id="mn-rp-pb" title="개선 제안 — 절감액과 단순 회수 기간">
        <div className="mn-row3">
          <NumField id="mn-rp-y" label="연간 건수(지금)" unit="건/년" value={pb.d.yearly} onChange={pb.set('yearly')} />
          <NumField id="mn-rp-c" label="건당 비용" unit="만원" value={pb.d.cost} onChange={pb.set('cost')} />
          <NumField id="mn-rp-pb" label="시범 전 건수" unit="건" value={pb.d.pb} onChange={pb.set('pb')} />
          <NumField id="mn-rp-pa" label="시범 후 건수" unit="건" value={pb.d.pa} onChange={pb.set('pa')} />
        </div>
        <NumField id="mn-rp-inv" label="투자비" unit="만원" value={pb.d.inv} onChange={pb.set('inv')} />
        {p.ok ? (
          <>
            <Steps steps={p.steps} formula="회수 기간 = 투자비 ÷ (줄어드는 건수 × 건당 비용)" />
            {kind === 'proposal' && (
              <button type="button" className="btn" onClick={() => append('p5', `시범 ${f(pb.n.pb)} → ${f(pb.n.pa)}건 → 전체 ${f(pb.n.yearly)} → ${f(p.after, 1)}건 어림, 절감 ${f(p.saving, 1)}만원/년·회수 ${fx(p.years, 1)}년. 효과가 절반이어도 ${f(p.halfSaving, 1)}만원/년·${fx(p.halfYears, 1)}년`)}>효과(근거) 칸에 넣기</button>
            )}
          </>
        ) : <Errors errors={p.errors} />}
        <p className="small muted">«단순»은 돈의 시간 가치·설비 수명·유지비 변화를 뺀 첫 어림이에요. 시범 숫자가 작으면 흔들림이 커서 효과 절반일 때도 함께 써요.</p>
      </Sec>
      <Sec id="mn-rp-zc" title="조치 뒤 0건 — 우연일 확률">
        <div className="mn-row3">
          <NumField id="mn-rp-db" label="조치 전 기간" unit="일" value={zc.d.db} onChange={zc.set('db')} />
          <NumField id="mn-rp-nb" label="그동안 건수" unit="건" value={zc.d.nb} onChange={zc.set('nb')} />
        </div>
        <NumField id="mn-rp-da" label="조치 뒤 0건인 기간" unit="일" value={zc.d.da} onChange={zc.set('da')} />
        {z.ok ? (
          <>
            <Steps steps={z.steps} formula="P(0건) = e^(−t ÷ 평균 간격) · 5 % 판정 기간 = 평균 간격 × ln 20" />
            {kind === 'repair' && (
              <button type="button" className="btn" onClick={() => append('evidence', `조치 후 ${f(zc.n.da)}일 0건 — 효과가 없을 때 우연 확률 e^(−${f(zc.n.da / z.mean, 2)}) ≈ ${fx(z.p * 100, 1)} %(조치 전 평균 간격 ${f(z.mean, 2)}일)`)}>근거 칸에 넣기</button>
            )}
          </>
        ) : <Errors errors={z.errors} />}
        <p className="small muted">고장이 서로 독립인 포아송 가정의 어림이에요. 판정 기간은 결과를 보기 전에 정하고, 그 기간에 같은 운전 조건(예: 퍼지)이 있었는지 함께 적어요.</p>
      </Sec>
    </details>
  );
}
