// 메탄 산화의 주 경로(간추림): CH4 → CH3 → CH2O → HCO → CO → CO2. 각 단계는 라디칼(OH·H·O)이 끌고 간다.
//  CH4 + OH/H/O → CH3 (+ H2O/H2/OH) · CH3 + O → CH2O + H · CH2O + OH/H → HCO · HCO + O2(또는 +M) → CO · CO + OH → CO2 + H
// 실제 반응망: GRI-Mech 3.0 (Smith 외, UC Berkeley, 1999) = 53 화학종 · 325 반응(질소 화학 포함).
import { INK, MUTED, PURPLE_T } from './ink';

export const GRI_MECH = { species: 53, reactions: 325 };

const STEPS = ['CH₄', 'CH₃', 'CH₂O', 'HCO', 'CO', 'CO₂'];
const VIA = ['+OH · H · O', '+O', '+OH · H', '+O₂ · M', '+OH'];

export function Mechanism() {
  // 두 줄로 접는다(390px 폭에서 글자가 작아지지 않게): 위 CH4→CH3→CH2O, 아래 HCO→CO→CO2
  const pos = [
    { x: 46, y: 50 }, { x: 160, y: 50 }, { x: 274, y: 50 },
    { x: 274, y: 160 }, { x: 160, y: 160 }, { x: 46, y: 160 },
  ];
  const fill = ['#fef3c7', '#fde68a', '#fed7aa', '#fecaca', '#fecaca', '#dcfce7'];
  return (
    <div className="viz">
      <svg viewBox="0 0 320 266" width="320" role="img"
        aria-label="메탄 산화 주 경로: CH4, CH3, CH2O, HCO, CO, CO2. 라디칼 OH, H, O 가 각 단계를 진행시킨다. GRI-Mech 3.0 은 53 화학종, 325 반응.">
        <defs>
          <marker id="mc-a" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill={PURPLE_T} /></marker>
        </defs>
        {pos.slice(0, -1).map((p, i) => {
          const q = pos[i + 1];
          const vertical = p.x === q.x;
          const r = 30;
          const x1 = vertical ? p.x : p.x + Math.sign(q.x - p.x) * r;
          const x2 = vertical ? q.x : q.x - Math.sign(q.x - p.x) * (r + 4);
          const y1 = vertical ? p.y + 22 : p.y;
          const y2 = vertical ? q.y - 26 : q.y;
          const lx = vertical ? p.x - 8 : (p.x + q.x) / 2;
          const ly = vertical ? (p.y + q.y) / 2 + 4 : p.y < 100 ? p.y - 26 : p.y + 36;
          return (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={PURPLE_T} strokeWidth="2" markerEnd="url(#mc-a)" />
              <text x={lx} y={ly} textAnchor={vertical ? 'end' : 'middle'} fontSize="11.5" fontWeight="700" fill={PURPLE_T}>{VIA[i]}</text>
            </g>
          );
        })}
        {pos.map((p, i) => (
          <g key={STEPS[i]}>
            <rect x={p.x - 32} y={p.y - 20} width="64" height="40" rx="10" fill={fill[i]} stroke="#9ca3af" />
            <text x={p.x} y={p.y + 6} textAnchor="middle" fontSize="16" fontWeight="800" fill={INK}>{STEPS[i]}</text>
          </g>
        ))}
        <text x="118" y="96" textAnchor="middle" fontSize="11" fill={MUTED}>라디칼 OH · H · O 가</text>
        <text x="118" y="111" textAnchor="middle" fontSize="11" fill={MUTED}>한 단계씩 H 를 떼고</text>
        <text x="118" y="126" textAnchor="middle" fontSize="11" fill={MUTED}>O 를 붙인다</text>
        <rect x="10" y="210" width="300" height="48" rx="10" fill="#f5f3ff" stroke="#c4b5fd" />
        <text x="160" y="230" textAnchor="middle" fontSize="12.5" fontWeight="800" fill={PURPLE_T}>
          GRI-Mech 3.0: {GRI_MECH.species} 화학종 · {GRI_MECH.reactions} 반응
        </text>
        <text x="160" y="248" textAnchor="middle" fontSize="11" fill={MUTED}>반응식 한 줄 뒤에 숨은 실제 반응망(메탄·천연가스)</text>
      </svg>
    </div>
  );
}
