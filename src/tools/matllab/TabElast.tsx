// 탭 — 엘라스토머 호환표(약품 줄 고르기 → 모든 줄 ○ 인 고무)와 O링 숫자(MT10)
import { useState } from 'react';
import { CELL_LONG, CELL_TXT, compSet, fit, fitRank, ROWS, RUBBERS, squeeze, swell, type Row } from './elast';
import { f } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, Steps, useDraft } from './ui';

const cls = (c: string | null) => `mt-${c === 'o' ? 'o' : c === 'c' ? 'c' : c === null ? 'n' : 'x'}`;

export default function TabElast() {
  const [rows, setRows] = useState<Row[]>(['amine']);
  const tt = useDraft({ T: 40 });
  const fits = fit(rows, tt.n.T).sort((a, b) => fitRank(a) - fitRank(b));
  const toggle = (r: Row) => setRows((s) => (s.includes(r) ? s.filter((x) => x !== r) : [...s, r]));
  const sq = useDraft({ d: 3.53, h: 2.8 });
  const rs = squeeze(sq.n.d, sq.n.h);
  const cs = useDraft({ t0: 3.53, t1: 2.95, ts: 2.65 });
  const rc = compSet(cs.n.t0, cs.n.t1, cs.n.ts);
  const sw = useDraft({ d: 3.53, h: 2.8, v: 18 });
  const rw = swell(sw.n.d, sw.n.h, sw.n.v);
  const good = fits.filter((x) => x.worst === 'o' && x.tempOk !== false);
  return (
    <>
      <Sec id="mt-el" title="고무 호환표 — 이름이 아니라 약품 칸으로">
        <p className="warn small"><b>참고용 — 제조사 표 우선.</b> 레슨 MT10 의 대략 경향이에요. «—» 는 «괜찮다»가 아니라 «자료 없음».</p>
        <Presets items={[
          { label: 'NH3 배기 라인', sub: 'FKM 이 굳은 사례 → EPDM·FFKM', on: () => { setRows(['amine']); tt.load({ T: 40 }); } },
          { label: '기름 + 암모니아', sub: '모든 줄 ○ 는 FFKM', on: () => { setRows(['oil', 'amine']); tt.load({ T: 40 }); } },
          { label: '뜨거운 알칼리 세정수', sub: 'FKM △~×', on: () => { setRows(['water']); tt.load({ T: 90 }); } },
          { label: '산·습한 염소', sub: 'NBR ×', on: () => { setRows(['acid']); tt.load({ T: 60 }); } },
        ]} />
        <p className="calc-label" id="mt-el-rows">닿는 것(여러 개 고르기)</p>
        <div className="mt-chips" role="group" aria-labelledby="mt-el-rows">
          {ROWS.map((r) => <button key={r.id} type="button" className="mt-chip" aria-pressed={rows.includes(r.id)} onClick={() => toggle(r.id)}>{r.label}</button>)}
        </div>
        <NumField id="mt-el-t" label="최고 온도" unit="°C" value={tt.d.T} onChange={tt.set('T')} />
        <p role="status" className={good.length ? 'small mt-o' : 'warn small'} data-testid="mt-el-good">
          {rows.length === 0 ? '약품 줄을 하나 이상 골라 주세요.' : good.length ? `고른 줄 모두 ○ + 온도 범위 안: ${good.map((g) => RUBBERS.find((r) => r.id === g.id)!.name).join(' · ')}` : '고른 줄 모두 ○ 인 고무가 없어요 — 라인을 나누거나 제조사와 상의해요.'}
        </p>
        <div className="mt-scroll">
          <table className="mt-ctable">
            <caption className="small">약품 × 고무(대략) — 고른 줄은 테두리로 표시</caption>
            <thead><tr><th scope="col">약품</th>{RUBBERS.map((r) => <th key={r.id} scope="col">{r.name}</th>)}</tr></thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.label}</th>
                  {RUBBERS.map((r) => { const c = row.cells[r.id]; return <td key={r.id} className={rows.includes(row.id) ? 'mt-pick' : ''} title={CELL_LONG[String(c)]}><span className={cls(c)}>{CELL_TXT[String(c)]}</span></td>; })}
                </tr>
              ))}
              <tr><th scope="row">온도(대략)</th>{RUBBERS.map((r) => <td key={r.id} style={{ fontSize: '0.7rem' }}>{r.t[0]}~{r.t[1]}</td>)}</tr>
            </tbody>
          </table>
        </div>
        <ul className="mt-list">
          {fits.map((x) => {
            const r = RUBBERS.find((q) => q.id === x.id)!;
            const verdict = x.tempOk === false ? '온도 범위 밖' : CELL_LONG[String(x.worst)];
            return (
              <li key={x.id} className="mt-res">
                <div className="mt-res-head"><b>{r.name} <span className="muted small">{r.full}</span></b><span className={`mt-tag ${x.tempOk === false ? 'mt-x' : cls(x.worst)}`}>{verdict}</span></div>
                <span className="small">{x.why.join(' · ')}</span>
              </li>
            );
          })}
        </ul>
        {rows.some((r) => ROWS.find((x) => x.id === r)?.note) && <p className="muted small">{rows.map((r) => ROWS.find((x) => x.id === r)?.note).filter(Boolean).join(' · ')}</p>}
      </Sec>

      <Sec id="mt-sq" title="찌그러짐률 — 얼마나 눌렀나">
        <Presets items={[
          { label: '3.53 / 2.80', sub: '기본 카드 → 20.7 %', on: () => sq.load({ d: 3.53, h: 2.8 }) },
          { label: '5.33 / 4.30', sub: 'q4 → 19.3 %', on: () => sq.load({ d: 5.33, h: 4.3 }) },
        ]} />
        <div className="mt-row3">
          <NumField id="mt-sq-d" label="O링 단면 지름" unit="mm" value={sq.d.d} onChange={sq.set('d')} />
          <NumField id="mt-sq-h" label="홈 깊이" unit="mm" value={sq.d.h} onChange={sq.set('h')} />
        </div>
        {!rs.ok ? <Errors errors={rs.errors} /> : (
          <>
            <Hero label="찌그러짐률" value={f(rs.s, 1)} unit="%" sub={rs.band} testId="mt-sq-s" />
            <Steps steps={rs.steps} formula="찌그러짐률(%) = (단면 지름 − 홈 깊이) ÷ 단면 지름 × 100" />
          </>
        )}
      </Sec>

      <Sec id="mt-cs" title="압축 영구 변형 — 얼마나 못 돌아왔나">
        <Presets items={[
          { label: '3.53 → 2.65 → 2.95', sub: '풀이 ① → 65.9 %', on: () => cs.load({ t0: 3.53, t1: 2.95, ts: 2.65 }) },
          { label: '2.62 → 1.97 → 2.36', sub: 'q5 → 40 %', on: () => cs.load({ t0: 2.62, t1: 2.36, ts: 1.97 }) },
        ]} />
        <div className="mt-row3">
          <NumField id="mt-cs-0" label="처음 두께 t₀" unit="mm" value={cs.d.t0} onChange={cs.set('t0')} />
          <NumField id="mt-cs-s" label="누른 두께 tₛ" unit="mm" value={cs.d.ts} onChange={cs.set('ts')} />
          <NumField id="mt-cs-1" label="풀고 쉰 두께 t₁" unit="mm" value={cs.d.t1} onChange={cs.set('t1')} />
        </div>
        {!rc.ok ? <Errors errors={rc.errors} /> : (
          <>
            <Hero label="압축 영구 변형" value={f(rc.cs, 1)} unit="%" sub="0 % = 완전히 돌아옴 · 100 % = 눌린 그대로" testId="mt-cs-out" />
            <Steps steps={rc.steps} formula="압축 영구 변형(%) = (t₀ − t₁) ÷ (t₀ − tₛ) × 100" />
          </>
        )}
      </Sec>

      <Sec id="mt-sw" title="부풀면(팽윤) 단면은 얼마나 커지나">
        <Presets items={[{ label: '부피 +18 %', sub: '풀이 ② → 3.73 mm · 24.9 %', on: () => sw.load({ d: 3.53, h: 2.8, v: 18 }) }]} />
        <div className="mt-row3">
          <NumField id="mt-sw-d" label="처음 단면" unit="mm" value={sw.d.d} onChange={sw.set('d')} />
          <NumField id="mt-sw-h" label="홈 깊이" unit="mm" value={sw.d.h} onChange={sw.set('h')} />
          <NumField id="mt-sw-v" label="부피 변화" unit="%" value={sw.d.v} onChange={sw.set('v')} />
        </div>
        {!rw.ok ? <Errors errors={rw.errors} /> : (
          <>
            <Out items={[{ k: '새 단면', v: f(rw.d2, 2), u: 'mm', id: 'mt-sw-d2' }, { k: '찌그러짐률', v: `${f(rw.s1, 1)} → ${f(rw.s2, 1)}`, u: '%' }]} />
            <Steps steps={rw.steps} formula="지름 비 = ∛(부피 비)" />
          </>
        )}
      </Sec>
    </>
  );
}
