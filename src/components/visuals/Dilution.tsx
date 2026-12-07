// 희석: 같은 연소열을 더 많은 분자가 나눠 가지면 온도가 내려간다.
// 숫자는 engine combustion() 그대로: CH4 10 · CDA 95.24 LPM → 약 2,325 K, 여기에 N2 200 LPM → 약 1,121 K (해리 무시 단열값).
// 분자 수(CH4 1 mol 기준): 생성물 CO2 1 + H2O 2 + N2 7.52 = 10.52 → N2 를 20 mol 더하면 30.52 (약 2.9 배).
import { combustion } from '../../engine';
import { BLUE_F, FLAME_T, INK, MUTED } from './ink';

export const DILUTION_CASES = [
  { label: '희석 없음', n2: 0 },
  { label: 'N₂ 200 LPM 추가', n2: 200 },
].map((c) => ({ ...c, K: combustion({ fuelLpm: 10, o2Lpm: 0, cdaLpm: 95.24, n2Lpm: c.n2 }).flameK }));

// 칸 안 분자 점 — 고정 배치(난수 없음).
function dots(n: number, x: number, y: number, w: number, h: number, color: string, stroke: string) {
  const cols = Math.ceil(Math.sqrt((n * w) / h));
  const rows = Math.ceil(n / cols);
  const dx = w / cols, dy = h / rows;
  return Array.from({ length: n }, (_, i) => (
    <circle key={i} cx={x + dx * ((i % cols) + 0.5) + ((Math.floor(i / cols) % 2) * dx) / 4} cy={y + dy * (Math.floor(i / cols) + 0.5)}
      r={Math.min(dx, dy) * 0.3} fill={color} stroke={stroke} strokeWidth="1" />
  ));
}

export function Dilution() {
  const [a, b] = DILUTION_CASES;
  const hot = (K: number) => (K > 2000 ? '#ef4444' : K > 1400 ? '#f97316' : '#fbbf24');
  return (
    <div className="viz">
      <svg viewBox="0 0 320 232" width="320" role="img"
        aria-label={`희석 없음 약 ${Math.round(a.K)} K, 질소 200 LPM 추가 시 약 ${Math.round(b.K)} K. 같은 열을 더 많은 분자가 나눠 가진다.`}>
        <text x="160" y="16" textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>같은 열을 몇 개가 나눠 갖나?</text>
        {[a, b].map((c, i) => {
          const x = 8 + i * 160;
          const n = i === 0 ? 11 : 31;
          return (
            <g key={c.label}>
              <rect x={x} y="28" width="144" height="120" rx="10" fill="#fff7ed" stroke="#fdba74" />
              {i === 0
                ? dots(n, x + 8, 36, 128, 104, hot(c.K), '#9a3412')
                : (
                  <>
                    {dots(11, x + 8, 36, 128, 40, hot(c.K), '#9a3412')}
                    {dots(20, x + 8, 80, 128, 60, BLUE_F, '#1e3a8a')}
                  </>
                )}
              <text x={x + 72} y="166" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={INK}>{c.label}</text>
              <text x={x + 72} y="188" textAnchor="middle" fontSize="18" fontWeight="800" fill={FLAME_T}>≈ {Math.round(c.K).toLocaleString('ko-KR')} K</text>
              <text x={x + 72} y="206" textAnchor="middle" fontSize="11" fill={MUTED}>분자 {i === 0 ? '10.52' : '30.52'} 개 / CH₄ 1</text>
            </g>
          );
        })}
        <text x="160" y="226" textAnchor="middle" fontSize="11" fill={MUTED}>CH₄ 10 · CDA 95.24 LPM 기준 · 파랑 = 더 넣은 N₂</text>
      </svg>
      <p className="muted small viz-cap">N₂ 는 타지 않지만 열을 «나눠 먹는다». 해리 무시 단열 계산값 — 실제 버너는 더 낮다.</p>
    </div>
  );
}
