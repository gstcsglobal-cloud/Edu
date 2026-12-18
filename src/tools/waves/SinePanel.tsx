// 탭 1 — 사인파와 실효값 + 오실로스코프 흉내 (MA13·MA21·EL09·EL30)
import { useState } from 'react';
import { divsPerPeriod, fmt, scopeFreq, shapeAt, SHAPES, waveStats, type Shape } from './waves';
import { COL, Lessons, Out, pathOf, PlayBtn, Premise, Presets, Seg, Slider, Steps, useAnim } from './ui';

const PRESETS = [
  { id: 'kr', label: '220 V · 60 Hz (국내 전원)' },
  { id: 'eu', label: '220 V · 50 Hz' },
  { id: 'el30', label: 'EL30 연습 — 4칸 × 5 ms' },
] as const;

const VDIV = [50, 100, 200] as const;
const VM220 = 220 * Math.SQRT2; // 220 V 실효값의 최댓값 311.1 V
const TDIV = [1, 2, 5, 10] as const;

function Spin({ shape, peak, phase }: { shape: Shape; peak: number; phase: number }) {
  const { t, playing, toggle } = useAnim();
  const turn = 0.5; // 느린 그림: 1초에 반 바퀴
  const a = (t * turn * 2 * Math.PI) % (2 * Math.PI);
  const ph = (phase * Math.PI) / 180;
  const cx = 52, cy = 70, r = 46;
  const box = { left: 116, top: 24, w: 214, h: 92 };
  const ang = a + ph;
  const px = cx + r * Math.cos(ang), py = cy - r * Math.sin(ang);
  const wx = box.left + (box.w * a) / (2 * Math.PI);
  const wy = cy - r * shapeAt(shape, ang);
  return (
    <figure className="wv-fig">
      <svg viewBox="0 0 340 140" className="wv-svg" role="img"
        aria-label={`돌아가는 점의 높이가 그리는 ${SHAPES.find((s) => s.id === shape)?.label}. 위상 ${phase}°`}>
        <line x1={6} y1={cy} x2={334} y2={cy} stroke={COL.grid} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={COL.axis} />
        {shape === 'sine' && <>
          <line x1={cx} y1={cy} x2={px} y2={py} stroke={COL.a} strokeWidth={2.5} />
          <line x1={px} y1={py} x2={wx} y2={py} stroke={COL.axis} strokeDasharray="3 3" />
          <circle cx={px} cy={py} r={4} fill={COL.a} />
        </>}
        <path d={pathOf((x) => shapeAt(shape, x + ph), 0, 2 * Math.PI, box, 1)} fill="none" stroke={COL.a} strokeWidth={2} />
        <circle cx={wx} cy={wy} r={4.5} fill={COL.b} />
        <text x={box.left} y={136} fontSize={11} fill={COL.text}>0</text>
        <text x={box.left + box.w - 26} y={136} fontSize={11} fill={COL.text}>한 주기</text>
        <text x={6} y={14} fontSize={11} fill={COL.text}>최댓값 {fmt(peak, 0)}</text>
      </svg>
      <figcaption className="muted small wv-cap">
        <span>{shape === 'sine' ? '원을 도는 점의 높이 = 사인파 (MA13).' : '같은 최댓값의 다른 모양.'} 느리게 돌린 그림이에요.</span>
        <PlayBtn playing={playing} toggle={toggle} />
      </figcaption>
    </figure>
  );
}

