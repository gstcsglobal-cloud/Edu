// 탭 3 — 3상: 120° 어긋난 세 파형, 선간 √3, 평형이면 합 0, 불평형 % (EL12·EL30)
import { useState } from 'react';
import { fmt, PHASE_ANGLES, phaseInst, SQRT3, threePhase } from './waves';
import { COL, Lessons, Out, pathOf, PlayBtn, Premise, Presets, Seg, Slider, Steps, useAnim } from './ui';

type Mode = 'V' | 'A';
const NAMES = ['R', 'S', 'T'] as const;
const STROKE = [COL.a, COL.b, COL.c] as const;
const DASH = ['', '7 4', '2 3'] as const;

const PRESETS = [
  { id: 'bal', label: '평형 220 V' },
  { id: 'dip', label: '한 상만 200 V' },
  { id: 'el30a', label: 'EL30 ① 31·30·29 A' },
  { id: 'el30b', label: 'EL30 ② 10.4·10.0·9.0 A' },
] as const;

function Phasors({ mags, unit }: { mags: [number, number, number]; unit: string }) {
  const { t, playing, toggle } = useAnim();
  const a = (t * 0.3 * 2 * Math.PI) % (2 * Math.PI);
  const cx = 80, cy = 80, r = 62;
  const mx = Math.max(...mags, 1e-9);
  const tip = (m: number, ang: number) => [cx + (r * m / mx) * Math.cos(a + ang), cy - (r * m / mx) * Math.sin(a + ang)] as const;
  const pts = mags.map((m, i) => tip(m, (PHASE_ANGLES[i] * Math.PI) / 180));
  const sx = pts.reduce((s, p) => s + (p[0] - cx), 0), sy = pts.reduce((s, p) => s + (p[1] - cy), 0);
  const sumLen = Math.hypot(sx, sy);
  // 오른쪽: 세 파형과 합(한 주기)
  const box = { left: 170, top: 14, w: 164, h: 132 };
  const ymax = mx * Math.SQRT2 * 1.1;
  return (
    <figure className="wv-fig">
      <svg viewBox="0 0 340 168" className="wv-svg" role="img"
        aria-label={`세 상의 화살표가 120°씩 벌어져 돈다. 세 화살표의 합은 ${sumLen < 0.5 ? '0' : '0 이 아님'}. 오른쪽은 한 주기 파형과 세 상의 합(굵은 선)`}>
        <defs><marker id="wv-ah3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill={COL.d} /></marker></defs>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={COL.grid} />
        {pts.map((p, i) => (
          <g key={i}>
            <line x1={cx} y1={cy} x2={p[0]} y2={p[1]} stroke={STROKE[i]} strokeWidth={3} strokeDasharray={DASH[i]} />
            <text x={p[0] + (p[0] >= cx ? 4 : -14)} y={p[1] + (p[1] >= cy ? 12 : -3)} fontSize={13} fontWeight={700} fill={STROKE[i]}>{NAMES[i]}</text>
          </g>
        ))}
        {sumLen > 0.5 && <line x1={cx} y1={cy} x2={cx + sx} y2={cy + sy} stroke={COL.d} strokeWidth={2.5} markerEnd="url(#wv-ah3)" />}
        <circle cx={cx} cy={cy} r={3} fill={COL.text} />
        <line x1={box.left} y1={box.top + box.h / 2} x2={box.left + box.w} y2={box.top + box.h / 2} stroke={COL.grid} />
        {mags.map((m, i) => (
          <path key={i} d={pathOf((x) => phaseInst(m, PHASE_ANGLES[i], x), 0, 2 * Math.PI, box, ymax)} fill="none" stroke={STROKE[i]} strokeWidth={1.6} strokeDasharray={DASH[i]} />
        ))}
        <path d={pathOf((x) => mags.reduce((s, m, i) => s + phaseInst(m, PHASE_ANGLES[i], x), 0), 0, 2 * Math.PI, box, ymax)} fill="none" stroke={COL.d} strokeWidth={3.2} />
        <text x={box.left} y={box.top + box.h + 18} fontSize={11} fill={COL.text}>굵은 선 = 세 상의 합 ({unit})</text>
      </svg>
      <figcaption className="muted small wv-cap">
        <span>R 실선 · S 긴 점선 · T 짧은 점선. {sumLen > 0.5 ? '보라 화살표 = 남는 합.' : '평형 — 합이 0 이라 화살표가 없어요.'}</span>
        <PlayBtn playing={playing} toggle={toggle} />
      </figcaption>
    </figure>
  );
}

