// 탭 — 로그 눈금 점 찍기(MA05): 값이 로그 눈금 어디쯤인지 손가락(또는 화살표 키)으로 찍는다.
import { useMemo, useRef, useState } from 'react';
import { decadeError, f, g, logGrade, sup } from './calc';
import { rng } from './quiz';
import { Fig, Handle } from './plot';
import { Seg, Verdict } from './ui';

interface AxisDef { id: string; label: string; name: string; unit: string; e0: number; e1: number; ph?: boolean }
const AXES: readonly AxisDef[] = [
  { id: 'leak', label: '리크율', name: '리크율', unit: 'mbar·L/s', e0: -10, e1: -2 },
  { id: 'ppm', label: '농도 ppm', name: '농도', unit: 'ppm', e0: -1, e1: 6 },
  { id: 'h', label: '[H⁺]·pH', name: '[H⁺]', unit: 'mol/L', e0: -12, e1: 0, ph: true },
];
const MANT = [1, 1.5, 2, 3, 5, 7] as const;
const ROUND = 6;
const X0 = 18, X1 = 322, AY = 62, FW = 340, FH = 112;

/** 3×10⁻⁶ · 10⁴ · 0.5 처럼 */
export function sci(v: number): string {
  const e = Math.floor(Math.log10(v) + 1e-9);
  const m = Number((v / 10 ** e).toPrecision(2));
  if (e >= -2 && e <= 4) return f(v, 4);
  return m === 1 ? `10${sup(e)}` : `${g(m, 2).replace(/\.0$/, '')}×10${sup(e)}`;
}

function targets(ax: AxisDef, seed: number): number[] {
  const next = rng(seed);
  const out: number[] = [];
  while (out.length < ROUND) {
    const e = ax.e0 + Math.floor(next() * (ax.e1 - ax.e0));
    const v = MANT[Math.floor(next() * MANT.length)] * 10 ** e;
    if (!out.some((o) => Math.abs(Math.log10(o / v)) < 0.3)) out.push(Number(v.toPrecision(3)));
  }
  return out;
}

