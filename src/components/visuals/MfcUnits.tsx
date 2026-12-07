// MFC 표시 «10 SLM» 이 어느 기준 온도의 리터냐에 따라 실제 몰수가 다르다.
// 몰부피(engine REF_*): 0 °C 22.414 · 20 °C 24.055 · 25 °C 24.465 L/mol (101.325 kPa).
// 0 °C(Nm³) 기준으로 바꾸면: 10 × 22.414/22.414 = 10.00 · 10 × 22.414/24.055 = 9.32 · 10 × 22.414/24.465 = 9.16 NLPM.
// 즉 같은 «10 SLM» 이라도 20 °C 기준 MFC 는 0 °C 기준보다 약 6.8 %, 25 °C 기준은 약 8.4 % 적은 가스를 보낸다.
// 가스 보정 계수(GCF): N2 로 교정한 열식 MFC 에 다른 가스를 흘리면 실제 = 표시 × GCF.
// 예: CH4 ≈ 0.72 (MKS·Brooks 등 제조사 표 근처 값 — 기종·표마다 다르므로 반드시 그 MFC 설명서 값을 쓴다).
import { convertLpm, REF_NORMAL, REF_20C, REF_25C } from '../../engine';
import { BLUE_F, BLUE_T, FLAME_T, INK, MUTED, PANEL, AXIS } from './ink';

export const MFC_SLM = 10;
export const MFC_CASES = [
  { t: 0, ref: REF_NORMAL },
  { t: 20, ref: REF_20C },
  { t: 25, ref: REF_25C },
].map((c) => ({ ...c, nlpm: convertLpm(MFC_SLM, c.ref, REF_NORMAL) }));
export const GCF_CH4_EXAMPLE = 0.72;

export function MfcUnits() {
  const x0 = 92, w = 172;
  const bar = (v: number) => (v / MFC_SLM) * w;
  return (
    <div className="viz">
      <svg viewBox="0 0 320 300" width="320" role="img"
        aria-label={`표시값 10 SLM 을 0 도 기준 몰수로 바꾸면: 0 도 기준 MFC ${MFC_CASES[0].nlpm.toFixed(2)}, 20 도 기준 ${MFC_CASES[1].nlpm.toFixed(2)}, 25 도 기준 ${MFC_CASES[2].nlpm.toFixed(2)} NLPM. 가스 보정 계수: 실제 유량은 표시값 곱하기 GCF.`}>
        <text x="160" y="18" textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>같은 «10 SLM», 실제 가스량은?</text>
        <text x="160" y="36" textAnchor="middle" fontSize="11" fill={MUTED}>0 °C·1 atm(Nm³) 기준 LPM 으로 바꿔 비교</text>
        {MFC_CASES.map((c, i) => {
          const y = 52 + i * 44;
          return (
            <g key={c.t}>
              <text x={x0 - 8} y={y + 15} textAnchor="end" fontSize="12" fontWeight="700" fill={INK}>{c.t} °C 기준</text>
              <text x={x0 - 8} y={y + 30} textAnchor="end" fontSize="11" fill={MUTED}>{c.ref.vm} L/mol</text>
              <rect x={x0} y={y + 4} width={w} height="26" rx="5" fill={PANEL} stroke={AXIS} strokeDasharray="3 3" />
              <rect x={x0} y={y + 4} width={bar(c.nlpm)} height="26" rx="5" fill={i === 0 ? BLUE_F : '#93c5fd'} />
              <text x={x0 + 8} y={y + 22} fontSize="13" fontWeight="800" fill="#0b2a5b">{c.nlpm.toFixed(2)} NLPM</text>
              {i > 0 && <text x={x0 + w + 4} y={y + 22} fontSize="11" fontWeight="700" fill={FLAME_T}>−{((1 - c.nlpm / MFC_SLM) * 100).toFixed(1)}%</text>}
            </g>
          );
        })}
        <text x="160" y="196" textAnchor="middle" fontSize="11" fill={MUTED}>LPM 만 적힌 기록은 기준 온도를 같이 적어야 몰수가 정해진다</text>
        {/* GCF 개념 화살표 */}
        <rect x="8" y="210" width="304" height="82" rx="10" fill="#eff6ff" stroke="#bfdbfe" />
        <text x="18" y="230" fontSize="12" fontWeight="800" fill={BLUE_T}>가스 보정 계수(GCF)</text>
        <rect x="18" y="240" width="74" height="32" rx="6" fill="#fff" stroke={AXIS} />
        <text x="55" y="261" textAnchor="middle" fontSize="12" fontWeight="700" fill={INK}>표시 (N₂)</text>
        <line x1="96" y1="256" x2="196" y2="256" stroke={BLUE_T} strokeWidth="2.5" />
        <path d="M196 250 L206 256 L196 262 Z" fill={BLUE_T} />
        <text x="151" y="250" textAnchor="middle" fontSize="12" fontWeight="800" fill={BLUE_T}>× GCF</text>
        <rect x="210" y="240" width="92" height="32" rx="6" fill="#fff" stroke={BLUE_T} />
        <text x="256" y="261" textAnchor="middle" fontSize="12" fontWeight="700" fill={INK}>실제 (그 가스)</text>
        <text x="18" y="286" fontSize="11" fill={MUTED}>예: CH₄ ≈ {GCF_CH4_EXAMPLE} — 값은 MFC 설명서 표를 따른다</text>
      </svg>
      <p className="muted small viz-cap">0 °C 기준 10 = {MFC_CASES[0].nlpm.toFixed(2)} · 20 °C 기준 = {MFC_CASES[1].nlpm.toFixed(2)} · 25 °C 기준 = {MFC_CASES[2].nlpm.toFixed(2)} NLPM (몰부피 비).</p>
    </div>
  );
}
