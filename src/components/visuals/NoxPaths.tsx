// NOx 생성 세 경로:
//  열적(Zeldovich): O + N2 → NO + N (율속), N + O2 → NO + O. 활성화 온도 약 38,370 K —
//    k1 = 1.8×10¹⁴ exp(−38,370/T) cm³/(mol·s) (Turns, An Introduction to Combustion, 3판 5장) → 약 1,800 K 무렵부터 가파르게 는다(속도 곡선의 눈금 — 문턱 아님. 양은 체류 시간·[O]·[N2] 도).
//    예: 1,800 → 2,000 K 에서 k1 비 = exp(38,370·(1/1,800 − 1/2,000)) ≈ 8.4 배.
//  즉발(Fenimore): 화염 앞 CH 라디칼 + N2 → HCN + N → … → NO (연료 과잉 쪽 화염면에서).
//  연료 NOx: 연료에 든 N(NH3·HCN·아민 등)이 산화 — 천연가스는 거의 없다.
import { AMBER_T, BLUE_T, FLAME_F, FLAME_T, GREEN_T, INK, MUTED } from './ink';

export const ZELDOVICH_TA = 38370;
/** k(T2) / k(T1) — 율속 단계 O + N2 → NO + N 의 속도 상수 비. */
export function thermalRateRatio(T1: number, T2: number): number {
  return Math.exp(ZELDOVICH_TA * (1 / T1 - 1 / T2));
}

const PATHS = [
  { name: '열적 NOx', who: 'Zeldovich', eq: 'O + N₂ → NO + N', note: '속도가 ≈1,800 K 무렵부터 가파름 · 양은 체류 시간·O2 도', ink: FLAME_T, bg: '#fff7ed', bd: '#fdba74' },
  { name: '즉발 NOx', who: 'Fenimore', eq: 'CH + N₂ → HCN + N → NO', note: '화염면 · 연료 과잉 쪽', ink: BLUE_T, bg: '#eff6ff', bd: '#93c5fd' },
  { name: '연료 NOx', who: 'fuel-N', eq: '연료 속 N(NH₃·HCN) → NO', note: '천연가스엔 거의 없음', ink: GREEN_T, bg: '#f0fdf4', bd: '#86efac' },
];

export function NoxPaths() {
  // 열적 NO 생성 속도(상대값) 1,400–2,400 K — 2,400 K 를 1 로.
  const T0 = 1400, T1 = 2400;
  const gx = (T: number) => 44 + ((T - T0) / (T1 - T0)) * 256;
  const gy = (r: number) => 330 - r * 90;
  const pts: string[] = [];
  for (let T = T0; T <= T1; T += 20) pts.push(`${gx(T).toFixed(1)},${gy(thermalRateRatio(T1, T)).toFixed(1)}`);
  return (
    <div className="viz">
      <svg viewBox="0 0 320 372" width="320" role="img"
        aria-label="NOx 생성 세 경로: 열적(Zeldovich, 생성 속도가 약 1,800 K 무렵부터 가파름 — 문턱 아님, 양은 체류 시간·O2 농도도 좌우), 즉발(Fenimore, CH + N2), 연료 NOx(연료 속 질소). 아래 그래프는 온도에 따른 열적 NO 생성 속도.">
        {PATHS.map((p, i) => {
          const y = 6 + i * 66;
          return (
            <g key={p.name}>
              <rect x="6" y={y} width="308" height="58" rx="10" fill={p.bg} stroke={p.bd} />
              <text x="16" y={y + 20} fontSize="13.5" fontWeight="800" fill={p.ink}>{p.name}</text>
              <text x="304" y={y + 20} textAnchor="end" fontSize="11" fill={MUTED}>{p.who}</text>
              <text x="16" y={y + 38} fontSize="12.5" fontWeight="700" fill={INK}>{p.eq}</text>
              <text x="16" y={y + 53} fontSize="11" fill={MUTED}>{p.note}</text>
            </g>
          );
        })}
        {/* 열적 NO 속도 곡선 */}
        <text x="44" y="226" fontSize="12" fontWeight="800" fill={INK}>열적 NO 생성 속도 (2,400 K = 1)</text>
        <rect x={gx(1800)} y="236" width={gx(T1) - gx(1800)} height="94" fill="#fff7ed" />
        <line x1="44" y1="330" x2="300" y2="330" stroke={INK} />
        <line x1="44" y1="236" x2="44" y2="330" stroke={INK} />
        {[0, 0.5, 1].map((r) => (
          <text key={r} x="38" y={gy(r) + 4} textAnchor="end" fontSize="11" fill={MUTED}>{r}</text>
        ))}
        {[1400, 1800, 2000, 2400].map((T) => (
          <g key={T}>
            <line x1={gx(T)} y1="330" x2={gx(T)} y2="335" stroke={INK} />
            <text x={gx(T)} y="348" textAnchor="middle" fontSize="11" fill={INK}>{T.toLocaleString('ko-KR')}</text>
          </g>
        ))}
        <line x1={gx(1800)} y1="236" x2={gx(1800)} y2="330" stroke={AMBER_T} strokeDasharray="4 3" />
        <polyline points={pts.join(' ')} fill="none" stroke={FLAME_F} strokeWidth="3" />
        <text x={gx(1800) + 6} y="252" fontSize="11" fontWeight="700" fill={AMBER_T}>≈1,800 K 부터 가파름(문턱 아님)</text>
        <text x="300" y="366" textAnchor="end" fontSize="11.5" fontWeight="700" fill={MUTED}>화염 온도 T (K)</text>
      </svg>
      <p className="muted small viz-cap">그래서 저NOx 버너는 최고 온도를 낮춘다 — 희석·단계 연소·배기 재순환.</p>
    </div>
  );
}
