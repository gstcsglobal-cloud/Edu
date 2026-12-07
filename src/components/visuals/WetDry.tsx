// 같은 배기를 물이 있는 채로(wet) 재느냐, 물을 빼고(dry) 재느냐.
// 수분 18 vol% 인 습가스에서 CO 50 ppm(wet) → 물을 빼면 남은 가스가 82 % 로 줄어 50 ÷ 0.82 = 61.0 ppm(dry). (engine wetToDry)
// 18 % 는 메탄-공기 양론 배기 수분(H2O 2 / 10.52 ≈ 19 %)에 가까운 예시값.
import { wetToDry } from '../../engine';
import { BLUE_F, BLUE_T, FLAME_T, INK, MUTED, RED_F, AXIS } from './ink';

export const WET_DRY = { wet: 50, h2oPct: 18, dry: wetToDry(50, 0.18) };

// 고정 격자 점 — 100칸(10×10) 중 앞 18칸 = 물, 1칸 = 오염물(눈에 보이게 크게).
function grid(x: number, y: number, size: number, water: number, gone: boolean) {
  const cells = [];
  const step = size / 10;
  let k = 0;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++, k++) {
      const isWater = k < water;
      if (isWater && gone) continue;
      const isPol = k === 55;
      cells.push(
        <circle key={k} cx={x + step * (c + 0.5)} cy={y + step * (r + 0.5)} r={isPol ? step * 0.42 : step * 0.26}
          fill={isPol ? RED_F : isWater ? BLUE_F : '#d1d5db'} stroke={isPol ? '#7f1d1d' : 'none'} strokeWidth={isPol ? 1.2 : 0} />,
      );
    }
  }
  return cells;
}

export function WetDry() {
  const { wet, h2oPct, dry } = WET_DRY;
  const s = 112;
  return (
    <div className="viz">
      <svg viewBox="0 0 320 250" width="320" role="img"
        aria-label={`수분 ${h2oPct} 퍼센트 습가스에서 CO ${wet} ppm wet. 물을 빼면 같은 CO 가 82 퍼센트의 가스에 들어 있어 ${dry.toFixed(1)} ppm dry.`}>
        <text x="160" y="16" textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>같은 가스, 물을 빼면 농도가 오른다</text>
        <rect x="12" y="28" width={s + 16} height={s + 16} rx="10" fill="#fff" stroke={AXIS} />
        {grid(20, 36, s, h2oPct, false)}
        <rect x="180" y="28" width={s + 16} height={s + 16} rx="10" fill="#fff" stroke={AXIS} />
        {grid(188, 36, s, h2oPct, true)}
        <line x1="146" y1="92" x2="170" y2="92" stroke={INK} strokeWidth="2" />
        <path d="M170 86 L178 92 L170 98 Z" fill={INK} />
        <text x="160" y="80" textAnchor="middle" fontSize="11" fontWeight="700" fill={BLUE_T}>제습</text>
        <text x="76" y="176" textAnchor="middle" fontSize="12.5" fontWeight="800" fill={INK}>wet (습가스)</text>
        <text x="76" y="196" textAnchor="middle" fontSize="18" fontWeight="800" fill={FLAME_T}>{wet} ppm</text>
        <text x="76" y="212" textAnchor="middle" fontSize="11" fill={MUTED}>H₂O {h2oPct} % 포함</text>
        <text x="244" y="176" textAnchor="middle" fontSize="12.5" fontWeight="800" fill={INK}>dry (건가스)</text>
        <text x="244" y="196" textAnchor="middle" fontSize="18" fontWeight="800" fill={FLAME_T}>{dry.toFixed(1)} ppm</text>
        <text x="244" y="212" textAnchor="middle" fontSize="11" fill={MUTED}>남은 가스 {100 - h2oPct} %</text>
        <text x="160" y="234" textAnchor="middle" fontSize="12" fontWeight="700" fill={INK}>C_dry = C_wet ÷ (1 − H₂O) = {wet} ÷ {((100 - h2oPct) / 100).toFixed(2)}</text>
        <text x="160" y="249" textAnchor="middle" fontSize="11" fill={MUTED}>파랑 = 물 · 빨강 = 오염물(개수 그대로) · 회색 = 나머지</text>
      </svg>
      <p className="muted small viz-cap">오염물 개수는 그대로인데 «전체»가 줄었다. 분석기 값이 wet 인지 dry 인지 먼저 확인한다.</p>
    </div>
  );
}
