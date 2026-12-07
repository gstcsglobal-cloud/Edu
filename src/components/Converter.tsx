// 배기 농도 변환기 — ppm ↔ mg/Nm³ ↔ 절대량, wet/dry, 표준산소 보정. 계산은 lib/convert 한 곳.
import { useEffect, useState } from 'react';
import {
  AIR_CHOICES, convert, fmtN, GASES, loadConvert, mgUnit, REF_LABEL, REF_TS, saveConvert,
  type Basis, type ConvertInput, type FlowUnit, type GasId, type RefT,
} from '../lib/convert';
import { autoChem } from './Formula';
import { InlineText } from './RichText';

type NumKey = 'value' | 'h2oPct' | 'o2Meas' | 'o2Ref' | 'flow';
const NUM_KEYS: NumKey[] = ['value', 'h2oPct', 'o2Meas', 'o2Ref', 'flow'];
const show = (v: number) => String(Number(v.toFixed(4)));
const parse = (s: string) => {
  const t = s.trim().replace(/,/g, '.');
  return t === '' ? NaN : Number(t);
};

function Seg<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { v: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg conv-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v}
          className={`seg-btn${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>
          {autoChem(o.label)}
        </button>
      ))}
    </div>
  );
}

function NumField({ id, label, unit, value, onChange }: { id: string; label: string; unit: string; value: string; onChange: (s: string) => void }) {
  return (
    <label className="conv-field" htmlFor={id}>
      <span className="calc-label">{autoChem(label)}</span>
      <span className="conv-input-wrap">
        <input id={id} className="sim-input conv-input" inputMode="decimal" type="text" value={value}
          onChange={(e) => onChange(e.target.value)} />
        <span className="conv-unit">{autoChem(unit)}</span>
      </span>
    </label>
  );
}

export function Converter({ compact = false }: { compact?: boolean }) {
  const [inp, setInp] = useState<ConvertInput>(() => loadConvert());
  const [draft, setDraft] = useState<Record<NumKey, string>>(() => {
    const s = loadConvert();
    return Object.fromEntries(NUM_KEYS.map((k) => [k, show(s[k])])) as Record<NumKey, string>;
  });
  const [openSteps, setOpenSteps] = useState(false);
  const uid = compact ? 'cvc' : 'cv';

  const live: ConvertInput = { ...inp, ...Object.fromEntries(NUM_KEYS.map((k) => [k, parse(draft[k])])) as Record<NumKey, number> };
  const r = convert(live); // 가벼운 계산 — 매 입력마다 다시 센다

  useEffect(() => {
    // 숫자로 읽히는 칸만 저장 — 쓰는 중인 "1." 이나 빈칸이 저장된 값을 지우지 않게.
    const next = { ...inp };
    for (const k of NUM_KEYS) { const v = parse(draft[k]); if (Number.isFinite(v) && v >= 0) next[k] = v; }
    saveConvert(next);
  }, [inp, draft]);

  const set = <K extends keyof ConvertInput>(k: K, v: ConvertInput[K]) => setInp((p) => ({ ...p, [k]: v }));
  const setNum = (k: NumKey) => (s: string) => setDraft((d) => ({ ...d, [k]: s }));
  const gasLabel = autoChem(live.gas);
  const o2Ref = live.o2Ref;

  return (
    <div className={`conv${compact ? ' conv-compact' : ''}`} data-noswipe>
      <fieldset className="conv-box">
        <legend>측정값</legend>
        <label className="conv-field" htmlFor={`${uid}-gas`}>
          <span className="calc-label">가스</span>
          <select id={`${uid}-gas`} className="conv-select" value={inp.gas} onChange={(e) => set('gas', e.target.value as GasId)}>
            {GASES.map((g) => <option key={g.id} value={g.id}>{g.label} · {g.M} g/mol</option>)}
          </select>
        </label>
        <NumField id={`${uid}-val`} label="농도" unit={inp.unit === 'ppm' ? 'ppm' : mgUnit(inp.refT)} value={draft.value} onChange={setNum('value')} />
        <Seg label="농도 단위" value={inp.unit} onChange={(v) => set('unit', v)}
          options={[{ v: 'ppm', label: 'ppm (부피)' }, { v: 'mg', label: 'mg/m³ (질량)' }]} />
        <div className="conv-sub">
          <span className="sim-q">mg/m³ 의 «m³» 는 몇 °C 부피? (1 atm)</span>
          <Seg label="기준 온도" value={inp.refT} onChange={(v) => set('refT', v as RefT)}
            options={REF_TS.map((t) => ({ v: t, label: t === 0 ? '0 °C (Nm³)' : `${t} °C` }))} />
          <p className="muted small conv-hint">{REF_LABEL[inp.refT]} · 규제 mg/Nm³ 는 0 °C. 20·25 °C 는 일부 MFC·해외 자료의 기준.</p>
        </div>
        <div className="conv-sub">
          <span className="sim-q">이 농도는 어느 기준으로 잰 값?</span>
          <Seg label="농도 기준" value={inp.basis} onChange={(v) => set('basis', v as Basis)}
            options={[{ v: 'wet', label: 'wet (습가스)' }, { v: 'dry', label: 'dry (건가스)' }]} />
        </div>
        <NumField id={`${uid}-h2o`} label="배기 수분 H2O" unit="vol%" value={draft.h2oPct} onChange={setNum('h2oPct')} />
      </fieldset>

      <fieldset className="conv-box">
        <legend>
          <label className="conv-toggle">
            <input type="checkbox" checked={inp.o2On} onChange={(e) => set('o2On', e.target.checked)} />
            <span>{autoChem('표준산소(O2) 보정')}</span>
          </label>
        </legend>
        {inp.o2On && (
          <>
            <div className="conv-row2">
              <NumField id={`${uid}-o2m`} label="측정 O2 (dry)" unit="%" value={draft.o2Meas} onChange={setNum('o2Meas')} />
              <NumField id={`${uid}-o2r`} label="기준 O2" unit="%" value={draft.o2Ref} onChange={setNum('o2Ref')} />
            </div>
            <div className="conv-sub">
              <span className="sim-q">{autoChem('공기 중 O2 를 몇 % 로 보나')}</span>
              <Seg label="공기 O2" value={inp.air} onChange={(v) => set('air', v)} options={AIR_CHOICES.map((a) => ({ v: a.v, label: a.label }))} />
            </div>
          </>
        )}
      </fieldset>

      <fieldset className="conv-box">
        <legend>
          <label className="conv-toggle">
            <input type="checkbox" checked={inp.flowOn} onChange={(e) => set('flowOn', e.target.checked)} />
            <span>절대량(배기 유량)</span>
          </label>
        </legend>
        {inp.flowOn && (
          <>
            <NumField id={`${uid}-q`} label="배기 유량" unit={inp.flowUnit === 'LPM' ? 'LPM (0 °C)' : 'Nm³/h'} value={draft.flow} onChange={setNum('flow')} />
            <Seg label="유량 단위" value={inp.flowUnit} onChange={(v) => set('flowUnit', v as FlowUnit)}
              options={[{ v: 'Nm3h', label: 'Nm³/h' }, { v: 'LPM', label: 'LPM' }]} />
            <div className="conv-sub">
              <span className="sim-q">유량은 wet? dry? (농도와 달라도 안에서 맞춰요)</span>
              <Seg label="유량 기준" value={inp.flowBasis} onChange={(v) => set('flowBasis', v as Basis)}
                options={[{ v: 'wet', label: 'wet 유량' }, { v: 'dry', label: 'dry 유량' }]} />
            </div>
          </>
        )}
      </fieldset>

      {!r.ok ? (
        <div className="warn small" role="alert">{r.errors.join(' ')}</div>
      ) : (
        <>
          {inp.o2On && (
            <div className={`calc-hero conv-hero${r.o2Status === 'invalid' ? ' tone-rich' : r.o2Status === 'high' ? ' tone-rich' : ' tone-stoich'}`} aria-live="polite">
              <span className="hero-label">{gasLabel} · dry · {autoChem(`O2 ${fmtN(o2Ref, 1)} % 기준`)}</span>
              <span className="hero-num" data-testid="ppmO2">{fmtN(r.ppmDryO2, 1)}<small> ppm</small></span>
              <span className="hero-sub" data-testid="mgO2">{fmtN(r.mgDryO2, 1)} mg/Nm³</span>
              <span className="small muted">보정 계수 × <b data-testid="o2Factor">{fmtN(r.o2Factor, 3)}</b> (공기 {live.air} %)</span>
            </div>
          )}
          <dl className="calc-out conv-out">
            <div><dt>ppm wet</dt><dd data-testid="ppmWet">{fmtN(r.ppmWet, 1)}</dd></div>
            <div><dt>ppm dry</dt><dd data-testid="ppmDry">{fmtN(r.ppmDry, 1)}</dd></div>
            <div><dt>mg/Nm³ dry (0 °C)</dt><dd data-testid="mgDry">{fmtN(r.mgDry, 2)}</dd></div>
            {inp.refT !== 0 && <div><dt>{mgUnit(inp.refT)} dry</dt><dd>{fmtN(r.mgDryRefT, 2)}</dd></div>}
            {inp.flowOn && <div><dt>{gasLabel} 배출량</dt><dd data-testid="gPerH">{fmtN(r.gPerH, 2)} <small>g/h</small></dd></div>}
            {inp.flowOn && <div><dt>하루로 보면</dt><dd data-testid="kgDay">{fmtN(r.kgPerDay, 3)} <small>kg/day</small></dd></div>}
          </dl>
          <p className="muted small conv-hint">{autoChem(`몰질량 ${live.gas} ${r.M} g/mol · 몰부피 22.414 L/mol(0 °C·1 atm). 시험 풀이는 22.4 로 쓰기도 해 끝자리가 조금 다를 수 있어요.`)}</p>
        </>
      )}

      {r.warnings.map((w, i) => <p key={i} className="warn small conv-warn" role="status">{autoChem(w)}</p>)}

      {inp.flowOn && r.ok && (
        <p className="calc-note small conv-key">
          <b>희석해도 절대량은 그대로.</b> {autoChem('공기·N2 를 더 넣으면 ppm 은 내려가지만 유량이 같은 비율로 늘어 g/h 는 같다. 그래서 규제는 O2 보정으로 «희석 전»으로 되돌려 비교하고, 절대량은 보정 전 실측 농도 × 실제 유량으로 센다.')}
        </p>
      )}

      {!compact && r.ok && (
        <div className="calc-steps">
          <button type="button" className="btn btn-wide" aria-expanded={openSteps} onClick={() => setOpenSteps((o) => !o)}>
            <span>{openSteps ? '계산 과정 접기' : autoChem('계산 과정 보기 (wet → dry → O2 보정 → mg/Nm³)')}</span>
          </button>
          {openSteps && (
            <ol className="step-lines conv-steps">{r.steps.map((l, i) => <li key={i}><InlineText text={l} /></li>)}</ol>
          )}
        </div>
      )}
      {compact && <a className="btn btn-wide" href="#/convert">변환기 크게 열기 · 계산 과정</a>}
    </div>
  );
}
