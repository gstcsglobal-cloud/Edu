// 산화 = 전자를 잃어 산화수가 오른다. 탄소 산화수: CH4 −4 (H +1 ×4) → CO +2 (O −2) → CO2 +4 (O −2 ×2).
// 잃는 전자: −4→+2 는 6 e⁻, +2→+4 는 2 e⁻, 합 8 e⁻ (= O2 2 개가 받는 4×2 e⁻, O 0 → −2).
const STEPS = [
  { f: 'CH₄', ox: '−4', x: 50 },
  { f: 'CO', ox: '+2', x: 160 },
  { f: 'CO₂', ox: '+4', x: 270 },
];

export function Redox() {
  return (
    <div className="viz">
      <svg viewBox="0 0 320 200" width="320" role="img" aria-label="탄소의 산화수가 CH4 의 −4 에서 CO 의 +2, CO2 의 +4 로 오른다. 전자 6개, 2개를 잃는다.">
        <defs>
          <marker id="rx-a" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#fcd34d" /></marker>
        </defs>
        {STEPS.map((s) => (
          <g key={s.f}>
            <circle cx={s.x} cy="70" r="34" fill="#0b1222" stroke="#475569" strokeWidth="2" />
            <text x={s.x} y="76" textAnchor="middle" fontSize="18" fontWeight="800" fill="#e2e8f0">{s.f}</text>
            <text x={s.x} y="128" textAnchor="middle" fontSize="13" fill="#94a3b8">C 산화수</text>
            <text x={s.x} y="150" textAnchor="middle" fontSize="20" fontWeight="800" fill="#f97316">{s.ox}</text>
          </g>
        ))}
        {/* 전자가 빠져나가는 화살표 */}
        <path d="M86 52 Q105 10 124 52" fill="none" stroke="#fcd34d" strokeWidth="2" markerEnd="url(#rx-a)" />
        <text x="105" y="20" textAnchor="middle" fontSize="12.5" fill="#fcd34d">−6 e⁻</text>
        <path d="M196 52 Q215 10 234 52" fill="none" stroke="#fcd34d" strokeWidth="2" markerEnd="url(#rx-a)" />
        <text x="215" y="20" textAnchor="middle" fontSize="12.5" fill="#fcd34d">−2 e⁻</text>
        <text x="160" y="186" textAnchor="middle" fontSize="12.5" fill="#86efac">탄소는 전자를 잃고(산화) · O 는 0 → −2 로 받는다(환원)</text>
      </svg>
      <p className="muted small viz-cap">CO 에서 멈추면(불완전 연소) 탄소가 잃을 전자 2개만큼 열을 덜 낸다.</p>
    </div>
  );
}
