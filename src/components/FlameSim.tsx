// 화염 온도 슬라이더 시뮬레이터 — 유량 하나(N2·연료·CDA)를 쓸어 단열 화염 온도·λ 그래프를 그린다.
// 계산은 engine/combustion() 한 곳(lib/flameSim 이 감싼다). 그래프는 실제 픽셀 폭(ResizeObserver)으로 그려 글자가 늘어나지 않는다.
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type RefObject } from 'react';
import { DISSOCIATION_NOTE } from '../engine';
import { fmt, fmtLambda, parseLpm } from '../lib/calcView';
import {
  finiteExtent, gapIntervals, linear, niceDomain, niceTicks, pathD, richIntervals, SIM_BASE, SIM_FLOWS, simAt, sweep, tickCountFor,
  type SimBase, type SimFlow, type SimPoint,
} from '../lib/flameSim';
import { Formula } from './Formula';

export const REAL_BURNER_NOTE = '실제 버너는 복사·열손실로 이보다 훨씬 낮다.';

const FLOW_ORDER: SimFlow[] = ['n2', 'fuel', 'cda'];
const BASE_FIELDS: { key: keyof SimBase; label: string }[] = [
  { key: 'fuel', label: '연료 CH4' },
  { key: 'o2', label: '순산소 O2' },
  { key: 'cda', label: 'CDA (공기)' },
  { key: 'n2', label: 'N2 (희석)' },
];

const show = (v: number) => String(Number(v.toFixed(3)));
const tick = (v: number) => v.toLocaleString('ko-KR', { maximumFractionDigits: 2 });

/** 요소의 실제 폭(px). 숨은 상태(0)에서는 그리지 않는다. */
function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setW(Math.round(el.getBoundingClientRect().width));
    set();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const C = {
  ink: '#1f2937', muted: '#4b5563', axis: '#9ca3af', grid: '#e5e7eb',
  line: '#ea580c', lambda: '#2563eb', rich: '#fee2e2', richInk: '#b91c1c', gap: '#f3f4f6', marker: '#111827',
};

interface ChartProps {
  pts: SimPoint[];
  x: number;
  cur: SimPoint;
  width: number;
  min: number;
  max: number;
  xLabel: string;
  compact: boolean;
  onPick: (x: number) => void;
}

