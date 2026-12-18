// 탭 — FMEA 표(MN04): 고장 모드마다 S·O·D → RPN, 순위·조치 후 비교, 이 기기에 저장(localStorage)
import { useEffect, useState } from 'react';
import { rankRows, rpn, validScore, SAMPLE_ROWS, STORE_KEY, loadRows, toTsv, type FmeaRow } from './fmea';
import { fx } from './fmt';
import { Sec } from './ui';

const read = (): FmeaRow[] => {
  try { return loadRows(localStorage.getItem(STORE_KEY)) ?? SAMPLE_ROWS; } catch { return SAMPLE_ROWS; }
};
const SCORES = Array.from({ length: 10 }, (_, i) => i + 1);
const TEXT_FIELDS: { k: keyof FmeaRow; label: string }[] = [
  { k: 'func', label: '기능(무엇을 하나)' }, { k: 'mode', label: '고장 모드(어떻게 고장 나나)' }, { k: 'effect', label: '영향(나면 무슨 일이)' },
  { k: 'cause', label: '원인' }, { k: 'control', label: '현재 관리(예방·검출)' },
];

export default function TabFmea() {
  const [rows, setRows] = useState<FmeaRow[]>(read);
  const [msg, setMsg] = useState('');
  useEffect(() => { try { localStorage.setItem(STORE_KEY, JSON.stringify(rows)); } catch { /* 저장 못 해도 화면은 돈다 */ } }, [rows]);
  const ranked = rankRows(rows);
  const upd = (id: string, k: keyof FmeaRow, v: string | number) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, [k]: v } : r)));
  const add = () => setRows((rs) => [...rs, { id: `r${Date.now().toString(36)}`, func: rs[0]?.func ?? '', mode: '새 고장 모드', effect: '', cause: '', control: '', S: 5, O: 5, D: 5, action: '', S2: 0, O2: 0, D2: 0 }]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(toTsv(rows)); setMsg('표를 복사했어요 — 스프레드시트에 붙여 넣으세요.'); }
    catch { setMsg('복사가 막혀 있어요(브라우저 설정).'); }
  };

  return (
    <Sec id="mn-fm" title="FMEA 표 — RPN = S × O × D">
      <p className="small muted">S 심각도(1 영향 없음 ~ 10 안전·법규 위험) · O 발생도(1 거의 없음 ~ 10 거의 확실) · D 검출도(1 거의 확실히 미리 찾음 ~ 10 못 찾음). 점수 척도는 예시 — 사이트 기준이 우선이에요. 표는 이 기기에만 저장돼요.</p>
      <ol className="mn-seq" aria-label="위험 순위">
        {ranked.map((x) => (
          <li key={x.row.id} className={`mn-fmea-row${x.rank === 1 ? ' top' : ''}`}>
            <span><b>{x.rank}위</b> {x.row.mode} — <b>RPN {x.rpn}</b> <span className="muted small">(S {x.row.S} · O {x.row.O} · D {x.row.D})</span></span>
            <span className="mn-row">
              {x.highS && <span className="mn-badge bad">심각도 {x.row.S} — RPN 과 따로 먼저</span>}
              {x.after !== null && <span className="mn-badge ok">조치 후 {x.after} (−{fx(x.drop!, 0)} %)</span>}
            </span>
          </li>
        ))}
      </ol>
      <div className="mn-fmea">
        {rows.map((r, i) => (
          <details key={r.id} className="mn-fmea-row" open={i === 0 && rows.length <= 1}>
            <summary><b>{r.mode || '(이름 없음)'}</b> — RPN {validScore(r.S) && validScore(r.O) && validScore(r.D) ? rpn(r.S, r.O, r.D) : '—'} · 고치기</summary>
            {TEXT_FIELDS.map((t) => (
              <label key={t.k} className="conv-field" htmlFor={`mn-fm-${r.id}-${t.k}`}>
                <span className="calc-label">{t.label}</span>
                <input id={`mn-fm-${r.id}-${t.k}`} className="mn-input" value={String(r[t.k])} onChange={(e) => upd(r.id, t.k, e.target.value)} />
              </label>
            ))}
            <div className="mn-fmea-sod">
              {(['S', 'O', 'D'] as const).map((k) => (
                <label key={k} className="conv-field" htmlFor={`mn-fm-${r.id}-${k}`}>
                  <span className="calc-label">{k === 'S' ? '심각도 S' : k === 'O' ? '발생도 O' : '검출도 D'}</span>
                  <select id={`mn-fm-${r.id}-${k}`} className="mn-sel" value={r[k]} onChange={(e) => upd(r.id, k, Number(e.target.value))}>
                    {SCORES.map((v) => <option key={v} value={v}>{v}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <label className="conv-field" htmlFor={`mn-fm-${r.id}-action`}>
              <span className="calc-label">권장 조치</span>
              <input id={`mn-fm-${r.id}-action`} className="mn-input" value={r.action} onChange={(e) => upd(r.id, 'action', e.target.value)} />
            </label>
            <div className="mn-fmea-sod">
              {(['S2', 'O2', 'D2'] as const).map((k) => (
                <label key={k} className="conv-field" htmlFor={`mn-fm-${r.id}-${k}`}>
                  <span className="calc-label">조치 후 {k[0]}</span>
                  <select id={`mn-fm-${r.id}-${k}`} className="mn-sel" value={r[k]} onChange={(e) => upd(r.id, k, Number(e.target.value))}>
                    <option value={0}>—</option>
                    {SCORES.map((v) => <option key={v} value={v}>{v}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <button type="button" className="btn mn-del" onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}>이 줄 지우기</button>
          </details>
        ))}
      </div>
      <div className="mn-row">
        <button type="button" className="btn" onClick={add}>+ 고장 모드 더하기</button>
        <button type="button" className="btn" onClick={copy}>표 복사(스프레드시트용)</button>
        <button type="button" className="btn" onClick={() => { if (confirm('레슨 예시(MN04 순환 펌프)로 되돌릴까요? 지금 표는 지워져요.')) setRows(SAMPLE_ROWS); }}>예시로 되돌리기</button>
      </div>
      {msg && <p className="small" role="status">{msg}</p>}
      <p className="small muted">RPN 의 한계: 곱이라 «S 10 · O 1 · D 1 = 10» 이 «S 3 · O 6 · D 6 = 108» 보다 아래로 가요. 그래서 이 표는 심각도 9 이상을 RPN 과 따로 맨 위에 올려요. 1~10 세 수의 곱은 1,000칸이 아니라 120가지 값뿐이라 작은 차이는 의미가 없어요.</p>
    </Sec>
  );
}
