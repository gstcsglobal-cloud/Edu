// 이론 산소·공기량: CH4 + 2 O2 → CO2 + 2 H2O. 연료 1 → O2 2 → 공기 2 ÷ 0.21 = 9.52 (그중 N2 = 9.52 − 2 = 7.52).
// 공기 O2 21 vol% 단순 모델(engine AIR_SIMPLE, theoreticalAir()). 같은 T·P 기체라 몰 비 = 부피(LPM) 비.
import { theoreticalAir } from '../../engine';
import { BLUE_F, BLUE_T, INK, MUTED, RED_F, RED_T } from './ink';

export const AIR_PER_CH4 = theoreticalAir();
export const N2_PER_CH4 = AIR_PER_CH4 - 2;

function boxes(n: number, x: number, y: number, s: number, gap: number, fill: string, perRow: number) {
  const out = [];
  const whole = Math.floor(n + 1e-9);
  const frac = n - whole;
  for (let i = 0; i < Math.ceil(n - 1e-9); i++) {
    const col = i % perRow, row = Math.floor(i / perRow);
    const w = i < whole ? s : s * frac;
    out.push(<rect key={i} x={x + col * (s + gap)} y={y + row * (s + gap)} width={w} height={s} rx="3" fill={fill} fillOpacity="0.28" stroke={fill} strokeWidth="1.6" />);
  }
  return out;
}

export function AirRequirement() {
  const s = 20, g = 4;
  return (
    <div className="viz">
      <svg viewBox="0 0 320 232" width="320" role="img"
        aria-label={`메탄 1 에 산소 2 가 필요하고, 공기로는 ${AIR_PER_CH4.toFixed(2)} (산소 2 + 질소 ${N2_PER_CH4.toFixed(2)}) 가 필요하다`}>
        {/* 연료 1 */}
        <text x="10" y="18" fontSize="13" fontWeight="800" fill={INK}>연료 CH₄</text>
        <rect x="10" y="28" width={s} height={s} rx="3" fill="#f59e0b" fillOpacity="0.35" stroke="#d97706" strokeWidth="1.6" />
        <text x="40" y="44" fontSize="15" fontWeight="800" fill={INK}>1</text>
        <text x="100" y="44" fontSize="18" fill={MUTED}>→</text>
        {/* O2 2 */}
        <text x="136" y="18" fontSize="13" fontWeight="800" fill={RED_T}>이론 산소 O₂</text>
        {boxes(2, 136, 28, s, g, RED_F, 10)}
        <text x="190" y="44" fontSize="15" fontWeight="800" fill={RED_T}>2</text>
        <text x="160" y="72" textAnchor="middle" fontSize="12" fill={MUTED}>공기는 O₂ 가 21 % 뿐 → 2 ÷ 0.21</text>
        <path d="M160 80 v14 M154 88 l6 6 l6 -6" stroke={MUTED} strokeWidth="2" fill="none" />
        {/* 공기 9.52 = O2 2 + N2 7.52 */}
        <text x="10" y="114" fontSize="13" fontWeight="800" fill={INK}>이론 공기</text>
        <text x="310" y="114" textAnchor="end" fontSize="15" fontWeight="800" fill={INK}>{AIR_PER_CH4.toFixed(2)}</text>
        {boxes(2, 10, 124, s, g, RED_F, 10)}
        {boxes(N2_PER_CH4, 10 + 2 * (s + g), 124, s, g, BLUE_F, 8)}
        <text x="10" y="168" fontSize="12.5" fontWeight="700" fill={RED_T}>O₂ 2</text>
        <text x="58" y="168" fontSize="12.5" fontWeight="700" fill={BLUE_T}>+ N₂ {N2_PER_CH4.toFixed(2)}</text>
        <text x="132" y="168" fontSize="11.5" fill={MUTED}>(타지 않고 데워지기만)</text>
        <text x="160" y="198" textAnchor="middle" fontSize="12.5" fill={INK}>예: CH₄ 10 → O₂ 20 → 공기 {(AIR_PER_CH4 * 10).toFixed(2)} LPM</text>
        <text x="160" y="218" textAnchor="middle" fontSize="11" fill={MUTED}>같은 온도·압력의 기체 — 몰 비 = 부피(LPM) 비</text>
      </svg>
    </div>
  );
}
