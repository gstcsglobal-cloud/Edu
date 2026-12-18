// 탭 2 — 페이저: R·L·C 직렬에서 전압·전류 파형과 도는 화살표 (EL10·EL11)
import { useState } from 'react';
import { fmt, rlcSeries } from './waves';
import { COL, Lessons, Out, pathOf, PlayBtn, Premise, Presets, Seg, Slider, Steps, useAnim } from './ui';

const L_EL10 = (40 / (2 * Math.PI * 60)) * 1000; // 106.1 mH = 60 Hz 에서 X_L 40 Ω
const C_40 = 1e6 / (2 * Math.PI * 60 * 40); // 66.3 µF = 60 Hz 에서 X_C 40 Ω

const PRESETS = [
  { id: 'el10', label: 'EL10 풀이 ① R 30 Ω + X_L 40 Ω' },
  { id: 'heater', label: '저항만 (히터)' },
  { id: 'cap', label: 'R + C (진상)' },
  { id: 'res', label: 'R + L + C 공진 (60 Hz)' },
] as const;

function Figures({ thetaDeg, Vm, Im }: { thetaDeg: number; Vm: number; Im: number }) {
  const { t, playing, toggle } = useAnim();
  const span = 4 * Math.PI; // 오른쪽 파형은 두 주기
  const xs = (t * 0.4 * 2 * Math.PI) % span; // 느린 그림: 1초에 0.4바퀴
  const a = xs % (2 * Math.PI);
  const th = (thetaDeg * Math.PI) / 180;
  const cx = 70, cy = 74, r = 58;
  const ri = r * 0.72;
  const vx = cx + r * Math.cos(a), vy = cy - r * Math.sin(a);
  const ix = cx + ri * Math.cos(a - th), iy = cy - ri * Math.sin(a - th);
  const box = { left: 146, top: 20, w: 188, h: 108 };
  const mark = box.left + (box.w * xs) / span; // 지금 순간(화살표 각도)이 파형 어디인가
  // 호(θ) — V 에서 I 쪽으로
  const arcR = 22;
  const large = Math.abs(th) > Math.PI ? 1 : 0;
  const sweep = th > 0 ? 1 : 0; // SVG y 아래 방향: 시계 방향(지상)은 sweep 1
  const ax0 = cx + arcR * Math.cos(a), ay0 = cy - arcR * Math.sin(a);
  const ax1 = cx + arcR * Math.cos(a - th), ay1 = cy - arcR * Math.sin(a - th);
  return (
    <figure className="wv-fig">
      <svg viewBox="0 0 340 150" className="wv-svg" role="img"
        aria-label={`전압 화살표와 전류 화살표가 함께 돈다. 전류는 전압보다 ${fmt(Math.abs(thetaDeg), 1)}° ${thetaDeg > 0.05 ? '늦다' : thetaDeg < -0.05 ? '앞선다' : '같은 박자'}`}>
        <defs>
          <marker id="wv-ah-v" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={COL.a} /></marker>
          <marker id="wv-ah-i" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={COL.b} /></marker>
        </defs>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={COL.grid} />
        <line x1={cx - r - 4} y1={cy} x2={cx + r + 4} y2={cy} stroke={COL.grid} />
        <line x1={cx} y1={cy - r - 4} x2={cx} y2={cy + r + 4} stroke={COL.grid} />
        {Math.abs(th) > 0.02 && <path d={`M${ax0} ${ay0} A${arcR} ${arcR} 0 ${large} ${sweep} ${ax1} ${ay1}`} fill="none" stroke={COL.d} strokeWidth={1.5} />}
        <line x1={cx} y1={cy} x2={vx} y2={vy} stroke={COL.a} strokeWidth={3} markerEnd="url(#wv-ah-v)" />
        <line x1={cx} y1={cy} x2={ix} y2={iy} stroke={COL.b} strokeWidth={3} strokeDasharray="6 3" markerEnd="url(#wv-ah-i)" />
        <text x={vx + (vx > cx ? 4 : -14)} y={vy + (vy > cy ? 12 : -4)} fontSize={13} fontWeight={700} fill={COL.a}>V</text>
        <text x={ix + (ix > cx ? 4 : -10)} y={iy + (iy > cy ? 12 : -4)} fontSize={13} fontWeight={700} fill={COL.b}>I</text>
        <line x1={box.left} y1={box.top + box.h / 2} x2={box.left + box.w} y2={box.top + box.h / 2} stroke={COL.grid} />
        <path d={pathOf((x) => Math.sin(x), 0, span, box, 1)} fill="none" stroke={COL.a} strokeWidth={2} />
        <path d={pathOf((x) => 0.72 * Math.sin(x - th), 0, span, box, 1)} fill="none" stroke={COL.b} strokeWidth={2} strokeDasharray="6 3" />
        <line x1={mark} y1={box.top} x2={mark} y2={box.top + box.h} stroke={COL.axis} strokeDasharray="2 3" />
        <text x={box.left} y={146} fontSize={11} fill={COL.text}>시간 → (두 주기)</text>
      </svg>
      <figcaption className="muted small wv-cap">
        <span>실선 V(최댓값 {fmt(Vm, 0)} V) · 점선 I(최댓값 {fmt(Im, 2)} A) — 크기 눈금은 따로예요. 느리게 돌린 그림.</span>
        <PlayBtn playing={playing} toggle={toggle} />
      </figcaption>
    </figure>
  );
}

