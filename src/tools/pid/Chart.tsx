// PV·SP(위) 와 MV(아래) 시간 그래프 — SVG 손그림. 실제 픽셀 폭으로 그려 글자가 늘어나지 않는다.
import type { SimResult } from './pidSim';

const C = {
  ink: '#1f2937', muted: '#4b5563', axis: '#9ca3af', grid: '#e5e7eb',
  pv: '#2563eb', sp: '#111827', mv: '#c2410c', band: '#eef3fe', event: '#6b7280', onoff: '#9ca3af',
};

const tk = (v: number) => v.toLocaleString('ko-KR', { maximumFractionDigits: 2 });

export function niceTicks(lo: number, hi: number, n: number): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / Math.max(1, n);
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  const step = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

interface Props {
  res: SimResult;
  width: number;
  events: { t: number; label: string }[];
  /** ON/OFF 의 켜는 점·끄는 점 표시용(간격 % — null 이면 안 그림) */
  gap: number | null;
}

export function PidChart({ res, width, events, gap }: Props) {
  const ML = 40, MR = 12;
  const pw = Math.max(80, width - ML - MR);
  const T = res.t[res.t.length - 1] || 1;
  const sx = (t: number) => ML + (t / T) * pw;
  const xt = niceTicks(0, T, Math.max(2, Math.floor(pw / 70)));

  // 위: PV·SP — 둘 다 들어오게 범위를 잡고, 위아래로 조금 띄운다.
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < res.t.length; i++) {
    lo = Math.min(lo, res.pv[i], res.sp[i]); hi = Math.max(hi, res.pv[i], res.sp[i]);
  }
  if (gap != null) {
    for (const s of res.sp) { lo = Math.min(lo, s - gap / 2); hi = Math.max(hi, s + gap / 2); }
  }
  if (!(hi - lo > 1)) { const mid = (hi + lo) / 2 || 50; lo = mid - 1; hi = mid + 1; }
  const pad = (hi - lo) * 0.08;
  const yt = niceTicks(lo - pad, hi + pad, 4);
  const y0 = Math.min(lo - pad, yt[0]), y1 = Math.max(hi + pad, yt[yt.length - 1]);
  const H1 = 200, top1 = 24, bot1 = 8;
  const sy = (v: number) => top1 + (1 - (v - y0) / (y1 - y0)) * (H1 - top1 - bot1);

  const H2 = 118, top2 = 22, bot2 = 34;
  const sm = (v: number) => top2 + (1 - v / 100) * (H2 - top2 - bot2);

  // 점이 많으면 화면 폭의 약 2배로 솎는다(그림 모양은 그대로).
  const stride = Math.max(1, Math.floor(res.t.length / Math.max(200, pw * 2)));
  const pathOf = (ys: number[], f: (v: number) => number, step = false) => {
    let d = '';
    for (let i = 0; i < res.t.length; i += stride) {
      const x = sx(res.t[i]).toFixed(1), y = f(ys[i]).toFixed(1);
      if (!d) d = `M${x},${y}`;
      else d += step ? `H${x}V${y}` : `L${x},${y}`;
    }
    const L = res.t.length - 1;
    if (L % stride !== 0) d += step ? `H${sx(res.t[L]).toFixed(1)}V${f(ys[L]).toFixed(1)}` : `L${sx(res.t[L]).toFixed(1)},${f(ys[L]).toFixed(1)}`;
    return d;
  };
  // SP·MV(ON/OFF) 는 계단 — 수평·수직으로 잇는다. SP 는 점이 적으니 솎지 않고 바뀌는 곳만.
  let spD = `M${sx(0)},${sy(res.sp[0])}`;
  for (let i = 1; i < res.t.length; i++) if (res.sp[i] !== res.sp[i - 1]) spD += `H${sx(res.t[i]).toFixed(1)}V${sy(res.sp[i]).toFixed(1)}`;
  spD += `H${sx(T).toFixed(1)}`;

  const isOnOff = res.on.length > 0;
  const xTicks = (yAt: number) => xt.map((v) => (
    <g key={`x${v}`}>
      <line x1={sx(v)} y1={yAt} x2={sx(v)} y2={yAt + 4} stroke={C.axis} />
      <text x={sx(v)} y={yAt + 16} fontSize="11" fill={C.muted} textAnchor="middle">{tk(v)}</text>
    </g>
  ));
  const eventLines = (a: number, b: number, labels: boolean) => events.map((e) => (
    <g key={`e${e.t}${labels}`}>
      <line x1={sx(e.t)} y1={a} x2={sx(e.t)} y2={b} stroke={C.event} strokeDasharray="2 3" />
      {labels && <text x={Math.min(sx(e.t) + 3, ML + pw - 40)} y={a - 6} fontSize="10.5" fontWeight="700" fill={C.muted}>{e.label}</text>}
    </g>
  ));

  // 켜는 점·끄는 점 띠(ON/OFF): SP 마다 SV ± 간격/2
  const bands: { a: number; b: number; s: number }[] = [];
  if (gap != null) {
    let start = 0;
    for (let i = 1; i <= res.t.length; i++) {
      if (i === res.t.length || res.sp[i] !== res.sp[start]) {
        bands.push({ a: res.t[start], b: res.t[Math.min(i, res.t.length - 1)], s: res.sp[start] });
        start = i;
      }
    }
  }

  return (
    <div className="pid-charts">
      <svg width={width} height={H1} viewBox={`0 0 ${width} ${H1}`} role="img" className="sim-svg pid-svg"
        aria-label={`PV 와 SP 시간 그래프, 0~${tk(T)} s. 끝 PV ${tk(Number(res.pv[res.pv.length - 1].toFixed(2)))} %, 끝 SP ${tk(res.sp[res.sp.length - 1])} %`}>
        {bands.map((b, i) => (
          <rect key={`b${i}`} x={sx(b.a)} y={sy(b.s + gap! / 2)} width={Math.max(0, sx(b.b) - sx(b.a))}
            height={Math.max(0, sy(b.s - gap! / 2) - sy(b.s + gap! / 2))} fill={C.band} />
        ))}
        {yt.map((v) => (
          <g key={`y${v}`}>
            <line x1={ML} y1={sy(v)} x2={ML + pw} y2={sy(v)} stroke={C.grid} />
            <text x={ML - 5} y={sy(v) + 4} fontSize="11" fill={C.muted} textAnchor="end">{tk(v)}</text>
          </g>
        ))}
        <text x={4} y={13} fontSize="11.5" fontWeight="700" fill={C.ink}>PV·SP %</text>
        <line x1={ML} y1={top1} x2={ML} y2={H1 - bot1} stroke={C.axis} />
        {eventLines(top1, H1 - bot1, true)}
        <path d={spD} fill="none" stroke={C.sp} strokeWidth="1.6" strokeDasharray="6 4" />
        <path d={pathOf(res.pv, sy)} fill="none" stroke={C.pv} strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <svg width={width} height={H2} viewBox={`0 0 ${width} ${H2}`} role="img" className="sim-svg pid-svg"
        aria-label={`출력 MV 시간 그래프 0~100 %. 끝 MV ${tk(Number(res.mv[res.mv.length - 1].toFixed(1)))} %`}>
        {[0, 50, 100].map((v) => (
          <g key={`m${v}`}>
            <line x1={ML} y1={sm(v)} x2={ML + pw} y2={sm(v)} stroke={v === 50 ? C.grid : '#d1d5db'} />
            <text x={ML - 5} y={sm(v) + 4} fontSize="11" fill={C.muted} textAnchor="end">{v}</text>
          </g>
        ))}
        <text x={4} y={13} fontSize="11.5" fontWeight="700" fill={C.ink}>MV(출력) %</text>
        <line x1={ML} y1={top2} x2={ML} y2={H2 - bot2} stroke={C.axis} />
        <line x1={ML} y1={H2 - bot2} x2={ML + pw} y2={H2 - bot2} stroke={C.axis} />
        {eventLines(top2, H2 - bot2, false)}
        <path d={pathOf(res.mv, sm, isOnOff)} fill="none" stroke={C.mv} strokeWidth="1.8" strokeLinejoin="round" />
        {xTicks(H2 - bot2)}
        <text x={ML + pw / 2} y={H2 - 3} fontSize="11.5" fontWeight="700" fill={C.ink} textAnchor="middle">시간 (s)</text>
      </svg>
    </div>
  );
}