export default function TabLog() {
  const [axId, setAxId] = useState('leak');
  const ax = AXES.find((a) => a.id === axId)!;
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const list = useMemo(() => targets(ax, seed), [ax, seed]);
  const [idx, setIdx] = useState(0);
  const [lv, setLv] = useState<number>((ax.e0 + ax.e1) / 2);
  const [shown, setShown] = useState(false);
  const [pts, setPts] = useState<number[]>([]);
  const svg = useRef<SVGSVGElement>(null);

  const px = (l: number) => X0 + ((l - ax.e0) / (ax.e1 - ax.e0)) * (X1 - X0);
  const inv = (x: number) => ax.e0 + ((x - X0) / (X1 - X0)) * (ax.e1 - ax.e0);
  const clampL = (l: number) => Math.min(ax.e1, Math.max(ax.e0, Math.round(l * 100) / 100));
  const target = list[idx];
  const placed = 10 ** lv;
  const err = decadeError(placed, target);
  const grade = logGrade(err);
  const total = pts.reduce((a, b) => a + b, 0);
  const finished = shown && idx === ROUND - 1;

  const reset = (id: string) => { const a = AXES.find((z) => z.id === id)!; setAxId(id); setSeed(Math.floor(Math.random() * 1e9)); setIdx(0); setPts([]); setShown(false); setLv((a.e0 + a.e1) / 2); };
  const confirm = () => { if (!shown) { setShown(true); setPts((p) => [...p, grade.pts]); } };
  const next = () => { setIdx(idx + 1); setShown(false); };
  const move = (l: number) => { if (!shown) setLv(clampL(l)); };

  const decades: number[] = [];
  for (let e = ax.e0; e <= ax.e1; e++) decades.push(e);

  return (
    <section className="mth-sec" aria-labelledby="mth-l-h">
      <h2 id="mth-l-h" className="mth-h">로그 눈금 — 이 값은 어디쯤?</h2>
      <Seg label="눈금 고르기" value={axId} options={AXES.map((a) => ({ v: a.id, label: a.label }))} onChange={reset} />
      <div className="mth-meta" aria-live="polite"><span>{idx + 1} / {ROUND}</span><span>점수 {total} / {ROUND * 3}</span></div>
      <p className="mth-q">{ax.name} <b>{sci(target)}</b> {ax.unit}{ax.ph ? ` (pH ${f(-Math.log10(target), 2)})` : ''} 를 찍어 보세요</p>
      <Fig title={`${ax.name} 로그 눈금 — 찍은 값 ${sci(Number(placed.toPrecision(2)))} ${ax.unit}`} svgRef={svg} w={FW} h={FH}
        onBgPointer={(p) => move(inv(p.x))}
        caption="눈금을 누르면 그 자리로, 점은 끌거나 화살표 키(Shift = 크게)로 옮겨요. 큰 눈금은 10배씩, 작은 눈금은 2·3·…·9.">
        <rect x={0} y={0} width={FW} height={FH} className="mth-tapzone" fill="transparent" />
        <line x1={X0} x2={X1} y1={AY} y2={AY} className="mth-axis" />
        {decades.map((e) => (
          <g key={e} aria-hidden="true">
            <line x1={px(e)} x2={px(e)} y1={AY - 10} y2={AY + 10} className="mth-axis" />
            <text x={px(e)} y={AY + 24} textAnchor="middle" className="mth-tick">{ax.ph ? f(-e, 0) : `10${sup(e)}`}</text>
            {e < ax.e1 && [2, 3, 4, 5, 6, 7, 8, 9].map((m) => <line key={m} x1={px(e + Math.log10(m))} x2={px(e + Math.log10(m))} y1={AY - 5} y2={AY + 5} className="mth-axis" />)}
          </g>
        ))}
        {ax.ph && <text x={X0} y={AY + 38} className="mth-albl" aria-hidden="true">pH 눈금(위는 [H⁺] 10배 간격)</text>}
        {shown && (
          <g aria-hidden="true">
            <path d={`M${px(Math.log10(target))},${AY + 6} l-7,12 h14 z`} fill="var(--ok)" />
            <text x={px(Math.log10(target))} y={AY + 44} textAnchor="middle" className="mth-lbl">정답</text>
          </g>
        )}
        <Handle svgRef={svg} x={px(lv)} y={AY - 22} label={`${ax.name} 찍을 자리`} valueText={`${sci(Number(placed.toPrecision(2)))} ${ax.unit}`}
          now={lv} min={ax.e0} max={ax.e1} orientation="horizontal"
          onDrag={(p) => move(inv(p.x))} onKey={(dx, dy, big) => move(lv + (dx || dy) * (big ? 0.5 : 0.05))} />
        <line x1={px(lv)} x2={px(lv)} y1={AY - 14} y2={AY} stroke="var(--accent)" strokeWidth={2} aria-hidden="true" />
      </Fig>
      <p className="muted small" style={{ margin: 0 }}>지금 찍은 값 ≈ <b>{sci(Number(placed.toPrecision(2)))}</b> {ax.unit}</p>
      {!shown
        ? <button type="button" className="btn btn-wide" onClick={confirm}>여기로 찍기</button>
        : (
          <>
            <Verdict tone={grade.pts === 3 ? 'ok' : grade.pts > 0 ? 'mid' : 'bad'}>
              {grade.label} (+{grade.pts}점) — {f(err, 2)} 자릿수, 곧 {g(grade.factor, 2)}배 어긋났어요.
            </Verdict>
            <p className="muted small" style={{ margin: 0 }}>
              {sci(target)} 은 10{sup(Math.floor(Math.log10(target) + 1e-9))} 에서 한 칸의 {f((Math.log10(target) - Math.floor(Math.log10(target) + 1e-9)) * 100, 1)} % 자리(log 값의 소수 부분)예요. 2는 30 %, 5는 70 % 자리.
            </p>
            {!finished
              ? <button type="button" className="btn btn-wide" onClick={next}>다음 값</button>
              : (
                <>
                  <Verdict tone={total >= ROUND * 2 ? 'ok' : 'mid'}>한 판 끝 — {ROUND * 3}점 중 {total}점</Verdict>
                  <button type="button" className="btn btn-wide" onClick={() => reset(axId)}>새 판</button>
                </>
              )}
          </>
        )}
    </section>
  );
}
