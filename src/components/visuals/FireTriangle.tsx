// 연소 삼각형: 연료 · 산소 · 점화원(열) — 셋 중 하나만 빠져도 불은 꺼진다(소화의 원리: 제거·질식·냉각).
// 3T(완전 연소 조건): Temperature 온도 · Time 체류 시간 · Turbulence 혼합(난류).
import { AMBER_F, BLUE_F, BLUE_T, FLAME_F, FLAME_T, GREEN_T, INK, MUTED, PANEL, RED_F, RED_T } from './ink';

const T3 = [
  { k: 'T', en: 'Temperature', ko: '온도', d: '충분히 뜨겁게' },
  { k: 'T', en: 'Time', ko: '시간', d: '오래 머물게' },
  { k: 'T', en: 'Turbulence', ko: '혼합', d: '잘 섞이게' },
];

export function FireTriangle() {
  // 꼭짓점: 위(점화원) · 왼쪽 아래(연료) · 오른쪽 아래(산소)
  const top = { x: 160, y: 22 }, left = { x: 52, y: 196 }, right = { x: 268, y: 196 };
  return (
    <div className="viz">
      <svg viewBox="0 0 320 330" width="320" role="img"
        aria-label="연소 삼각형: 연료, 산소, 점화원 중 하나라도 없으면 연소가 멈춘다. 완전 연소의 3T는 온도, 시간, 혼합.">
        <polygon points={`${top.x},${top.y} ${left.x},${left.y} ${right.x},${right.y}`} fill="#fff7ed" stroke={FLAME_F} strokeWidth="3" strokeLinejoin="round" />
        {/* 불꽃 */}
        <path d="M160 92c10 16 22 26 22 44a22 22 0 0 1-44 0c0-11 6-17 9-25 3 8 6 11 9 11-3-9-2-19 4-30z" fill={FLAME_F} />
        <path d="M160 132c5 6 9 9 9 15a9 9 0 0 1-18 0c0-5 4-9 9-15z" fill={AMBER_F} />
        <text x="160" y="186" textAnchor="middle" fontSize="13" fontWeight="800" fill={FLAME_T}>연소</text>
        {/* 변 이름(변 바깥쪽) */}
        <text x="96" y="96" textAnchor="end" fontSize="13.5" fontWeight="800" fill={RED_T}>점화원</text>
        <text x="96" y="113" textAnchor="end" fontSize="12" fill={RED_T}>(열·불꽃)</text>
        <text x="224" y="96" fontSize="13.5" fontWeight="800" fill={BLUE_T}>산소 O₂</text>
        <text x="224" y="113" fontSize="12" fill={BLUE_T}>(공기)</text>
        <text x="160" y="218" textAnchor="middle" fontSize="13.5" fontWeight="800" fill={GREEN_T}>연료 (CH₄ 등)</text>
        <circle cx={top.x} cy={top.y} r="5" fill={RED_F} />
        <circle cx={right.x} cy={right.y} r="5" fill={BLUE_F} />
        <circle cx={left.x} cy={left.y} r="5" fill={GREEN_T} />
        {/* 3T */}
        <text x="160" y="248" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={INK}>완전 연소의 3T</text>
        {T3.map((t, i) => {
          const x = 8 + i * 104;
          return (
            <g key={t.en}>
              <rect x={x} y={258} width="96" height="64" rx="10" fill={PANEL} stroke="#d1d5db" />
              <text x={x + 48} y={278} textAnchor="middle" fontSize="13" fontWeight="800" fill={FLAME_T}>{t.ko}</text>
              <text x={x + 48} y={294} textAnchor="middle" fontSize="11" fill={MUTED}>{t.en}</text>
              <text x={x + 48} y={312} textAnchor="middle" fontSize="11.5" fill={INK}>{t.d}</text>
            </g>
          );
        })}
      </svg>
      <p className="muted small viz-cap">세 변 중 하나를 빼면 불이 꺼진다 — 연료 차단(제거) · 산소 차단(질식) · 열 빼앗기(냉각).</p>
    </div>
  );
}
