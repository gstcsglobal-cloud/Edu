// 탭 — 정류 파형 단계 (EL18): 교류 → 반파 → 브리지 전파 → 커패시터 평활(리플).
import { useState } from 'react';
import { AVG_FULL, AVG_HALF, rectify, rectWave, smoothWave, type RectKind } from './physics';
import { f } from './fmt';
import { COL, Chips, Fig, Out, Plot, Seg, Slider, Steps, linePath } from './ui';

type Stage = 'ac' | 'half' | 'bridge' | 'smooth';

export default function TabRect() {
  const [stage, setStage] = useState<Stage>('smooth');
  const [kind, setKind] = useState<RectKind>('bridge');
  const [Vrms, setVrms] = useState(24);
  const [hz, setHz] = useState<50 | 60>(60);
  const [Cu, setCu] = useState(4700);
  const [I, setI] = useState(2);
  const [Vf, setVf] = useState(0.7);

  const k: RectKind = stage === 'half' ? 'half' : stage === 'bridge' ? 'bridge' : kind;
  const r = rectify(k, Vrms, hz, Cu * 1e-6, I, Vf);
  const T = 1 / hz, tEnd = 3 * T;
  const peak = Math.SQRT2 * Vrms;
  const box = { left: 36, top: 14, w: 314, h: 150 };
  const y0 = stage === 'ac' ? -peak * 1.05 : 0, y1 = peak * 1.08;
  const n = 360;
  const ac = Array.from({ length: n + 1 }, (_, i) => { const t = (tEnd * i) / n; return { x: t * 1000, y: peak * Math.sin(2 * Math.PI * hz * t) }; });
  const rect = Array.from({ length: n + 1 }, (_, i) => { const t = (tEnd * i) / n; return { x: t * 1000, y: rectWave(k, Vrms, hz, Vf, t) }; });
  const sm = stage === 'smooth' ? smoothWave(k, Vrms, hz, Vf, Cu * 1e-6, I, tEnd, 900).map((p) => ({ x: p.t * 1000, y: p.v })) : [];
  const yTicks = (stage === 'ac' ? [-1, 0, 1] : [0, 0.5, 1]).map((p) => ({ v: p * peak, t: f(p * peak, 0) }));
  const xTicks = [0, 1, 2, 3].map((c) => ({ v: c * T * 1000, t: f(c * T * 1000, 1) }));

  return (
    <section className="cl-sec" aria-labelledby="cl-rect-h">
      <h2 id="cl-rect-h" className="cl-h">교류를 직류로 — 한 단계씩</h2>
      <Chips items={[
        { label: '24 V 브리지 평균', sub: 'EL18 → 21.6 V', on: () => { setStage('bridge'); setVrms(24); setHz(60); } },
        { label: '24 V 반파 평균', sub: 'EL18 → 10.8 V', on: () => { setStage('half'); setVrms(24); setHz(60); } },
        { label: '2 A · 4,700 µF', sub: 'EL18 풀이 ② → 리플 3.55 V', on: () => { setStage('smooth'); setKind('bridge'); setVrms(24); setHz(60); setCu(4700); setI(2); setVf(0.7); } },
        { label: '10,000 µF 로', sub: '→ 1.67 V', on: () => { setStage('smooth'); setKind('bridge'); setVrms(24); setHz(60); setCu(10000); setI(2); } },
      ]} />
      <Seg label="단계" value={stage} onChange={setStage} cols={4} options={[
        { v: 'ac', label: '① 교류' }, { v: 'half', label: '② 반파' }, { v: 'bridge', label: '③ 브리지' }, { v: 'smooth', label: '④ 평활' },
      ]} />
      {stage === 'smooth' && <Seg label="평활 앞 정류" value={kind} onChange={setKind} options={[{ v: 'bridge', label: '브리지 + C' }, { v: 'half', label: '반파 + C' }]} />}
      <Fig caption={stage === 'ac' ? '+ 와 − 를 오가는 사인파 — 평균은 0.' : stage === 'smooth' ? '굵은 선 = 커패시터 전압(출력). 꼭대기에서 채우고, 그 사이엔 부하가 빼 가며 내려가요 = 리플.' : '다이오드는 한쪽으로만 흘려요. 가는 점선은 원래 교류.'}>
        <Plot box={box} x0={0} x1={tEnd * 1000} y0={y0} y1={y1} xTicks={xTicks} yTicks={yTicks} xLabel="시간 ms" yLabel="전압 V" label="정류 파형">
          {stage !== 'ac' && <path d={linePath(ac, box, 0, tEnd * 1000, y0, y1)} fill="none" stroke={COL.axis} strokeWidth={1} strokeDasharray="3 3" />}
          <path d={linePath(stage === 'ac' ? ac : rect, box, 0, tEnd * 1000, y0, y1)} fill="none" stroke={stage === 'smooth' ? '#93c5fd' : COL.a} strokeWidth={stage === 'smooth' ? 1.5 : 2.5} />
          {stage === 'smooth' && <path d={linePath(sm, box, 0, tEnd * 1000, y0, y1)} fill="none" stroke={COL.b} strokeWidth={2.8} />}
        </Plot>
      </Fig>
      <Slider label="교류 입력(실효값)" unit="V" value={Vrms} min={6} max={48} step={1} onChange={setVrms} />
      <Seg label="주파수" value={hz} onChange={setHz} options={[{ v: 60, label: '60 Hz' }, { v: 50, label: '50 Hz' }]} />
      {stage === 'smooth' && (
        <>
          <Slider label="평활 커패시터 C" unit="µF" value={Cu} min={470} max={20000} step={10} onChange={setCu} />
          <Slider label="부하 전류" unit="A" value={I} min={0.1} max={5} step={0.1} onChange={setI} />
          <Seg label="다이오드 강하" value={Vf} onChange={setVf} options={[{ v: 0.7, label: '실리콘 0.7 V' }, { v: 0, label: '이상(0 V)' }]} />
        </>
      )}
      <Out items={stage === 'ac' ? [
        { k: '꼭대기 Vm', v: `${f(peak, 1)} V`, sub: '√2 × Vrms' }, { k: '평균', v: '0 V' },
      ] : stage !== 'smooth' ? [
        { k: '평활 없음 평균', v: `${f(r.avg, 1)} V`, sub: `${k === 'half' ? '0.45' : '0.9'} × Vrms`, id: 'cl-rect-avg' },
        { k: '꼭대기', v: `${f(peak, 1)} V`, sub: '다이오드 강하 무시' },
      ] : [
        { k: '꼭대기(채운 값)', v: `${f(r.peak, 1)} V`, sub: `√2 × ${Vrms} − ${r.nDiode} × ${f(Vf, 1)}` },
        { k: '리플 ΔV (어림)', v: `${f(r.ripple, 2)} V`, sub: k === 'bridge' ? 'I ÷ (2fC)' : 'I ÷ (fC)', id: 'cl-rect-ripple' },
        { k: '평균 출력 ≈', v: `${f(r.vdc, 1)} V`, sub: '꼭대기 − 리플/2' },
        { k: '1초에 채우는 횟수', v: `${k === 'bridge' ? 2 * hz : hz}번` },
      ]} />
      <Steps lines={stage === 'smooth' ? [
        `꼭대기 = √2 × ${Vrms} − ${r.nDiode} × ${f(Vf, 1)} = ${f(peak, 1)} − ${f(r.nDiode * Vf, 1)} ≈ ${f(r.peak, 1)} V`,
        `C = ${f(Cu, 0)} µF = ${f(Cu / 1e6, 5)} F`,
        k === 'bridge' ? `ΔV ≈ I ÷ (2 × f × C) = ${f(I, 1)} ÷ (2 × ${hz} × ${f(Cu / 1e6, 5)}) ≈ ${f(r.ripple, 2)} V` : `ΔV ≈ I ÷ (f × C) = ${f(I, 1)} ÷ (${hz} × ${f(Cu / 1e6, 5)}) ≈ ${f(r.ripple, 2)} V — 반파는 1초에 ${hz}번만 채워 리플이 두 배`,
        '리플을 줄이려면 C 를 키우거나(부피·돌입 전류) 전파 정류로. 리플 바닥이 레귤레이터·센서 허용 전압 아래로 내려가면 오동작해요.',
      ] : [
        `반파 평균 = (√2 ÷ π) × Vrms ≈ ${f(AVG_HALF, 3)} × ${Vrms} = ${f(AVG_HALF * Vrms, 1)} V`,
        `전파(브리지) 평균 = (2√2 ÷ π) × Vrms ≈ ${f(AVG_FULL, 3)} × ${Vrms} = ${f(AVG_FULL * Vrms, 1)} V`,
        `꼭대기 √2 × ${Vrms} = ${f(peak, 1)} V — 커패시터를 달면 이 꼭대기 가까이로 채워져요(④).`,
      ]} />
    </section>
  );
}
