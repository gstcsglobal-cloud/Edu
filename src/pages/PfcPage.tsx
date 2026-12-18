// PFC 처리 계산기 — 공정 N2 유량별로 «목표 온도까지 데우는 CH4·산화제», HF 부하를 표로 본다.
// 계산은 engine/pfc 한 곳(에너지 수지는 연소 계산기와 같은 combustion()), 저장·행 만들기는 lib/pfcView.
import { useEffect, useMemo, useState } from 'react';
import { TopBar } from '../components/TopBar';
import { autoChem } from '../components/Formula';
import { OVERALL_EQ, PFC_GASES, PFC_NOTES, pfcOf, pfcStoich, pfcInputError, molarMass, type Oxidizer, type PfcId } from '../engine';
import { linear, niceTicks } from '../lib/flameSim';
import { fmtAuto, loadPfc, N2_PRESETS, parseNum, pfcRows, savePfc, type PfcPrefs, type PfcRow } from '../lib/pfcView';

type NumKey = 'ppm' | 'targetC' | 'lambda' | 'customN2';
const NUM_KEYS: NumKey[] = ['ppm', 'targetC', 'lambda', 'customN2'];
const show = (v: number) => String(Number(v.toFixed(4)));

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

const C = { ink: '#1f2937', muted: '#4b5563', axis: '#9ca3af', grid: '#e5e7eb', cda: '#ea580c', o2: '#2563eb' };

/** CH4 vs N2 — 두 산화제를 한 그림에. 단열 모델에서는 원점을 지나는 직선이다(N2 를 두 배로 하면 연료도 두 배). */
function FuelChart({ p, xMax }: { p: PfcPrefs; xMax: number }) {
  const W = 340, H = 210, ML = 44, MR = 12, MT = 14, MB = 36;
  const xs = Array.from({ length: 11 }, (_, i) => (xMax * i) / 10);
  const line = (ox: Oxidizer) => pfcRows({ ...p, oxidizer: ox }, xs.slice(1)).map((r) => ({ x: r.n2, y: r.r.ok ? r.r.ch4Lpm : NaN }));
  const cda = line('cda');
  const o2 = line('o2');
  const yMaxRaw = Math.max(1, ...[...cda, ...o2].map((q) => q.y).filter(Number.isFinite));
  const yt = niceTicks(0, yMaxRaw, 4);
  const yMax = Math.max(yMaxRaw, yt[yt.length - 1] ?? yMaxRaw);
  const xt = niceTicks(0, xMax, 5).filter((v) => v <= xMax + 1e-9);
  const sx = linear(0, xMax, ML, W - MR);
  const sy = linear(0, yMax, H - MB, MT);
  const path = (pts: { x: number; y: number }[]) => {
    const ok = pts.filter((q) => Number.isFinite(q.y));
    if (!ok.length) return '';
    return `M${sx(0).toFixed(1)} ${sy(0).toFixed(1)}` + ok.map((q) => `L${sx(q.x).toFixed(1)} ${sy(q.y).toFixed(1)}`).join('');
  };
  const sel = p.oxidizer;
  return (
    <figure className="pfc-chart">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="N2 유량에 따른 필요 CH4 유량 그래프">
        {yt.map((v) => (
          <g key={`y${v}`}>
            <line x1={ML} y1={sy(v)} x2={W - MR} y2={sy(v)} stroke={C.grid} />
            <text x={ML - 6} y={sy(v) + 4} fontSize="11" fill={C.muted} textAnchor="end">{v.toLocaleString('en-US')}</text>
          </g>
        ))}
        {xt.map((v) => (
          <g key={`x${v}`}>
            <line x1={sx(v)} y1={H - MB} x2={sx(v)} y2={H - MB + 4} stroke={C.axis} />
            <text x={sx(v)} y={H - MB + 16} fontSize="11" fill={C.muted} textAnchor="middle">{v.toLocaleString('en-US')}</text>
          </g>
        ))}
        <line x1={ML} y1={H - MB} x2={W - MR} y2={H - MB} stroke={C.axis} />
        <line x1={ML} y1={MT} x2={ML} y2={H - MB} stroke={C.axis} />
        <text x={(ML + W - MR) / 2} y={H - 4} fontSize="11" fill={C.ink} textAnchor="middle">공정 N₂ 유량 (LPM)</text>
        <text x={12} y={MT + 2} fontSize="11" fill={C.ink}>CH₄</text>
        <path d={path(cda)} fill="none" stroke={C.cda} strokeWidth={sel === 'cda' ? 3 : 1.5} strokeDasharray={sel === 'cda' ? undefined : '5 4'} />
        <path d={path(o2)} fill="none" stroke={C.o2} strokeWidth={sel === 'o2' ? 3 : 1.5} strokeDasharray={sel === 'o2' ? undefined : '5 4'} />
      </svg>
      <figcaption className="small muted pfc-legend">
        <span className="sim-key"><i className="pfc-swatch" style={{ background: C.cda }} /> CDA</span>
        <span className="sim-key"><i className="pfc-swatch" style={{ background: C.o2 }} /> {autoChem('순수 O2')}</span>
        <span>· 굵은 선 = 지금 고른 산화제 · λ {p.lambda} · {p.targetC.toLocaleString('en-US')} °C</span>
      </figcaption>
    </figure>
  );
}