export function SinePanel() {
  const [shape, setShape] = useState<Shape>('sine');
  const [peak, setPeak] = useState(VM220);
  const [f, setF] = useState(50);
  const [phase, setPhase] = useState(0);
  const [vdiv, setVdiv] = useState<number>(100);
  const [tdiv, setTdiv] = useState<number>(5);
  const [ca, setCa] = useState(0);
  const [cb, setCb] = useState(4);

  const s = waveStats(shape, peak, f);
  const pick = (id: string) => {
    setShape('sine'); setPhase(0); setPeak(VM220); setVdiv(100); setTdiv(5); setCa(0);
    if (id === 'kr') { setF(60); setCb(Number(divsPerPeriod(60, 5).toFixed(1))); }
    else { setF(50); setCb(4); }
  };
  const dt = Math.abs(cb - ca) * tdiv; // ms
  const fromCursor = dt > 0 ? 1000 / dt : NaN;
  const per = divsPerPeriod(f, tdiv);

  // 오실로스코프: 가로 10칸 · 세로 8칸
  const W = 340, H = 220, gx = 10, gy = 8;
  const L = 10, T = 6, gw = 320, gh = 208;
  const ph = (phase * Math.PI) / 180;
  const timeSpan = gx * tdiv / 1000; // s
  const yFull = (gy / 2) * vdiv; // 가운데에서 위끝까지 V
  const box = { left: L, top: T, w: gw, h: gh };
  const wave = pathOf((tt) => peak * shapeAt(shape, 2 * Math.PI * f * tt + ph), 0, timeSpan, box, yFull, 400);
  const yOf = (v: number) => T + gh / 2 - (v / yFull) * (gh / 2);
  const xOf = (div: number) => L + (gw * div) / gx;
  const clipped = peak > yFull;

  return (
    <div className="wv-panel">
      <fieldset className="conv-box">
        <legend>파형 고르기</legend>
        <Seg label="파형 모양" value={shape} options={SHAPES.map((x) => ({ v: x.id, label: x.label }))} onChange={setShape} />
        <Presets items={PRESETS} onPick={pick} />
        <Slider label="최댓값 Vm" unit="V" value={peak} min={10} max={400} step={1} onChange={setPeak} hint="가운데 → 꼭대기 (220 V 사인파는 약 311 V)" />
        <Slider label="주파수 f" unit="Hz" value={f} min={1} max={120} step={1} onChange={setF} />
        <Slider label="위상 φ (출발 자리)" unit="°" value={phase} min={-180} max={180} step={5} onChange={setPhase} hint="+ 이면 그만큼 먼저 출발 (앞섬)" />
      </fieldset>

      <Spin shape={shape} peak={peak} phase={phase} />

      <Out items={[
        { k: '주기 T', v: `${fmt(s.T * 1000, 2)} ms` },
        { k: '주파수 f', v: `${fmt(f, 0)} Hz` },
        { k: '최댓값', v: `${fmt(s.peak, 1)} V` },
        { k: '피크–피크', v: `${fmt(s.pp, 1)} V` },
        { k: '실효값 (rms)', v: `${fmt(s.rms, 1)} V` },
        { k: '평균값 (반 주기)', v: `${fmt(s.avgRect, 1)} V` },
        { k: '파고율', v: fmt(s.crest, 3), sub: '최댓값 ÷ 실효값' },
        { k: '파형률', v: fmt(s.form, 3), sub: '실효값 ÷ 평균값' },
      ]} />
      <Steps lines={s.steps} />

      <fieldset className="conv-box">
        <legend>오실로스코프 흉내 (EL30)</legend>
        <p className="muted small wv-p">세로 한 칸 = 몇 V, 가로 한 칸 = 몇 ms. 왼쪽 끝에서 파형이 시작하도록 맞춰 놓았어요(트리거).</p>
        <div className="wv-two">
          <div><span className="calc-label">세로 V/칸</span>
            <Seg label="세로 한 칸의 전압" value={vdiv} options={VDIV.map((v) => ({ v, label: `${v}` }))} onChange={setVdiv} /></div>
          <div><span className="calc-label">가로 ms/칸</span>
            <Seg label="가로 한 칸의 시간" value={tdiv} options={TDIV.map((v) => ({ v, label: `${v}` }))} onChange={setTdiv} /></div>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="wv-svg wv-scope" role="img"
          aria-label={`오실로스코프 화면. ${vdiv} V/칸, ${tdiv} ms/칸. 커서 A ${fmt(ca, 1)}칸, 커서 B ${fmt(cb, 1)}칸`}>
          <rect x={L} y={T} width={gw} height={gh} fill="#fbfcfd" stroke={COL.axis} />
          {Array.from({ length: gx - 1 }, (_, i) => <line key={`x${i}`} x1={xOf(i + 1)} y1={T} x2={xOf(i + 1)} y2={T + gh} stroke={COL.grid} />)}
          {Array.from({ length: gy - 1 }, (_, i) => <line key={`y${i}`} x1={L} y1={T + (gh * (i + 1)) / gy} x2={L + gw} y2={T + (gh * (i + 1)) / gy} stroke={i === gy / 2 - 1 ? COL.axis : COL.grid} />)}
          {s.rms <= yFull && <>
            <line x1={L} y1={yOf(s.rms)} x2={L + gw} y2={yOf(s.rms)} stroke={COL.c} strokeDasharray="6 4" />
            <rect x={L + 2} y={yOf(s.rms) - 17} width={92} height={14} rx={3} fill="#ffffff" opacity={0.85} />
            <text x={L + 5} y={yOf(s.rms) - 6} fontSize={11} fill={COL.c}>실효값 {fmt(s.rms, 0)} V</text>
          </>}
          <path d={wave} fill="none" stroke={COL.a} strokeWidth={2} />
          <line x1={xOf(ca)} y1={T} x2={xOf(ca)} y2={T + gh} stroke={COL.b} strokeWidth={1.5} />
          <line x1={xOf(cb)} y1={T} x2={xOf(cb)} y2={T + gh} stroke={COL.d} strokeWidth={1.5} strokeDasharray="5 3" />
          <text x={xOf(ca) + 3} y={T + 14} fontSize={12} fill={COL.b}>A</text>
          <text x={xOf(cb) + 3} y={T + 28} fontSize={12} fill={COL.d}>B</text>
        </svg>
        {clipped && <p className="warn small" role="status">파형이 화면 밖으로 나가요 — 세로 V/칸을 키워 보세요.</p>}
        <Slider label="커서 A (실선)" unit="칸" value={ca} min={0} max={10} step={0.1} onChange={setCa} />
        <Slider label="커서 B (점선)" unit="칸" value={cb} min={0} max={10} step={0.1} onChange={setCb} />
        <button type="button" className="btn btn-wide" onClick={() => setCb(Math.min(10, Number((ca + per).toFixed(1))))}>B 를 A 에서 한 주기 뒤로 맞추기</button>
        <Out items={[
          { k: '커서 사이 칸', v: `${fmt(Math.abs(cb - ca), 1)} 칸` },
          { k: 'Δt = 칸 × ms/칸', v: `${fmt(dt, 1)} ms` },
          { k: '1 ÷ Δt', v: Number.isFinite(fromCursor) ? `${fmt(fromCursor, 1)} Hz` : '—', sub: '커서가 한 주기일 때 = 주파수' },
          { k: '한 주기 = 몇 칸', v: `${fmt(per, 2)} 칸`, sub: `${fmt(f, 0)} Hz 기준` },
        ]} />
        <p className="muted small wv-p">읽기 예: 한 주기가 4칸 × 5 ms = 20 ms → 1 ÷ 0.020 s = {fmt(scopeFreq(4, 5), 0)} Hz. 60 Hz 라면 16.7 ms ≈ 3.3칸이에요.</p>
      </fieldset>

      <Premise>
        실효값 = 최댓값 ÷ √2 는 <b>사인파만</b>의 식이에요(네모파 1배, 세모파 ÷ √3). 평균값은 반 주기 평균(한 주기 평균은 0).
        오실로스코프는 탐침 배율(×1·×10)을 맞췄다고 봐요. 전원 쪽 측정은 차동 탐침·절연 장비로 — 사이트 절차 우선.
      </Premise>
      <Lessons ids={['MA13', 'MA21', 'EL09', 'EL30']} />
    </div>
  );
}
