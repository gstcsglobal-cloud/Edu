// 같은 열 1 kJ, 같은 질량 100 g 이어도 비열이 다르면 온도 상승이 다르다. ΔT = Q / (m·c).
// 물 c = 4.18 J/(g·K) → 1000/(100×4.18) = 2.39 K ≈ 2.4 K · 쇠 c = 0.45 J/(g·K) → 1000/(100×0.45) = 22.2 K ≈ 22 K
// (비열: 25 °C 부근 표준 교과서 값, 물 4.18 · 철 0.449).
const Q = 1000, M = 100;
const ITEMS = [
  { name: '물 100 g', c: 4.18, color: '#0369a1' },
  { name: '쇠 100 g', c: 0.45, color: '#c2410c' },
];

export function HeatVsTemp() {
  const maxDT = 25;
  return (
    <div className="viz">
      <svg viewBox="0 0 320 230" width="320" role="img" aria-label="같은 1 kJ 을 받아도 물 100 g 은 2.4 K, 쇠 100 g 은 약 22 K 오른다">
        <text x="160" y="16" textAnchor="middle" fontSize="13.5" fill="#1f2937" fontWeight="700">똑같이 1 kJ 의 열을 주면?</text>
        {ITEMS.map((it, i) => {
          const dT = Q / (M * it.c);
          const x = 60 + i * 150;
          const hBar = (dT / maxDT) * 130;
          return (
            <g key={it.name}>
              {/* 온도계 */}
              <rect x={x - 9} y={40} width="18" height="140" rx="9" fill="#f8fafc" stroke="#9ca3af" />
              <circle cx={x} cy={188} r="15" fill={it.color} />
              <rect x={x - 5} y={176 - hBar} width="10" height={hBar + 6} rx="5" fill={it.color} />
              <text x={x + 22} y={182 - hBar} fontSize="16" fontWeight="800" fill={it.color}>
                ΔT {dT < 10 ? dT.toFixed(1) : `≈${dT.toFixed(0)}`} K
              </text>
              <text x={x} y={220} textAnchor="middle" fontSize="12.5" fill="#1f2937">{it.name} · c {it.c}</text>
            </g>
          );
        })}
      </svg>
      <p className="muted small viz-cap">ΔT = Q ÷ (m × c). 비열 c 단위 J/(g·K). 물은 열을 «많이 먹어야» 데워진다 — 그래서 냉각수로 쓴다.</p>
    </div>
  );
}
