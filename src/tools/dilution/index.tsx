// 희석·혼합 계산기 — 화면만. 계산·풀이 문장은 dilution.ts 한 곳.
import { useState, type ReactNode } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import {
  ACIDS, BASES, FLOW_IDS, FLOW_UNITS, HFG, MOLAR, NAOH_DENSITY,
  cycles, dilute, evapFromHeat, fmt, gasMix, gasNeed, loadBlowdown, mixStreams, neutralDose, spanBlend, wtMol,
  type Acid, type Base, type ConcUnit, type FlowUnit, type Out, type Solute,
} from './dilution';
import './dilution.css';

export const meta: ToolMeta = { title: '희석·혼합 계산기', back: '#/s/math', kicker: '기초 수학·물리' };

const parse = (s: string) => {
  const t = s.trim().replace(/,/g, '').replace(/[−–]/g, '-');
  return t === '' ? NaN : Number(t);
};
const opt = (s: string) => (s.trim() === '' ? undefined : parse(s));

// ── 작은 부품 ───────────────────────────────────────────────
function Seg<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { v: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg conv-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v}
          className={`seg-btn${value === o.v ? ' on' : ''}`} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

function Num({ id, label, value, onChange, unit, children, hint }: {
  id: string; label: string; value: string; onChange: (s: string) => void; unit?: string; children?: ReactNode; hint?: string;
}) {
  return (
    <div className="conv-field">
      <label className="calc-label" htmlFor={id}>{label}</label>
      <span className={`dl-in${children ? ' with-sel' : ''}`}>
        <input id={id} className="sim-input conv-input" inputMode="decimal" type="text" value={value} placeholder={hint}
          onChange={(e) => onChange(e.target.value)} />
        {children ?? (unit ? <span className="conv-unit">{unit}</span> : null)}
      </span>
    </div>
  );
}

function Sel<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { v: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <select className="conv-select dl-sel" aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
    </select>
  );
}

const FLOW_OPTS = FLOW_IDS.map((v) => ({ v, label: FLOW_UNITS[v].label }));
const CONC_OPTS: { v: ConcUnit; label: string }[] = [{ v: 'ppm', label: 'ppm' }, { v: 'pct', label: 'vol%' }];

