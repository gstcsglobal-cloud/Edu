// 위험성 평가 행렬 작성기 — 줄마다 가능성·중대성을 매기면 점수·등급·고칠 순서·대책 후 감소율이 나온다. 계산은 risk.ts.
import { useState } from 'react';
import { GRADE_ACT, GRADE_LABEL, LIKELIHOOD, PRESETS, SEVERITY, priority, rate, toText, type RiskRow, type Grade } from './risk';
import { ExportBar, Sec, Seg, SiteFirst, useStored } from './ui';

const KEY = 'safelab.risk.v1';
const LV = [1, 2, 3, 4, 5].map((v) => ({ v, label: String(v) }));
const blank = (): RiskRow => ({ hazard: '', l: 3, s: 3, measure: '' });

function parse(raw: string | null): RiskRow[] {
  if (!raw) return PRESETS.tank.rows.map((r) => ({ ...r }));
  const v: unknown = JSON.parse(raw);
  if (!Array.isArray(v)) return [blank()];
  const ok = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 5;
  const rows = v.filter((r): r is RiskRow => !!r && typeof r.hazard === 'string' && ok(r.l) && ok(r.s))
    .map((r) => ({ hazard: r.hazard, l: r.l, s: r.s, measure: typeof r.measure === 'string' ? r.measure : '', ...(ok(r.l2) && ok(r.s2) ? { l2: r.l2, s2: r.s2 } : {}) }));
  return rows.length ? rows : [blank()];
}

const tone = (g: Grade) => `sl-g-${g}`;

export default function TabRisk() {
  const [rows, setRows] = useStored<RiskRow[]>(KEY, parse, () => [blank()]);
  const [open, setOpen] = useState<number | null>(null);
  const set = (i: number, p: Partial<RiskRow>) => setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...p } : r)));
  const order = priority(rows);

  return (
    <>
      <Sec id="rk-in" title="한 줄 = 한 위험 요인">
        <div className="calc-presets sl-presets" aria-label="레슨 예제 불러오기">
          {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((k) => (
            <button key={k} type="button" className="chip-btn" onClick={() => { setRows(PRESETS[k].rows.map((r) => ({ ...r }))); setOpen(null); }}>
              <span>{PRESETS[k].label}</span><span className="chip-sub">{PRESETS[k].sub}</span>
            </button>
          ))}
        </div>
        <p className="small muted">잣대(SF01 예시): 가능성 {LIKELIHOOD.map((t, i) => `${i + 1} ${t}`).join(' · ')} / 중대성 {SEVERITY.map((t, i) => `${i + 1} ${t}`).join(' · ')}. 실제 잣대는 사업장 기준표가 정해요.</p>
        {rows.map((r, i) => {
          const x = rate(r);
          const isOpen = open === i || rows.length === 1;
          return (
            <div key={i} className="sl-card">
              <div className="sl-card-head">
                <button type="button" className="sl-row-btn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : i)}>
                  <b>{i + 1}. {r.hazard || '(이름 없음)'}</b>
                </button>
                <span className={`sl-chip ${tone(x.grade)}`}>{r.l} × {r.s} = {x.score} {GRADE_LABEL[x.grade]}</span>
              </div>
              {x.fatal && <p className="sl-flag small">중대성 5(사망) — 점수와 상관없이 따로 검토</p>}
              {x.after && <p className="small">대책 후 {r.l2} × {r.s2} = <b>{x.after.score} {GRADE_LABEL[x.after.grade]}</b> · 감소 {x.after.cut.toFixed(1)} %</p>}
              {isOpen && (
                <div className="sl-edit">
                  <label className="sl-field"><span className="calc-label">위험 요인</span>
                    <input className="sim-input" type="text" value={r.hazard} placeholder="예: 세정수 배수 중 튐" onChange={(e) => set(i, { hazard: e.target.value })} /></label>
                  <span className="calc-label" id={`rk-l-${i}`}>가능성(빈도) — {LIKELIHOOD[r.l - 1]}</span>
                  <Seg label="가능성" value={r.l} options={LV} onChange={(v) => set(i, { l: v })} />
                  <span className="calc-label">중대성(강도) — {SEVERITY[r.s - 1]}</span>
                  <Seg label="중대성" value={r.s} options={LV} onChange={(v) => set(i, { s: v })} />
                  <label className="sl-field"><span className="calc-label">감소 대책(제거 → 대체 → 공학적 → 관리적 → 보호구 순서로)</span>
                    <input className="sim-input" type="text" value={r.measure} onChange={(e) => set(i, { measure: e.target.value })} /></label>
                  {r.l2 === undefined ? (
                    <button type="button" className="btn" onClick={() => set(i, { l2: r.l, s2: r.s })}>대책 후 점수 매기기</button>
                  ) : (
                    <>
                      <span className="calc-label">대책 후 가능성 — {LIKELIHOOD[(r.l2 ?? 1) - 1]}</span>
                      <Seg label="대책 후 가능성" value={r.l2} options={LV} onChange={(v) => set(i, { l2: v })} />
                      <span className="calc-label">대책 후 중대성 — {SEVERITY[(r.s2 ?? 1) - 1]}</span>
                      <Seg label="대책 후 중대성" value={r.s2} options={LV} onChange={(v) => set(i, { s2: v })} />
                      <button type="button" className="btn" onClick={() => set(i, { l2: undefined, s2: undefined })}>대책 후 점수 지우기</button>
                    </>
                  )}
                  <button type="button" className="btn" disabled={rows.length < 2} onClick={() => { setRows((rs) => rs.filter((_, k) => k !== i)); setOpen(null); }}>이 줄 지우기</button>
                </div>
              )}
            </div>
          );
        })}
        <button type="button" className="btn btn-wide" onClick={() => { setRows((rs) => [...rs, blank()]); setOpen(rows.length); }}>줄 더하기</button>
        <p className="small muted">이 표는 이 기기에만 저장돼요. 실명·고객사·사이트 이름은 적지 않아요.</p>
      </Sec>

      <Sec id="rk-mx" title="5 × 5 행렬">
        <Matrix rows={rows} />
      </Sec>

      <Sec id="rk-pr" title="고칠 순서">
        <ol className="sl-list">
          {order.map((r, i) => (
            <li key={i}>
              <b>{r.hazard || '(이름 없음)'}</b> — {r.score} {GRADE_LABEL[r.grade]}{r.fatal ? ' · 중대성 5 별도 표시' : ''}
              <br /><span className="small muted">{GRADE_ACT[r.grade]}</span>
            </li>
          ))}
        </ol>
        <ExportBar name="위험성평가표.txt" text={() => toText(rows)} />
        <SiteFirst>등급 경계(1~4 · 5~9 · 10~25)도 레슨의 예시예요 — 사업장 기준이 정해요.</SiteFirst>
      </Sec>
    </>
  );
}

