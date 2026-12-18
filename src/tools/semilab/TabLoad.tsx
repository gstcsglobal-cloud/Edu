// 탭 — 파우더·산 생성량(SE03·SE04·SE05·SE11)과 세정 주기 HF 부하 곡선(SE06).
import { useState } from 'react';
import { autoChem } from '../../components/Formula';
import { SOURCES, cleanLoad, cleanRate, f, g, powder, sourceOf, type Basis, type PowderRow } from './calc';
import { Axes, C, Legend, scales, type Frame } from './plot';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, SeeAlso, Steps, useDraft } from './ui';

type Row = { id: string; flow: string; unit: 'slm' | 'sccm'; minutes: string; react: string };
const num = (s: string) => { const t = s.trim().replace(/,/g, ''); return t === '' ? NaN : Number(t); };
const BASIS: readonly { v: Basis; label: string }[] = [{ v: 'c0', label: '0 °C (22.414)' }, { v: 'c20', label: '20 °C (24.055)' }];

export function TabPowder({ initial }: { initial?: string }) {
  const [rows, setRows] = useState<Row[]>(() => [{ id: initial && sourceOf(initial) ? initial : 'SiH4', flow: '1', unit: 'slm', minutes: '1440', react: '100' }]);
  const [basis, setBasis] = useState<Basis>('c0');
  const r = powder(rows.map((x): PowderRow => ({ id: x.id, flow: num(x.flow), unit: x.unit, minutes: num(x.minutes), reactPct: num(x.react) })), basis);
  const set = (i: number, k: keyof Row) => (v: string) => setRows((p) => p.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const load = (rs: Row[], b: Basis = 'c0') => { setRows(rs); setBasis(b); };
  return (
    <Sec id="sl-pw" title="파우더·산 생성량 — 가스 유량 → 가루 kg · 산 g · NaOH">
      <Presets items={[
        { label: 'SiH4 1 SLM × 하루', sub: 'SE03 → SiO2 약 3.86 kg', on: () => load([{ id: 'SiH4', flow: '1', unit: 'slm', minutes: '1440', react: '100' }]) },
        { label: '같은 값, 20 °C 기준', sub: 'SE03 풀이 ① → 약 3.60 kg', on: () => load([{ id: 'SiH4', flow: '1', unit: 'slm', minutes: '1440', react: '100' }], 'c20') },
        { label: 'WF6 0.1 SLM × 1 h', sub: 'SE03 풀이 ② → HF 32.1 g', on: () => load([{ id: 'WF6', flow: '0.1', unit: 'slm', minutes: '60', react: '100' }]) },
        { label: 'SiF4 0.05 SLM × 1 h', sub: 'SE04 → HF 10.7 · SiO2 8.04 g', on: () => load([{ id: 'SiF4', flow: '0.05', unit: 'slm', minutes: '60', react: '100' }]) },
        { label: 'NF3 1.0 + CF4 0.2(DRE 95 %)', sub: 'SE11 → HF 201.4 · NaOH 402.6 g', on: () => load([{ id: 'NF3', flow: '1', unit: 'slm', minutes: '60', react: '100' }, { id: 'CF4', flow: '0.2', unit: 'slm', minutes: '60', react: '95' }]) },
        { label: 'AsH3 5 sccm × 하루', sub: 'SE05 — 비소 가루', on: () => load([{ id: 'AsH3', flow: '5', unit: 'sccm', minutes: '1440', react: '100' }]) },
      ]} />
      <Seg label="SLM 의 표준 상태" value={basis} options={BASIS} onChange={setBasis} />
      {rows.map((x, i) => {
        const s = sourceOf(x.id)!;
        return (
          <fieldset key={i} className="conv-box sl-row">
            <legend>가스 {i + 1}</legend>
            <label className="conv-field" htmlFor={`sl-pw-g${i}`}>
              <span className="calc-label">가스</span>
              <select id={`sl-pw-g${i}`} className="sim-input conv-input" value={x.id} onChange={(e) => set(i, 'id')(e.target.value)}>
                {SOURCES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </label>
            <p className="small sl-eq">{autoChem(s.eq)}</p>
            <div className="sl-row3">
              <NumField id={`sl-pw-q${i}`} label="유량" unit={x.unit === 'slm' ? 'SLM' : 'sccm'} value={x.flow} onChange={set(i, 'flow')} />
              <NumField id={`sl-pw-t${i}`} label="흐른 시간" unit="min" value={x.minutes} onChange={set(i, 'minutes')} />
              <NumField id={`sl-pw-r${i}`} label="반응(분해) 비율" unit="%" value={x.react} onChange={set(i, 'react')} />
            </div>
            <div className="sl-rowbtns">
              <Seg label={`가스 ${i + 1} 유량 단위`} value={x.unit} options={[{ v: 'slm', label: 'SLM' }, { v: 'sccm', label: 'sccm' }]} onChange={(v) => set(i, 'unit')(v)} />
              {rows.length > 1 && <button type="button" className="btn sl-del" onClick={() => setRows((p) => p.filter((_, j) => j !== i))}>가스 {i + 1} 빼기</button>}
            </div>
            {s.note && <p className="muted small">{autoChem(s.note)}</p>}
          </fieldset>
        );
      })}
      {rows.length < 4 && <button type="button" className="btn btn-wide" onClick={() => setRows((p) => [...p, { id: 'NF3', flow: '1', unit: 'slm', minutes: '60', react: '100' }])}>가스 한 줄 더하기</button>}
      <p className="muted small">시간 칸: 1시간 = 60, 하루 = 1,440 분. 분해 가스(PFC)는 반응 비율에 DRE 를 넣어요.</p>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label={r.solidG > 0 ? '생기는 고체(가루)' : '생기는 산'} value={r.solidG > 0 ? (r.solidG >= 1000 ? g(r.solidG / 1000, 3) : g(r.solidG, 3)) : g(r.hfG + r.hclG, 4)}
            unit={r.solidG > 0 ? (r.solidG >= 1000 ? 'kg' : 'g') : 'g'} testId="sl-pw-hero"
            sub={r.rows.filter((x) => x.solidName).map((x) => `${x.solidName} ${g(x.solidG, 4)} g`).join(' · ') || 'HF·HCl 합'} />
          <Out items={[
            { k: 'HF', v: g(r.hfG, 4), u: `g (${g(r.hfMol, 4)} mol)`, id: 'sl-pw-hf' },
            { k: 'HCl', v: g(r.hclG, 4), u: `g (${g(r.hclMol, 4)} mol)` },
            { k: '중화 NaOH(이론)', v: g(r.naohG, 4), u: 'g', id: 'sl-pw-naoh' },
          ]} />
          <Steps steps={r.steps} formula="가스 mol = 유량 × 시간 ÷ 몰부피 → × 계수 × 몰질량" />
        </>
      )}
      <SeeAlso items={[
        { href: '#/tool/dilution', label: '희석·혼합 계산기', sub: '중화 약액 kg·L/h · H2 희석 N2(SE05)' },
        { href: '#/tool/semilab/clean', label: '세정 주기 부하 곡선', sub: 'NF3 세정 봉우리(SE06)' },
      ]} />
    </Sec>
  );
}

