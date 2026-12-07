// pH 0~14 막대. 중성 7 (25 °C 순수한 물). NaOH 0.1 mol/L → [OH⁻] = 0.1 → pOH 1 → pH 13 (25 °C, 이상용액).
// 세정수 산성화: 배기의 HF·HCl 등 산성 가스를 흡수하면 pH 가 7 아래로 내려간다(값은 현장마다 달라 범위 화살표로만 보인다).
export function PhScale() {
  const x = (ph: number) => 16 + (ph / 14) * 288;
  return (
    <div className="viz">
      <svg viewBox="0 0 320 170" width="320" role="img" aria-label="pH 0 에서 14 까지 막대. 산성은 빨강, 중성 7, 염기성은 파랑. 세정수 산성화는 7 아래로, NaOH 0.1 M 은 pH 13.">
        <defs>
          <linearGradient id="ph-g" x1="0" x2="1">
            <stop offset="0" stopColor="#ef4444" />
            <stop offset="0.3" stopColor="#f97316" />
            <stop offset="0.5" stopColor="#22c55e" />
            <stop offset="0.75" stopColor="#3b82f6" />
            <stop offset="1" stopColor="#6d28d9" />
          </linearGradient>
        </defs>
        <text x={x(1.5)} y="18" fontSize="12.5" fill="#fca5a5" textAnchor="middle" fontWeight="700">산성</text>
        <text x={x(12.5)} y="18" fontSize="12.5" fill="#93c5fd" textAnchor="middle" fontWeight="700">염기성</text>
        <rect x="16" y="56" width="288" height="26" rx="6" fill="url(#ph-g)" />
        {Array.from({ length: 15 }, (_, i) => (
          <text key={i} x={x(i)} y="98" fontSize="11.5" fill="#94a3b8" textAnchor="middle">{i}</text>
        ))}
        {/* 세정수 산성화: 7 에서 왼쪽으로 */}
        <path d={`M${x(7)} 44 H${x(3)} M${x(3) + 7} 38 L${x(3)} 44 L${x(3) + 7} 50`} stroke="#fca5a5" strokeWidth="2.5" fill="none" />
        <text x={x(5)} y="36" fontSize="12" fill="#fca5a5" textAnchor="middle">세정수 산성화</text>
        {/* 중성 */}
        <line x1={x(7)} y1="50" x2={x(7)} y2="88" stroke="#e2e8f0" strokeWidth="2.5" />
        <text x={x(7)} y="122" fontSize="12.5" fill="#e2e8f0" textAnchor="middle" fontWeight="700">중성 7</text>
        <text x={x(7)} y="138" fontSize="11.5" fill="#94a3b8" textAnchor="middle">(순수한 물, 25 °C)</text>
        {/* NaOH */}
        <line x1={x(13)} y1="50" x2={x(13)} y2="88" stroke="#e2e8f0" strokeWidth="2.5" />
        <text x={x(13) - 4} y="122" fontSize="12.5" fill="#e2e8f0" textAnchor="middle" fontWeight="700">NaOH 용액</text>
        <text x={x(13) - 8} y="138" fontSize="11.5" fill="#94a3b8" textAnchor="middle">0.1 M ≈ pH 13</text>
      </svg>
      <p className="muted small viz-cap">pH 1 차이 = 수소 이온 농도 10배 차이. 산성 가스(HF·HCl)를 먹은 세정수는 NaOH 로 중화한다.</p>
    </div>
  );
}
