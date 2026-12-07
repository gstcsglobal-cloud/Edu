// CO 소멸(quench): CO 를 CO2 로 바꾸는 주 반응은 CO + OH → CO2 + H. OH 라디칼은 뜨거운 화염 속에만 많다.
// 차가운 벽에 닿거나 찬 가스(N2·과잉 공기)로 급히 희석되면 OH 가 사라져 산화가 «얼어붙고» CO 가 배기로 빠져나간다.
// (정성 그림 — 특정 온도 숫자를 박지 않는다.)
import { BLUE_T, FLAME_T, GREEN_T, INK, MUTED, RED_T } from './ink';

function Mol({ x, y, t, fill, ink, r = 15 }: { x: number; y: number; t: string; fill: string; ink: string; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={fill} stroke={ink} strokeWidth="1.4" />
      <text x={x} y={y + 4} textAnchor="middle" fontSize="11.5" fontWeight="800" fill={ink}>{t}</text>
    </g>
  );
}

export function CoQuench() {
  return (
    <div className="viz">
      <svg viewBox="0 0 320 250" width="320" role="img"
        aria-label="뜨거운 영역에서는 OH 라디칼이 CO를 CO2로 바꾼다. 차가운 벽이나 희석 영역에서는 OH가 사라져 CO가 그대로 빠져나간다.">
        <defs>
          <linearGradient id="cq-g" x1="0" x2="1">
            <stop offset="0" stopColor="#ffedd5" />
            <stop offset="0.55" stopColor="#fff7ed" />
            <stop offset="1" stopColor="#e0f2fe" />
          </linearGradient>
          <marker id="cq-a" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill={INK} /></marker>
        </defs>
        <rect x="6" y="24" width="308" height="150" rx="12" fill="url(#cq-g)" stroke="#e5e7eb" />
        <text x="70" y="18" textAnchor="middle" fontSize="12.5" fontWeight="800" fill={FLAME_T}>뜨거운 화염 영역</text>
        <text x="252" y="18" textAnchor="middle" fontSize="12.5" fontWeight="800" fill={BLUE_T}>찬 벽 · 급희석</text>
        {/* 차가운 벽 */}
        <rect x="300" y="24" width="14" height="150" fill="#bfdbfe" />
        {/* 뜨거운 쪽: CO + OH → CO2 + H */}
        <Mol x={34} y={66} t="CO" fill="#fee2e2" ink={RED_T} />
        <text x="56" y="70" fontSize="13" fill={INK}>+</text>
        <Mol x={80} y={66} t="OH" fill="#fef3c7" ink="#92400e" />
        <line x1="98" y1="66" x2="120" y2="66" stroke={INK} strokeWidth="1.8" markerEnd="url(#cq-a)" />
        <Mol x={140} y={66} t="CO₂" fill="#dcfce7" ink={GREEN_T} r={16} />
        <text x="88" y="104" textAnchor="middle" fontSize="12" fill={INK}>OH 가 많다 → CO 가 CO₂ 로</text>
        <Mol x={40} y={140} t="OH" fill="#fef3c7" ink="#92400e" r={12} />
        <Mol x={86} y={146} t="OH" fill="#fef3c7" ink="#92400e" r={12} />
        <Mol x={128} y={136} t="OH" fill="#fef3c7" ink="#92400e" r={12} />
        {/* 찬 쪽: OH 없음 → CO 그대로 */}
        <Mol x={206} y={66} t="CO" fill="#fee2e2" ink={RED_T} />
        <text x="232" y="62" fontSize="11.5" fill={MUTED}>OH 없음</text>
        <line x1="224" y1="72" x2="282" y2="72" stroke={RED_T} strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#cq-a)" />
        <text x="250" y="104" textAnchor="middle" fontSize="12" fill={INK}>산화가 멈춘다</text>
        <text x="250" y="122" textAnchor="middle" fontSize="12" fontWeight="800" fill={RED_T}>CO 가 빠져나감</text>
        <Mol x={214} y={144} t="N₂" fill="#e0e7ff" ink={BLUE_T} r={11} />
        <Mol x={250} y={142} t="N₂" fill="#e0e7ff" ink={BLUE_T} r={11} />
        <text x="232" y="170" textAnchor="middle" fontSize="10.5" fill={MUTED}>찬 희석 가스</text>
        {/* 반응식 */}
        <text x="160" y="200" textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>CO + OH → CO₂ + H</text>
        <text x="160" y="220" textAnchor="middle" fontSize="11.5" fill={MUTED}>CO 산화의 주 경로 — OH 라디칼이 있어야 돈다</text>
        <text x="160" y="240" textAnchor="middle" fontSize="11.5" fill={MUTED}>대책: 3T — 충분한 온도 · 체류 시간 · 혼합</text>
      </svg>
    </div>
  );
}