export function PhasorPanel() {
  const [f, setF] = useState(60);
  const [V, setV] = useState(220);
  const [R, setR] = useState(30);
  const [Lm, setLm] = useState(L_EL10);
  const [Cu, setCu] = useState(0);
  const r = rlcSeries({ R, Lm, Cu, f, V });
  const pick = (id: string) => {
    setF(60); setV(220); setR(30);
    if (id === 'el10') { setLm(L_EL10); setCu(0); }
    if (id === 'heater') { setLm(0); setCu(0); }
    if (id === 'cap') { setLm(0); setCu(C_40); }
    if (id === 'res') { setLm(L_EL10); setCu(C_40); }
  };
  return (
    <div className="wv-panel">
      <fieldset className="conv-box">
        <legend>직렬 회로 R–L–C</legend>
        <Presets items={PRESETS} onPick={pick} />
        <div><span className="calc-label">전원 주파수</span>
          <Seg label="전원 주파수" value={f} options={[{ v: 50, label: '50 Hz' }, { v: 60, label: '60 Hz' }]} onChange={setF} /></div>
        <Slider label="전원 전압 V (실효값)" unit="V" value={V} min={10} max={400} step={1} onChange={setV} />
        <Slider label="저항 R" unit="Ω" value={R} min={0} max={100} step={0.5} onChange={setR} />
        <Slider label="코일 L" unit="mH" value={Lm} min={0} max={500} step={0.1} onChange={setLm} hint={`X_L = 2πfL = ${fmt(r.XL, 1)} Ω`} />
        <Slider label="커패시터 C (0 = 없음)" unit="µF" value={Cu} min={0} max={500} step={0.1} onChange={setCu} hint={Cu > 0 ? `X_C = 1 ÷ (2πfC) = ${fmt(r.XC, 1)} Ω` : '없음 — 직렬에선 전선과 같아요'} />
      </fieldset>

      {r.ok ? (
        <>
          <Figures thetaDeg={r.thetaDeg} Vm={V * Math.SQRT2} Im={r.I * Math.SQRT2} />
          <div className={`wv-verdict wv-${r.kind === '지상' ? 'lag' : r.kind === '진상' ? 'lead' : 'in'}`} role="status">
            위상차 θ = <b>{fmt(Math.abs(r.thetaDeg), 2)}°</b> — 전류가 전압보다 <b>{r.kind === '지상' ? '늦어요 (지상)' : r.kind === '진상' ? '앞서요 (진상)' : '같은 박자 (동상)'}</b>
            <span className="wv-sub"> · 시간으로 {fmt((Math.abs(r.thetaDeg) / 360) * (1000 / f), 2)} ms</span>
          </div>
          <Out items={[
            { k: '임피던스 Z', v: `${fmt(r.Z, 2)} Ω` },
            { k: '전류 I', v: `${fmt(r.I, 3)} A` },
            { k: '역률 cos θ', v: fmt(r.PF, 3), sub: r.kind === '동상' ? '' : r.kind },
            { k: '유효 전력 P', v: `${fmt(r.P, 0)} W` },
            { k: '무효 전력 Q', v: `${fmt(r.Q, 0)} var` },
            { k: '피상 전력 S', v: `${fmt(r.S, 0)} VA` },
            { k: 'V_R · V_L', v: `${fmt(r.VR, 0)} · ${fmt(r.VL, 0)} V` },
            { k: 'V_C', v: Cu > 0 ? `${fmt(r.VC, 0)} V` : '—' },
          ]} />
          {r.f0 !== undefined && <p className="muted small wv-p">이 L·C 의 공진 주파수 f₀ = {fmt(r.f0, 1)} Hz — 전원 주파수가 여기 닿으면 X_L = X_C 로 지워져 Z = R 만 남아요(EL10 풀이 ②).</p>}
          <Steps lines={r.steps} />
        </>
      ) : <p className="warn small" role="status">{r.msg}</p>}

      <Premise>
        이상적인 R·L·C(코일 저항·철심 포화·커패시터 손실 없음), 직렬 한 줄, 전원은 깨끗한 사인파. 역률 개선용 커패시터는 실제로는 부하와 <b>나란히</b> 다는데,
        이 그림은 직렬이라 «앞섬·늦음»만 보는 용도예요(EL11). 그림은 느리게 돌려 본 것 — 실제로는 1초에 {f}바퀴.
      </Premise>
      <Lessons ids={['EL10', 'EL11', 'MA13', 'MA14']} />
    </div>
  );
}
