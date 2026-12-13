// 단위 변환기 — 화면만. 계산·사다리 문장은 units.ts 한 곳.
import { useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { autoChem } from '../../components/Formula';
import { InlineText } from '../../components/RichText';
import {
  CAT_IDS, catLabel, categoryOf, convertUnits, DEFAULT_UNITS, fmt, PREFIX_CAT, PREFIXES, STD_TEMPS, sup, withCategory,
  type CatId, type PMode, type UnitsInput,
} from './units';
import './units.css';

export const meta: ToolMeta = { title: '단위 변환기', back: '#/s/math', kicker: '기초 수학·물리' };

type NumKey = 'value' | 'atmKPa' | 'gasC' | 'gasKPa';
const NUM_KEYS: NumKey[] = ['value', 'atmKPa', 'gasC', 'gasKPa'];
const show = (v: number) => String(Number(v.toPrecision(10)));
const parse = (s: string) => {
  const t = s.trim().replace(/,/g, '').replace(/[−–]/g, '-');
  return t === '' ? NaN : Number(t);
};

function Seg<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { v: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v}
          className={`seg-btn${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function NumField({ id, label, unit, value, onChange }: { id: string; label: string; unit: string; value: string; onChange: (s: string) => void }) {
  return (
    <label className="conv-field" htmlFor={id}>
      <span className="calc-label">{label}</span>
      <span className="conv-input-wrap">
        <input id={id} className="sim-input conv-input" inputMode="decimal" type="text" value={value}
          onChange={(e) => onChange(e.target.value)} />
        <span className="conv-unit">{unit}</span>
      </span>
    </label>
  );
}

const P_OPTS: readonly { v: PMode; label: string }[] = [{ v: 'g', label: '게이지 (g)' }, { v: 'a', label: '절대 (abs)' }];

export default function UnitsTool() {
  const [inp, setInp] = useState<UnitsInput>(() => withCategory(DEFAULT_UNITS, 'pressure'));
  const [draft, setDraft] = useState<Record<NumKey, string>>(() => {
    const s = withCategory(DEFAULT_UNITS, 'pressure');
    return Object.fromEntries(NUM_KEYS.map((k) => [k, show(s[k])])) as Record<NumKey, string>;
  });
  const [openAll, setOpenAll] = useState(false);

  const live: UnitsInput = { ...inp, ...Object.fromEntries(NUM_KEYS.map((k) => [k, parse(draft[k])])) as Record<NumKey, number> };
  const r = convertUnits(live);
  const cat = categoryOf(inp.cat);

  const set = <K extends keyof UnitsInput>(k: K, v: UnitsInput[K]) => setInp((p) => ({ ...p, [k]: v }));
  const setNum = (k: NumKey) => (s: string) => setDraft((d) => ({ ...d, [k]: s }));
  const pickCat = (c: CatId) => {
    const next = withCategory(live, c);
    setInp(next);
    setDraft((d) => ({ ...d, value: show(next.value) }));
    setOpenAll(false);
  };
  const swap = () => {
    if (inp.cat === 'prefix') setInp((p) => ({ ...p, preFrom: p.preTo, preTo: p.preFrom }));
    else setInp((p) => ({ ...p, from: p.to, to: p.from, pFrom: p.pTo, pTo: p.pFrom, stdFromC: p.stdToC, stdToC: p.stdFromC }));
    if (r.ok) setDraft((d) => ({ ...d, value: show(Number(r.value.toPrecision(6))) }));
  };

  const fromU = cat?.units.find((x) => x.id === inp.from);
  const toU = cat?.units.find((x) => x.id === inp.to);
  const isFlow = inp.cat === 'flow';
  const stdSelect = (side: 'from' | 'to') => {
    const unit = side === 'from' ? fromU : toU;
    if (!isFlow || unit?.kind !== 'std' || unit.fixedStdC !== undefined) return null;
    const val = side === 'from' ? inp.stdFromC : inp.stdToC;
    return (
      <label className="conv-field un-std">
        <span className="calc-label">{side === 'from' ? '이 표준의 기준 온도' : '바꿀 표준의 기준 온도'} (1 atm)</span>
        <select className="conv-select" value={String(val)}
          onChange={(e) => set(side === 'from' ? 'stdFromC' : 'stdToC', Number(e.target.value))}>
          {STD_TEMPS.map((s) => <option key={s.label} value={String(s.c)}>{s.label}</option>)}
        </select>
      </label>
    );
  };
  const premise = inp.cat === 'prefix' ? PREFIX_CAT.premise : cat?.premise ?? '';
  const lessons = inp.cat === 'prefix' ? PREFIX_CAT.lessons : cat?.lessons ?? [];

  return (
    <div className="conv un" data-noswipe>
      <div className="un-cats" role="radiogroup" aria-label="무엇을 바꿀까요">
        {CAT_IDS.map((c) => (
          <button key={c} type="button" role="radio" aria-checked={inp.cat === c}
            className={`un-cat${inp.cat === c ? ' on' : ''}`} onClick={() => pickCat(c)}>{catLabel(c)}</button>
        ))}
      </div>

      <fieldset className="conv-box">
        <legend>{catLabel(inp.cat)}</legend>
        {inp.cat === 'temp' && (
          <div className="conv-sub">
            <span className="sim-q">이 숫자는 «온도 값»? «온도 차이»?</span>
            <Seg label="온도 값 또는 차이" value={inp.tMode} onChange={(v) => set('tMode', v)}
              options={[{ v: 'abs', label: '온도 값' }, { v: 'diff', label: '온도 차이 (Δ)' }]} />
          </div>
        )}
        <NumField id="un-val" label="바꿀 값" unit={r.fromLabel || ''} value={draft.value} onChange={setNum('value')} />

        {inp.cat === 'prefix' ? (
          <>
            <label className="conv-field" htmlFor="un-pu">
              <span className="calc-label">붙일 단위 기호</span>
              <input id="un-pu" className="sim-input conv-input un-text" type="text" value={inp.preUnit} maxLength={12}
                onChange={(e) => set('preUnit', e.target.value)} />
            </label>
            <div className="un-pair">
              <label className="conv-field" htmlFor="un-pf">
                <span className="calc-label">지금 접두어</span>
                <select id="un-pf" className="conv-select" value={inp.preFrom} onChange={(e) => set('preFrom', Number(e.target.value))}>
                  {PREFIXES.map((p) => <option key={p.exp} value={p.exp}>{p.sym || '—'} {p.name} (10{sup(p.exp)})</option>)}
                </select>
              </label>
              <button type="button" className="btn un-swap" onClick={swap}>⇅ 바꾸기</button>
              <label className="conv-field" htmlFor="un-pt">
                <span className="calc-label">바꿀 접두어</span>
                <select id="un-pt" className="conv-select" value={inp.preTo} onChange={(e) => set('preTo', Number(e.target.value))}>
                  {PREFIXES.map((p) => <option key={p.exp} value={p.exp}>{p.sym || '—'} {p.name} (10{sup(p.exp)})</option>)}
                </select>
              </label>
            </div>
          </>
        ) : cat && (
          <div className="un-pair">
            <label className="conv-field" htmlFor="un-from">
              <span className="calc-label">지금 단위</span>
              <select id="un-from" className="conv-select" value={inp.from} onChange={(e) => set('from', e.target.value)}>
                {cat.units.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
              </select>
            </label>
            {inp.cat === 'pressure' && <Seg label="지금 값의 기준" value={inp.pFrom} onChange={(v) => set('pFrom', v)} options={P_OPTS} />}
            {stdSelect('from')}
            <button type="button" className="btn un-swap" onClick={swap}>⇅ 바꾸기</button>
            <label className="conv-field" htmlFor="un-to">
              <span className="calc-label">바꿀 단위</span>
              <select id="un-to" className="conv-select" value={inp.to} onChange={(e) => set('to', e.target.value)}>
                {cat.units.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
              </select>
            </label>
            {inp.cat === 'pressure' && <Seg label="바꿀 값의 기준" value={inp.pTo} onChange={(v) => set('pTo', v)} options={P_OPTS} />}
            {stdSelect('to')}
          </div>
        )}
      </fieldset>

      {inp.cat === 'pressure' && (
        <fieldset className="conv-box">
          <legend>대기압 (게이지 ↔ 절대에 씀)</legend>
          <NumField id="un-atm" label="그날 대기압" unit="kPa(abs)" value={draft.atmKPa} onChange={setNum('atmKPa')} />
          <p className="muted small conv-hint">표준 대기 101.325 kPa. 날씨·고도로 바뀌어요(높은 곳일수록 낮아요). 게이지 0 = «대기와 같다».</p>
        </fieldset>
      )}

      {isFlow && (
        <fieldset className="conv-box">
          <legend>실제 부피 쪽 기체 상태</legend>
          <p className="muted small conv-hint">«실제» 단위(L/min·m³/h·gpm)와 «표준» 단위(SLM·sccm·Nm³/h·SCFM)를 오갈 때만 쓰여요.</p>
          <div className="conv-row2">
            <NumField id="un-gt" label="기체 온도" unit="°C" value={draft.gasC} onChange={setNum('gasC')} />
            <NumField id="un-gp" label="기체 압력" unit={inp.gasPMode === 'g' ? 'kPa(g)' : 'kPa(abs)'} value={draft.gasKPa} onChange={setNum('gasKPa')} />
          </div>
          <Seg label="기체 압력의 기준" value={inp.gasPMode} onChange={(v) => set('gasPMode', v)} options={P_OPTS} />
          {inp.gasPMode === 'g' && <NumField id="un-gatm" label="대기압" unit="kPa(abs)" value={draft.atmKPa} onChange={setNum('atmKPa')} />}
        </fieldset>
      )}

      {!r.ok ? (
        <div className="warn small" role="alert">{r.errors.join(' ')}</div>
      ) : (
        <>
          <div className="calc-hero un-hero" aria-live="polite">
            <span className="hero-label">{fmt(live.value)} {autoChem(r.fromLabel)} =</span>
            <span className="hero-num un-num" data-testid="un-result">{fmt(r.value)}</span>
            <span className="hero-sub">{autoChem(r.toLabel)}</span>
          </div>
          <section className="un-ladder" aria-label="변환 사다리">
            <p className="calc-label">변환 사다리 — 1을 곱해 단위만 바꿔요</p>
            <ol className="step-lines">{r.steps.map((l, i) => <li key={i}><InlineText text={l} /></li>)}</ol>
            {r.notes.length > 0 && <ul className="calc-notes small muted">{r.notes.map((n, i) => <li key={i}><InlineText text={n} /></li>)}</ul>}
          </section>
        </>
      )}

      {r.warnings.map((w, i) => <p key={i} className="warn small" role="status">{autoChem(w)}</p>)}

      <p className="calc-note small"><b>이 값의 전제.</b> {autoChem(premise)}</p>

      {r.ok && (
        <div className="calc-steps">
          <button type="button" className="btn btn-wide" aria-expanded={openAll} onClick={() => setOpenAll((o) => !o)}>
            {openAll ? '한눈에 접기' : '같은 양을 모든 단위로 한눈에'}
          </button>
          {openAll && (
            <dl className="calc-out un-all">
              {r.all.map((row) => (
                <div key={row.id} className={row.id === (inp.cat === 'prefix' ? `p${inp.preTo}` : inp.to) ? 'un-hit' : undefined}>
                  <dt>{autoChem(row.label)}</dt>
                  <dd>{fmt(row.value)} <small>{autoChem(row.sym)}</small></dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}

      <section className="tools" aria-label="관련 레슨">
        <p className="tools-head">관련 레슨</p>
        <div className="tool-grid">
          {lessons.map((id) => {
            const m = getLessonMeta(id);
            if (!m) return null;
            return (
              <a key={id} className="tool-tile" href={`#/lesson/${id}`}>
                <span className="tool-ico" aria-hidden="true">{id.replace(/\d+$/, '')}</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}

