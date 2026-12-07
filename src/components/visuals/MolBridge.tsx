// 낱개 ↔ mol ↔ g ↔ L 다리 — CH4 1 mol 예.
// 수치 근거: NA = 6.02214076×10²³ /mol (SI 2019 정의값) · M(CH4) = 12.011 + 4×1.008 = 16.043 g/mol (IUPAC 2021 원자량)
//            · Vm = 22.414 L/mol (이상기체, 0 °C·1 atm; engine/units REF_NORMAL). 화면에는 4자리로 반올림.
const BOX = [
  { big: '6.022×10²³ 개', small: '분자 개수', color: '#fcd34d' },
  { big: '1 mol', small: '몰 (묶음 수)', color: '#38bdf8' },
  { big: '16.04 g', small: '질량', color: '#86efac' },
  { big: '22.41 L', small: '기체 부피 (0 °C, 1 atm)', color: '#f0abfc' },
];
// 아래로 읽는 방향의 환산. g → L 은 mol 을 거친다(÷ M × Vm).
const LINK: string[][] = [['÷ 6.022×10²³ /mol'], ['× 16.04 g/mol'], ['÷ 16.04 g/mol', '× 22.41 L/mol']];

export function MolBridge() {
  const h = 52, gap = 34, w = 300;
  const H = BOX.length * h + (BOX.length - 1) * gap + 34;
  return (
    <div className="viz">
      <svg viewBox={`0 0 320 ${H}`} width="320" role="img"
        aria-label="메탄 1 mol = 6.022×10²³ 개 = 16.04 g = 22.41 L (0 °C, 1 atm)">
        <text x="160" y="16" textAnchor="middle" fontSize="14" fill="#e2e8f0" fontWeight="700">메탄(CH₄) 1 mol 의 네 얼굴</text>
        {BOX.map((b, i) => {
          const y = 28 + i * (h + gap);
          return (
            <g key={i}>
              <rect x={10} y={y} width={w} height={h} rx="10" fill="#0b1222" stroke={b.color} strokeWidth="2" />
              <text x="160" y={y + 24} textAnchor="middle" fontSize="18" fontWeight="800" fill={b.color}>{b.big}</text>
              <text x="160" y={y + 43} textAnchor="middle" fontSize="12" fill="#94a3b8">{b.small}</text>
              {i < LINK.length && (
                <g>
                  <path d={`M150 ${y + h + 4} v${gap - 8} M144 ${y + h + gap - 10} l6 6 l6 -6 M150 ${y + h + 4} l-6 6 M150 ${y + h + 4} l6 6`}
                    stroke="#64748b" strokeWidth="2" fill="none" />
                  {LINK[i].map((t, k) => (
                    <text key={k} x="166" y={y + h + gap / 2 + 5 + (k - (LINK[i].length - 1) / 2) * 14} fontSize="12.5" fill="#e2e8f0">{t}</text>
                  ))}
                </g>
              )}
            </g>
          );
        })}
      </svg>
      <p className="muted small viz-cap">화살표는 양방향 — 거꾸로 가면 곱하기 ↔ 나누기를 바꾼다.</p>
    </div>
  );
}
