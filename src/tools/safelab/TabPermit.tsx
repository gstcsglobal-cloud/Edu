// 허가서 빈칸 채우기 — 칸마다 보기를 섞어 고르고, 확인하면 칸별 정답·이유가 나온다. 양식·정답은 permit.ts.
import { useMemo, useState } from 'react';
import { FORMS, gradeForm } from './permit';
import { rng, shuffle } from './ppe';
import { Sec, Seg, SiteFirst, ScoreLine } from './ui';

export default function TabPermit() {
  const [fid, setFid] = useState(FORMS[0].id);
  const form = FORMS.find((f) => f.id === fid)!;
  const [seed, setSeed] = useState(() => (Date.now() & 0xffff) + 5);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [res, setRes] = useState<ReturnType<typeof gradeForm> | null>(null);
  const [best, setBest] = useState<Record<string, number>>({});
  const opts = useMemo(() => form.blanks.map((b, k) => shuffle(b.options, rng(seed + k * 11))), [form, seed]);
  const reset = (id = fid) => { setFid(id); setPicks({}); setRes(null); setSeed((s) => s + 29); };

  return (
    <>
      <Sec id="pm-pick" title="어떤 허가서?">
        <Seg label="허가서 고르기" value={fid} cols={1} options={FORMS.map((f) => ({ v: f.id, label: `${f.title} (${f.lesson})` }))} onChange={(v) => reset(v)} />
        <p className="small">{form.scene}</p>
      </Sec>
      <Sec id="pm-form" title="빈칸을 채워요">
        <div className="sl-permit">
          {form.blanks.map((b, k) => {
            const ok = res ? res.at[k] : undefined;
            return (
              <div key={b.id} className={`sl-pf${ok === true ? ' ok' : ok === false ? ' bad' : ''}`}>
                <label className="sl-field" htmlFor={`pm-${b.id}`}>
                  <span className="sl-pf-k">{k + 1}. {b.field}</span>
                  <span className="small">{b.prompt}</span>
                </label>
                <select id={`pm-${b.id}`} className="sim-input" value={picks[b.id] ?? ''} disabled={!!res}
                  onChange={(e) => setPicks((p) => ({ ...p, [b.id]: e.target.value }))}>
                  <option value="" disabled>— 고르기 —</option>
                  {opts[k].map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
                {res && <p className="small sl-why">{ok ? '맞음. ' : `정답: ${b.answer}. `}{b.why}</p>}
              </div>
            );
          })}
        </div>
        <div className="sl-row2">
          {!res ? (
            <button type="button" className="btn btn-primary" disabled={form.blanks.some((b) => !picks[b.id])}
              onClick={() => { const r = gradeForm(form, picks); setRes(r); setBest((x) => ({ ...x, [fid]: Math.max(x[fid] ?? 0, r.right) })); }}>확인</button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => reset()}>보기 섞어 다시</button>
          )}
        </div>
        {res && <ScoreLine right={res.right} total={res.total} />}
        {best[fid] !== undefined && <p className="small muted">이 허가서 최고 {best[fid]} / {form.blanks.length}</p>}
      </Sec>
      <SiteFirst>실제 허가서 양식·서명자·유효 시간·측정 기준값은 사이트 작업 허가 절차가 정해요. 사이트가 더 엄하면 그것을 따라요.</SiteFirst>
    </>
  );
}