function Charts({ pts, x, cur, width, min, max, xLabel, compact, onPick }: ChartProps) {
  // 한 화면에 시뮬레이터가 둘이어도 무늬·잘림 id 가 겹치지 않게.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const hatch = `fs-hatch-${uid}`, lclip = `fs-lclip-${uid}`;
  const ML = 48, MR = 46;
  const pw = Math.max(80, width - ML - MR);
  const sx = linear(min, max, ML, ML + pw);
  const xt = niceTicks(min, max, tickCountFor(pw, 3));
  const rich = richIntervals(pts);
  const gaps = gapIntervals(pts, (p) => p.K);

  // 온도 그래프
  const tH = compact ? 170 : 210, tTop = 26, tBot = 22;
  const ext = finiteExtent(pts.map((p) => p.K));
  const [k0, k1] = ext ? niceDomain(ext[0], ext[1], 4) : [0, 1];
  const sy = linear(k0, k1, tTop + (tH - tTop - tBot), tTop);
  const kt = niceTicks(k0, k1, 4);
  const ct = niceTicks(k0 - 273.15, k1 - 273.15, 4).filter((c) => c + 273.15 >= k0 - 1e-6 && c + 273.15 <= k1 + 1e-6);
  const yBottom = tH - tBot;

  // λ 그래프 — 0~3 고정(그 위는 잘라 위에 붙인다), ∞ 는 틈.
  const lH = compact ? 86 : 100, lTop = 10, lBot = 38;
  const L1 = 3;
  const sl = linear(0, L1, lH - lBot, lTop);
  const lyBottom = lH - lBot;

  const pick = (e: RPointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const v = min + ((px - ML) / pw) * (max - min);
    onPick(Math.min(max, Math.max(min, v)));
  };
  const handlers = {
    onPointerDown: pick,
    onPointerMove: (e: RPointerEvent<SVGSVGElement>) => { if (e.buttons & 1) pick(e); },
  };
  const mx = sx(Math.min(max, Math.max(min, x)));
  const xTicks = (yAt: number, key: string) => xt.map((v) => (
    <g key={`${key}${v}`}>
      <line x1={sx(v)} y1={yAt} x2={sx(v)} y2={yAt + 4} stroke={C.axis} />
      <text x={sx(v)} y={yAt + 16} fontSize="11" fill={C.muted} textAnchor="middle">{tick(v)}</text>
    </g>
  ));
  const bands = (top: number, bottom: number, key: string, labels: boolean) => (
    <g key={key}>
      {rich.map(([a, b], i) => (
        <g key={`r${i}`}>
          <rect x={sx(a)} y={top} width={Math.max(0, sx(b) - sx(a))} height={bottom - top} fill={C.rich} />
          {labels && sx(b) - sx(a) > 64 && (
            <text x={(sx(a) + sx(b)) / 2} y={top + 13} fontSize="10.5" fontWeight="700" fill={C.richInk} textAnchor="middle">연료 과잉 λ&lt;1</text>
          )}
        </g>
      ))}
      {gaps.map(([a, b], i) => (
        <g key={`g${i}`}>
          <rect x={sx(a)} y={top} width={Math.max(0, sx(b) - sx(a))} height={bottom - top} fill={`url(#${hatch})`} />
          {labels && sx(b) - sx(a) > 70 && (
            <text x={(sx(a) + sx(b)) / 2} y={(top + bottom) / 2 + 4} fontSize="10.5" fill={C.muted} textAnchor="middle">계산 범위 밖</text>
          )}
        </g>
      ))}
    </g>
  );

  return (
    <div className="sim-charts">
      <svg width={width} height={tH} viewBox={`0 0 ${width} ${tH}`} role="img" className="sim-svg" {...handlers}
        aria-label={`단열 화염 온도 그래프: ${xLabel} ${tick(min)}~${tick(max)} LPM. 현재 ${tick(x)} LPM 에서 ${fmt(cur.K, 0)} K`}>
        <defs>
          <pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill={C.gap} />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#d1d5db" strokeWidth="2" />
          </pattern>
        </defs>
        {bands(tTop, yBottom, 't', true)}
        {kt.map((v) => (
          <g key={`k${v}`}>
            <line x1={ML} y1={sy(v)} x2={ML + pw} y2={sy(v)} stroke={C.grid} />
            <text x={ML - 6} y={sy(v) + 4} fontSize="11" fill={C.muted} textAnchor="end">{tick(v)}</text>
          </g>
        ))}
        {ct.map((c) => (
          <g key={`c${c}`}>
            <line x1={ML + pw} y1={sy(c + 273.15)} x2={ML + pw + 4} y2={sy(c + 273.15)} stroke={C.axis} />
            <text x={ML + pw + 7} y={sy(c + 273.15) + 4} fontSize="11" fill={C.muted}>{tick(c)}</text>
          </g>
        ))}
        <text x={ML - 6} y={14} fontSize="11.5" fontWeight="700" fill={C.ink} textAnchor="end">K</text>
        <text x={ML + pw + 7} y={14} fontSize="11.5" fontWeight="700" fill={C.ink}>°C</text>
        <text x={ML + pw / 2} y={14} fontSize="11.5" fontWeight="700" fill={C.ink} textAnchor="middle">단열 화염 온도</text>
        <line x1={ML} y1={yBottom} x2={ML + pw} y2={yBottom} stroke={C.axis} />
        <line x1={ML} y1={tTop} x2={ML} y2={yBottom} stroke={C.axis} />
        <line x1={ML + pw} y1={tTop} x2={ML + pw} y2={yBottom} stroke={C.axis} />
        {ext && <path d={pathD(pts, (p) => p.K, (p) => sx(p.x), sy)} fill="none" stroke={C.line} strokeWidth="2.5" strokeLinejoin="round" />}
        {!ext && <text x={ML + pw / 2} y={(tTop + yBottom) / 2} fontSize="12" fill={C.muted} textAnchor="middle">이 범위는 모두 계산 범위 밖</text>}
        <line x1={mx} y1={tTop} x2={mx} y2={yBottom} stroke={C.marker} strokeDasharray="3 3" />
        {Number.isFinite(cur.K) && ext && <circle cx={mx} cy={sy(cur.K)} r="5" fill="#fff" stroke={C.line} strokeWidth="2.5" />}
      </svg>

      <svg width={width} height={lH} viewBox={`0 0 ${width} ${lH}`} role="img" className="sim-svg" {...handlers}
        aria-label={`공기비 λ 그래프. 현재 λ ${fmtLambda(cur.lambda)}`}>
        <defs>
          <clipPath id={lclip}><rect x={ML} y={lTop - 2} width={pw} height={lyBottom - lTop + 2} /></clipPath>
        </defs>
        {bands(lTop, lyBottom, 'l', false)}
        {[0, 1, 2, 3].map((v) => (
          <g key={`l${v}`}>
            <line x1={ML} y1={sl(v)} x2={ML + pw} y2={sl(v)} stroke={v === 1 ? '#6b7280' : C.grid} strokeDasharray={v === 1 ? '4 3' : undefined} />
            <text x={ML - 6} y={sl(v) + 4} fontSize="11" fill={C.muted} textAnchor="end">{v}</text>
          </g>
        ))}
        <text x={ML + pw + 6} y={sl(1) + 4} fontSize="10.5" fill={C.muted}>이론</text>
        <text x={14} y={(lTop + lyBottom) / 2 + 4} fontSize="12" fontWeight="700" fill={C.ink} textAnchor="middle">λ</text>
        <line x1={ML} y1={lyBottom} x2={ML + pw} y2={lyBottom} stroke={C.axis} />
        <line x1={ML} y1={lTop} x2={ML} y2={lyBottom} stroke={C.axis} />
        <path clipPath={`url(#${lclip})`} d={pathD(pts, (p) => p.lambda, (p) => sx(p.x), (v) => sl(Math.min(v, L1 + 0.2)))} fill="none" stroke={C.lambda} strokeWidth="2" />
        <line x1={mx} y1={lTop} x2={mx} y2={lyBottom} stroke={C.marker} strokeDasharray="3 3" />
        {Number.isFinite(cur.lambda) && cur.lambda <= L1 && <circle cx={mx} cy={sl(cur.lambda)} r="4" fill="#fff" stroke={C.lambda} strokeWidth="2" />}
        {xTicks(lyBottom, 'x')}
        <text x={ML + pw / 2} y={lH - 4} fontSize="11.5" fontWeight="700" fill={C.ink} textAnchor="middle">{xLabel} 유량 (LPM)</text>
      </svg>
    </div>
  );
}

