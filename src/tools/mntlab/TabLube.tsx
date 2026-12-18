// 탭 — 윤활 점검표(MN06): 점검 자리마다 정상/주의/조치 + 메모, 이 기기에 저장, 인쇄·CSV·글 복사. 도우미 계산은 레슨 풀이 셋.
import { useEffect, useState } from 'react';
import { LUBE_ITEMS, LUBE_GROUPS, JUDGE_LABEL, STORE_LUBE, emptyLube, loadLube, tally, rowsOf, lubeCsv, lubeText, vgRange, regrease, tenDegree, type Judge, type LubeState } from './lube';
import { Sec, NumField, Steps, Errors, useDraft } from './ui';

const read = (): LubeState => { try { return loadLube(localStorage.getItem(STORE_LUBE)); } catch { return emptyLube(); } };
const JUDGES: Exclude<Judge, ''>[] = ['ok', 'warn', 'act'];
const MARK: Record<Exclude<Judge, ''>, string> = { ok: '○', warn: '△', act: '✕' };

export default function TabLube() {
  const [st, setSt] = useState<LubeState>(read);
  const [msg, setMsg] = useState('');
  const [np, setNp] = useState({ point: '', look: '' });
  useEffect(() => { try { localStorage.setItem(STORE_LUBE, JSON.stringify(st)); } catch { /* 저장 못 해도 화면은 돈다 */ } }, [st]);

  const t = tally(st);
  const mark = (id: string) => st.marks[id] ?? { j: '' as Judge, note: '' };
  const setMark = (id: string, p: Partial<{ j: Judge; note: string }>) => setSt((s) => ({ ...s, marks: { ...s.marks, [id]: { ...mark(id), ...p } } }));
  const setHead = (k: keyof LubeState['head']) => (v: string) => setSt((s) => ({ ...s, head: { ...s.head, [k]: v } }));

  const copy = async () => {
    try { await navigator.clipboard.writeText(lubeText(st)); setMsg('글을 복사했어요 — 메신저·메일에 붙여 넣으세요.'); }
    catch { setMsg('복사가 막혀 있어요(브라우저 설정).'); }
  };
  const csv = () => {
    try {
      const blob = new Blob(['\uFEFF' + lubeCsv(st)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `윤활점검_${st.head.date || '날짜없음'}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      setMsg('CSV 파일을 내려받았어요(엑셀에서 열려요).');
    } catch { setMsg('내려받기가 막혀 있어요.'); }
  };
  const addCustom = () => {
    if (!np.point.trim()) { setMsg('점검 자리 이름을 적어 주세요.'); return; }
    setSt((s) => ({ ...s, custom: [...s.custom, { id: `c${Date.now().toString(36)}`, point: np.point.trim(), look: np.look.trim() }] }));
    setNp({ point: '', look: '' });
    setMsg('');
  };

  const card = (id: string, point: string, look: string, guide?: { ok: string; warn: string; act: string }, del?: () => void) => {
    const m = mark(id);
    return (
      <li key={id} className={`mn-card mn-lube${m.j ? ` j-${m.j}` : ''}`}>
        <div className="mn-card-head"><b>{point}</b>{m.j && <span className={`mn-badge${m.j === 'act' ? ' bad' : m.j === 'ok' ? ' ok' : ' warn'}`}>{MARK[m.j]} {JUDGE_LABEL[m.j]}</span>}</div>
        {look && <p className="small muted mn-p">{look}</p>}
        <div className="mn-judge" role="radiogroup" aria-label={`${point} 판정`}>
          {JUDGES.map((j) => (
            <button key={j} type="button" role="radio" aria-checked={m.j === j} className={`mn-judge-btn j-${j}${m.j === j ? ' on' : ''}`}
              onClick={() => setMark(id, { j: m.j === j ? '' : j })}>{MARK[j]} {JUDGE_LABEL[j]}</button>
          ))}
        </div>
        {guide && (
          <details className="mn-guide">
            <summary className="small">판정 길잡이</summary>
            <ul className="small">
              <li><b>○ 정상</b> {guide.ok}</li><li><b>△ 주의</b> {guide.warn}</li><li><b>✕ 조치</b> {guide.act}</li>
            </ul>
          </details>
        )}
        <label className="conv-field" htmlFor={`mn-lu-n-${id}`}>
          <span className="calc-label small">메모(값·위치·한 일)</span>
          <input id={`mn-lu-n-${id}`} className="mn-input" value={m.note} onChange={(e) => setMark(id, { note: e.target.value })} />
        </label>
        {del && <button type="button" className="btn mn-del" onClick={del}>이 항목 지우기</button>}
      </li>
    );
  };

  return (
    <>
      <div className="mn-screen mn-panel">
        <Sec id="mn-lu" title="윤활 점검표 — 적어도, 많아도, 더러워도 문제">
          <p className="small muted">MN06 의 점검 자리를 모았어요. 판정 기준값은 사이트 절차·제조사 매뉴얼이 우선이고, 이 표는 이 기기에만 저장돼요.</p>
          <div className="mn-row3">
            <label className="conv-field" htmlFor="mn-lu-eq"><span className="calc-label">설비(가상 이름·위치)</span>
              <input id="mn-lu-eq" className="mn-input" value={st.head.equip} onChange={(e) => setHead('equip')(e.target.value)} /></label>
            <label className="conv-field" htmlFor="mn-lu-dt"><span className="calc-label">점검일</span>
              <input id="mn-lu-dt" type="date" className="mn-input" value={st.head.date} onChange={(e) => setHead('date')(e.target.value)} /></label>
          </div>
          <label className="conv-field" htmlFor="mn-lu-who"><span className="calc-label">점검자(선택)</span>
            <input id="mn-lu-who" className="mn-input" value={st.head.who} onChange={(e) => setHead('who')(e.target.value)} /></label>
          <p className="mn-score" aria-live="polite" data-testid="lube-tally">
            <span className="mn-badge bad">✕ 조치 {t.act}</span> <span className="mn-badge warn">△ 주의 {t.warn}</span> <span className="mn-badge ok">○ 정상 {t.ok}</span> <span className="mn-badge">미점검 {t.none}</span>
          </p>
        </Sec>

        {LUBE_GROUPS.map((g) => (
          <Sec key={g} id={`mn-lu-${LUBE_GROUPS.indexOf(g)}`} title={g}>
            <ul className="mn-seq">{LUBE_ITEMS.filter((it) => it.group === g).map((it) => card(it.id, it.point, it.look, it))}</ul>
          </Sec>
        ))}

        <Sec id="mn-lu-c" title="내 설비 항목 더하기">
          {st.custom.length > 0 && (
            <ul className="mn-seq">{st.custom.map((c) => card(c.id, c.point, c.look, undefined, () => setSt((s) => {
              const marks = { ...s.marks }; delete marks[c.id];
              return { ...s, custom: s.custom.filter((x) => x.id !== c.id), marks };
            })))}</ul>
          )}
          <label className="conv-field" htmlFor="mn-lu-np"><span className="calc-label">점검 자리(예: 배기 팬 모터 반부하 쪽 베어링)</span>
            <input id="mn-lu-np" className="mn-input" value={np.point} onChange={(e) => setNp((p) => ({ ...p, point: e.target.value }))} /></label>
          <label className="conv-field" htmlFor="mn-lu-nl"><span className="calc-label">볼 것(선택)</span>
            <input id="mn-lu-nl" className="mn-input" value={np.look} onChange={(e) => setNp((p) => ({ ...p, look: e.target.value }))} /></label>
          <button type="button" className="btn mn-add" onClick={addCustom}>+ 항목 더하기</button>
        </Sec>

        <div className="mn-row">
          <button type="button" className="btn" onClick={copy}>글 복사</button>
          <button type="button" className="btn" onClick={csv}>CSV 받기</button>
          <button type="button" className="btn" onClick={() => window.print()}>인쇄</button>
          <button type="button" className="btn" onClick={() => { if (confirm('판정·메모를 모두 지울까요? (내가 더한 항목도 지워져요)')) setSt(emptyLube()); }}>새 점검표</button>
        </div>
        {msg && <p className="small" role="status">{msg}</p>}

        <LubeHelpers />
      </div>

      <LubePrint st={st} />
    </>
  );
}

/** 인쇄용 — 화면에는 숨기고 인쇄 때만 */
function LubePrint({ st }: { st: LubeState }) {
  const t = tally(st);
  return (
    <div className="mn-print" aria-hidden="true">
      <h2>윤활 점검표</h2>
      <p>설비: {st.head.equip || '　　　　'} · 점검일: {st.head.date || '　　　　'} · 점검자: {st.head.who || '　　　　'}</p>
      <p>조치 {t.act} · 주의 {t.warn} · 정상 {t.ok} · 미점검 {t.none}</p>
      <table className="mn-ptable">
        <thead><tr><th>점검 자리</th><th>볼 것</th><th>판정</th><th>메모</th></tr></thead>
        <tbody>
          {rowsOf(st).map((r) => (
            <tr key={r.id}><td>{r.point}</td><td>{r.look}</td><td>{r.j ? `${MARK[r.j]} ${JUDGE_LABEL[r.j]}` : '○ △ ✕'}</td><td>{r.note}</td></tr>
          ))}
        </tbody>
      </table>
      <p>판정 기준은 사이트 절차·제조사 매뉴얼 우선(MN06).</p>
    </div>
  );
}

function LubeHelpers() {
  const vg = useDraft({ vg: 46, meas: NaN });
  const rg = useDraft({ D: 100, B: 25, pp: 1.25 });
  const td = useDraft({ life: 10000, t1: 70, t2: 85 });
  const v = vgRange(vg.n.vg, Number.isFinite(vg.n.meas) ? vg.n.meas : undefined);
  const r = regrease(rg.n.D, rg.n.B, Number.isFinite(rg.n.pp) ? rg.n.pp : undefined);
  const d = tenDegree(td.n.life, td.n.t1, td.n.t2);
  return (
    <details className="mn-card mn-helpers">
      <summary><b>도우미 계산(MN06 풀이)</b> — 점도 폭 · 재급유량 · 10 °C 규칙</summary>
      <Sec id="mn-lu-vg" title="ISO VG 허용 폭(40 °C, ±10 %)">
        <div className="conv-row2">
          <NumField id="mn-lu-vgv" label="VG 등급" unit="" value={vg.d.vg} onChange={vg.set('vg')} />
          <NumField id="mn-lu-vgm" label="분석 점도(선택)" unit="mm²/s" value={vg.d.meas} onChange={vg.set('meas')} />
        </div>
        {v.ok ? <Steps steps={v.steps} formula="허용 범위 = VG × 0.9 ~ VG × 1.1 [mm²/s]" /> : <Errors errors={v.errors} />}
        <p className="small muted">분석 점도는 «새 기름 대비 ±10 % 넘게 변하면 원인 조사»가 흔한 출발점 — 경보 기준은 분석 기관·제조사 기준.</p>
      </Sec>
      <Sec id="mn-lu-rg" title="재급유량 어림 G = 0.005 × D × B">
        <div className="mn-row3">
          <NumField id="mn-lu-d" label="바깥지름 D" unit="mm" value={rg.d.D} onChange={rg.set('D')} />
          <NumField id="mn-lu-b" label="폭 B" unit="mm" value={rg.d.B} onChange={rg.set('B')} />
        </div>
        <NumField id="mn-lu-pp" label="그리스 건 한 번 누름(저울로 잰 값)" unit="g/번" value={rg.d.pp} onChange={rg.set('pp')} />
        {r.ok ? <Steps steps={r.steps} /> : <Errors errors={r.errors} />}
        <p className="small muted">경험식은 베어링 제조사 자료의 어림 — 모터 명판·매뉴얼에 g 이 있으면 그 값이 우선이에요.</p>
      </Sec>
      <Sec id="mn-lu-td" title="«10 °C 에 절반» — 광유 산화 수명 어림">
        <NumField id="mn-lu-life" label="기준 수명" unit="h" value={td.d.life} onChange={td.set('life')} />
        <div className="mn-row3">
          <NumField id="mn-lu-t1" label="기준 온도 T₁" unit="°C" value={td.d.t1} onChange={td.set('t1')} />
          <NumField id="mn-lu-t2" label="새 온도 T₂" unit="°C" value={td.d.t2} onChange={td.set('t2')} />
        </div>
        {d.ok ? <Steps steps={d.steps} formula="수명₂ ≈ 수명₁ × 2^(−(T₂ − T₁) ÷ 10)" /> : <Errors errors={d.errors} />}
        <p className="small muted">경험 규칙(활성화 에너지 약 70 kJ/mol 근처의 어림)이라 온도 구간·기름 종류가 바뀌면 배수도 바뀌어요. 예: 70 → 85 °C 면 약 1/3.</p>
      </Sec>
    </details>
  );
}
