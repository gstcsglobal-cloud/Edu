// 탭 — 측정 기록 템플릿(SE17 배수 시료 · SE18 배기 입·출구). 칸·알림·계산·내보내기는 record.ts, 여기는 화면만.
// 적은 내용은 이 기기(localStorage)에만 남는다 — 네트워크로 보내지 않는다.
import { useEffect, useState } from 'react';
import { f, g } from './calc';
import {
  GAS_SAMPLE, WATER_SAMPLE, calib, checkOf, dupDiff, groupsOf, loadGd, parseRec, recordDre, recovery, ssMgL, toCsv, toText,
  type Field, type Hint, type Rec, type RecKind,
} from './record';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, useDraft } from './ui';

const KEY = (k: RecKind) => `semilab.record.${k}.v1`;
const load = (k: RecKind): Rec => { try { return parseRec(k, localStorage.getItem(KEY(k))); } catch { return {}; } };

async function copy(s: string) {
  try { await navigator.clipboard.writeText(s); return true; } catch { return false; }
}

function FieldInput({ k, fl, value, onChange, hint }: { k: RecKind; fl: Field; value: string; onChange: (v: string) => void; hint?: Hint }) {
  const id = `sl-rec-${k}-${fl.id}`;
  const hid = hint ? `${id}-h` : undefined;
  return (
    <div className="conv-field">
      <label className="calc-label" htmlFor={id}>{fl.label}{fl.unit ? <span className="muted"> ({fl.unit})</span> : null}</label>
      {fl.type === 'choice' ? (
        <select id={id} className="conv-select" value={value} aria-describedby={hid} onChange={(e) => onChange(e.target.value)}>
          <option value="">— 고르기 —</option>
          {fl.options!.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input id={id} className="sim-input conv-input sl-rec-in" aria-describedby={hid}
          type={fl.type === 'when' ? 'datetime-local' : 'text'} inputMode={fl.type === 'num' ? 'decimal' : undefined}
          placeholder={fl.hint ?? ''} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && <p id={hid} className={`sl-rec-hint small ${hint.level === 'need' ? 'sl-rec-need' : 'sl-rec-warn'}`}><b>{hint.level === 'need' ? '빠짐' : '확인'}</b> {hint.text}</p>}
    </div>
  );
}

type CalcId = 'ss' | 'load' | 'calib' | 'dup' | 'rec';
function WaterCalc({ onPut }: { onPut: (v: string) => void }) {
  const [c, setC] = useState<CalcId>('ss');
  const s = useDraft({ w1: 0.125, w2: 0.1312, v: 200 });
  const l = useDraft({ c: 15, q: 20 });
  const k = useDraft({ a: 0.012, b: 0.18, abs: 0.237, dil: 10 });
  const d = useDraft({ x1: 12.5, x2: 13.5 });
  const r = useDraft({ before: 2, after: 2.9, added: 1 });
  const res = c === 'ss' ? ssMgL(s.n.w1, s.n.w2, s.n.v) : c === 'load' ? loadGd(l.n.c, l.n.q) : c === 'calib' ? calib(k.n.a, k.n.b, k.n.abs, k.n.dil)
    : c === 'dup' ? dupDiff(d.n.x1, d.n.x2) : recovery(r.n.before, r.n.after, r.n.added);
  const put = res.ok && (c === 'ss' || c === 'calib') ? g('ss' in res ? res.ss : 'c' in res ? res.c : NaN, 4) : '';
  return (
    <Sec id="sl-rec-calc" title="계산 도우미 — SE17 공식·풀이">
      <Seg label="계산 고르기" value={c} cols={3} onChange={setC} options={[
        { v: 'ss', label: 'SS 무게' }, { v: 'load', label: '하루 부하량' }, { v: 'calib', label: '검량선' }, { v: 'dup', label: '중복 시료' }, { v: 'rec', label: '첨가 회수율' },
      ]} />
      {c === 'ss' && (<>
        <Presets items={[
          { label: '0.1250 → 0.1312 g · 200 mL', sub: 'SE17 공식 카드 → 31 mg/L', on: () => s.load({ w1: 0.125, w2: 0.1312, v: 200 }) },
          { label: '0.1180 → 0.1225 g · 250 mL', sub: 'SE17 퀴즈 4 → 18 mg/L', on: () => s.load({ w1: 0.118, w2: 0.1225, v: 250 }) },
        ]} />
        <div className="sl-row3">
          <NumField id="sl-rc-w1" label="W₁ 거름종이" unit="g" value={s.d.w1} onChange={s.set('w1')} />
          <NumField id="sl-rc-w2" label="W₂ 말린 뒤" unit="g" value={s.d.w2} onChange={s.set('w2')} />
          <NumField id="sl-rc-v" label="거른 시료 V" unit="mL" value={s.d.v} onChange={s.set('v')} />
        </div>
      </>)}
      {c === 'load' && (<>
        <Presets items={[{ label: 'F 15 mg/L · 20 m³/일', sub: 'SE17 → 300 g/일', on: () => l.load({ c: 15, q: 20 }) }]} />
        <div className="sl-row3">
          <NumField id="sl-rc-c" label="농도" unit="mg/L" value={l.d.c} onChange={l.set('c')} />
          <NumField id="sl-rc-q" label="배수량" unit="m³/일" value={l.d.q} onChange={l.set('q')} />
        </div>
      </>)}
      {c === 'calib' && (<>
        <Presets items={[
          { label: 'A = 0.012 + 0.180 C · 0.237 · 10배', sub: 'SE17 풀이 ① → 12.5 mg/L', on: () => k.load({ a: 0.012, b: 0.18, abs: 0.237, dil: 10 }) },
          { label: 'A = 0.010 + 0.200 C · 0.290 · 5배', sub: 'SE17 퀴즈 6 → 7.0 mg/L', on: () => k.load({ a: 0.01, b: 0.2, abs: 0.29, dil: 5 }) },
        ]} />
        <div className="sl-row3">
          <NumField id="sl-rc-a" label="절편 a" unit="" value={k.d.a} onChange={k.set('a')} />
          <NumField id="sl-rc-b" label="기울기 b" unit="/(mg/L)" value={k.d.b} onChange={k.set('b')} />
          <NumField id="sl-rc-abs" label="시료 흡광도" unit="" value={k.d.abs} onChange={k.set('abs')} />
          <NumField id="sl-rc-dil" label="희석 배수" unit="배" value={k.d.dil} onChange={k.set('dil')} />
        </div>
      </>)}
      {c === 'dup' && (<>
        <Presets items={[{ label: '12.5 · 13.5 mg/L', sub: 'SE17 풀이 ② → 약 7.7 %', on: () => d.load({ x1: 12.5, x2: 13.5 }) }]} />
        <div className="sl-row3">
          <NumField id="sl-rc-x1" label="첫째 병" unit="mg/L" value={d.d.x1} onChange={d.set('x1')} />
          <NumField id="sl-rc-x2" label="둘째 병" unit="mg/L" value={d.d.x2} onChange={d.set('x2')} />
        </div>
      </>)}
      {c === 'rec' && (<>
        <Presets items={[
          { label: '2.0 → 2.9 (첨가 1.0)', sub: 'SE17 풀이 ② → 90 %', on: () => r.load({ before: 2, after: 2.9, added: 1 }) },
          { label: '3.0 → 4.6 (첨가 2.0)', sub: 'SE17 퀴즈 5 → 80 %', on: () => r.load({ before: 3, after: 4.6, added: 2 }) },
        ]} />
        <div className="sl-row3">
          <NumField id="sl-rc-b0" label="첨가 전" unit="mg/L" value={r.d.before} onChange={r.set('before')} />
          <NumField id="sl-rc-b1" label="첨가 후" unit="mg/L" value={r.d.after} onChange={r.set('after')} />
          <NumField id="sl-rc-ad" label="첨가량" unit="mg/L" value={r.d.added} onChange={r.set('added')} />
        </div>
      </>)}
      {!res.ok ? <Errors errors={res.errors} /> : (
        <>
          <Out items={[
            'ss' in res ? { k: 'SS', v: g(res.ss, 4), u: 'mg/L', id: 'sl-rc-out' }
              : 'gd' in res ? { k: '하루 부하량', v: g(res.gd, 4), u: 'g/일', id: 'sl-rc-out' }
                : 'cd' in res ? { k: '원래 시료', v: g(res.c, 4), u: 'mg/L', id: 'sl-rc-out' }
                  : 'rel' in res ? { k: '상대 차이', v: f(res.rel, 1), u: '%', id: 'sl-rc-out' }
                    : { k: '첨가 회수율', v: f(res.pct, 1), u: '%', id: 'sl-rc-out' },
          ]} />
          <Steps steps={res.steps} />
          {put && <button type="button" className="btn btn-wide" onClick={() => onPut(put)}>결과 «값» 칸에 {put} mg/L 넣기</button>}
        </>
      )}
    </Sec>
  );
}

export function TabRecord() {
  const [k, setK] = useState<RecKind>('water');
  const [recs, setRecs] = useState<Record<RecKind, Rec>>(() => ({ water: load('water'), gas: load('gas') }));
  const [msg, setMsg] = useState('');
  const [fallback, setFallback] = useState('');
  const r = recs[k];
  useEffect(() => { try { localStorage.setItem(KEY('water'), JSON.stringify(recs.water)); localStorage.setItem(KEY('gas'), JSON.stringify(recs.gas)); } catch { /* 저장 못 해도 화면은 돈다 */ } }, [recs]);
  const set = (id: string) => (v: string) => setRecs((p) => ({ ...p, [k]: { ...p[k], [id]: v } }));
  const replace = (o: Rec) => { setRecs((p) => ({ ...p, [k]: o })); setMsg(''); setFallback(''); };
  const hints = checkOf(k, r);
  const firstHint = (id: string) => hints.find((h) => h.field === id);
  const needN = hints.filter((h) => h.level === 'need').length;
  const warnN = hints.length - needN;
  const d = k === 'gas' ? recordDre(r) : null;
  const groups = groupsOf(k);

  const doCopy = async (what: 'text' | 'csv') => {
    const s = what === 'text' ? toText(k, r) : toCsv(k, r);
    if (await copy(s)) { setMsg(what === 'text' ? '기록을 글로 복사했어요.' : 'CSV(머리줄 + 한 줄)를 복사했어요 — 스프레드시트에 붙여 넣으세요.'); setFallback(''); }
    else { setMsg('복사가 막혀 있어요 — 아래 글을 길게 눌러 복사하세요.'); setFallback(s); }
  };

  return (
    <>
      <Sec id="sl-rec" title="측정 기록 — 숫자가 다시 만들어지게">
        <p className="small sl-noprint">«언제·어디서·어떻게»를 함께 적어요. 빠진 조건은 칸 아래에 <b>빠짐</b>·<b>확인</b>으로 알려 줘요. 적은 내용은 이 기기에만 저장돼요.</p>
        <div className="sl-noprint">
          <Seg label="기록 종류" value={k} onChange={(v) => { setK(v); setMsg(''); setFallback(''); }} options={[
            { v: 'water', label: '배수 시료(SE17)' }, { v: 'gas', label: '배기 입·출구(SE18)' },
          ]} />
        </div>
        <div className="sl-noprint">
          <Presets items={[
            k === 'water'
              ? { label: '레슨 예제 넣기', sub: 'SE17 풀이 ① 불소 12.5 mg/L', on: () => replace({ ...WATER_SAMPLE }) }
              : { label: '레슨 예제 넣기', sub: 'SE09 풀이 ① CF4 → 95.0 %', on: () => replace({ ...GAS_SAMPLE }) },
            { label: '비우기', sub: '이 종류의 칸을 모두 지워요', on: () => replace({}) },
          ]} />
        </div>
        <div className="sl-noprint sl-rec-form">
          {groups.map((gr) => (
            <fieldset key={gr.id} className="conv-box">
              <legend>{gr.title}</legend>
              {gr.fields.map((fl) => <FieldInput key={fl.id} k={k} fl={fl} value={r[fl.id] ?? ''} onChange={set(fl.id)} hint={firstHint(fl.id)} />)}
            </fieldset>
          ))}
        </div>
        {d && (!d.ok ? <Errors errors={d.errors} /> : (
          <>
            <Hero label="DRE(양 기준)" value={`${d.atLeast ? '≥ ' : ''}${f(d.dre, 2)}`} unit="%" testId="sl-rec-dre"
              sub={d.band ? `불확도 반영 ${f(d.band.lo, 2)} ~ ${f(d.band.hi, 2)} %` : '불확도를 적으면 범위도 보여 줘요'} />
            <Steps steps={d.steps} formula="DRE = (1 − 나간 양 ÷ 들어간 양) × 100 % · 양 = 유량 × 농도(같은 기준끼리)" />
          </>
        ))}
      </Sec>

      {k === 'water' && <div className="sl-noprint"><WaterCalc onPut={set('value')} /></div>}

      <Sec id="sl-rec-sheet" title="기록지 미리 보기">
        <p className="small" data-testid="sl-rec-count" aria-live="polite">빠짐 {needN} · 확인 {warnN}{needN === 0 && warnN === 0 ? ' — 빠진 조건이 없어요' : ''}</p>
        <div className="sl-rec-sheet">
          <p className="sl-rec-sheet-h"><b>{k === 'water' ? '배수 측정 기록(SE17)' : '배기 입·출구 측정 기록(SE18)'}</b></p>
          {groups.map((gr) => (
            <table key={gr.id} className="sl-table sl-rec-table">
              <caption><b>{gr.title}</b></caption>
              <tbody>
                {gr.fields.map((fl) => (
                  <tr key={fl.id}><th scope="row">{fl.label}</th><td>{(r[fl.id] ?? '').trim() ? `${r[fl.id].trim()}${fl.unit ? ` ${fl.unit}` : ''}` : '—'}</td></tr>
                ))}
              </tbody>
            </table>
          ))}
          {d && <p className="small"><b>DRE</b> {d.ok ? `${d.atLeast ? '≥ ' : ''}${f(d.dre, 2)} %${d.band ? ` (${f(d.band.lo, 2)} ~ ${f(d.band.hi, 2)} %)` : ''}` : '계산 안 함 — 조건 부족'}</p>}
          {hints.length > 0 && (
            <ul className="sl-rec-hints small">
              {hints.map((h, i) => <li key={i}><b>{h.level === 'need' ? '[빠짐]' : '[확인]'}</b> {h.text}</li>)}
            </ul>
          )}
        </div>
        <div className="sl-rec-btns sl-noprint">
          <button type="button" className="btn" onClick={() => window.print()}>인쇄</button>
          <button type="button" className="btn" onClick={() => doCopy('text')}>글로 복사</button>
          <button type="button" className="btn" onClick={() => doCopy('csv')}>CSV 복사</button>
        </div>
        {msg && <p className="small sl-noprint" role="status">{msg}</p>}
        {fallback && <textarea className="sl-rec-fallback sl-noprint" readOnly value={fallback} aria-label="복사할 글" rows={8} />}
        <p className="muted small">법적 판단에 쓰는 숫자는 공정시험기준(국립환경과학원 고시)의 방법으로 자격을 갖춘 기관이 잰 값이에요. 현장 값은 운전 추세용이에요. 기준을 넘었을 때 다시 떠서 «좋은 값»을 고르지 않고, 사이트 절차에 따라 보고·조사해요.</p>
      </Sec>
    </>
  );
}
