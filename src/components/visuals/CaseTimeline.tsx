// 사례 연구의 흐름 — 증상 → 데이터 → 가설 → 판별 측정 → 원인 → 조치 → 검증.
// 숫자 없음(어떤 사례에도 쓰는 뼈대). 휴대폰 폭(390 px)에서 읽히게 세로로 늘어놓는다.
import { BLUE_T, FLAME_T, GREEN_T, INK, MUTED, PURPLE_T, AXIS } from './ink';

export const CASE_STEPS: readonly { k: string; d: string; c: string }[] = [
  { k: '증상', d: '무엇이 이상한가 — 경보·CO 높음·불꽃 색', c: FLAME_T },
  { k: '데이터', d: '유량·O₂·CO·온도를 기준(wet/dry·0 °C)과 같이', c: BLUE_T },
  { k: '가설', d: '원인 후보를 2–3개 — 공기 부족? 희석? 센서?', c: PURPLE_T },
  { k: '판별 측정', d: '한 번에 한 변수만 바꿔 후보를 가른다', c: PURPLE_T },
  { k: '원인', d: '측정이 지지하는 하나 — 근거를 숫자로', c: FLAME_T },
  { k: '조치', d: '원인을 없애는 변경(설정·부품·절차)', c: GREEN_T },
  { k: '검증', d: '같은 조건에서 다시 재서 전후 비교', c: GREEN_T },
];

export function CaseTimeline() {
  const rowH = 50, top = 30;
  const h = top + CASE_STEPS.length * rowH + 4;
  return (
    <div className="viz">
      <svg viewBox={`0 0 320 ${h}`} width="320" role="img"
        aria-label={`사례 연구 순서: ${CASE_STEPS.map((s) => s.k).join(', ')}.`}>
        <text x="160" y="16" textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>트러블슈팅은 이 순서로</text>
        <line x1="30" y1={top + 16} x2="30" y2={top + (CASE_STEPS.length - 1) * rowH + 16} stroke={AXIS} strokeWidth="2" />
        {CASE_STEPS.map((s, i) => {
          const y = top + i * rowH;
          return (
            <g key={s.k}>
              <circle cx="30" cy={y + 16} r="13" fill="#fff" stroke={s.c} strokeWidth="2.5" />
              <text x="30" y={y + 21} textAnchor="middle" fontSize="13" fontWeight="800" fill={s.c}>{i + 1}</text>
              <text x="54" y={y + 15} fontSize="14" fontWeight="800" fill={s.c}>{s.k}</text>
              <text x="54" y={y + 34} fontSize="11.5" fill={MUTED}>{s.d}</text>
            </g>
          );
        })}
      </svg>
      <p className="muted small viz-cap">가설을 «판별 측정» 없이 원인으로 적지 않는다. 검증까지 해야 사례가 닫힌다.</p>
    </div>
  );
}
