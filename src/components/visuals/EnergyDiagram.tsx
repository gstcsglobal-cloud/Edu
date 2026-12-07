// 발열 반응의 에너지 언덕. ΔH = −802.3 kJ/mol: CH4 + 2O2 → CO2 + 2H2O(g), NIST-JANAF 생성엔탈피
// (−393.51 + 2×(−241.83) − (−74.87) = −802.30; engine/heat LHV_CH4_KJ_MOL). Ea 는 메커니즘에 따라 달라 숫자를 달지 않는다.
export function EnergyDiagram() {
  return (
    <div className="viz">
      <svg viewBox="0 0 320 230" width="320" role="img" aria-label="반응물은 높고 생성물은 낮다. 가운데 언덕이 활성화 에너지, 아래로 향하는 ΔH = −802 kJ/mol 은 발열.">
        <defs>
          <marker id="ed-a" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#f97316" /></marker>
          <marker id="ed-b" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#0ea5e9" /></marker>
        </defs>
        <line x1="34" y1="14" x2="34" y2="206" stroke="#6b7280" strokeWidth="1.5" />
        <line x1="34" y1="206" x2="312" y2="206" stroke="#6b7280" strokeWidth="1.5" />
        <text x="14" y="110" fontSize="12.5" fill="#4b5563" transform="rotate(-90 14 110)" textAnchor="middle">에너지 (엔탈피)</text>
        <text x="300" y="222" fontSize="12.5" fill="#4b5563" textAnchor="end">반응 진행 →</text>
        <path d="M44 90 H70 C95 90 100 26 115 26 C135 26 140 170 170 170 H306" fill="none" stroke="#374151" strokeWidth="3" />
        <text x="60" y="110" textAnchor="middle" fontSize="12.5" fill="#a16207" fontWeight="700">CH₄ + 2O₂</text>
        <text x="252" y="190" textAnchor="middle" fontSize="12.5" fill="#15803d" fontWeight="700">CO₂ + 2H₂O(g)</text>
        {/* Ea: 반응물 높이 → 언덕 꼭대기 */}
        <line x1="84" y1="90" x2="84" y2="34" stroke="#f97316" strokeWidth="2" markerEnd="url(#ed-a)" />
        <text x="78" y="62" textAnchor="end" fontSize="12.5" fill="#c2410c" fontWeight="700">Ea</text>
        {/* ΔH: 반응물 높이 → 생성물 높이 */}
        <line x1="70" y1="90" x2="230" y2="90" stroke="#9ca3af" strokeDasharray="4 4" />
        <line x1="188" y1="92" x2="188" y2="164" stroke="#0ea5e9" strokeWidth="2" markerEnd="url(#ed-b)" />
        <text x="196" y="122" fontSize="12.5" fill="#0369a1" fontWeight="700">ΔH = −802 kJ/mol</text>
        <text x="196" y="140" fontSize="12" fill="#4b5563">(음수 = 발열)</text>
      </svg>
      <p className="muted small viz-cap">언덕(Ea)은 «불씨»가 넘겨 줘야 할 문턱, 내려온 만큼(ΔH)이 열로 나온다. 높이는 비율대로 그리지 않음.</p>
    </div>
  );
}
