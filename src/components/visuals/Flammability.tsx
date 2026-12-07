// 메탄 연소 범위: 공기 중 CH4 0–20 vol% 축 위에 LFL 5 · UFL 15 (Zabetakis USBM Bulletin 627 / NFPA 69 — engine FLAMMABILITY).
// 대조: IEC 60079-20-1 은 4.4–17 vol% (engine FLAMMABILITY_IEC). 양론 농도 = 1 ÷ (1 + 9.52) = 9.5 vol%.
// LOC(한계산소농도): N2 희석 시 O2 약 12 vol% 아래면 농도와 상관없이 불꽃이 퍼지지 않는다(engine LOC.CH4.n2).
import { FLAMMABILITY, FLAMMABILITY_IEC, LOC, theoreticalAir } from '../../engine';
import { BLUE_T, FLAME_F, FLAME_T, INK, MUTED, RED_T } from './ink';

export const STOICH_CH4_PCT = 100 / (1 + theoreticalAir());

export function Flammability() {
  const { lfl, ufl } = FLAMMABILITY.CH4;
  const iec = FLAMMABILITY_IEC.CH4;
  const x0 = 18, x1 = 302;
  const x = (p: number) => x0 + (p / 20) * (x1 - x0);
  const ay = 120;
  return (
    <div className="viz">
      <svg viewBox="0 0 320 232" width="320" role="img"
        aria-label={`메탄은 공기 중 ${lfl}~${ufl} vol% 에서만 탄다. IEC 기준은 ${iec.lfl}~${iec.ufl}. 산소가 약 ${LOC.CH4.n2}% 아래면 어느 농도에서도 안 탄다.`}>
        {/* 영역 */}
        <rect x={x0} y="44" width={x(lfl) - x0} height={ay - 44} fill="#e0ecff" />
        <rect x={x(lfl)} y="44" width={x(ufl) - x(lfl)} height={ay - 44} fill="#ffedd5" stroke={FLAME_F} strokeWidth="2" />
        <rect x={x(ufl)} y="44" width={x1 - x(ufl)} height={ay - 44} fill="#fee2e2" />
        <text x={(x0 + x(lfl)) / 2} y="74" textAnchor="middle" fontSize="12" fontWeight="800" fill={BLUE_T}>너무</text>
        <text x={(x0 + x(lfl)) / 2} y="90" textAnchor="middle" fontSize="12" fontWeight="800" fill={BLUE_T}>묽다</text>
        <text x={(x(lfl) + x(ufl)) / 2} y="70" textAnchor="middle" fontSize="14" fontWeight="800" fill={FLAME_T}>탄다 (연소 범위)</text>
        <text x={(x(lfl) + x(ufl)) / 2} y="88" textAnchor="middle" fontSize="11.5" fill={INK}>{lfl}–{ufl} vol%</text>
        <text x={(x(ufl) + x1) / 2} y="74" textAnchor="middle" fontSize="12" fontWeight="800" fill={RED_T}>너무</text>
        <text x={(x(ufl) + x1) / 2} y="90" textAnchor="middle" fontSize="12" fontWeight="800" fill={RED_T}>진하다</text>
        {/* 양론 */}
        <line x1={x(STOICH_CH4_PCT)} y1="96" x2={x(STOICH_CH4_PCT)} y2={ay} stroke={INK} strokeDasharray="3 3" />
        <text x={x(STOICH_CH4_PCT) + 4} y="112" fontSize="10.5" fill={INK}>양론 {STOICH_CH4_PCT.toFixed(1)}</text>
        {/* LFL / UFL 라벨 */}
        <text x={x(lfl)} y="38" textAnchor="middle" fontSize="12" fontWeight="800" fill={INK}>LFL {lfl}</text>
        <text x={x(ufl)} y="38" textAnchor="middle" fontSize="12" fontWeight="800" fill={INK}>UFL {ufl}</text>
        <text x={x0} y="16" fontSize="12.5" fontWeight="800" fill={INK}>공기 속 메탄 농도</text>
        {/* 축 */}
        <line x1={x0} y1={ay} x2={x1} y2={ay} stroke={INK} strokeWidth="1.5" />
        {[0, 5, 10, 15, 20].map((p) => (
          <g key={p}>
            <line x1={x(p)} y1={ay} x2={x(p)} y2={ay + 5} stroke={INK} />
            <text x={x(p)} y={ay + 18} textAnchor="middle" fontSize="11.5" fill={INK}>{p}</text>
          </g>
        ))}
        <text x={x1} y={ay + 34} textAnchor="end" fontSize="11.5" fontWeight="700" fill={MUTED}>CH₄ vol%</text>
        {/* IEC 대조 띠 */}
        <line x1={x(iec.lfl)} y1={ay + 46} x2={x(iec.ufl)} y2={ay + 46} stroke={MUTED} strokeWidth="4" strokeLinecap="round" />
        <text x={x(iec.ufl) + 8} y={ay + 50} fontSize="11" fill={MUTED}>IEC 기준</text>
        <text x={x0} y={ay + 50} fontSize="11" fill={MUTED}>{iec.lfl}–{iec.ufl}</text>
        <text x={x0} y={ay + 68} fontSize="11" fill={MUTED}>(측정 장치가 달라 출처마다 숫자가 다르다)</text>
        <text x={x0} y={ay + 88} fontSize="11.5" fontWeight="700" fill={INK}>LOC ≈ O₂ {LOC.CH4.n2} % (N₂ 희석 기준)</text>
        <text x={x0} y={ay + 104} fontSize="11" fill={MUTED}>O₂ 가 이보다 낮으면 어느 농도에서도 안 퍼진다</text>
      </svg>
      <p className="muted small viz-cap">가스 감지기 «% LEL» 은 LFL 을 100 % 로 본 눈금 — 어느 LFL 로 교정했는지 설명서를 본다.</p>
    </div>
  );
}