function CleanFig({ cleanMin, periodMin, peak, avg }: { cleanMin: number; periodMin: number; peak: number; avg: number }) {
  const span = periodMin * 3;
  const fr: Frame = { W: 340, H: 200, ML: 40, MR: 10, MT: 26, MB: 30, x0: 0, x1: span, y0: 0, y1: peak * 1.15 };
  const { sx, sy, path } = scales(fr);
  const pts: [number, number][] = [];
  const N = 600;
  for (let i = 0; i <= N; i++) { const t = (span * i) / N; pts.push([t, cleanRate(t, { cleanMin, periodMin, peak })]); }
  return (
    <figure className="sl-fig">
      <svg viewBox={`0 0 ${fr.W} ${fr.H}`} role="img" aria-label={`HF 발생 속도 곡선: 세정 ${f(cleanMin, 1)}분 동안 ${f(peak, 2)} g/min, 평균 ${f(avg, 3)} g/min`}>
        <Axes fr={fr} xLabel="시간 (min)" yLabel="HF g/min">
          <path d={path(pts)} fill="none" stroke={C.orange} strokeWidth="2" />
          <line x1={sx(0)} x2={sx(span)} y1={sy(avg)} y2={sy(avg)} stroke={C.blue} strokeWidth="2" strokeDasharray="6 4" />
        </Axes>
        <Legend x={fr.W - 108} y={fr.MT + 2} items={[{ label: '봉우리(세정 중)', color: C.orange }, { label: '1주기 평균', color: C.blue, dash: '6 4' }]} />
      </svg>
      <figcaption>주기 세 번. 세정 시간에만 HF 가 쏟아지고 나머지는 거의 0 — 세정수 pH 가 톱니처럼 떨어지는 이유(SE06).</figcaption>
    </figure>
  );
}

