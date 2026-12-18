// 탭 — 임펄스 배관(IN04): 막히면 트렌드가 어떻게 «너무 안정»해지나 + 고인 물 기둥이 만드는 차압 오차
import { useMemo, useState } from 'react';
import { headPa, impulseTrend, stdev, wetLeg, type BlockMode } from './pressure';
import { f } from './fmt';
import { Chart, COL, Errors, Hero, Legend, NumField, Out, Presets, Seg, Steps, useDraft } from './ui';

const MODES: readonly { v: BlockMode; label: string }[] = [
  { v: 'none', label: '정상' }, { v: 'partial', label: '일부 막힘' }, { v: 'full', label: '완전 막힘' },
];

export default function TabImpulse() {
  return (<><Blockage /><WetLeg /></>);
}

function Blockage() {
  const [mode, setMode] = useState<BlockMode>('full');
  const [showProc, setShowProc] = useState(true);
  const tr = useMemo(() => impulseTrend(mode), [mode]);
  const b = tr.blockAt;
  const before = stdev(tr.shown, 0, b), after = stdev(tr.shown, b + 30);
  const lo = Math.min(...tr.process, ...tr.shown) - 8, hi = Math.max(...tr.process, ...tr.shown) + 8;
  const SAY: Record<BlockMode, string> = {
    none: '지시가 공정을 그대로 따라가요. 블로워 출력을 바꾼 300 s·450 s 에 압력이 움직이고, 잔떨림(팬 맥동·난류)도 살아 있어요.',
    partial: '좁아진 관이 느린 필터처럼 굴어요. 잔떨림이 확 줄고, 공정 변화를 늦게·작게 따라가요. «조용해진» 것 자체가 신호예요.',
    full: '막힌 순간의 압력이 관에 갇혀 그 값에 멈췄어요. 공정이 움직여도 지시는 한 줄 — «너무 안정한 값»도 경보예요.',
  };
  return (
    <section className="il-sec" aria-labelledby="il-imp-h">
      <h2 id="il-imp-h" className="il-h">막힌 임펄스 배관 — 트렌드가 «평평해진다»</h2>
      <Seg label="배관 상태" value={mode} options={MODES} onChange={setMode} />
      <label className="conv-toggle small"><input type="checkbox" checked={showProc} onChange={(e) => setShowProc(e.target.checked)} /> 실제 공정 압력도 같이 보기(현장에선 안 보여요)</label>
      <figure className="il-fig">
        <Chart x={[0, 600]} y={[lo, hi]} yLabel="인렛 압력 Pa" xLabel="시간 s" height={210}
          aria={`인렛 압력 트렌드 10분. ${MODES.find((m) => m.v === mode)!.label}. 잔떨림 막히기 전 ${f(before, 1)} Pa, 뒤 ${f(after, 1)} Pa`}
          series={[...(showProc ? [{ xs: tr.t, ys: tr.process, color: COL.axis, width: 1.2 }] : []), { xs: tr.t, ys: tr.shown, color: COL.a, width: 2 }]}
          vlines={[
            ...(mode !== 'none' ? [{ x: b, label: '막힘', color: COL.bad }] : []),
            { x: 300, label: '출력↑' }, { x: 450, label: '출력↓' },
          ]} />
        <Legend items={[{ color: COL.a, label: '전송기 지시' }, ...(showProc ? [{ color: COL.axis, label: '실제 공정' }] : [])]} />
      </figure>
      <Out items={[
        { k: '잔떨림 — 앞 3분', v: f(before, 2), u: 'Pa(표준 편차)' },
        { k: '잔떨림 — 뒤', v: f(after, 2), u: 'Pa(표준 편차)', id: 'il-imp-after' },
      ]} />
      <p className="il-say small">{SAY[mode]}</p>
      <ul className="calc-notes small">
        <li>확인: 블로워·댐퍼를 조금 움직여 압력이 <b>따라 움직이나</b> 본다.</li>
        <li>근처 바늘 압력계·다른 압력값과 견준다. 격리 밸브가 닫혀 있거나 신호가 강제값인지도 본다.</li>
        <li>포트·관을 점검하고 N2 퍼지 유량이 작고 일정한지 본다(사이트 절차 우선).</li>
      </ul>
    </section>
  );
}

function WetLeg() {
  const w = useDraft({ act: 400, span: 500, h: 30, rho: 1000 });
  const [side, setSide] = useState<'L' | 'H'>('L');
  const r = wetLeg(w.n.act, w.n.span, w.n.h, side, w.n.rho);
  return (
    <section className="il-sec" aria-labelledby="il-wet-h">
      <h2 id="il-wet-h" className="il-h">관에 고인 물 기둥 — 그럴듯하게 틀린 차압</h2>
      <Presets items={[
        { label: 'L 측 응축수 30 mm', sub: 'IN04 풀이 ② → 294 Pa 낮게', on: () => { w.load({ act: 400, span: 500, h: 30, rho: 1000 }); setSide('L'); } },
        { label: '물 25 mm', sub: 'IN04 풀이 ① → 245.2 Pa', on: () => { w.load({ act: 0, span: 500, h: 25, rho: 1000 }); setSide('H'); } },
        { label: '물 15 mm', sub: 'IN04 → 147.1 Pa', on: () => { w.load({ act: 0, span: 500, h: 15, rho: 1000 }); setSide('H'); } },
      ]} />
      <fieldset className="conv-box">
        <legend>차압 전송기와 고인 액체</legend>
        <div className="conv-row2">
          <NumField id="il-w-act" label="실제 차압" unit="Pa" value={w.d.act} onChange={w.set('act')} />
          <NumField id="il-w-span" label="스팬(0~)" unit="Pa" value={w.d.span} onChange={w.set('span')} />
        </div>
        <div className="conv-row2">
          <NumField id="il-w-h" label="고인 높이" unit="mm" value={w.d.h} onChange={w.set('h')} />
          <NumField id="il-w-rho" label="액체 밀도" unit="kg/m³" value={w.d.rho} onChange={w.set('rho')} />
        </div>
        <Seg label="어느 쪽 관에 고였나" value={side} options={[{ v: 'L', label: 'L(저압) 측' }, { v: 'H', label: 'H(고압) 측' }]} onChange={setSide} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="전송기 지시" value={f(r.indicated, 1)} unit="Pa" tone={Math.abs(r.errPct) > 1 ? 'bad' : 'ok'}
            sub={`물 기둥 ${f(r.legPa, 1)} Pa = 스팬의 ${f(Math.abs(r.errPct), 1)} % ${r.errPa < 0 ? '낮게' : '높게'}`} testId="il-wet-ind" />
          <Steps steps={r.steps} formula="ΔP = ρ g h (g = 9.80665 m/s²) · 1 mmH2O ≈ 9.8 Pa" />
          <p className="il-say small">조치: 물 빼기(드레인) → 3밸브 매니폴드 균압으로 영점 확인 → 기체 배관이면 전송기를 탭보다 <b>위</b>로 옮기고 관을 한쪽으로 기울여요.</p>
        </>
      )}
      <p className="muted small">물 1 mmH2O = {f(headPa(1), 5)} Pa(물 1,000 kg/m³ 로 정한 관례 단위).</p>
    </section>
  );
}