export function FlameSim({ compact = false }: { compact?: boolean }) {
  const [draft, setDraft] = useState<Record<keyof SimBase, string>>(() => ({
    fuel: show(SIM_BASE.fuel), o2: show(SIM_BASE.o2), cda: show(SIM_BASE.cda), n2: show(SIM_BASE.n2),
  }));
  const base: SimBase = { fuel: parseLpm(draft.fuel), o2: parseLpm(draft.o2), cda: parseLpm(draft.cda), n2: parseLpm(draft.n2) };
  const [flow, setFlow] = useState<SimFlow>('n2');
  const spec = SIM_FLOWS[flow];
  const [x, setX] = useState<number>(SIM_BASE.n2);
  const [ref, width] = useWidth<HTMLDivElement>();

  const pts = useMemo(
    () => sweep(base, flow, spec.min, spec.max, 160),
    [base.fuel, base.o2, base.cda, base.n2, flow, spec.min, spec.max], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const cur = simAt(base, flow, x);

  const choose = (f: SimFlow) => {
    setFlow(f);
    const s = SIM_FLOWS[f];
    setX(Math.min(s.max, Math.max(s.min, base[f])));
  };
  const plain = (t: string) => t.replace(/ \(.*\)$/, '');

  return (
    <div className={`sim${compact ? ' sim-compact' : ''}`} data-noswipe>
      <div className="sim-row">
        <span className="sim-q">무엇을 바꿔 볼까요?</span>
        <div className="seg seg-sm" role="radiogroup" aria-label="슬라이더로 바꿀 유량">
          {FLOW_ORDER.map((f) => (
            <button key={f} type="button" role="radio" aria-checked={flow === f}
              className={`seg-btn${flow === f ? ' on' : ''}`} onClick={() => choose(f)}>
              <Formula text={plain(SIM_FLOWS[f].label).replace('연료 ', '')} />
            </button>
          ))}
        </div>
      </div>

      {!compact && (
        <div className="calc-inputs sim-base">
          {BASE_FIELDS.map((f) => (
            <label key={f.key} className="calc-field">
              <span className="calc-label"><Formula text={f.label} /> <span className="muted">LPM</span></span>
              {f.key === flow ? (
                <span className="sim-slot">슬라이더로 바꿈</span>
              ) : (
                <input className="sim-input" inputMode="decimal" type="text" value={draft[f.key]} aria-label={`${f.label} LPM`}
                  onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} />
              )}
            </label>
          ))}
        </div>
      )}
      {!compact && (
        <button type="button" className="chip-btn sim-reset" onClick={() => {
          setDraft({ fuel: show(SIM_BASE.fuel), o2: show(SIM_BASE.o2), cda: show(SIM_BASE.cda), n2: show(SIM_BASE.n2) });
          setX(Math.min(spec.max, Math.max(spec.min, SIM_BASE[flow])));
        }}>
          <Formula text="메탄-공기 이론비로 (CH4 10 · CDA 95.24)" />
        </button>
      )}

      <label className="sim-slider">
        <span><Formula text={spec.label} /> <b className="num">{tick(x)}</b> LPM</span>
        <input type="range" min={spec.min} max={spec.max} step={spec.step} value={x}
          aria-label={`${spec.label} 유량 LPM`} onChange={(e) => setX(Number(e.target.value))} />
      </label>

      <dl className="sim-read" aria-live="polite">
        <div><dt>λ</dt><dd data-testid="sim-lambda">{fmtLambda(cur.lambda)}</dd></div>
        <div className="sim-hot"><dt>화염 온도</dt><dd data-testid="sim-K">{fmt(cur.K, 0)}{Number.isFinite(cur.K) && <small> K</small>}
          {Number.isFinite(cur.C) && <span className="sim-c">{fmt(cur.C, 0)} °C</span>}</dd></div>
        <div><dt>화력</dt><dd>{fmt(cur.kW, 2)} <small>kW</small></dd></div>
        <div><dt>배기(wet)</dt><dd>{fmt(cur.exhaust, 1)}{Number.isFinite(cur.exhaust) && <small> LPM</small>}</dd></div>
      </dl>

      <div ref={ref} className="sim-chart-wrap">
        {width > 0 && (
          <Charts pts={pts} x={x} cur={cur} width={width} min={spec.min} max={spec.max} xLabel={plain(spec.label)}
            compact={compact} onPick={(v) => setX(Number((Math.round(v / spec.step) * spec.step).toFixed(3)))} />
        )}
      </div>
      <p className="muted small sim-legend">
        <span className="sim-key"><span className="sw sw-rich" aria-hidden="true" /> 연료 과잉(λ&lt;1)</span>
        <span className="sim-key"><span className="sw sw-gap" aria-hidden="true" /> 계산 범위 밖(0 이 아님)</span>
        <span className="sim-key">그래프를 눌러도 움직여요</span>
      </p>

      <p className="calc-note warn small">{DISSOCIATION_NOTE} <b>{REAL_BURNER_NOTE}</b></p>
      {compact && <a className="btn btn-wide" href="#/sim">시뮬레이터 크게 열기</a>}
    </div>
  );
}
