// 버니어·마이크로미터 읽기 연습(MD24) — 무작위 눈금을 그려 주고, 읽은 값을 넣으면 채점·풀이.
import { useEffect, useId, useRef, useState } from 'react';
import { LESSON_EXAMPLES, VERNIERS, check, coincident, micBase, microParts, microSteps, randomReading, vernierSteps, vernierTick, type Tool, type VernierType } from './gauge';
import { Seg, Steps } from './ui';

const TOOL_NAME: Record<Tool, string> = { v05: '버니어 0.05', v02: '버니어 0.02', mic: '마이크로 0.01' };
const vt = (t: Tool): VernierType => (t === 'v05' ? '0.05' : '0.02');

export default function TabGauge() {
  const [tool, setTool] = useState<Tool>('v05');
  const [R, setR] = useState(() => randomReading('v05'));
  const [zoom, setZoom] = useState<1 | 2>(1);
  const [input, setInput] = useState('');
  const [res, setRes] = useState<ReturnType<typeof check>>(null);
  const [score, setScore] = useState({ right: 0, tried: 0 });
  const id = useId();

  const load = (t: Tool, r: number) => { setTool(t); setR(r); setInput(''); setRes(null); };
  const submit = () => {
    if (res) return;
    const v = check(tool, R, input);
    if (!v) return;
    setRes(v);
    setScore((s) => ({ right: s.right + (v.ok ? 1 : 0), tried: s.tried + 1 }));
  };

  return (
    <section className="dl-sec" aria-labelledby="dl-g-h">
      <div className="dl-row-between">
        <h2 id="dl-g-h" className="dl-h">눈금을 읽어 mm 로 적어요</h2>
        <span className="small muted" aria-live="polite">맞힘 {score.right} / {score.tried}</span>
      </div>
      <Seg label="공구" value={tool} onChange={(t) => load(t, randomReading(t))} options={(['v05', 'v02', 'mic'] as Tool[]).map((t) => ({ v: t, label: TOOL_NAME[t] }))} />
      <div className="calc-presets dl-presets" aria-label="레슨 예제 바로 넣기">
        {LESSON_EXAMPLES.map((e) => (
          <button key={e.label} type="button" className="chip-btn" onClick={() => load(e.tool, e.R)}>
            <span>{e.label.split(' · ')[0]}</span><span className="chip-sub">{TOOL_NAME[e.tool]}</span>
          </button>
        ))}
      </div>

      <div className="dl-gaugebox">
        {tool === 'mic' ? <MicSvg R={R} zoom={zoom} reveal={!!res} /> : <VernierSvg R={R} t={vt(tool)} zoom={zoom} reveal={!!res} />}
      </div>
      <Seg label="확대" value={zoom} onChange={setZoom} options={[{ v: 1, label: '보통' }, { v: 2, label: '확대(옆으로 밀어 보기)' }]} />

      <div className="dl-answer">
        <label className="conv-field" htmlFor={id}>
          <span className="calc-label">읽은 값</span>
          <span className="conv-input-wrap">
            <input id={id} className="sim-input conv-input" inputMode="decimal" value={input} disabled={!!res}
              onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />
            <span className="conv-unit">mm</span>
          </span>
        </label>
        <button type="button" className="btn btn-primary" disabled={!!res || check(tool, R, input) === null} onClick={submit}>확인</button>
      </div>
      {res && (
        <>
          <p className={`dl-verdict ${res.ok ? 'is-ok' : 'is-bad'}`} role="status">
            <b>{res.ok ? '✓ 맞아요.' : '✗ 다시 봐요.'}</b> 정답 {R.toFixed(2)} mm{!res.ok && ` — ${res.hint}`}
          </p>
          <Steps steps={tool === 'mic' ? microSteps(R) : vernierSteps(R, vt(tool))} />
        </>
      )}
      <button type="button" className="btn btn-wide" onClick={() => load(tool, randomReading(tool))}>새 눈금 →</button>
    </section>
  );
}

