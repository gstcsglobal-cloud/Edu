// 탭 — 리크 레이트(FL22): 압력 강하법 + 온도 보정 → Pa·m³/s · mbar·L/s · sccm, 그리고 이 시험이 볼 수 있는 최소 리크.
import { useState } from 'react';
import { fx, g, leakRate, PAM3S_TO_SCCM } from './fluid';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, useDraft } from './ui';

export default function TabLeak() {
  const [basis, setBasis] = useState<'abs' | 'gauge'>('abs');
  const s = useDraft({ v: 20, p1: 400, t1: 20, p2: 398.8, t2: 19.4, min: 10, res: 0.1, patm: 101.325 });
  const r = leakRate({ volL: s.n.v, p1: s.n.p1, t1: s.n.t1, p2: s.n.p2, t2: s.n.t2, basis, patm: s.n.patm, minutes: s.n.min, res: Number.isFinite(s.n.res) ? s.n.res : undefined });
  const load = (b: 'abs' | 'gauge', o: Partial<Record<'v' | 'p1' | 't1' | 'p2' | 't2' | 'min' | 'res', number>>) => { setBasis(b); s.load(o); };

  return (
    <Sec id="fl-lk-h" title="리크 레이트 — 압력 강하법">
      <Presets items={[
        { label: '20 L, 400 → 398.8 kPa, 19.4 °C', sub: 'FL22 풀이 ① → 7.5 sccm', on: () => load('abs', { v: 20, p1: 400, t1: 20, p2: 398.8, t2: 19.4, min: 10, res: 0.1 }) },
        { label: '20 L, 0.5 kPa, 10분', sub: 'FL22 → 약 9.9 sccm', on: () => load('abs', { v: 20, p1: 300, t1: 20, p2: 299.5, t2: 20, min: 10, res: 0.1 }) },
        { label: '0.3 % 강하, 온도도 0.88 K ↓', sub: 'FL22 현장 → 거의 0 (온도 탓)', on: () => load('abs', { v: 20, p1: 400, t1: 20, p2: 398.8, t2: 19.12, min: 10, res: 0.1 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>시험 구간</legend>
        <div className="conv-row2">
          <NumField id="fl-lk-v" label="잠근 구간 부피" unit="L" value={s.d.v} onChange={s.set('v')} />
          <NumField id="fl-lk-min" label="시험 시간" unit="분" value={s.d.min} onChange={s.set('min')} />
        </div>
        <Seg label="압력 기준" value={basis} onChange={setBasis} options={[{ v: 'abs', label: '절대 압력' }, { v: 'gauge', label: '게이지 압력' }]} />
        {basis === 'gauge' && <NumField id="fl-lk-patm" label="그때 대기압" unit="kPa" value={s.d.patm} onChange={s.set('patm')} />}
        <div className="conv-row2">
          <NumField id="fl-lk-p1" label="시작 압력" unit={`kPa(${basis === 'abs' ? 'abs' : 'g'})`} value={s.d.p1} onChange={s.set('p1')} />
          <NumField id="fl-lk-t1" label="시작 온도" unit="°C" value={s.d.t1} onChange={s.set('t1')} />
        </div>
        <div className="conv-row2">
          <NumField id="fl-lk-p2" label="끝 압력" unit={`kPa(${basis === 'abs' ? 'abs' : 'g'})`} value={s.d.p2} onChange={s.set('p2')} />
          <NumField id="fl-lk-t2" label="끝 온도" unit="°C" value={s.d.t2} onChange={s.set('t2')} />
        </div>
        <NumField id="fl-lk-res" label="압력계 분해능 (선택)" unit="kPa" value={s.d.res} onChange={s.set('res')} />
        <p className="muted small conv-hint">온도 보정은 절대 압력·절대 온도로 해요 — 게이지로 넣으면 대기압을 더해 바꿔요(MA19).</p>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="온도 보정한 리크 레이트" value={g(r.q, 3)} unit="Pa·m³/s" testId="fl-lk-q"
            sub={`${g(r.q * 10, 3)} mbar·L/s · 약 ${fx(r.q * PAM3S_TO_SCCM, 1)} sccm`} />
          <DropBar raw={r.dpRaw} temp={r.dpTemp} corr={r.dpCorr} />
          <Out items={[
            { k: '겉보기 강하', v: fx(r.dpRaw, 2), u: 'kPa' },
            { k: '그중 온도 몫', v: fx(r.dpTemp, 2), u: 'kPa', id: 'fl-lk-temp' },
            { k: '남는 강하', v: fx(r.dpCorr * 1000, 0), u: 'Pa', id: 'fl-lk-corr' },
            { k: '보정 없이 계산', v: fx(r.qRaw * PAM3S_TO_SCCM, 1), u: 'sccm' },
            ...(r.qMin !== undefined ? [{ k: '볼 수 있는 최소 리크', v: fx(r.qMin * PAM3S_TO_SCCM, 1), u: 'sccm', id: 'fl-lk-min' }] : []),
            { k: '0.1 K 의 온도 잡음', v: fx(r.noise01, 2), u: 'kPa' },
          ]} />
          {r.dpCorr < 0 && <p className="muted small conv-hint" role="status">온도를 보정하니 압력이 오히려 «올랐어요» — 이 강하는 온도 탓이고, 리크는 이 시험의 분해능보다 작아요.</p>}
          {r.qMin !== undefined && r.q > 0 && r.q < r.qMin && <p className="muted small conv-hint">남는 강하가 압력계 분해능보다 작아요 — «새지 않는다»가 아니라 «이 시험으로는 안 보인다»예요.</p>}
          <Steps steps={r.steps} formula="Q = V × ΔP ÷ Δt · P₂ 보정 = P₂ × T₁/T₂ (절대) · 1 Pa·m³/s = 10 mbar·L/s ≈ 592 sccm" />
          <p className="muted small conv-hint">합격 기준은 사이트 절차·제조사·법규가 정해요. 새는 자리는 검지액(비눗물)·가스 감지기로 — 불꽃은 절대 쓰지 않아요(FL22·L34).</p>
        </>
      )}
    </Sec>
  );
}

function DropBar({ raw, temp, corr }: { raw: number; temp: number; corr: number }) {
  const W = 340, L = 10, R = 10;
  const max = Math.max(Math.abs(raw), Math.abs(temp) + Math.abs(corr), 1e-9);
  const sc = (v: number) => (Math.abs(v) / max) * (W - L - R);
  const tw = Math.max(0, Math.min(sc(raw), sc(temp))), cw = Math.max(0, sc(raw) - tw);
  return (
    <figure className="fl-fig">
      <svg viewBox={`0 0 ${W} 64`} role="img" aria-label={`겉보기 강하 ${fx(raw, 2)} kPa 중 온도 몫 ${fx(temp, 2)} kPa, 남는 강하 ${fx(corr, 2)} kPa`}>
        <text x={L} y="12" fontSize="11" fill="#1f2937" fontWeight="700">겉보기 강하 {fx(raw, 2)} kPa =</text>
        <rect x={L} y="20" width={tw} height="20" fill="url(#fl-lk-h)" stroke="#94a3b8" />
        <rect x={L + tw} y="20" width={cw} height="20" fill="#c2410c" />
        <defs>
          <pattern id="fl-lk-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#f2f4f7" /><line x1="0" y1="0" x2="0" y2="6" stroke="#94a3b8" strokeWidth="2.5" />
          </pattern>
        </defs>
        <text x={L} y="56" fontSize="10.5" fill="#5b6472">빗금 = 온도 탓 {fx(temp, 2)}</text>
        <text x={W - R} y="56" textAnchor="end" fontSize="10.5" fill="#c2410c" fontWeight="700">진한 칸 = 남는 강하(리크) {fx(corr, 2)}</text>
      </svg>
    </figure>
  );
}