/** 행렬 — 칸마다 점수와 등급 글자, 줄 번호를 그 칸에 */
function Matrix({ rows }: { rows: RiskRow[] }) {
  const at = (l: number, s: number) => rows.map((r, i) => (r.l === l && r.s === s ? i + 1 : 0)).filter(Boolean);
  return (
    <div className="sl-mx" role="table" aria-label="위험성 행렬 — 세로 가능성, 가로 중대성">
      <div role="row" className="sl-mx-row">
        <span role="columnheader" className="sl-mx-corner small">가능성 ↓ · 중대성 →</span>
        {[1, 2, 3, 4, 5].map((s) => <span key={s} role="columnheader" className="sl-mx-h">{s}</span>)}
      </div>
      {[5, 4, 3, 2, 1].map((l) => (
        <div role="row" key={l} className="sl-mx-row">
          <span role="rowheader" className="sl-mx-h">{l}</span>
          {[1, 2, 3, 4, 5].map((s) => {
            const sc = l * s, g = sc >= 10 ? 'high' : sc >= 5 ? 'mid' : 'low';
            const here = at(l, s);
            return (
              <span role="cell" key={s} className={`sl-mx-c ${tone(g)}${here.length ? ' on' : ''}`} aria-label={`가능성 ${l} 중대성 ${s} = ${sc} ${GRADE_LABEL[g]}${here.length ? `, ${here.join('·')}번 줄` : ''}`}>
                <span className="sl-mx-n">{sc}</span>
                {here.length > 0 && <span className="sl-mx-dot">{here.join('·')}</span>}
              </span>
            );
          })}
        </div>
      ))}
      <p className="small muted sl-mx-key">칸 글자: 점수. 색 띠는 등급(1~4 낮음 · 5~9 보통 · 10~25 높음), 동그라미 숫자는 내 표의 줄 번호.</p>
    </div>
  );
}
