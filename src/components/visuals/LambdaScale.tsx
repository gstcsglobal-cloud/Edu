// λ(공기비) 눈금 0.5–2. λ = 실제 공기 ÷ 이론 공기, φ(당량비) = 1/λ.
// λ<1 연료 과잉: O2 가 모자라 CO·H2 가 남는다(CO↑). λ>1 공기 과잉: 남은 O2 가 배기에 나오고(O2↑) 여분 공기를 데우느라 화염 온도가 내려간다.
// 단열 화염 온도는 λ≈1 부근에서 가장 높다(메탄-공기 해리 무시 ≈ 2,325 K, engine combustion()).
import { BLUE_F, BLUE_T, INK, MUTED, RED_T } from './ink';

export const LAMBDA_TICKS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function LambdaScale() {
  const x0 = 20, x1 = 300;
  const x = (l: number) => x0 + ((l - 0.5) / 1.5) * (x1 - x0);
  const ax = 112;
  return (
    <div className="viz">
      <svg viewBox="0 0 320 236" width="320" role="img"
        aria-label="공기비 람다 눈금 0.5에서 2. 1이 이론 공기. 1보다 작으면 연료 과잉으로 CO 증가, 1보다 크면 공기 과잉으로 배기 O2 증가와 화염 온도 하강. 당량비 phi는 1 나누기 람다.">
        <rect x={x0} y="20" width={x(1) - x0} height="80" fill="#fee2e2" />
        <rect x={x(1)} y="20" width={x1 - x(1)} height="80" fill="#e0ecff" />
        <text x={(x0 + x(1)) / 2} y="40" textAnchor="middle" fontSize="13" fontWeight="800" fill={RED_T}>연료 과잉</text>
        <text x={(x0 + x(1)) / 2} y="58" textAnchor="middle" fontSize="12" fill={RED_T}>O₂ 모자람</text>
        <text x={(x0 + x(1)) / 2} y="78" textAnchor="middle" fontSize="13" fontWeight="800" fill={RED_T}>CO ↑ · 그을음</text>
        <text x={(x(1) + x1) / 2} y="40" textAnchor="middle" fontSize="13" fontWeight="800" fill={BLUE_T}>공기 과잉</text>
        <text x={(x(1) + x1) / 2} y="58" textAnchor="middle" fontSize="12" fill={BLUE_T}>배기 O₂ ↑</text>
        <text x={(x(1) + x1) / 2} y="78" textAnchor="middle" fontSize="13" fontWeight="800" fill={BLUE_T}>화염 온도 ↓</text>
        {/* λ 축 */}
        <line x1={x0} y1={ax} x2={x1} y2={ax} stroke={INK} strokeWidth="2" />
        {LAMBDA_TICKS.map((l) => (
          <g key={l}>
            <line x1={x(l)} y1={ax - 5} x2={x(l)} y2={ax + 5} stroke={INK} strokeWidth={l === 1 ? 2.5 : 1.5} />
            <text x={x(l)} y={ax + 20} textAnchor="middle" fontSize="12" fontWeight={l === 1 ? 800 : 500} fill={INK}>{l}</text>
          </g>
        ))}
        <line x1={x(1)} y1="14" x2={x(1)} y2={ax} stroke={INK} strokeWidth="2" strokeDasharray="4 3" />
        <rect x={x(1) - 22} y="4" width="44" height="18" rx="9" fill="#fff" stroke={INK} />
        <text x={x(1)} y="17" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={INK}>이론</text>
        <text x={x1} y={ax + 36} textAnchor="end" fontSize="12" fontWeight="800" fill={INK}>λ 공기비</text>
        {/* φ = 1/λ 축 */}
        <line x1={x0} y1={ax + 54} x2={x1} y2={ax + 54} stroke={MUTED} strokeWidth="1.5" />
        {LAMBDA_TICKS.filter((l) => l !== 0.75 && l !== 1.25).map((l) => (
          <g key={`p${l}`}>
            <line x1={x(l)} y1={ax + 50} x2={x(l)} y2={ax + 58} stroke={MUTED} />
            <text x={x(l)} y={ax + 72} textAnchor="middle" fontSize="11.5" fill={MUTED}>{Number((1 / l).toFixed(2))}</text>
          </g>
        ))}
        <text x={x1} y={ax + 88} textAnchor="end" fontSize="12" fontWeight="700" fill={MUTED}>φ 당량비 = 1 / λ</text>
        <text x={x0} y={ax + 88} fontSize="11" fill={MUTED}>φ&gt;1 = 연료 과잉</text>
        <circle cx={x(1.2)} cy={ax} r="5" fill={BLUE_F} />
        <text x={x(1.2) + 8} y={ax - 10} fontSize="11" fill={BLUE_T}>버너 운전 예 1.2</text>
      </svg>
      <p className="muted small viz-cap">버너는 보통 λ 를 1 보다 조금 크게 둔다 — CO 를 막되, 공기를 너무 넣어 온도를 떨어뜨리지 않게.</p>
    </div>
  );
}
