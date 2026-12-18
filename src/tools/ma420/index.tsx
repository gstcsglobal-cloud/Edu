// 4–20 mA 환산기 — 화면만. 계산·판정·식 문장은 ma420.ts 한 곳.
import { useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { autoChem } from '../../components/Formula';
import { InlineText } from '../../components/RichText';
import {
  compute, DEFAULT_MA420, f, PRESETS, quickTable, RAW_PRESETS, ZONE_TEXT,
  type InputKind, type Ma420Input, type Zone,
} from './ma420';
import './ma420.css';

export const meta: ToolMeta = { title: '4–20 mA 환산기', back: '#/s/inst', kicker: '계측·센서·제어' };

type NumKey = 'value' | 'lrv' | 'urv' | 'rawMin' | 'rawMax';
const NUM_KEYS: NumKey[] = ['value', 'lrv', 'urv', 'rawMin', 'rawMax'];
const show = (v: number) => String(Number(v.toPrecision(10)));
const parse = (s: string) => {
  const t = s.trim().replace(/,/g, '').replace(/[−–]/g, '-');
  return t === '' ? NaN : Number(t);
};
const draftOf = (i: Ma420Input) => Object.fromEntries(NUM_KEYS.map((k) => [k, show(i[k])])) as Record<NumKey, string>;

const LESSONS = ['IN03', 'MA07', 'IN07', 'EL23', 'IN20'];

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

const TONE: Record<Zone, string> = {
  open: 'tone-rich', failLow: 'tone-rich', failHigh: 'tone-rich',
  gapLow: 'ma-tone-warn', gapHigh: 'ma-tone-warn', under: 'ma-tone-warn', over: 'ma-tone-warn',
  normal: 'tone-stoich',
};

export default function Ma420Tool() {
  const [inp, setInp] = useState<Ma420Input>(DEFAULT_MA420);
  const [draft, setDraft] = useState<Record<NumKey, string>>(() => draftOf(DEFAULT_MA420));
  const [openSteps, setOpenSteps] = useState(true);

  const live: Ma420Input = { ...inp, ...Object.fromEntries(NUM_KEYS.map((k) => [k, parse(draft[k])])) as Record<NumKey, number> };
  const r = compute(live);
  const unit = inp.unit.trim();

  const set = <K extends keyof Ma420Input>(k: K, v: Ma420Input[K]) => setInp((p) => ({ ...p, [k]: v }));
  const setNum = (k: NumKey) => (s: string) => setDraft((d) => ({ ...d, [k]: s }));
  const load = (i: Ma420Input) => { setInp(i); setDraft(draftOf(i)); };

  /** 입력 종류를 바꾸면 지금 결과를 그 종류의 값으로 옮겨 둔다(같은 상태를 다른 쪽에서 보기). */
  const pickKind = (k: InputKind) => {
    if (k === inp.kind) return;
    let v = live.value;
    if (r.ok) v = k === 'mA' ? r.mA : k === 'pct' ? r.proc * 100 : k === 'eng' ? r.value : r.raw;
    const vv = Number.isFinite(v) ? Number(v.toFixed(k === 'raw' ? 1 : 4)) : 0;
    setInp((p) => ({ ...p, kind: k, rawOn: k === 'raw' ? true : p.rawOn }));
    setDraft((d) => ({ ...d, value: show(vv) }));
  };

  const kinds: { v: InputKind; label: string }[] = [
    { v: 'mA', label: 'mA' },
    { v: 'pct', label: '%' },
    { v: 'eng', label: unit ? `값(${unit})` : '값' },
    ...(inp.rawOn ? [{ v: 'raw' as const, label: '원시값' }] : []),
  ];
  const inUnit = inp.kind === 'mA' ? 'mA' : inp.kind === 'pct' ? (inp.sqrt ? '% 유량' : '%') : inp.kind === 'eng' ? unit : '칸';

  return (
    <div className="conv ma" data-noswipe>
      <div className="calc-presets ma-presets" aria-label="레슨 예제 바로 넣기">
        {PRESETS.map((p) => (
          <button key={p.id} type="button" className="chip-btn" onClick={() => load(p.inp)}>
            <span>{p.label}</span><span className="chip-sub">{p.sub}</span>
          </button>
        ))}
      </div>

      <fieldset className="conv-box">
        <legend>측정 범위 (4 mA ↔ 20 mA)</legend>
        <div className="conv-row2">
          <NumField id="ma-lrv" label={inp.reverse ? '하한 (20 mA)' : '하한 LRV (4 mA)'} unit={unit} value={draft.lrv} onChange={setNum('lrv')} />
          <NumField id="ma-urv" label={inp.reverse ? '상한 (4 mA)' : '상한 URV (20 mA)'} unit={unit} value={draft.urv} onChange={setNum('urv')} />
        </div>
        <label className="conv-field" htmlFor="ma-unit">
          <span className="calc-label">단위</span>
          <input id="ma-unit" className="sim-input conv-input ma-text" type="text" value={inp.unit} maxLength={12}
            onChange={(e) => set('unit', e.target.value)} />
        </label>
        <label className="conv-toggle">
          <input type="checkbox" checked={inp.reverse} onChange={(e) => set('reverse', e.target.checked)} />
          <span>역동작 (4 mA = 상한, 20 mA = 하한)</span>
        </label>
        <label className="conv-toggle">
          <input type="checkbox" checked={inp.sqrt} onChange={(e) => set('sqrt', e.target.checked)} />
          <span>개평 √ — 차압식 유량 (IN07)</span>
        </label>
        {inp.sqrt && <p className="muted small conv-hint">신호는 «차압»에 비례, 범위는 «유량». 전송기와 PLC 중 <b>한 곳에서만</b> 켜요 — 두 번 씌우면 유량이 많게 보여요.</p>}
      </fieldset>

      <fieldset className="conv-box">
        <legend>
          <label className="conv-toggle">
            <input type="checkbox" checked={inp.rawOn}
              onChange={(e) => setInp((p) => ({ ...p, rawOn: e.target.checked, kind: !e.target.checked && p.kind === 'raw' ? 'mA' : p.kind }))} />
            <span>PLC 원시값(칸)</span>
          </label>
        </legend>
        {inp.rawOn && (
          <>
            <div className="conv-row2">
              <NumField id="ma-rmin" label="4 mA 의 칸" unit="" value={draft.rawMin} onChange={setNum('rawMin')} />
              <NumField id="ma-rmax" label="20 mA 의 칸" unit="" value={draft.rawMax} onChange={setNum('rawMax')} />
            </div>
            <div className="ma-raw-presets" role="group" aria-label="원시값 범위 예">
              {RAW_PRESETS.map((p) => (
                <button key={p.max} type="button" className={`chip-btn${live.rawMin === p.min && live.rawMax === p.max ? ' on' : ''}`}
                  onClick={() => setDraft((d) => ({ ...d, rawMin: show(p.min), rawMax: show(p.max) }))}>{p.label}</button>
              ))}
            </div>
            <p className="muted small conv-hint">카드마다 정수 범위가 달라요 — 카드 설명서의 «4 mA = ?, 20 mA = ?»를 넣어요(0–27,648 은 일부 PLC 계열의 관례).</p>
          </>
        )}
      </fieldset>

      <fieldset className="conv-box">
        <legend>무엇을 넣을까요</legend>
        <div className="seg" role="radiogroup" aria-label="입력 종류">
          {kinds.map((k) => (
            <button key={k.v} type="button" role="radio" aria-checked={inp.kind === k.v}
              className={`seg-btn${inp.kind === k.v ? ' on' : ''}`} onClick={() => pickKind(k.v)}>{k.label}</button>
          ))}
        </div>
        <NumField id="ma-val" label="입력" unit={inUnit} value={draft.value} onChange={setNum('value')} />
      </fieldset>

      {!r.ok ? (
        <div className="warn small" role="alert">{r.errors.join(' ')}</div>
      ) : (
        <>
          <div className={`calc-hero ma-hero ${TONE[r.zone]}`} aria-live="polite">
            <span className="hero-label">{ZONE_TEXT[r.zone].title}</span>
            <span className="hero-num" data-testid="ma-mA">{f(r.mA, 3)}<small> mA</small></span>
            <span className="hero-sub" data-testid="ma-value">{f(r.value, 3)} {autoChem(unit)}</span>
          </div>
          <dl className="calc-out">
            <div><dt>{inp.sqrt ? '유량 %' : '범위 %'}</dt><dd data-testid="ma-pct">{f(r.proc * 100, 2)} <small>%</small></dd></div>
            {(inp.sqrt || inp.reverse) && <div><dt>{inp.sqrt ? '신호 % (차압)' : '신호 %'}</dt><dd>{f(r.sig * 100, 2)} <small>%</small></dd></div>}
            {inp.rawOn && <div><dt>원시값</dt><dd data-testid="ma-raw">{f(r.raw, 1)} <small>칸</small></dd></div>}
            {inp.rawOn && r.perCount && (
              <div><dt>한 칸</dt><dd className="ma-small">{f(r.perCount.mA, 5)} <small>mA</small>{r.perCount.eng !== undefined && <> · {f(r.perCount.eng, 5)} <small>{autoChem(unit)}</small></>}</dd></div>
            )}
            <div><dt>입력 저항 250 Ω 이면</dt><dd>{f(r.mA * 0.25, 3)} <small>V</small></dd></div>
          </dl>
          <p className="ma-zone small">{ZONE_TEXT[r.zone].body}</p>
          <ZoneBar mA={r.mA} />
          <p className="calc-ref small ma-formula"><b>식</b> {r.formula}</p>
          <div className="calc-steps">
            <button type="button" className="btn btn-wide" aria-expanded={openSteps} onClick={() => setOpenSteps((o) => !o)}>
              {openSteps ? '계산 과정 접기' : '계산 과정 보기'}
            </button>
            {openSteps && <ol className="step-lines">{r.steps.map((l, i) => <li key={i}><InlineText text={l} /></li>)}</ol>}
          </div>
        </>
      )}

      {r.warnings.map((w, i) => <p key={i} className="warn small" role="status">{w}</p>)}

      {r.ok && <QuickTable inp={live} unit={unit} />}

      <p className="calc-note small">
        <b>이 값의 전제.</b> 전송기가 범위를 직선(선형)으로 내보낸다고 봐요(개평은 √ 한 번). 판정 구간은 NAMUR NE43 권고값 —
        실제 고장 방향(위·아래)과 PLC 의 고장 판정값은 설비 설정을 따라요. 250 Ω 전압은 카드가 전류를 저항으로 받는 경우의 예예요.
      </p>

      <section className="tools" aria-label="관련 레슨">
        <p className="tools-head">관련 레슨</p>
        <div className="tool-grid">
          {LESSONS.map((id) => {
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

function QuickTable({ inp, unit }: { inp: Ma420Input; unit: string }) {
  const rows = quickTable(inp);
  return (
    <table className="ma-table">
      <caption className="small muted">자주 쓰는 점 — 이 범위에서</caption>
      <thead><tr><th scope="col">mA</th><th scope="col">{inp.sqrt ? '유량 %' : '%'}</th><th scope="col">값 {unit && `(${unit})`}</th></tr></thead>
      <tbody>
        {rows.map((x) => <tr key={x.mA}><td>{x.mA}</td><td>{f(x.pct, 1)}</td><td>{f(x.value, 3)}</td></tr>)}
      </tbody>
    </table>
  );
}

/** 0–24 mA 띠: NE43 구간을 글자와 무늬로(색만으로 뜻을 전하지 않는다) + 지금 전류 표시 */
function ZoneBar({ mA }: { mA: number }) {
  const W = 340;
  const x = (v: number) => 10 + (Math.min(Math.max(v, 0), 24) / 24) * (W - 20);
  const m = Number.isFinite(mA) ? x(mA) : NaN;
  return (
    <figure className="ma-bar">
      <svg viewBox={`0 0 ${W} 92`} role="img" aria-label={`0에서 24 mA 띠 위의 지금 전류 ${f(mA, 2)} mA. 고장 3.6 이하, 측정 3.8에서 20.5, 정상 4에서 20, 고장 21 이상.`}>
        <defs>
          <pattern id="ma-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#fef2f2" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#b91c1c" strokeWidth="2" />
          </pattern>
        </defs>
        {/* 고장 */}
        <rect x={x(0)} y={30} width={x(3.6) - x(0)} height={22} fill="url(#ma-hatch)" />
        <rect x={x(21)} y={30} width={x(24) - x(21)} height={22} fill="url(#ma-hatch)" />
        {/* 틈 */}
        <rect x={x(3.6)} y={30} width={x(3.8) - x(3.6)} height={22} fill="#e5e7eb" />
        <rect x={x(20.5)} y={30} width={x(21) - x(20.5)} height={22} fill="#e5e7eb" />
        {/* 범위 밖 측정 */}
        <rect x={x(3.8)} y={30} width={x(4) - x(3.8)} height={22} fill="#fde68a" />
        <rect x={x(20)} y={30} width={x(20.5) - x(20)} height={22} fill="#fde68a" />
        {/* 정상 */}
        <rect x={x(4)} y={30} width={x(20) - x(4)} height={22} fill="#dcfce7" stroke="#15803d" />
        <text x={(x(4) + x(20)) / 2} y={46} textAnchor="middle" fontSize="12" fill="#14532d" fontWeight="700">정상 4–20 mA</text>
        <text x={x(1.8)} y={24} textAnchor="middle" fontSize="11" fill="#7f1d1d">고장 ≤3.6</text>
        <text x={x(22.5)} y={24} textAnchor="middle" fontSize="11" fill="#7f1d1d">고장 ≥21</text>
        {[0, 4, 8, 12, 16, 20, 24].map((t) => (
          <g key={t}>
            <line x1={x(t)} y1={52} x2={x(t)} y2={57} stroke="#5b6472" />
            <text x={x(t)} y={69} textAnchor="middle" fontSize="11" fill="#5b6472">{t}</text>
          </g>
        ))}
        {Number.isFinite(m) && (
          <g>
            <polygon points={`${m - 6},14 ${m + 6},14 ${m},28`} fill="#1f2937" />
            <line x1={m} y1={28} x2={m} y2={52} stroke="#1f2937" strokeWidth="2" />
            <text x={Math.min(Math.max(m, 30), W - 30)} y={86} textAnchor="middle" fontSize="12" fontWeight="800" fill="#1f2937">
              {mA < 0 || mA > 24 ? `${f(mA, 2)} mA (띠 밖)` : `${f(mA, 2)} mA`}
            </text>
          </g>
        )}
      </svg>
      <figcaption className="small muted">빗금 = 고장 신호 · 회색 = 정하지 않은 틈 · 노랑 = 범위 밖 측정(3.8–4, 20–20.5) · NAMUR NE43</figcaption>
    </figure>
  );
}
