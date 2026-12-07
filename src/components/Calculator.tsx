// 연소 계산기 — 계산은 engine/combustion() 한 곳, 꾸미기는 lib/calcView. 입력은 prefs 에 기억한다.
import { useMemo, useState } from 'react';
import { combustion, DISSOCIATION_NOTE } from '../engine';
import { extraNotes, fmt, fmtLambda, parseLpm, PRESETS, stoichLines, verdict } from '../lib/calcView';
import { setCalcInputs, useProgress, type CalcInputs } from '../lib/storage';
import { Formula, autoChem } from './Formula';
import { InlineText } from './RichText';

const FIELDS: { key: keyof CalcInputs; label: string; step: number }[] = [
  { key: 'fuel', label: '연료 CH4', step: 1 },
  { key: 'o2', label: '순산소 O2', step: 1 },
  { key: 'cda', label: 'CDA (공기)', step: 5 },
  { key: 'n2', label: 'N2 (희석)', step: 10 },
];

const show = (v: number) => String(Number(v.toFixed(3)));

export function Calculator({ compact = false }: { compact?: boolean }) {
  const saved = useProgress().prefs.calc;
  // 칸마다 «쓰는 중인 글»을 따로 둔다 — "1." 처럼 숫자로 바로 바뀌지 않는 중간 글을 지우지 않게.
  const [draft, setDraft] = useState<Record<keyof CalcInputs, string>>(() => ({
    fuel: show(saved.fuel), o2: show(saved.o2), cda: show(saved.cda), n2: show(saved.n2),
  }));
  const [openSteps, setOpenSteps] = useState(false);

  const inputs: CalcInputs = {
    fuel: parseLpm(draft.fuel), o2: parseLpm(draft.o2), cda: parseLpm(draft.cda), n2: parseLpm(draft.n2),
  };
  const r = useMemo(
    () => combustion({ fuelLpm: inputs.fuel, o2Lpm: inputs.o2, cdaLpm: inputs.cda, n2Lpm: inputs.n2 }),
    [inputs.fuel, inputs.o2, inputs.cda, inputs.n2],
  );
  const v = verdict(r.lambda);
  const notes = extraNotes(r);

  const commit = (next: Record<keyof CalcInputs, string>) => {
    setDraft(next);
    setCalcInputs({ fuel: parseLpm(next.fuel), o2: parseLpm(next.o2), cda: parseLpm(next.cda), n2: parseLpm(next.n2) });
  };
  const bump = (k: keyof CalcInputs, d: number) => commit({ ...draft, [k]: show(Math.max(0, parseLpm(draft[k]) + d)) });
  const preset = (p: CalcInputs) => commit({ fuel: show(p.fuel), o2: show(p.o2), cda: show(p.cda), n2: show(p.n2) });

  return (
    <div className={`calc${compact ? ' calc-compact' : ''}`} data-noswipe>
      <div className="calc-presets" role="group" aria-label="예시 입력">
        {PRESETS.map((p) => (
          <button key={p.label} type="button" className="chip-btn" onClick={() => preset(p.inputs)}>
            <span>{autoChem(p.label)}</span>
            <span className="chip-sub">
              {autoChem(`CH4 ${show(p.inputs.fuel)}${p.inputs.o2 ? ` · O2 ${show(p.inputs.o2)}` : ''}${p.inputs.cda ? ` · CDA ${show(p.inputs.cda)}` : ''}${p.inputs.n2 ? ` · N2 ${show(p.inputs.n2)}` : ''}`)}
            </span>
          </button>
        ))}
      </div>

      <div className="calc-inputs">
        {FIELDS.map((f) => (
          <div key={f.key} className="calc-field">
            <span className="calc-label"><Formula text={f.label} /> <span className="muted">LPM</span></span>
            <span className="stepper">
              <button type="button" className="mini" aria-label={`${f.label} ${f.step} 줄이기`} onClick={() => bump(f.key, -f.step)}>−</button>
              <input inputMode="decimal" type="text" value={draft[f.key]} aria-label={`${f.label} LPM`}
                onChange={(e) => commit({ ...draft, [f.key]: e.target.value })} />
              <button type="button" className="mini" aria-label={`${f.label} ${f.step} 늘리기`} onClick={() => bump(f.key, f.step)}>+</button>
            </span>
          </div>
        ))}
      </div>
      <p className="muted small calc-ref">LPM = 0 °C·1 atm 기준(Nm³)</p>

      <div className={`calc-hero tone-${v.tone}`} aria-live="polite">
        <div className="hero-main">
          <span className="hero-label">단열 화염 온도</span>
          <span className="hero-num" data-testid="flameK">{fmt(r.flameK, 0)}{Number.isFinite(r.flameK) && <small> K</small>}</span>
          {Number.isFinite(r.flameC) && <span className="hero-sub">{fmt(r.flameC, 0)} °C</span>}
        </div>
        <div className="hero-lambda">
          <span>λ <b data-testid="lambda">{fmtLambda(r.lambda)}</b></span>
          <span>φ <b>{r.lambda === Infinity ? '0' : fmt(r.phi, 3)}</b></span>
        </div>
        <div className="hero-verdict">{v.text}</div>
      </div>

      <dl className="calc-out">
        <div><dt><InlineText text="필요 O2(이론)" /></dt><dd>{fmt(r.o2Required, 2)} <small>LPM</small></dd></div>
        <div><dt>화력(LHV)</dt><dd data-testid="kW">{fmt(r.kW, 2)} <small>kW</small></dd></div>
        <div><dt>배기 유량 wet</dt><dd>{fmt(r.exhaustLpm, 1)} <small>{Number.isFinite(r.exhaustLpm) ? 'LPM' : ''}</small></dd></div>
        <div><dt>배기 유량 dry</dt><dd>{fmt(r.exhaustDryLpm, 1)} <small>{Number.isFinite(r.exhaustDryLpm) ? 'LPM' : ''}</small></dd></div>
        <div><dt><InlineText text="배기 O2 (dry)" /></dt><dd>{fmt(r.o2DryPct, 2)} <small>{Number.isFinite(r.o2DryPct) ? '%' : ''}</small></dd></div>
      </dl>

      <p className="calc-note warn small">{DISSOCIATION_NOTE}</p>
      {notes.length > 0 && (
        <ul className="calc-notes small muted">{notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
      )}

      {!compact && (
        <div className="calc-steps">
          <button type="button" className="btn btn-wide" aria-expanded={openSteps} onClick={() => setOpenSteps((o) => !o)}>
            {openSteps ? '계산 과정 접기' : '계산 과정 보기'}
          </button>
          {openSteps && (
            <ol className="step-lines">{stoichLines(inputs, r).map((l, i) => <li key={i}><InlineText text={l} /></li>)}</ol>
          )}
        </div>
      )}
      {compact && <a className="btn btn-wide" href="#/calc">계산기 크게 열기 · 계산 과정</a>}
    </div>
  );
}