function Examples({ items }: { items: { label: string; src: string; on: () => void }[] }) {
  return (
    <div className="conv-sub">
      <span className="sim-q">레슨 예로 채우기</span>
      <div className="dl-ex">
        {items.map((x) => (
          <button key={x.label} type="button" className="chip-btn" onClick={x.on}>
            <span>{x.label}</span><small>{x.src}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

function Steps({ r }: { r: Out }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <div className="calc-steps">
        <button type="button" className="btn btn-wide" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? '계산 과정 접기' : '계산 과정 보기'}
        </button>
        {open && <ol className="step-lines dl-steps">{r.steps.map((l, i) => <li key={i}>{l}</li>)}</ol>}
      </div>
      {r.notes.map((n, i) => (n.startsWith('⚠')
        ? <p key={i} className="warn small" role="status">{n}</p>
        : <p key={i} className="calc-note small muted">{n}</p>))}
    </>
  );
}

function Result({ r, children }: { r: Out; children: ReactNode }) {
  if (!r.ok) return <div className="warn small" role="alert">{r.errors.join(' ')}</div>;
  return <>{children}<Steps r={r} /></>;
}

function Premise({ children }: { children: ReactNode }) {
  return <p className="calc-note small"><b>이 값의 전제.</b> {children}</p>;
}

function Lessons({ ids, extra }: { ids: string[]; extra?: ReactNode }) {
  return (
    <section className="tools" aria-label="관련 레슨">
      <p className="tools-head">관련 레슨</p>
      <div className="tool-grid">
        {extra}
        {ids.map((id) => {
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
  );
}

/** 문자열 칸 묶음 */
function useDraft<K extends string>(init: Record<K, string>) {
  const [d, setD] = useState(init);
  const set = (k: K) => (s: string) => setD((p) => ({ ...p, [k]: s }));
  const fill = (v: Partial<Record<K, string>>) => setD((p) => ({ ...p, ...v }));
  return [d, set, fill] as const;
}

// ── 본체 ───────────────────────────────────────────────────
type Tab = 'gas' | 'mix' | 'sol' | 'coc';
const TABS: { v: Tab; label: string }[] = [
  { v: 'gas', label: '가스 희석' }, { v: 'mix', label: '혼합' }, { v: 'sol', label: '수용액' }, { v: 'coc', label: '농축 배수' },
];

export default function DilutionTool() {
  const [tab, setTab] = useState<Tab>('gas');
  return (
    <div className="dl" data-noswipe>
      <p className="muted small" style={{ margin: 0 }}>섞어도 «녹은 것·대상 가스의 양»은 그대로라는 장부 하나로 풀어요. 레슨 예를 눌러 채워 보고 숫자를 바꿔 보세요.</p>
      <div className="dl-tabs" role="tablist" aria-label="계산 종류">
        {TABS.map((t) => (
          <button key={t.v} type="button" role="tab" aria-selected={tab === t.v}
            className={`dl-tab${tab === t.v ? ' on' : ''}`} onClick={() => setTab(t.v)}>{t.label}</button>
        ))}
      </div>
      {tab === 'gas' && <GasPanel />}
      {tab === 'mix' && <MixPanel />}
      {tab === 'sol' && <SolPanel />}
      {tab === 'coc' && <CocPanel />}
    </div>
  );
}

// ── ① 가스 희석 ─────────────────────────────────────────────
type GasMode = 'mix' | 'need' | 'span';
function GasPanel() {
  const [mode, setMode] = useState<GasMode>('mix');
  return (
    <>
      <Seg label="무엇을 구할까요" value={mode} onChange={setMode}
        options={[{ v: 'mix', label: '섞으면 몇 ppm' }, { v: 'need', label: '묽힐 유량' }, { v: 'span', label: '스팬 가스' }]} />
      {mode === 'mix' && <GasMixPanel />}
      {mode === 'need' && <GasNeedPanel />}
      {mode === 'span' && <SpanPanel />}
      <Premise>
        이상기체라 부피 몫 = 분자 수 몫이에요(ppm·vol% 는 부피 기준). 두 흐름이 같은 기준(같은 표준 상태, 또는 같은 온도·압력의 실제 부피)이고, 고르게 섞이며, 반응하지 않는다고 봐요.
      </Premise>
      <Lessons ids={['MA03', 'L29', 'L30', 'SE01', 'SE05', 'IN10']} extra={
        <a className="tool-tile" href="#/convert"><span className="tool-ico" aria-hidden="true">⇄</span><span className="tool-name">ppm ↔ mg/Nm³ · wet/dry · O₂ 보정은 변환기에서</span></a>
      } />
    </>
  );
}

function GasMixPanel() {
  const [d, set, fill] = useDraft({ qs: '1', cs: '100', qd: '100', cd: '0', lel: '' });
  const [us, setUs] = useState<FlowUnit>('SLM');
  const [ud, setUd] = useState<FlowUnit>('SLM');
  const [csU, setCsU] = useState<ConcUnit>('pct');
  const [cdU, setCdU] = useState<ConcUnit>('ppm');
  const lel = opt(d.lel);
  const r = gasMix({ qs: parse(d.qs), us, cs: parse(d.cs), csU, qd: parse(d.qd), ud, cd: parse(d.cd), cdU, lel });
  const ex = (v: typeof d, a: FlowUnit, b: FlowUnit, c: ConcUnit) => () => { fill(v); setUs(a); setUd(b); setCsU(c); setCdU('ppm'); };
  return (
    <>
      <fieldset className="conv-box">
        <legend>희석할 가스 (Q₁, C₁)</legend>
        <Num id="g-qs" label="유량" value={d.qs} onChange={set('qs')}><Sel label="희석할 가스 유량 단위" value={us} options={FLOW_OPTS} onChange={setUs} /></Num>
        <Num id="g-cs" label="농도 (순수 가스면 100 vol%)" value={d.cs} onChange={set('cs')}><Sel label="희석할 가스 농도 단위" value={csU} options={CONC_OPTS} onChange={setCsU} /></Num>
      </fieldset>
      <fieldset className="conv-box">
        <legend>희석 가스 (Q₂, C₂ — 보통 N₂·공기)</legend>
        <Num id="g-qd" label="유량" value={d.qd} onChange={set('qd')}><Sel label="희석 가스 유량 단위" value={ud} options={FLOW_OPTS} onChange={setUd} /></Num>
        <Num id="g-cd" label="그 속 같은 가스 농도 (보통 0)" value={d.cd} onChange={set('cd')}><Sel label="희석 가스 농도 단위" value={cdU} options={CONC_OPTS} onChange={setCdU} /></Num>
        <Num id="g-lel" label="가연성이면 폭발 하한 LEL (선택)" unit="vol%" value={d.lel} onChange={set('lel')} hint="예: H₂ 4.0" />
      </fieldset>
      <Examples items={[
        { label: 'NF₃ 1 SLM + N₂ 100', src: 'MA03', on: ex({ qs: '1', cs: '100', qd: '100', cd: '0', lel: '' }, 'SLM', 'SLM', 'pct') },
        { label: 'CF₄ 0.2 + 퍼지 60', src: 'SE01', on: ex({ qs: '0.2', cs: '100', qd: '60', cd: '0', lel: '' }, 'SLM', 'SLM', 'pct') },
        { label: 'AsH₃ 5 sccm + 50 SLM', src: 'SE05', on: ex({ qs: '5', cs: '100', qd: '50', cd: '0', lel: '' }, 'sccm', 'SLM', 'pct') },
        { label: 'CO 50 ppm 100 + N₂ 200', src: 'L30', on: ex({ qs: '100', cs: '50', qd: '200', cd: '0', lel: '' }, 'Lpm', 'Lpm', 'ppm') },
      ]} />
      <Result r={r}>
        <div className="calc-hero conv-hero" aria-live="polite">
          <span className="hero-label">섞인 농도</span>
          <span className="hero-num" data-testid="dl-gas-ppm">{fmt(r.frac * 1e6)} ppm</span>
          <span className="hero-sub">= {fmt(r.frac * 100)} vol%</span>
        </div>
        <dl className="calc-out">
          <div><dt>희석 배수</dt><dd>{Number.isFinite(r.ratio) ? `${fmt(r.ratio)}배` : '—'}</dd></div>
          <div><dt>섞인 전체 유량</dt><dd>{fmt(r.totalLpm)} <small>{FLOW_UNITS[us].base === 'std' ? 'SLM' : 'L/min'}</small></dd></div>
          {r.pctLEL !== undefined && <div><dt>폭발 하한 대비</dt><dd>{fmt(r.pctLEL)} <small>%LEL</small></dd></div>}
        </dl>
      </Result>
    </>
  );
}

function GasNeedPanel() {
  const [d, set, fill] = useDraft({ qs: '10', cs: '100', target: '25', lel: '4.0', cd: '0' });
  const [us, setUs] = useState<FlowUnit>('SLM');
  const [outU, setOutU] = useState<FlowUnit>('SLM');
  const [csU, setCsU] = useState<ConcUnit>('pct');
  const [tU, setTU] = useState<ConcUnit | 'lel'>('lel');
  const r = gasNeed({ qs: parse(d.qs), us, cs: parse(d.cs), csU, target: parse(d.target), targetU: tU, lel: parse(d.lel), cd: parse(d.cd), cdU: 'ppm', outU });
  return (
    <>
      <fieldset className="conv-box">
        <legend>희석할 가스</legend>
        <Num id="n-qs" label="유량" value={d.qs} onChange={set('qs')}><Sel label="희석할 가스 유량 단위" value={us} options={FLOW_OPTS} onChange={setUs} /></Num>
        <Num id="n-cs" label="농도" value={d.cs} onChange={set('cs')}><Sel label="희석할 가스 농도 단위" value={csU} options={CONC_OPTS} onChange={setCsU} /></Num>
      </fieldset>
      <fieldset className="conv-box">
        <legend>목표</legend>
        <Num id="n-t" label="목표 농도 (이하)" value={d.target} onChange={set('target')}>
          <Sel label="목표 농도 단위" value={tU} options={[...CONC_OPTS, { v: 'lel' as const, label: '%LEL' }]} onChange={setTU} />
        </Num>
        {tU === 'lel' && <Num id="n-lel" label="폭발 하한 LEL" unit="vol%" value={d.lel} onChange={set('lel')} />}
        <Num id="n-cd" label="희석 가스 속 같은 가스 농도 (보통 0)" unit="ppm" value={d.cd} onChange={set('cd')} />
        <div className="conv-field">
          <span className="calc-label">답을 받을 단위</span>
          <Sel label="희석 유량 답 단위" value={outU} options={FLOW_OPTS} onChange={setOutU} />
        </div>
      </fieldset>
      <Examples items={[
        { label: 'H₂ 10 SLM → 25 %LEL', src: 'SE05', on: () => { fill({ qs: '10', cs: '100', target: '25', lel: '4.0', cd: '0' }); setUs('SLM'); setCsU('pct'); setTU('lel'); setOutU('SLM'); } },
        { label: 'CO 50 ppm 100 L → 16.67', src: 'L30', on: () => { fill({ qs: '100', cs: '50', target: '16.67', cd: '0' }); setUs('Lpm'); setCsU('ppm'); setTU('ppm'); setOutU('Lpm'); } },
      ]} />
      <Result r={r}>
        <div className="calc-hero conv-hero" aria-live="polite">
          <span className="hero-label">필요한 희석 가스 (최소)</span>
          <span className="hero-num" data-testid="dl-need">{fmt(r.qd)} {FLOW_UNITS[outU].label}</span>
          <span className="hero-sub">목표 {fmt(r.targetFrac * 100)} vol% = {fmt(r.targetFrac * 1e6)} ppm</span>
        </div>
        <dl className="calc-out">
          <div><dt>희석 배수</dt><dd>{fmt(r.ratio)}배</dd></div>
          <div><dt>섞인 전체 유량</dt><dd>{fmt(r.total)} <small>{FLOW_UNITS[us].base === 'std' ? 'SLM' : 'L/min'}</small></dd></div>
        </dl>
      </Result>
    </>
  );
}

function SpanPanel() {
  const [d, set, fill] = useDraft({ cs: '1000', target: '50', qt: '2.0' });
  const [csU, setCsU] = useState<ConcUnit>('ppm');
  const [tU, setTU] = useState<ConcUnit>('ppm');
  const [u, setU] = useState<FlowUnit>('Lpm');
  const r = spanBlend({ cs: parse(d.cs), csU, target: parse(d.target), targetU: tU, qt: parse(d.qt), u });
  return (
    <>
      <fieldset className="conv-box">
        <legend>용기 표준 가스 + 순수 N₂ 를 MFC 두 대로</legend>
        <Num id="s-cs" label="용기(표준 가스) 농도" value={d.cs} onChange={set('cs')}><Sel label="용기 농도 단위" value={csU} options={CONC_OPTS} onChange={setCsU} /></Num>
        <Num id="s-t" label="만들 농도" value={d.target} onChange={set('target')}><Sel label="만들 농도 단위" value={tU} options={CONC_OPTS} onChange={setTU} /></Num>
        <Num id="s-q" label="만들 전체 유량 (분석계가 빨아들일 만큼 + 여유)" value={d.qt} onChange={set('qt')}><Sel label="전체 유량 단위" value={u} options={FLOW_OPTS} onChange={setU} /></Num>
      </fieldset>
      <Examples items={[
        { label: '1,000 → 50 ppm, 2.0 L/min', src: 'MA03', on: () => { fill({ cs: '1000', target: '50', qt: '2.0' }); setCsU('ppm'); setTU('ppm'); setU('Lpm'); } },
      ]} />
      <Result r={r}>
        <div className="calc-hero conv-hero" aria-live="polite">
          <span className="hero-label">희석 배수 {fmt(r.ratio)}배</span>
          <dl className="calc-out">
            <div><dt>표준 가스 MFC</dt><dd data-testid="dl-span-qs">{fmt(r.qs)} <small>{FLOW_UNITS[u].label}</small></dd></div>
            <div><dt>희석 N₂ MFC</dt><dd data-testid="dl-span-qd">{fmt(r.qd)} <small>{FLOW_UNITS[u].label}</small></dd></div>
          </dl>
        </div>
      </Result>
    </>
  );
}

// ── ② 혼합 ─────────────────────────────────────────────────
const AMT_UNITS = ['kg', 'kg/h', 'L', 'L/h', 'L/min', 'm³/h'] as const;
function MixPanel() {
  const [d, set, fill] = useDraft({ m1: '200', c1: '', t1: '30', cp1: '4.18', m2: '50', c2: '', t2: '10', cp2: '4.18' });
  const [amtU, setAmtU] = useState<(typeof AMT_UNITS)[number]>('kg');
  const [cU, setCU] = useState('mg/L');
  const r = mixStreams(
    { m: parse(d.m1), c: opt(d.c1), t: opt(d.t1), cp: opt(d.cp1) },
    { m: parse(d.m2), c: opt(d.c2), t: opt(d.t2), cp: opt(d.cp2) },
  );
  const stream = (n: 1 | 2) => (
    <fieldset className="conv-box">
      <legend>{n}번 흐름</legend>
      <Num id={`m-m${n}`} label="양 (질량 또는 유량)" unit={amtU} value={d[`m${n}`]} onChange={set(`m${n}`)} />
      <div className="conv-row2">
        <Num id={`m-c${n}`} label="농도 (선택)" unit={cU} value={d[`c${n}`]} onChange={set(`c${n}`)} />
        <Num id={`m-t${n}`} label="온도 (선택)" unit="°C" value={d[`t${n}`]} onChange={set(`t${n}`)} />
      </div>
      <Num id={`m-cp${n}`} label="비열 (물 4.18 — 온도 계산에만)" unit="kJ/(kg·K)" value={d[`cp${n}`]} onChange={set(`cp${n}`)} />
    </fieldset>
  );
  return (
    <>
      <fieldset className="conv-box">
        <legend>단위 (두 흐름 같게)</legend>
        <div className="conv-row2">
          <div className="conv-field"><span className="calc-label">양</span>
            <Sel label="양 단위" value={amtU} options={AMT_UNITS.map((v) => ({ v, label: v }))} onChange={setAmtU} /></div>
          <div className="conv-field"><span className="calc-label">농도</span>
            <Sel label="농도 단위" value={cU} options={['mg/L', 'ppm', 'wt%', 'g/L'].map((v) => ({ v, label: v }))} onChange={setCU} /></div>
        </div>
      </fieldset>
      {stream(1)}
      {stream(2)}
      <Examples items={[
        { label: '30 °C 200 kg + 10 °C 50 kg', src: 'MA20 (가)', on: () => { fill({ m1: '200', c1: '', t1: '30', cp1: '4.18', m2: '50', c2: '', t2: '10', cp2: '4.18' }); setAmtU('kg'); } },
        { label: '쇠 5 kg 200 °C + 물 20 kg', src: 'MA20 (나)', on: () => { fill({ m1: '5', c1: '', t1: '200', cp1: '0.45', m2: '20', c2: '', t2: '20', cp2: '4.18' }); setAmtU('kg'); } },
        { label: '1,000 ppm 1 + 0 ppm 9', src: 'MA03', on: () => { fill({ m1: '1', c1: '1000', t1: '', cp1: '4.18', m2: '9', c2: '0', t2: '', cp2: '4.18' }); setAmtU('L/min'); setCU('ppm'); } },
      ]} />
      <Result r={r}>
        <div className="calc-hero conv-hero" aria-live="polite">
          <span className="hero-label">섞은 뒤 ({fmt(r.total)} {amtU})</span>
          {r.temp !== undefined && <span className="hero-num" data-testid="dl-mix-t">{fmt(r.temp, 3)} °C</span>}
          {r.conc !== undefined && <span className={r.temp !== undefined ? 'hero-sub' : 'hero-num'} data-testid="dl-mix-c">농도 {fmt(r.conc)} {cU}</span>}
        </div>
      </Result>
      <Premise>
        반응·증발·열 손실이 없고 다 섞였다고 봐요. 농도는 «양으로 가중»하니 액체는 질량(kg) 기준이 정확하고, 묽은 수용액이면 부피(L)로 해도 거의 같아요. 기체 농도·유량 희석은 «가스 희석» 탭이 더 알맞아요.
      </Premise>
      <Lessons ids={['MA03', 'MA20', 'TH01']} />
    </>
  );
}

// ── ③ 수용액 ───────────────────────────────────────────────
type SolMode = 'conv' | 'dilute' | 'dose';
function SolPanel() {
  const [mode, setMode] = useState<SolMode>('dose');
  return (
    <>
      <Seg label="무엇을 구할까요" value={mode} onChange={setMode}
        options={[{ v: 'dose', label: '중화 투입량' }, { v: 'dilute', label: '묽히기' }, { v: 'conv', label: 'wt% ↔ mol/L' }]} />
      {mode === 'conv' && <ConvPanel />}
      {mode === 'dilute' && <DilutePanel />}
      {mode === 'dose' && <DosePanel />}
      <Lessons ids={['SE13', 'L17', 'MA03']} />
    </>
  );
}

function ConvPanel() {
  const [d, set, fill] = useDraft({ v: '50', rho: '1.525' });
  const [dir, setDir] = useState<'wt2mol' | 'mol2wt'>('wt2mol');
  const [sol, setSol] = useState<Solute>('NaOH');
  const M = MOLAR[sol];
  const r = wtMol(dir, parse(d.v), parse(d.rho), M, sol);
  return (
    <>
      <fieldset className="conv-box">
        <legend>농도 환산</legend>
        <Seg label="방향" value={dir} onChange={setDir} options={[{ v: 'wt2mol', label: 'wt% → mol/L' }, { v: 'mol2wt', label: 'mol/L → wt%' }]} />
        <div className="conv-field"><span className="calc-label">녹은 것</span>
          <Sel label="녹은 것" value={sol} onChange={setSol}
            options={[{ v: 'NaOH', label: `NaOH (${MOLAR.NaOH} g/mol)` }, { v: 'KOH', label: `KOH (${MOLAR.KOH} g/mol)` }]} /></div>
        <Num id="c-v" label="농도" unit={dir === 'wt2mol' ? 'wt%' : 'mol/L'} value={d.v} onChange={set('v')} />
        <Num id="c-rho" label="용액 밀도" unit="g/mL" value={d.rho} onChange={set('rho')} />
        {sol === 'NaOH' && (
          <div className="conv-sub">
            <span className="sim-q">NaOH 수용액 밀도 참고값 (20 °C)</span>
            <div className="dl-ex">
              {NAOH_DENSITY.map((x) => (
                <button key={x.wt} type="button" className="chip-btn" onClick={() => fill(dir === 'wt2mol' ? { v: String(x.wt), rho: String(x.rho) } : { rho: String(x.rho) })}>
                  <span>{x.wt} wt%</span><small>약 {x.rho} g/mL</small>
                </button>
              ))}
            </div>
            <p className="muted small conv-hint">농도마다 밀도가 달라요. 약품 납품서·물질안전보건자료의 값이 있으면 그 값을 쓰세요. 아주 묽으면 1.0.</p>
          </div>
        )}
      </fieldset>
      <Result r={r}>
        <div className="calc-hero conv-hero" aria-live="polite">
          <span className="hero-label">{sol} 용액</span>
          <span className="hero-num" data-testid="dl-conv">{dir === 'wt2mol' ? `${fmt(r.molL)} mol/L` : `${fmt(r.wt)} wt%`}</span>
          <span className="hero-sub">1 L 속 {sol} {fmt(r.gL)} g</span>
        </div>
      </Result>
      <Premise>밀도는 그 농도·온도의 값이어야 해요(온도가 오르면 조금 작아져요). 계산은 wt% = 녹은 것 무게 ÷ 용액 무게, mol/L = 녹은 것 몰 ÷ 용액 부피예요.</Premise>
    </>
  );
}

function DilutePanel() {
  const [basis, setBasis] = useState<'wt' | 'mol'>('wt');
  const [d, set, fill] = useDraft({ c1: '50', c2: '25', a: '10' });
  const r = dilute(parse(d.c1), parse(d.c2), parse(d.a), basis);
  const cu = basis === 'wt' ? 'wt%' : 'mol/L', au = basis === 'wt' ? 'kg' : 'L';
  return (
    <>
      <fieldset className="conv-box">
        <legend>원액을 물로 묽히기 — C₁V₁ = C₂V₂</legend>
        <Seg label="농도 기준" value={basis} onChange={(v) => { setBasis(v); fill(v === 'wt' ? { c1: '50', c2: '25', a: '10' } : { c1: '1', c2: '0.1', a: '1' }); }}
          options={[{ v: 'wt', label: 'wt% (무게로)' }, { v: 'mol', label: 'mol/L (부피로)' }]} />
        <Num id="d-c1" label="원액 농도 C₁" unit={cu} value={d.c1} onChange={set('c1')} />
        <Num id="d-c2" label="만들 농도 C₂" unit={cu} value={d.c2} onChange={set('c2')} />
        <Num id="d-a" label={basis === 'wt' ? '만들 양 (무게)' : '만들 양 (최종 부피)'} unit={au} value={d.a} onChange={set('a')} />
      </fieldset>
      <Result r={r}>
        <div className="calc-hero conv-hero" aria-live="polite">
          <span className="hero-label">{fmt(parse(d.c1))} → {fmt(parse(d.c2))} {cu}, {fmt(parse(d.a))} {au}</span>
          <dl className="calc-out">
            <div><dt>원액</dt><dd data-testid="dl-stock">{fmt(r.stock)} <small>{au}</small></dd></div>
            <div><dt>물</dt><dd>{basis === 'mol' ? '약 ' : ''}{fmt(r.water)} <small>{au}</small></dd></div>
          </dl>
        </div>
      </Result>
      <Premise>녹은 것은 물을 더해도 늘거나 줄지 않아요(반응 없음). 무게 기준(wt%)은 정확하고, 부피 기준(mol/L)은 «최종 부피»로 맞춰요.</Premise>
    </>
  );
}

function DosePanel() {
  const [acid, setAcid] = useState<Acid>('HF');
  const [base, setBase] = useState<Base>('NaOH');
  const [mode, setMode] = useState<'kg' | 'molL'>('kg');
  const [period, setPeriod] = useState<'day' | 'batch'>('day');
  const [d, set, fill] = useDraft({ kg: '2.0', molL: '0.01', L: '1000', wt: '25', rho: '' });
  const r = neutralDose({ acid, base, mode, acidKg: parse(d.kg), molL: parse(d.molL), liters: parse(d.L), period, solWt: parse(d.wt), solRho: parse(d.rho) });
  const per = period === 'day' ? '/일' : '';
  return (
    <>
      <fieldset className="conv-box">
        <legend>들어오는 산</legend>
        <div className="conv-field"><span className="calc-label">산 종류</span>
          <Sel label="산 종류" value={acid} onChange={setAcid} options={(Object.keys(ACIDS) as Acid[]).map((v) => ({ v, label: `${ACIDS[v].label} · H⁺ ${ACIDS[v].h}개` }))} /></div>
        <Seg label="기간" value={period} onChange={setPeriod} options={[{ v: 'day', label: '하루 동안' }, { v: 'batch', label: '탱크 한 번' }]} />
        <Seg label="산의 양을 넣는 방법" value={mode} onChange={setMode} options={[{ v: 'kg', label: '무게 (kg)' }, { v: 'molL', label: '농도 × 부피' }]} />
        {mode === 'kg'
          ? <Num id="o-kg" label={period === 'day' ? '흡수한 산 (하루)' : '산 무게'} unit="kg" value={d.kg} onChange={set('kg')} />
          : (
            <div className="conv-row2">
              <Num id="o-m" label="산 농도" unit="mol/L" value={d.molL} onChange={set('molL')} />
              <Num id="o-l" label="물 부피" unit="L" value={d.L} onChange={set('L')} />
            </div>
          )}
      </fieldset>
      <fieldset className="conv-box">
        <legend>넣는 알칼리 약품</legend>
        <div className="conv-field"><span className="calc-label">약품</span>
          <Sel label="알칼리 약품" value={base} onChange={setBase} options={(Object.keys(BASES) as Base[]).map((v) => ({ v, label: `${BASES[v].label} · ${BASES[v].M} g/mol` }))} /></div>
        <div className="conv-row2">
          <Num id="o-wt" label="약액 농도 (순수면 100)" unit="wt%" value={d.wt} onChange={set('wt')} />
          <Num id="o-rho" label="약액 밀도 (선택)" unit="g/mL" value={d.rho} onChange={set('rho')} hint="L 로도 보려면" />
        </div>
      </fieldset>
      <Examples items={[
        { label: 'HF 2 kg/일 → 25 % NaOH', src: 'SE13 풀이 ①', on: () => { setAcid('HF'); setBase('NaOH'); setMode('kg'); setPeriod('day'); fill({ kg: '2.0', wt: '25', rho: '' }); } },
        { label: '같은 HF → 소석회', src: 'SE13', on: () => { setAcid('HF'); setBase('CaOH2'); setMode('kg'); setPeriod('day'); fill({ kg: '2.0', wt: '100', rho: '' }); } },
        { label: 'HCl 0.01 mol/L 1,000 L', src: 'L17 풀이 ①', on: () => { setAcid('HCl'); setBase('NaOH'); setMode('molL'); setPeriod('batch'); fill({ molL: '0.01', L: '1000', wt: '25', rho: '' }); } },
      ]} />
      <Result r={r}>
        <div className="calc-hero conv-hero" aria-live="polite">
          <span className="hero-label">{fmt(parse(d.wt))} wt% 약액{per}</span>
          <span className="hero-num" data-testid="dl-dose">{fmt(r.solKg)} kg{per}</span>
          {r.perHourKg !== undefined && <span className="hero-sub">시간당 {fmt(r.perHourKg)} kg/h{r.perHourL !== undefined ? ` ≈ ${fmt(r.perHourL)} L/h` : ''}</span>}
        </div>
        <dl className="calc-out">
          <div><dt>산</dt><dd>{fmt(r.acidMol)} <small>mol{per}</small></dd></div>
          <div><dt>순수 약품 (이론)</dt><dd>{fmt(r.baseKg)} <small>kg{per}</small></dd></div>
          {r.solL !== undefined && <div><dt>약액 부피</dt><dd>{fmt(r.solL)} <small>L{per}</small></dd></div>}
        </dl>
      </Result>
      <Premise>강산이든 약산(HF)이든 «당량점까지» 필요한 몰 수는 같아요(몰 대 몰). 산이 모두 세정수에 흡수되고, 다른 산·알칼리(CO₂ 등)는 없다고 본 이론량이에요.</Premise>
      <p className="warn small">⚠ NaOH·소석회는 강한 알칼리예요. 약품 보충·펌프 정비는 물질안전보건자료와 사이트 절차가 먼저이고, 보안면·내화학 장갑을 갖춰요.</p>
    </>
  );
}

// ── ④ 농축 배수 ─────────────────────────────────────────────
type CocMode = 'evap' | 'load';
function CocPanel() {
  const [mode, setMode] = useState<CocMode>('evap');
  return (
    <>
      <Seg label="무엇이 블로우다운을 정하나" value={mode} onChange={setMode}
        options={[{ v: 'evap', label: '증발·농축 배수로' }, { v: 'load', label: '산 부하로' }]} />
      {mode === 'evap' ? <CyclesPanel /> : <LoadPanel />}
      <Premise>
        정상 상태(수위·전도도가 더 변하지 않음)예요. 증발은 순수한 물만, 블로우다운·비산은 순환수 농도 그대로 들고 나간다고 봐요. 물은 1 L ≈ 1 kg 으로 어림해요.
      </Premise>
      <Lessons ids={['TH11', 'SE16', 'IN14']} />
    </>
  );
}

const COC_UNITS = ['L/h', 'kg/h', 'L/min', 'm³/h'] as const;
function CyclesPanel() {
  const [d, set, fill] = useDraft({ E: '21', D: '1', N: '4', cc: '', cm: '', mk: '', kw: '10' });
  const [nMode, setNMode] = useState<'direct' | 'conc'>('direct');
  const [u, setU] = useState<(typeof COC_UNITS)[number]>('L/h');
  const [hfg, setHfg] = useState('2406');
  const [showHeat, setShowHeat] = useState(false);
  const N = nMode === 'direct' ? parse(d.N) : parse(d.cc) / parse(d.cm);
  const r = cycles({ E: parse(d.E), D: parse(d.D), N }, u);
  const heat = evapFromHeat(parse(d.kw), parse(hfg));
  const mk = opt(d.mk);
  return (
    <>
      <fieldset className="conv-box">
        <legend>물 장부 (같은 유량 단위로)</legend>
        <div className="conv-field"><span className="calc-label">유량 단위</span>
          <Sel label="유량 단위" value={u} options={COC_UNITS.map((v) => ({ v, label: v }))} onChange={setU} /></div>
        <Num id="b-e" label="증발 E" unit={u} value={d.E} onChange={set('E')} />
        <button type="button" className="btn" aria-expanded={showHeat} onClick={() => setShowHeat((s) => !s)}>
          {showHeat ? '열로 어림 접기' : '증발량을 «없앤 열»로 어림하기'}
        </button>
        {showHeat && (
          <div className="dl-heat">
            <Num id="b-kw" label="증발로 없애는 열" unit="kW" value={d.kw} onChange={set('kw')} />
            <div className="conv-field"><span className="calc-label">물 증발 잠열</span>
              <Sel label="증발 잠열" value={hfg} onChange={setHfg}
                options={[...HFG.map((h) => ({ v: String(h.h), label: `${h.c} °C — ${h.h.toLocaleString('en-US', { minimumFractionDigits: 1 })} kJ/kg` })), { v: '2400', label: '어림 2,400 kJ/kg' }]} /></div>
            {heat.ok && <p className="small dl-heat-out">{heat.steps[0]}</p>}
            <button type="button" className="btn" disabled={!heat.ok || (u !== 'L/h' && u !== 'kg/h')}
              onClick={() => fill({ E: String(Number(heat.kgh.toPrecision(4))) })}>이 값을 증발 E 에 넣기 (L/h·kg/h 일 때)</button>
          </div>
        )}
        <Num id="b-d" label="비산 D (물방울로 나감, 모르면 0)" unit={u} value={d.D} onChange={set('D')} />
      </fieldset>
      <fieldset className="conv-box">
        <legend>농축 배수 N</legend>
        <Seg label="N 을 정하는 방법" value={nMode} onChange={setNMode} options={[{ v: 'direct', label: '목표 N 넣기' }, { v: 'conc', label: '농도 두 개로' }]} />
        {nMode === 'direct'
          ? (
            <>
              <Num id="b-n" label="농축 배수 N (순환수 ÷ 보충수)" unit="배" value={d.N} onChange={set('N')} />
              <Num id="b-mk" label="보충수 농도 (선택 — 순환수 예상)" unit="mg/L" value={d.mk} onChange={set('mk')} hint="예: 칼슘 20" />
            </>
          ) : (
            <div className="conv-row2">
              <Num id="b-cc" label="순환수 농도·전도도" value={d.cc} onChange={set('cc')} />
              <Num id="b-cm" label="보충수 (같은 단위)" value={d.cm} onChange={set('cm')} />
            </div>
          )}
      </fieldset>
      <Examples items={[
        { label: 'E 21, D 1, N 4', src: 'TH11 풀이 ②', on: () => { setNMode('direct'); fill({ E: '21', D: '1', N: '4' }); } },
        { label: 'E 30, N 3 ↔ 5', src: 'SE16 풀이 ①', on: () => { setNMode('direct'); fill({ E: '30', D: '0', N: '3' }); } },
        { label: '칼슘 20 mg/L, N 4', src: 'TH11', on: () => { setNMode('direct'); fill({ N: '4', mk: '20' }); } },
      ]} />
      <Result r={r}>
        <div className="calc-hero conv-hero" aria-live="polite">
          <span className="hero-label">N = {fmt(r.N, 3)}배일 때</span>
          <dl className="calc-out">
            <div><dt>보충수 M</dt><dd data-testid="dl-M">{fmt(r.M)} <small>{u}</small></dd></div>
            <div><dt>블로우다운 B</dt><dd data-testid="dl-B">{fmt(r.B)} <small>{u}</small></dd></div>
          </dl>
          {mk !== undefined && Number.isFinite(mk) && <span className="hero-sub">순환수 ≈ {fmt(mk)} × {fmt(r.N, 3)} = {fmt(mk * r.N)} mg/L</span>}
        </div>
      </Result>
    </>
  );
}

function LoadPanel() {
  const [d, set, fill] = useDraft({ load: '100', limit: '1.0', E: '30', D: '0' });
  const [asHF, setAsHF] = useState(true);
  const r = loadBlowdown({ loadGh: parse(d.load), asHF, limitGL: parse(d.limit), E: parse(d.E), D: parse(d.D) });
  return (
    <>
      <fieldset className="conv-box">
        <legend>녹아 쌓이는 것 (L/h 기준)</legend>
        <Seg label="흡수량을 무엇으로 넣나" value={asHF ? 'hf' : 'f'} onChange={(v) => setAsHF(v === 'hf')}
          options={[{ v: 'hf', label: 'HF 로 넣기 (F 로 환산)' }, { v: 'f', label: '녹는 것 그대로' }]} />
        <Num id="l-load" label={asHF ? '흡수한 HF' : '녹아 쌓이는 양'} unit="g/h" value={d.load} onChange={set('load')} />
        <Num id="l-lim" label="지킬 순환수 농도 (운전 기준)" unit="g/L" value={d.limit} onChange={set('limit')} />
        <div className="conv-row2">
          <Num id="l-e" label="증발 E" unit="L/h" value={d.E} onChange={set('E')} />
          <Num id="l-d" label="비산 D" unit="L/h" value={d.D} onChange={set('D')} />
        </div>
      </fieldset>
      <Examples items={[
        { label: 'HF 100 g/h, F 1.0 g/L, E 30', src: 'SE16 풀이 ②', on: () => { setAsHF(true); fill({ load: '100', limit: '1.0', E: '30', D: '0' }); } },
      ]} />
      <Result r={r}>
        <div className="calc-hero conv-hero" aria-live="polite">
          <span className="hero-label">블로우다운 (이상)</span>
          <span className="hero-num" data-testid="dl-load-B">{fmt(r.B)} L/h</span>
          <span className="hero-sub">보충수 {fmt(r.M)} L/h · 물수지 N ≈ {fmt(r.N, 3)}</span>
        </div>
      </Result>
    </>
  );
}

