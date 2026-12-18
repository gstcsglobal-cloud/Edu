// 작은 추세 그림 — 점은 engine.trendPoints 가 만든다(모양 예시). 글자로 보이는 숫자는 from·to(또는 그 꼬리표)뿐.
import type { TrendSpec } from './engine';
import { trendPoints } from './engine';

const W = 320, H = 132, ML = 10, MR = 10, MT = 26, MB = 26;
const C = { line: '#2563eb', axis: '#9ca3af', band: '#fff7ed', bandLine: '#fdba74', ink: '#1f2937', muted: '#4b5563' };

const num = (v: number) => {
  const [i, f] = String(v).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
};

export function TrendChart({ t }: { t: TrendSpec }) {
  const pts = trendPoints(t);
  const lo = Math.min(...pts), hi = Math.max(...pts);
  const span = hi - lo || 1;
  const pw = W - ML - MR, ph = H - MT - MB;
  const sx = (i: number) => ML + (i / (pts.length - 1)) * pw;
  const sy = (v: number) => MT + (1 - (v - lo) / span) * ph;
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(' ');
  const fromText = t.fromLabel ?? `${num(t.from)} ${t.unit}`;
  const toText = t.toLabel ?? `${num(t.to)} ${t.unit}`;
  const label = t.shape === 'wave'
    ? `${t.title}: ${fromText} 와 ${toText} 사이를 오르내림`
    : t.shape === 'pulse'
      ? `${t.title}: 평소 ${fromText}, ${t.band?.label ?? '구간'} 동안 ${toText}`
      : `${t.title}: ${fromText}에서 ${toText}로`;
  const last = pts.length - 1;

  return (
    <figure className="cs-trend">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {t.band && (
          <g>
            <rect x={ML + t.band.from * pw} y={MT - 4} width={(t.band.to - t.band.from) * pw} height={ph + 8} fill={C.band} stroke={C.bandLine} strokeDasharray="3 3" />
            <text x={ML + ((t.band.from + t.band.to) / 2) * pw} y={MT + ph + 4 - 2} textAnchor="middle" fontSize="10" fill={C.muted}>{t.band.label}</text>
          </g>
        )}
        <line x1={ML} y1={MT + ph + 4} x2={W - MR} y2={MT + ph + 4} stroke={C.axis} />
        {t.shape === 'wave' && (
          <g fontSize="11" fill={C.muted}>
            <line x1={ML} x2={W - MR} y1={sy(t.to)} y2={sy(t.to)} stroke={C.axis} strokeDasharray="3 3" />
            <line x1={ML} x2={W - MR} y1={sy(t.from)} y2={sy(t.from)} stroke={C.axis} strokeDasharray="3 3" />
          </g>
        )}
        <path d={d} fill="none" stroke={C.line} strokeWidth="2.2" strokeLinejoin="round" />
        {t.shape === 'wave' ? (
          <g fontSize="11" fontWeight="700" fill={C.ink}>
            <text x={ML} y={sy(t.to) - 6}>{toText}</text>
            <text x={ML} y={sy(t.from) + 16}>{fromText}</text>
          </g>
        ) : (
          <g fontSize="11" fontWeight="700" fill={C.ink}>
            <circle cx={sx(0)} cy={sy(pts[0])} r="3" fill={C.line} />
            <circle cx={sx(last)} cy={sy(pts[last])} r="3" fill={C.line} />
            <text x={sx(0)} y={sy(pts[0]) + (pts[0] >= (lo + hi) / 2 ? 16 : -8)}>{fromText}</text>
            <text x={sx(last)} y={sy(pts[last]) + (pts[last] >= (lo + hi) / 2 ? 16 : -8)} textAnchor="end">{t.shape === 'pulse' ? fromText : toText}</text>
            {t.shape === 'pulse' && t.band && (
              <text x={ML + ((t.band.from + t.band.to) / 2) * pw} y={sy(t.to) - 8} textAnchor="middle">{toText}</text>
            )}
          </g>
        )}
        {t.xLabels && (
          <g fontSize="10" fill={C.muted}>
            <text x={ML} y={H - 4}>{t.xLabels[0]}</text>
            <text x={W - MR} y={H - 4} textAnchor="end">{t.xLabels[1]}</text>
          </g>
        )}
      </svg>
      <figcaption className="small muted">{t.title} — 모양 예시</figcaption>
    </figure>
  );
}
