// 새 탭들(P–V·과정·T–s·다단·c_p)이 같이 쓰는 SVG 축 — 습공기 선도와 같은 색·글자 크기.
import type { ReactNode } from 'react';

/** 1·2·2.5·5 × 10ⁿ 중 x 이상인 가장 작은 값 */
export function niceMax(x: number): number {
  if (!(x > 0) || !Number.isFinite(x)) return 1;
  const e = 10 ** Math.floor(Math.log10(x));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * e >= x * 0.999999) return m * e;
  return 10 * e;
}
/** lo ~ hi 사이 눈금 4–6 개 */
export function ticks(lo: number, hi: number, want = 5): number[] {
  const span = hi - lo;
  if (!(span > 0)) return [lo];
  const raw = span / want, e = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * e).find((s) => s >= raw) ?? 10 * e;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : Number(v.toPrecision(12)));
  return out;
}
const lab = (v: number) => {
  const a = Math.abs(v);
  const s = a >= 1000 ? Math.round(v).toLocaleString('ko-KR') : String(Number(v.toPrecision(4)));
  return s.replace('-', '−');
};

export interface Frame { W: number; H: number; ML: number; MR: number; MT: number; MB: number; x0: number; x1: number; y0: number; y1: number }
export function scales(fr: Frame) {
  const sx = (x: number) => fr.ML + ((x - fr.x0) / (fr.x1 - fr.x0)) * (fr.W - fr.ML - fr.MR);
  const sy = (y: number) => fr.MT + (1 - (y - fr.y0) / (fr.y1 - fr.y0)) * (fr.H - fr.MT - fr.MB);
  const ix = (px: number) => fr.x0 + ((px - fr.ML) / (fr.W - fr.ML - fr.MR)) * (fr.x1 - fr.x0);
  const iy = (py: number) => fr.y0 + (1 - (py - fr.MT) / (fr.H - fr.MT - fr.MB)) * (fr.y1 - fr.y0);
  const path = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' ');
  return { sx, sy, ix, iy, path };
}

/** 격자·눈금·축 이름. 그림 몸통은 children 으로 */
export function Axes({ fr, xLabel, yLabel, children, xt, yt }: { fr: Frame; xLabel: string; yLabel: string; children?: ReactNode; xt?: number[]; yt?: number[] }) {
  const { sx, sy } = scales(fr);
  const X = xt ?? ticks(fr.x0, fr.x1), Y = yt ?? ticks(fr.y0, fr.y1);
  return (
    <>
      {X.map((v) => <line key={`gx${v}`} x1={sx(v)} y1={fr.MT} x2={sx(v)} y2={fr.H - fr.MB} stroke="#e3e7ec" />)}
      {Y.map((v) => <line key={`gy${v}`} x1={fr.ML} y1={sy(v)} x2={fr.W - fr.MR} y2={sy(v)} stroke="#e3e7ec" />)}
      {children}
      <line x1={fr.ML} y1={fr.H - fr.MB} x2={fr.W - fr.MR} y2={fr.H - fr.MB} stroke="#5b6472" />
      <line x1={fr.ML} y1={fr.MT} x2={fr.ML} y2={fr.H - fr.MB} stroke="#5b6472" />
      {X.map((v) => <text key={`tx${v}`} x={sx(v)} y={fr.H - fr.MB + 13} fontSize="10" textAnchor="middle" fill="#5b6472">{lab(v)}</text>)}
      {Y.map((v) => <text key={`ty${v}`} x={fr.ML - 4} y={sy(v) + 3} fontSize="10" textAnchor="end" fill="#5b6472">{lab(v)}</text>)}
      <text x={(fr.ML + fr.W - fr.MR) / 2} y={fr.H - 4} fontSize="10" textAnchor="middle" fill="#5b6472">{xLabel}</text>
      <text x={fr.ML - 4} y={fr.MT - 8} fontSize="10" textAnchor="start" fill="#5b6472">{yLabel}</text>
    </>
  );
}

/** 오른쪽 위 범례 — 색만으로 구분하지 않게 선 모양과 글자를 같이 */
export function Legend({ x, y, items }: { x: number; y: number; items: { label: string; color: string; dash?: string; dot?: boolean }[] }) {
  return (
    <g>
      <rect x={x - 4} y={y - 10} width={92} height={items.length * 13 + 6} rx="4" fill="#fff" fillOpacity="0.9" stroke="#e3e7ec" />
      {items.map((it, i) => (
        <g key={it.label}>
          {it.dot ? <circle cx={x + 8} cy={y + i * 13 - 3} r="3.5" fill={it.color} />
            : <line x1={x} y1={y + i * 13 - 3} x2={x + 16} y2={y + i * 13 - 3} stroke={it.color} strokeWidth="2" strokeDasharray={it.dash} />}
          <text x={x + 20} y={y + i * 13} fontSize="9.5" fill={it.color} fontWeight="700">{it.label}</text>
        </g>
      ))}
    </g>
  );
}

export const C = { blue: '#2563eb', orange: '#c2410c', green: '#15803d', red: '#b91c1c', ink: '#1f2937', purple: '#7c3aed', grey: '#5b6472' } as const;