function RowCells({ row }: { row: PfcRow }) {
  const r = row.r;
  if (!r.ok) return <td colSpan={6} className="pfc-bad">—</td>;
  return (
    <>
      <td>{fmtAuto(r.pfcLpm)}<span className="pfc-sub">{fmtAuto(r.pfcSccm)} sccm</span></td>
      <td className="pfc-key">{fmtAuto(r.ch4Lpm)}</td>
      <td>{fmtAuto(r.oxLpm)}</td>
      <td>{fmtAuto(r.kW)}</td>
      <td>{fmtAuto(r.hfGPerH)}</td>
      <td>{fmtAuto(r.exhaustLpm)}</td>
    </>
  );
}

export function PfcPage() {
  const [inp, setInp] = useState<PfcPrefs>(() => loadPfc());
  const [draft, setDraft] = useState<Record<NumKey, string>>(() => {
    const s = loadPfc();
    return Object.fromEntries(NUM_KEYS.map((k) => [k, show(s[k])])) as Record<NumKey, string>;
  });

  const live: PfcPrefs = { ...inp, ...Object.fromEntries(NUM_KEYS.map((k) => [k, parseNum(draft[k])])) as Record<NumKey, number> };
  const gas = pfcOf(live.gas);
  const st = pfcStoich(gas.atoms);
  const err = pfcInputError({ gas: live.gas, n2Lpm: 100, ppm: live.ppm, targetC: live.targetC, oxidizer: live.oxidizer, lambda: live.lambda });

  const rows = useMemo(
    () => (err ? [] : pfcRows(live, N2_PRESETS)),
    [err, live.gas, live.ppm, live.targetC, live.oxidizer, live.lambda],
  );
  const customOk = Number.isFinite(live.customN2) && live.customN2 > 0;
  const custom = useMemo(
    () => (err || !customOk ? null : pfcRows(live, [live.customN2])[0]),
    [err, customOk, live.gas, live.ppm, live.targetC, live.oxidizer, live.lambda, live.customN2],
  );
  const rowErr = rows.find((x) => !x.r.ok)?.r.error;
  const first = rows.find((x) => x.r.ok)?.r;

  useEffect(() => {
    // 숫자로 읽히는 칸만 저장 — 쓰는 중인 "1." 이나 빈칸이 저장된 값을 지우지 않게.
    const next = { ...inp };
    for (const k of NUM_KEYS) { const v = parseNum(draft[k]); if (Number.isFinite(v) && v > 0) next[k] = v; }
    savePfc(next);
  }, [inp, draft]);

  const setNum = (k: NumKey) => (s: string) => setDraft((d) => ({ ...d, [k]: s }));
  const pickGas = (id: PfcId) => {
    setInp((p) => ({ ...p, gas: id }));
    setDraft((d) => ({ ...d, targetC: show(pfcOf(id).defaultTargetC) })); // 가스를 바꾸면 그 가스의 기본 목표로
  };
  const setOx = (v: Oxidizer) => setInp((p) => ({ ...p, oxidizer: v }));
  const oxName = live.oxidizer === 'cda' ? 'CDA' : 'O₂';
  const M = molarMass(gas.atoms);

  return (
    <main className="page pfc">
      <TopBar title="PFC 처리 계산기" back="#/s/chem" kicker="연소·화학" />
      <p className="muted small">{autoChem('공정 N2 에 섞인 PFC 를 LNG(CH4) 버너로 목표 온도까지 데우려면 연료·산화제가 얼마나 필요한지, HF 가 얼마나 생기는지 N2 유량별로 봐요.')}</p>

      <fieldset className="conv-box">
        <legend>공정 배기</legend>
        <label className="conv-field" htmlFor="pfc-gas">
          <span className="calc-label">PFC 가스</span>
          <select id="pfc-gas" className="conv-select" value={live.gas} onChange={(e) => pickGas(e.target.value as PfcId)}>
            {PFC_GASES.map((g) => <option key={g.id} value={g.id}>{g.label} · {molarMass(g.atoms).toFixed(3)} g/mol</option>)}
          </select>
        </label>
        <NumField id="pfc-ppm" label="농도 (N2 + PFC 전체 기준)" unit="ppm" value={draft.ppm} onChange={setNum('ppm')} />
        <p className="muted small conv-hint">{autoChem(`ppm = PFC ÷ (N2 + PFC) × 10⁶ — 분석기가 읽는 값과 같은 정의(L28 풀이 ①). 그래서 PFC = N2 × x/(1 − x).`)}</p>
      </fieldset>

      <fieldset className="conv-box">
        <legend>버너 조건</legend>
        <NumField id="pfc-t" label="목표 온도 (혼합 기체)" unit="°C" value={draft.targetC} onChange={setNum('targetC')} />
        <p className={`small conv-hint ${gas.refRangeC ? 'muted' : 'pfc-ref'}`} data-testid="targetNote">{autoChem(gas.targetNote)}</p>
        <details className="small muted conv-hint" data-testid="refSources">
          <summary>온도 근거 · 참고용 — 제조사 표 우선</summary>
          <ul className="calc-notes">{gas.refSources.map((r) => <li key={r}>{autoChem(r)}</li>)}</ul>
        </details>
        <div className="conv-sub">
          <span className="sim-q">산화제</span>
          <div className="seg conv-seg" role="radiogroup" aria-label="산화제">
            {([{ v: 'cda', label: 'CDA (공기)' }, { v: 'o2', label: '순수 O₂' }] as const).map((o) => (
              <button key={o.v} type="button" role="radio" aria-checked={live.oxidizer === o.v}
                className={`seg-btn${live.oxidizer === o.v ? ' on' : ''}`} onClick={() => setOx(o.v)}>{o.label}</button>
            ))}
          </div>
        </div>
        <NumField id="pfc-l" label="λ (산소비, 1 이상)" unit="" value={draft.lambda} onChange={setNum('lambda')} />
        <p className="muted small conv-hint">{autoChem('λ = 공급 O2 ÷ (CH4 + PFC 를 다 바꾸는 데 드는 O2). CDA 는 O2 21 % / N2 79 % 로 봐요.')}</p>
      </fieldset>

      <section className="conv-box pfc-stoich" aria-label="반응식">
        <div className="calc-label">{autoChem(`전체 반응 (CH4 가 H 공급원)`)}</div>
        <p className="pfc-eq" data-testid="eq">{autoChem(OVERALL_EQ[gas.id])}</p>
        <ul className="calc-notes small muted">
          <li>{autoChem(`${gas.id} 1 mol → HF ${st.hf} mol · H 를 대려면 CH4 최소 ${st.ch4Min} mol`)}</li>
          <li>{autoChem(st.o2Delta === 0 ? `O2 요구는 CH4 몫(2 mol/CH4) 그대로 — ${gas.id} 의 C 는 이미 +4 라 산화가 필요 없어요(L28)` : st.o2Delta > 0 ? `O2 요구가 CH4 몫보다 ${gas.id} 1 mol 당 ${st.o2Delta} mol 늘어요` : `O2 요구가 CH4 몫보다 ${gas.id} 1 mol 당 ${-st.o2Delta} mol 줄어요(${gas.id} 자체의 산화력)`)}</li>
          <li>{autoChem(`몰질량 ${M.toFixed(3)} g/mol · GWP-100 ${gas.gwp100.toLocaleString('en-US')} (IPCC AR6)`)}</li>
        </ul>
      </section>

      {err ? (
        <div className="warn small" role="alert" data-testid="err">{autoChem(err)}</div>
      ) : rowErr ? (
        <div className="warn small" role="alert" data-testid="err">{autoChem(rowErr)}</div>
      ) : (
        <>
          <div className="pfc-table-wrap">
            <table className="pfc-table" data-testid="pfcTable">
              <caption className="small muted">{autoChem(`${gas.id} ${live.ppm.toLocaleString('en-US')} ppm · ${oxName} λ ${live.lambda} · 목표 ${live.targetC.toLocaleString('en-US')} °C · 단위 LPM(0 °C)`)}</caption>
              <thead>
                <tr>
                  <th scope="col">N₂</th>
                  <th scope="col">{autoChem(gas.id)}</th>
                  <th scope="col">CH₄<br />필요</th>
                  <th scope="col">{oxName}</th>
                  <th scope="col">화력<br />kW</th>
                  <th scope="col">HF<br />g/h</th>
                  <th scope="col">배기<br />wet</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.n2}><th scope="row">{row.n2}</th><RowCells row={row} /></tr>
                ))}
              </tbody>
            </table>
          </div>

          <fieldset className="conv-box">
            <legend>내 유량 한 줄</legend>
            <NumField id="pfc-n2" label="공정 N2" unit="LPM" value={draft.customN2} onChange={setNum('customN2')} />
            {custom?.r.ok ? (
              <dl className="calc-out" data-testid="custom">
                <div><dt>{autoChem(`${gas.id} 유량`)}</dt><dd>{fmtAuto(custom.r.pfcLpm)} <small>LPM</small><br /><small>{fmtAuto(custom.r.pfcSccm)} sccm · {fmtAuto(custom.r.pfcGPerH)} g/h</small></dd></div>
                <div><dt>{autoChem('CH4 필요')}</dt><dd data-testid="customCh4">{fmtAuto(custom.r.ch4Lpm)} <small>LPM</small></dd></div>
                <div><dt>{oxName}</dt><dd>{fmtAuto(custom.r.oxLpm)} <small>LPM</small></dd></div>
                <div><dt>화력(LHV)</dt><dd>{fmtAuto(custom.r.kW)} <small>kW</small></dd></div>
                <div><dt>HF 생성</dt><dd>{fmtAuto(custom.r.hfGPerH)} <small>g/h</small><br /><small>{fmtAuto(custom.r.hfKgDay)} kg/day</small></dd></div>
                <div><dt>배기 wet</dt><dd>{fmtAuto(custom.r.exhaustLpm)} <small>LPM</small><br /><small>{autoChem(`O2 dry ${custom.r.o2DryPct.toFixed(1)} %`)}</small></dd></div>
              </dl>
            ) : (
              <p className="warn small" role="status">{custom?.r.error ?? 'N2 유량을 0 보다 크게 넣어 주세요.'}</p>
            )}
            {custom?.r.hLimited && <p className="warn small">{custom.r.notes[0]}</p>}
          </fieldset>

          <FuelChart p={live} xMax={Math.max(500, customOk && custom?.r.ok ? live.customN2 : 0)} />

          {first && (
            <p className="calc-note small muted" data-testid="bound">
              {autoChem(`단열 모델에서는 필요 CH4 가 N2 에 정비례해요(N2 100 LPM 당 약 ${fmtAuto(first.ch4Lpm / rows[0].n2 * 100)} LPM). `)}
              {autoChem(`${gas.id} 를 N2 로 본 현열 근사의 오차는 연료 열의 ${first.sensibleBoundPct.toFixed(1)} % 이하(상한, 고전 열용량 극한으로 어림). 건배기 O2 는 ${first.o2DryPct.toFixed(1)} %(H2O 만 뺀 값).`)}
            </p>
          )}
        </>
      )}

      <section className="pfc-notes" aria-label="가정과 한계">
        <h2 className="calc-label">가정과 한계 — 꼭 읽어 주세요</h2>
        <ul className="calc-notes small">
          {PFC_NOTES.map((n, i) => <li key={i}>{autoChem(n)}</li>)}
        </ul>
      </section>

      <a className="btn btn-wide" href="#/lesson/L28">{autoChem('L28 PFC(CF4·NF3) 분해 레슨 보기')}</a>
      <a className="btn btn-wide pfc-link2" href="#/calc">연소 계산기로 한 점 자세히</a>
    </main>
  );
}
