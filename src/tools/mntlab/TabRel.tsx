// 탭 — 신뢰성 지표(MN02): 대수·기간·고장·수리 → MTBF·MTTR·가용도 · 직렬/병렬 · 이중화의 공통 원인
import { useState } from 'react';
import { reliability, system, seriesMtbf, redundancy } from './rel';
import { f, fx } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, parse, useDraft } from './ui';

export default function TabRel() {
  const d = useDraft({ units: 20, hours: 8760, failures: 30, repair: 120, t: 720 });
  const [basis, setBasis] = useState<'calendar' | 'operating'>('calendar');
  const r = reliability({ ...d.n, basis });

  const [kind, setKind] = useState<'series' | 'parallel' | 'lambda'>('series');
  const [list, setList] = useState('0.95, 0.98, 0.99');
  const vals = list.split(/[\s,;]+/).filter(Boolean).map(parse);
  const sys = kind === 'lambda' ? seriesMtbf(vals) : system(vals, kind);

  const c = useDraft({ q: 0.01, beta: 0.1 });
  const red = redundancy(c.n.q, c.n.beta);

  return (
    <>
      <Sec id="mn-rel" title="MTBF · MTTR · 가용도">
        <Presets items={[
          { label: '스크러버 20대 · 1년', sub: 'MN02 → 5,840 h · 99.93 %', on: () => { d.load({ units: 20, hours: 8760, failures: 30, repair: 120, t: 720 }); setBasis('calendar'); } },
          { label: '수리가 24 h 걸린다면', sub: 'MN02 → 99.59 %', on: () => { d.load({ units: 20, hours: 8760, failures: 30, repair: 720, t: 720 }); setBasis('calendar'); } },
          { label: '사이트 A 40대 · 60건', sub: 'MN12 → 5,840 h', on: () => { d.load({ units: 40, hours: 8760, failures: 60, repair: 240, t: 720 }); setBasis('calendar'); } },
          { label: '사이트 B 10대 · 20건', sub: 'MN12 → 4,380 h', on: () => { d.load({ units: 10, hours: 8760, failures: 20, repair: 80, t: 720 }); setBasis('calendar'); } },
        ]} />
        <div className="conv-row2">
          <NumField id="mn-rel-u" label="설비 대수" unit="대" value={d.d.units} onChange={d.set('units')} />
          <NumField id="mn-rel-h" label="대당 기간" unit="h" value={d.d.hours} onChange={d.set('hours')} />
        </div>
        <div className="conv-row2">
          <NumField id="mn-rel-f" label="고장(BM) 건수" unit="건" value={d.d.failures} onChange={d.set('failures')} />
          <NumField id="mn-rel-r" label="수리 시간 합" unit="h" value={d.d.repair} onChange={d.set('repair')} />
        </div>
        <Seg label="MTBF 분모" value={basis} options={[{ v: 'calendar', label: '달력 시간' }, { v: 'operating', label: '운전 시간(정지 뺌)' }]} onChange={setBasis} />
        <NumField id="mn-rel-t" label="R(t) 를 볼 시간 t" unit="h" value={d.d.t} onChange={d.set('t')} />
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="가용도 A" value={fx(r.A * 100, 2)} unit="%" sub={`대당 1년 정지 ≈ ${f(r.perUnitYear, 2)}회 × ${f(r.mttr, 2)} h = ${f(r.downPerUnitYear, 1)} h`} testId="mn-rel-a" />
            <Out items={[
              { k: 'MTBF', v: f(r.mtbf, 1), u: 'h', id: 'mn-rel-mtbf' },
              { k: 'MTTR', v: f(r.mttr, 2), u: 'h' },
              { k: '대당 고장', v: f(r.perUnitYear, 2), u: '회/대·년' },
              { k: `R(${f(d.n.t)} h)`, v: fx(r.R, 3), u: '' },
            ]} />
            <Steps steps={r.steps} formula="A = MTBF ÷ (MTBF + MTTR) · R(t) = e^(−t/MTBF)" />
          </>
        )}
      </Sec>

      <Sec id="mn-sys" title="직렬 · 병렬 시스템">
        <Seg label="연결 방식" value={kind} options={[{ v: 'series', label: '직렬 R' }, { v: 'parallel', label: '병렬 R' }, { v: 'lambda', label: '직렬 MTBF' }]} onChange={(k) => { setKind(k); setList(k === 'lambda' ? '10000, 20000, 20000' : k === 'parallel' ? '0.9, 0.9' : '0.95, 0.98, 0.99'); }} />
        <label className="conv-field" htmlFor="mn-sys-list">
          <span className="calc-label">{kind === 'lambda' ? '부품 MTBF (h), 쉼표로' : '부품 신뢰도 (0~1), 쉼표로'}</span>
          <input id="mn-sys-list" className="mn-input" inputMode="decimal" value={list} onChange={(e) => setList(e.target.value)} />
        </label>
        {!sys.ok ? <Errors errors={sys.errors} /> : (
          'R' in sys
            ? <><Hero label={kind === 'series' ? '직렬 신뢰도' : '병렬 신뢰도'} value={fx(sys.R, kind === 'series' ? 3 : 5)} unit="" /><Steps steps={sys.steps} formula={kind === 'series' ? 'R = R₁ × R₂ × …' : 'R = 1 − (1 − R₁)(1 − R₂)…'} /></>
            : <><Hero label="시스템 MTBF" value={f(sys.mtbf, 0)} unit="h" /><Steps steps={sys.steps} formula="λ = Σλᵢ, MTBF = 1/λ (일정 고장률)" /></>
        )}
      </Sec>

      <Sec id="mn-ccf" title="이중화 — 공통 원인을 넣으면">
        <div className="conv-row2">
          <NumField id="mn-ccf-q" label="한 대 고장 확률 q" unit="" value={c.d.q} onChange={c.set('q')} />
          <NumField id="mn-ccf-b" label="공통 원인 몫 β" unit="" value={c.d.beta} onChange={c.set('beta')} />
        </div>
        {!red.ok ? <Errors errors={red.errors} /> : (
          <>
            <Out items={[{ k: '독립 가정', v: f(red.indep, 6) }, { k: '공통 원인 포함', v: f(red.sys, 6) }]} />
            <Steps steps={red.steps} formula="시스템 고장 ≈ ((1 − β)q)² + βq" />
          </>
        )}
      </Sec>
    </>
  );
}
