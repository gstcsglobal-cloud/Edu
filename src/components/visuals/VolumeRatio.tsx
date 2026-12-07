// 부피비 = 분자 수 비(같은 온도·압력의 기체, 아보가드로). CH4 + 2 O2 → CO2 + 2 H2O(기체로 셀 때).
// LPM 예: CH4 10 → O2 20 → CO2 10 · H2O 20 (계수 1:2:1:2).
const SIDE = [
  [{ f: 'CH₄', n: 1, c: '#b45309', lpm: 10 }, { f: 'O₂', n: 2, c: '#dc2626', lpm: 20 }],
  [{ f: 'CO₂', n: 1, c: '#4b5563', lpm: 10 }, { f: 'H₂O', n: 2, c: '#0369a1', lpm: 20 }],
];

export function VolumeRatio() {
  const s = 30;
  const draw = (side: typeof SIDE[number], x0: number) => {
    let x = x0;
    return side.map((m, i) => {
      const g = (
        <g key={m.f}>
          {Array.from({ length: m.n }, (_, k) => (
            <rect key={k} x={x + k * (s + 4)} y={50} width={s} height={s} rx="5" fill={m.c} fillOpacity="0.25" stroke={m.c} strokeWidth="2" />
          ))}
          <text x={x + (m.n * (s + 4) - 4) / 2} y={44} textAnchor="middle" fontSize="13" fontWeight="700" fill="#1f2937">{m.f}</text>
          <text x={x + (m.n * (s + 4) - 4) / 2} y={100} textAnchor="middle" fontSize="12.5" fill={m.c}>{m.lpm} LPM</text>
          {i === 0 && <text x={x + m.n * (s + 4) + 4} y={70} fontSize="16" fill="#4b5563">+</text>}
        </g>
      );
      x += m.n * (s + 4) + 16;
      return g;
    });
  };
  return (
    <div className="viz">
      <svg viewBox="0 0 320 120" width="320" role="img" aria-label="CH4 1칸과 O2 2칸이 CO2 1칸과 H2O 2칸이 된다. 10 LPM과 20 LPM이 10 LPM과 20 LPM으로.">
        {draw(SIDE[0], 6)}
        <text x="160" y="72" textAnchor="middle" fontSize="18" fill="#1f2937">→</text>
        {draw(SIDE[1], 178)}
      </svg>
      <p className="muted small viz-cap">같은 온도·압력의 기체는 «한 칸 = 같은 분자 수». 계수 1 : 2 → 1 : 2 가 그대로 LPM 비가 된다 (H₂O 는 기체로 셀 때).</p>
    </div>
  );
}
