// 트러블슈팅 보고서 뼈대 — 문서 한 장 모양. 숫자 없음.
// 순서: 요약 · 현상 · 데이터(기준 명시) · 가설·판별 · 근본 원인 · 조치 · 검증 · 재발 방지.
import { BLUE_T, INK, MUTED, AXIS, FLAME_T } from './ink';

export const REPORT_SECTIONS: readonly { h: string; d: string }[] = [
  { h: '요약', d: '무엇이 · 왜 · 어떻게 고쳤나 세 줄' },
  { h: '현상', d: '언제·어디서·무엇이 — 관찰한 그대로' },
  { h: '데이터(기준 명시)', d: 'ppm wet/dry · O₂ 기준 · 0 °C LPM · 측정기' },
  { h: '가설·판별', d: '후보마다 판별 측정과 결과' },
  { h: '근본 원인', d: '«왜»를 끝까지 — 숫자 근거' },
  { h: '조치', d: '바꾼 것 · 날짜 · 담당' },
  { h: '검증', d: '같은 조건 전후 비교값' },
  { h: '재발 방지', d: '절차·인터록·점검 주기' },
];

export function ReportTemplate() {
  const top = 46, rowH = 40;
  const h = top + REPORT_SECTIONS.length * rowH + 14;
  return (
    <div className="viz">
      <svg viewBox={`0 0 320 ${h}`} width="320" role="img"
        aria-label={`보고서 뼈대: ${REPORT_SECTIONS.map((s) => s.h).join(', ')}.`}>
        <rect x="14" y="6" width="292" height={h - 12} rx="6" fill="#fff" stroke={AXIS} />
        <path d={`M276 6 L306 36`} stroke={AXIS} />
        <text x="30" y="32" fontSize="14" fontWeight="800" fill={INK}>트러블슈팅 보고서</text>
        <line x1="30" y1="40" x2="268" y2="40" stroke={FLAME_T} strokeWidth="2" />
        {REPORT_SECTIONS.map((s, i) => {
          const y = top + i * rowH;
          return (
            <g key={s.h}>
              <text x="30" y={y + 17} fontSize="12.5" fontWeight="800" fill={BLUE_T}>{i + 1}. {s.h}</text>
              <text x="44" y={y + 33} fontSize="11" fill={MUTED}>{s.d}</text>
            </g>
          );
        })}
      </svg>
      <p className="muted small viz-cap">숫자마다 기준(wet/dry · O₂ % · 0 °C)을 붙인다. 기준 없는 숫자는 비교할 수 없다.</p>
    </div>
  );
}
