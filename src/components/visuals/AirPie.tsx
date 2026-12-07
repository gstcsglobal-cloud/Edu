import { Formula } from '../Formula';

// 공기 조성(건조 공기, 부피 %) 도넛 — 작은 조각(Ar·CO2)은 그림에선 실처럼 얇아서 범례에 수치로 밝힌다.
const PARTS = [
  { name: 'N2', label: '질소', v: 78.08, color: '#3b82f6' },
  { name: 'O2', label: '산소', v: 20.95, color: '#ef4444' },
  { name: 'Ar', label: '아르곤', v: 0.93, color: '#c084fc' },
  { name: 'CO2', label: '이산화탄소', v: 0.04, color: '#94a3b8' },
];

export function AirPie() {
  const r = 70, c = 2 * Math.PI * r;
  const total = PARTS.reduce((s, p) => s + p.v, 0);
  let acc = 0;
  return (
    <div className="viz viz-pie">
      <svg viewBox="0 0 200 200" width="200" height="200" role="img" aria-label="공기 조성: 질소 78.08%, 산소 20.95%, 아르곤 0.93%, 이산화탄소 0.04%">
        <g transform="rotate(-90 100 100)">
          {PARTS.map((p) => {
            const len = (p.v / total) * c;
            const el = (
              <circle key={p.name} cx="100" cy="100" r={r} fill="none" stroke={p.color} strokeWidth="34"
                strokeDasharray={`${Math.max(len, 0.6)} ${c}`} strokeDashoffset={-acc} />
            );
            acc += len;
            return el;
          })}
        </g>
        <text x="100" y="96" textAnchor="middle" fontSize="15" fill="#e2e8f0" fontWeight="700">공기</text>
        <text x="100" y="116" textAnchor="middle" fontSize="11" fill="#94a3b8">부피 %</text>
      </svg>
      <ul className="legend">
        {PARTS.map((p) => (
          <li key={p.name}>
            <span className="swatch" style={{ background: p.color }} />
            <span className="legend-name"><Formula text={p.name} /> {p.label}</span>
            <span className="legend-val">{p.v.toFixed(2)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
