// PFC(과불화화합물) 분해 → 산성 가스 → 습식 스크러버 중화.
//  CF4 + 2 H2O → CO2 + 4 HF  (H 는 연료 연소에서 생긴 H2O 가 대준다)
//  4 NF3 + 6 H2O → 12 HF + 2 N2 + 3 O2  (간추린 총괄식 — 실제로는 NO·NO2 등도 일부)
//  HF + NaOH → NaF + H2O  (세정수 중화)
// CF4 는 C–F 결합이 매우 강해 PFC 가운데 가장 분해하기 어렵다 → 보통 NF3 보다 훨씬 높은 온도·긴 체류 시간이 필요하다(장비마다 다름).
import { BLUE_T, FLAME_F, FLAME_T, GREEN_T, INK, MUTED, RED_T } from './ink';

export const PFC_EQUATIONS = [
  'CF4 + 2 H2O → CO2 + 4 HF',
  '4 NF3 + 6 H2O → 12 HF + 2 N2 + 3 O2',
  'HF + NaOH → NaF + H2O',
];

export function PfcDestruction() {
  const stage = [
    { x: 6, w: 76, t: '유입', sub: ['CF₄ · NF₃', '(공정 배기)'], fill: '#f1f5f9', bd: '#cbd5e1', ink: INK },
    { x: 98, w: 100, t: '고온 영역', sub: ['버너 화염', '분해'], fill: '#ffedd5', bd: FLAME_F, ink: FLAME_T },
    { x: 214, w: 100, t: '습식 스크러버', sub: ['물 · NaOH', '중화'], fill: '#e0f2fe', bd: '#7dd3fc', ink: BLUE_T },
  ];
  return (
    <div className="viz">
      <svg viewBox="0 0 320 262" width="320" role="img"
        aria-label="CF4와 NF3가 고온 영역에서 분해되어 HF와 CO2가 되고, 습식 스크러버에서 HF를 물과 NaOH로 중화한다. CF4는 분해에 높은 온도가 필요하다.">
        <defs>
          <marker id="pf-a" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill={INK} /></marker>
        </defs>
        {stage.map((s) => (
          <g key={s.t}>
            <rect x={s.x} y="20" width={s.w} height="86" rx="10" fill={s.fill} stroke={s.bd} strokeWidth="1.6" />
            <text x={s.x + s.w / 2} y="42" textAnchor="middle" fontSize="12" fontWeight="800" fill={s.ink}>{s.t}</text>
            {s.sub.map((l, i) => (
              <text key={i} x={s.x + s.w / 2} y={64 + i * 18} textAnchor="middle" fontSize="12" fill={INK}>{l}</text>
            ))}
          </g>
        ))}
        <line x1="83" y1="63" x2="94" y2="63" stroke={INK} strokeWidth="2" markerEnd="url(#pf-a)" />
        <line x1="199" y1="63" x2="210" y2="63" stroke={INK} strokeWidth="2" markerEnd="url(#pf-a)" />
        <text x="206" y="124" textAnchor="middle" fontSize="12" fontWeight="800" fill={RED_T}>HF + CO₂</text>
        <text x="206" y="139" textAnchor="middle" fontSize="10.5" fill={MUTED}>산성 가스</text>
        <path d="M272 106 v40" stroke={BLUE_T} strokeWidth="2" markerEnd="url(#pf-a)" />
        <text x="290" y="160" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={GREEN_T}>NaF 물</text>
        {/* 반응식 */}
        <text x="10" y="186" fontSize="12.5" fontWeight="700" fill={INK}>CF₄ + 2 H₂O → CO₂ + 4 HF</text>
        <text x="10" y="206" fontSize="12.5" fontWeight="700" fill={INK}>4 NF₃ + 6 H₂O → 12 HF + 2 N₂ + 3 O₂</text>
        <text x="10" y="226" fontSize="12.5" fontWeight="700" fill={INK}>HF + NaOH → NaF + H₂O</text>
        <rect x="6" y="236" width="308" height="22" rx="6" fill="#fff7ed" stroke="#fdba74" />
        <text x="160" y="251" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={FLAME_T}>CF₄ 는 가장 안정 — 대개 NF₃ 보다 훨씬 높은 온도 필요</text>
      </svg>
      <p className="muted small viz-cap">NF₃ 총괄식은 간추린 것(실제로는 NOx 도 일부). 필요한 온도·체류 시간은 장비 설명서를 본다.</p>
    </div>
  );
}