export function TabClean() {
  const o = useDraft({ nf3: 2, cleanMin: 5, periodMin: 60, toHf: 100 });
  const [basis, setBasis] = useState<Basis>('c0');
  const r = cleanLoad({ nf3: o.n.nf3, cleanMin: o.n.cleanMin, periodMin: o.n.periodMin, toHfPct: o.n.toHf, basis });
  return (
    <Sec id="sl-cl" title="세정 주기 → HF 부하 곡선 — 평균이 아니라 봉우리">
      <Presets items={[
        { label: 'NF3 2 SLM · 5분 · 60분마다', sub: 'SE06 → HF 26.8 g · 12배', on: () => o.load({ nf3: 2, cleanMin: 5, periodMin: 60, toHf: 100 }) },
        { label: '세정을 30분마다', sub: '레시피 변경 — 봉우리는 같고 평균 2배', on: () => o.load({ nf3: 2, cleanMin: 5, periodMin: 30, toHf: 100 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>챔버 세정</legend>
        <div className="sl-row3">
          <NumField id="sl-cl-q" label="NF3 유량" unit="SLM" value={o.d.nf3} onChange={o.set('nf3')} />
          <NumField id="sl-cl-t" label="세정 한 번 시간" unit="min" value={o.d.cleanMin} onChange={o.set('cleanMin')} />
          <NumField id="sl-cl-p" label="세정 주기(시작 간격)" unit="min" value={o.d.periodMin} onChange={o.set('periodMin')} />
          <NumField id="sl-cl-h" label="F 가 HF 로 가는 비율" unit="%" value={o.d.toHf} onChange={o.set('toHf')} />
        </div>
        <Seg label="SLM 의 표준 상태" value={basis} options={BASIS} onChange={setBasis} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="봉우리 ÷ 평균" value={g(r.ratio, 3)} unit="배" testId="sl-cl-ratio" sub={`세정 중 ${g(r.peak, 3)} g/min · 평균 ${g(r.avg, 3)} g/min`} />
          <CleanFig cleanMin={o.n.cleanMin} periodMin={o.n.periodMin} peak={r.peak} avg={r.avg} />
          <Out items={[
            { k: '세정 한 번 HF', v: g(r.hfG, 3), u: 'g', id: 'sl-cl-hf' },
            { k: '세정 한 번 NaOH(이론)', v: g(r.naohG, 3), u: 'g' },
            { k: `하루(${g(r.perDay, 3)}번) HF`, v: g(r.hfDay, 4), u: 'g' },
            { k: 'H 장부 최소 CH4', v: g(r.ch4Min, 3), u: 'SLM' },
          ]} />
          <Steps steps={r.steps} formula="HF(mol) = NF3(mol) × 3 · 봉우리 = HF ÷ 세정 시간 · 평균 = HF ÷ 주기" />
          <p className="muted small">세정 시간대에 버너·연료·화염이 정상인지가 가장 중요해요 — F2 를 물로만 받으면 덜 잡히거나 OF2 우려(SE06). 약품 투입·설정 변경은 장비 매뉴얼과 사이트 절차로.</p>
        </>
      )}
    </Sec>
  );
}
