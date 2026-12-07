// 반응 전후 저울 — CH4 16 g + O2 64 g = 80 g = CO2 44 g + H2O 36 g (몰질량 C 12, H 1, O 16 기준 반올림).
export function MassBalance() {
  return (
    <div className="viz">
      <svg viewBox="0 0 320 200" width="100%" role="img" aria-label="반응 전 80 그램과 반응 후 80 그램이 저울에서 수평을 이룬다">
        <polygon points="160,70 146,176 174,176" fill="#9ca3af" />
        <rect x="110" y="176" width="100" height="10" rx="3" fill="#9ca3af" />
        <rect x="30" y="64" width="260" height="7" rx="3" fill="#6b7280" />
        <circle cx="160" cy="67" r="7" fill="#374151" />
        {/* 왼쪽 접시 */}
        <line x1="60" y1="70" x2="40" y2="120" stroke="#6b7280" /><line x1="60" y1="70" x2="100" y2="120" stroke="#6b7280" />
        <path d="M30 120 h80 a40 14 0 0 1 -80 0z" fill="#d1d5db" stroke="#6b7280" />
        <text x="70" y="108" textAnchor="middle" fontSize="11" fill="#1f2937">CH₄ 16 g + O₂ 64 g</text>
        <text x="70" y="150" textAnchor="middle" fontSize="12" fill="#0369a1" fontWeight="700">반응 전 80 g</text>
        {/* 오른쪽 접시 */}
        <line x1="260" y1="70" x2="220" y2="120" stroke="#6b7280" /><line x1="260" y1="70" x2="300" y2="120" stroke="#6b7280" />
        <path d="M210 120 h80 a40 14 0 0 1 -80 0z" fill="#d1d5db" stroke="#6b7280" />
        <text x="250" y="108" textAnchor="middle" fontSize="11" fill="#1f2937">CO₂ 44 g + H₂O 36 g</text>
        <text x="250" y="150" textAnchor="middle" fontSize="12" fill="#0369a1" fontWeight="700">반응 후 80 g</text>
        <text x="160" y="30" textAnchor="middle" fontSize="13" fill="#1f2937" fontWeight="700">원자는 사라지지 않는다 → 질량이 같다</text>
      </svg>
    </div>
  );
}
