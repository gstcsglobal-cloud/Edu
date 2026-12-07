// %LEL 눈금: 0–100 %LEL = 0–LFL. 메탄 LFL 5.0 vol%(Zabetakis, engine FLAMMABILITY) → 100 %LEL = 5.0 vol% = 50,000 ppm.
// IEC 60079-20-1 은 메탄 LFL 4.4 vol%(engine FLAMMABILITY_IEC) — 감지기를 이 값으로 교정하면 100 %LEL = 4.4 vol%.
// 경보 단계(10 %·25 %LEL 등)는 감지기·설비 기준·법규마다 다르다 — 그림은 «예»로만 보인다.
import { FLAMMABILITY, FLAMMABILITY_IEC } from '../../engine';
import { AMBER_F, AMBER_T, INK, MUTED, RED_F, RED_T, GREEN_F, AXIS } from './ink';

export const LFL_CH4 = FLAMMABILITY.CH4.lfl;
export const LFL_CH4_IEC = FLAMMABILITY_IEC.CH4.lfl;
export const LEL_ALARMS_EXAMPLE = [10, 25] as const;
/** %LEL → vol% (교정에 쓴 LFL 기준) */
export function lelToVol(pctLel: number, lfl: number = LFL_CH4): number { return (pctLel / 100) * lfl; }

export function LelMeter() {
  const cx = 160, cy = 166, R = 108;
  const ang = (p: number) => Math.PI * (1 - p / 100); // 0 %LEL = 왼쪽, 100 = 오른쪽
  const pt = (p: number, r: number) => [cx + r * Math.cos(ang(p)), cy - r * Math.sin(ang(p))] as const;
  const arc = (a: number, b: number, r: number) => {
    const [x1, y1] = pt(a, r); const [x2, y2] = pt(b, r);
    return `M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}`;
  };
  const needle = 20;
  const [nx, ny] = pt(needle, R - 26);
  const [a1, a2] = LEL_ALARMS_EXAMPLE;
  return (
    <div className="viz">
      <svg viewBox="0 0 320 296" width="320" role="img"
        aria-label={`가스 감지기 눈금 0에서 100 퍼센트 LEL 은 메탄 0에서 ${LFL_CH4} vol퍼센트. 예시 경보 ${a1}과 ${a2} 퍼센트 LEL. 바늘 ${needle} 퍼센트 LEL 은 ${lelToVol(needle)} vol퍼센트.`}>
        <text x="160" y="16" textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>%LEL 눈금 = LFL 을 100 으로</text>
        <path d={arc(0, a1, R)} stroke={GREEN_F} strokeWidth="18" fill="none" />
        <path d={arc(a1, a2, R)} stroke={AMBER_F} strokeWidth="18" fill="none" />
        <path d={arc(a2, 100, R)} stroke={RED_F} strokeWidth="18" fill="none" />
        {[0, 25, 50, 75, 100].map((p) => {
          const [x1, y1] = pt(p, R - 12); const [x2, y2] = pt(p, R + 12);
          const [lx, ly] = pt(p, R + 26); const [vx, vy] = pt(p, R - 32);
          return (
            <g key={p}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth="2" />
              <text x={lx} y={ly + 4} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={INK}>{p}</text>
              <text x={vx} y={vy + 4} textAnchor="middle" fontSize="10.5" fill={MUTED}>{lelToVol(p).toFixed(p % 50 ? 2 : 1)}</text>
            </g>
          );
        })}
        {LEL_ALARMS_EXAMPLE.map((p) => {
          const [x1, y1] = pt(p, R - 9); const [x2, y2] = pt(p, R + 9);
          return <line key={p} x1={x1} y1={y1} x2={x2} y2={y2} stroke={p === a1 ? AMBER_T : RED_T} strokeWidth="3" />;
        })}
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="6" fill={INK} />
        <text x={cx} y={cy + 24} textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>{needle} %LEL = {lelToVol(needle).toFixed(1)} vol% = {(lelToVol(needle) * 10000).toLocaleString('ko-KR')} ppm</text>
        <text x={cx} y={cy + 44} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={AMBER_T}>경보 예: {a1} / {a2} %LEL — 설비·법규에 따름</text>
        <rect x="10" y={cy + 56} width="300" height="66" rx="8" fill="#f8fafc" stroke={AXIS} />
        <text x="20" y={cy + 76} fontSize="11" fill={INK}>100 %LEL = 메탄 LFL {LFL_CH4} vol% (Zabetakis)</text>
        <text x="20" y={cy + 112} fontSize="11" fill={MUTED}>바깥 숫자 = %LEL · 안쪽 숫자 = CH₄ vol%</text>
        <text x="20" y={cy + 94} fontSize="11" fill={INK}>IEC 60079-20-1 은 {LFL_CH4_IEC} vol% → {a1} %LEL = {lelToVol(a1, LFL_CH4_IEC).toFixed(2)} vol%</text>
      </svg>
      <p className="muted small viz-cap">감지기가 어느 LFL 로 교정됐는지(5.0 또는 4.4) 설명서로 확인한다 — 같은 %LEL 이라도 실제 농도가 다르다.</p>
    </div>
  );
}