export function ThreePanel() {
  const [mode, setMode] = useState<Mode>('V');
  const [mags, setMags] = useState<[number, number, number]>([220, 220, 220]);
  const unit = mode === 'V' ? 'V' : 'A';
  const tp = threePhase(mags, PHASE_ANGLES, unit);
  const range = mode === 'V' ? { min: 150, max: 250, step: 1 } : { min: 0, max: 50, step: 0.1 };
  const setOne = (i: number) => (v: number) => setMags((m) => { const n = [...m] as [number, number, number]; n[i] = v; return n; });
  const pick = (id: string) => {
    if (id === 'bal') { setMode('V'); setMags([220, 220, 220]); }
    if (id === 'dip') { setMode('V'); setMags([220, 220, 200]); }
    if (id === 'el30a') { setMode('A'); setMags([31, 30, 29]); }
    if (id === 'el30b') { setMode('A'); setMags([10.4, 10.0, 9.0]); }
  };
  const switchMode = (m: Mode) => { setMode(m); setMags(m === 'V' ? [220, 220, 220] : [30, 30, 30]); };
  const residualLabel = mode === 'V' ? '세 상전압의 합 (실효값)' : '중성선 전류 (Y 4선식)';
  return (
    <div className="wv-panel">
      <fieldset className="conv-box">
        <legend>세 상의 크기</legend>
        <Presets items={PRESETS} onPick={pick} />
        <Seg label="무엇을 볼까요" value={mode} options={[{ v: 'V' as Mode, label: '상전압 (V)' }, { v: 'A' as Mode, label: '상전류 (A)' }]} onChange={switchMode} />
        {NAMES.map((n, i) => (
          <Slider key={n} label={`${n} 상 (${PHASE_ANGLES[i] > 0 ? '+' : ''}${PHASE_ANGLES[i]}°) 실효값`} unit={unit} value={mags[i]} {...range} onChange={setOne(i)} />
        ))}
      </fieldset>

      <Phasors mags={mags} unit={unit} />

      <div className={`wv-verdict ${tp.ub.pct < 0.05 ? 'wv-in' : 'wv-lag'}`} role="status">
        불평형 = <b>{fmt(tp.ub.pct, 1)} %</b> <span className="wv-sub">(평균에서 가장 먼 차이 ÷ 평균 — NEMA MG 1 정의)</span>
      </div>
      <Out items={[
        ...(mode === 'V' ? [
          { k: '선간 R–S', v: `${fmt(tp.line[0], 1)} V` },
          { k: '선간 S–T', v: `${fmt(tp.line[1], 1)} V` },
          { k: '선간 T–R', v: `${fmt(tp.line[2], 1)} V` },
          { k: '선간 ÷ 상 (R–S ÷ R)', v: fmt(tp.line[0] / mags[0], 3), sub: `√3 = ${fmt(SQRT3, 3)}` },
        ] : []),
        { k: residualLabel, v: `${fmt(tp.residual, 2)} ${unit}`, sub: tp.residual < 1e-6 ? '평형이면 0' : '' },
        { k: '평균', v: `${fmt(tp.ub.avg, 2)} ${unit}` },
        { k: '가장 먼 차이', v: `${fmt(tp.ub.maxDev, 2)} ${unit}` },
        { k: '(함정) 최대 − 최소', v: `${fmt(tp.ub.naivePct, 1)} %` },
      ]} />
      <Steps lines={[
        ...(mode === 'V' ? [`선간 전압 = 두 상전압 화살표의 차이(120° 벌어짐) → 같은 크기면 √3 × 상전압 = 1.732 × ${fmt(mags[0], 0)} = ${fmt(SQRT3 * mags[0], 1)} V`] : []),
        `세 상을 화살표로 더하면 ${fmt(tp.residual, 2)} ${unit} — 크기가 같고 120°씩 벌어지면 0`,
        ...tp.ub.steps,
      ]} />

      <Premise>
        세 상의 위상은 정확히 0·−120·+120°로 두고 <b>크기만</b> 바꿨어요(실제 불평형은 위상도 틀어져요). 불평형 % 는 NEMA MG 1 정의 — IEC 의 역상분 비율과는 값이 조금 달라요.
        같은 정의로 계산한 값만 기준과 비교해요. 판정 한계는 제조사 매뉴얼·사이트 기준 우선.
      </Premise>
      <Lessons ids={['EL12', 'EL30', 'MN07', 'EL10']} />
    </div>
  );
}