/** 버니어 — 위 어미자(1 mm), 아래 아들자. 정답을 본 뒤에는 맞는 선을 주황으로 */
function VernierSvg({ R, t, zoom, reveal }: { R: number; t: VernierType; zoom: 1 | 2; reveal: boolean }) {
  const v = VERNIERS[t];
  const k = zoom === 1 ? 8 : 16; // px/mm
  const start = Math.max(0, Math.floor(R) - 6);
  const end = Math.ceil(R + v.span) + 6;
  const W = (end - start) * k + 20;
  const X = (mm: number) => 10 + (mm - start) * k;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { // 아들자 0 이 보이게 가로 스크롤
    const el = ref.current; if (el) el.scrollLeft = Math.max(0, X(R) - 40);
  }, [R, zoom]); // eslint-disable-line react-hooks/exhaustive-deps
  const co = coincident(R, t).i;
  const labelEvery = t === '0.05' ? 2 : 5; // 0.1 mm 마다 숫자
  const yMain = 46, yV = 50;
  return (
    <div className="dl-scroll" ref={ref}>
      <svg viewBox={`0 0 ${W} 104`} width={W} height={104} role="img" aria-label={`버니어 캘리퍼스 눈금 (최소 눈금 ${t} mm)`}>
        <rect x="0" y="8" width={W} height={yMain - 8} fill="#f8fafc" stroke="#cbd5e1" />
        {Array.from({ length: end - start + 1 }, (_, i) => start + i).map((mm) => {
          const h = mm % 10 === 0 ? 18 : mm % 5 === 0 ? 13 : 8;
          return (
            <g key={mm}>
              <line x1={X(mm)} y1={yMain} x2={X(mm)} y2={yMain - h} stroke="#111827" strokeWidth={1} />
              {mm % 10 === 0 && <text x={X(mm)} y={yMain - 21} fontSize="11" fontWeight="700" textAnchor="middle" fill="#111827">{mm}</text>}
            </g>
          );
        })}
        <rect x={X(R) - 6} y={yV} width={v.span * k + 12} height="46" fill="#eef3fe" stroke="#93c5fd" />
        {Array.from({ length: v.n + 1 }, (_, i) => i).map((i) => {
          const x = X(vernierTick(R, i, t));
          const lab = i % labelEvery === 0;
          const hit = reveal && i === co;
          return (
            <g key={i}>
              <line x1={x} y1={yV} x2={x} y2={yV + (lab ? 14 : 9)} stroke={hit ? '#c2410c' : '#111827'} strokeWidth={hit ? 2.2 : 1} />
              {lab && <text x={x} y={yV + 26} fontSize="10" fontWeight="700" textAnchor="middle" fill={hit ? '#c2410c' : '#1f2937'}>{(i * v.lc / 0.1).toFixed(0)}</text>}
            </g>
          );
        })}
        <text x={X(R) + (v.span * k) / 2} y={yV + 40} fontSize="9" textAnchor="middle" fill="#5b6472">아들자 숫자 1 = 0.1 mm · 어미자 숫자 = mm</text>
      </svg>
    </div>
  );
}

/** 마이크로미터 — 슬리브(위 1 mm, 아래 0.5 mm 눈금)와 심블 둘레 눈금(50 칸) */
function MicSvg({ R, zoom, reveal }: { R: number; zoom: 1 | 2; reveal: boolean }) {
  const base = micBase(R);
  const k = zoom === 1 ? 11 : 20;
  const p = microParts(R);
  const W = 25 * k + 120;
  const X = (mm: number) => 14 + (mm - base) * k;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = ref.current; if (el) el.scrollLeft = Math.max(0, X(R) - 200); }, [R, zoom]); // eslint-disable-line react-hooks/exhaustive-deps
  const yIdx = 60, gap = 10;
  const edge = X(R);
  const ticks: number[] = [];
  for (let h = 0; h <= 50; h++) { const mm = base + h / 2; if (mm <= R + 1e-9) ticks.push(mm); }
  return (
    <div className="dl-scroll" ref={ref}>
      <svg viewBox={`0 0 ${W} 128`} width={W} height={128} role="img" aria-label={`외측 마이크로미터 눈금 (${base}~${base + 25} mm)`}>
        {/* 슬리브 */}
        <rect x="4" y={yIdx - 22} width={edge - 4} height="44" fill="#f8fafc" stroke="#cbd5e1" />
        <line x1="4" y1={yIdx} x2={edge} y2={yIdx} stroke="#111827" strokeWidth="1.2" />
        {ticks.map((mm) => {
          const whole = Math.abs(mm - Math.round(mm)) < 1e-9;
          return (
            <g key={mm}>
              <line x1={X(mm)} y1={yIdx} x2={X(mm)} y2={whole ? yIdx - 10 : yIdx + 8} stroke="#111827" strokeWidth="1.1" />
              {whole && Math.round(mm) % 5 === 0 && <text x={X(mm)} y={yIdx - 13} fontSize="10" fontWeight="700" textAnchor="middle" fill="#111827">{Math.round(mm)}</text>}
            </g>
          );
        })}
        {/* 심블 */}
        <rect x={edge} y={yIdx - 50} width="100" height="100" rx="6" fill="#e2e8f0" stroke="#64748b" />
        <line x1={edge} y1={yIdx - 50} x2={edge} y2={yIdx + 50} stroke="#475569" strokeWidth="2" />
        {Array.from({ length: 11 }, (_, j) => j - 5).map((d) => {
          const tv = (((p.thimble + d) % 50) + 50) % 50;
          const y = yIdx - d * gap;
          const long = tv % 5 === 0;
          const hit = reveal && d === 0;
          return (
            <g key={d}>
              <line x1={edge} y1={y} x2={edge + (long ? 16 : 10)} y2={y} stroke={hit ? '#c2410c' : '#111827'} strokeWidth={hit ? 2 : 1} />
              {long && <text x={edge + 20} y={y + 3.5} fontSize="10" fontWeight="700" fill={hit ? '#c2410c' : '#111827'}>{tv}</text>}
            </g>
          );
        })}
        <text x={edge + 50} y={yIdx + 63} fontSize="9" textAnchor="middle" fill="#5b6472">심블 한 칸 = 0.01 mm</text>
      </svg>
    </div>
  );
}
