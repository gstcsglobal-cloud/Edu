// LNG 조성 막대(«예시» — 공급사 규격 아님)와 메탄 HHV/LHV 비교.
// 조성: engine LNG_EXAMPLES 의 «중간 LNG (예시)» CH4 92.5 · C2H6 5 · C3H8 1.5 · C4H10 0.6 · N2 0.4 mol%.
//   LNG 의 메탄은 대개 약 90–97 mol% (희박 97 ~ 농후 89 예시 범위와 같다).
// 발열량: HHV = 890.3 kJ/mol ÷ 22.414 L/mol = 39.7 MJ/Nm³ · LHV = 802.3 ÷ 22.414 = 35.8 MJ/Nm³ (engine hhvMJperM3·lhvMJperM3).
//   차이 3.9 MJ/Nm³ (약 10 %) = 생성된 물 2 mol 의 증발 잠열(물이 응축할 때만 회수).
import { hhvMJperM3, lhvMJperM3, LNG_EXAMPLES } from '../../engine';
import { Formula } from '../Formula';
import { BLUE_F, FLAME_F, INK, MUTED } from './ink';

const EX = LNG_EXAMPLES.find((e) => e.id === 'medium') ?? LNG_EXAMPLES[0];
const COLORS: Record<string, string> = { CH4: '#f59e0b', C2H6: '#ef4444', C3H8: '#a855f7', C4H10: '#0ea5e9', N2: '#6b7280', CO2: '#94a3b8' };
const NAMES: Record<string, string> = { CH4: '메탄', C2H6: '에탄', C3H8: '프로판', C4H10: '부탄', N2: '질소', CO2: '이산화탄소' };

export const LNG_HHV = hhvMJperM3();
export const LNG_LHV = lhvMJperM3();

export function LngComposition() {
  const parts = Object.entries(EX.mix).filter(([, v]) => (v ?? 0) > 0) as [string, number][];
  const total = parts.reduce((s, [, v]) => s + v, 0);
  const W = 300, x0 = 10;
  let acc = 0;
  const maxMJ = 45;
  const bw = (v: number) => (v / maxMJ) * 210;
  return (
    <div className="viz">
      <svg viewBox="0 0 320 96" width="320" role="img"
        aria-label={`LNG 조성 예시: ${parts.map(([k, v]) => `${NAMES[k]} ${v}%`).join(', ')}. 특정 공급사 규격이 아님.`}>
        <text x={x0} y="16" fontSize="13" fontWeight="800" fill={INK}>LNG 조성 (mol%)</text>
        <rect x="236" y="4" width="74" height="18" rx="9" fill="#fef3c7" stroke="#f5c451" />
        <text x="273" y="17" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#92400e">예시</text>
        {parts.map(([k, v]) => {
          const w = (v / total) * W;
          const el = <rect key={k} x={x0 + (acc / total) * W} y="30" width={Math.max(w, 1.2)} height="34" fill={COLORS[k]} stroke="#fff" strokeWidth="0.8" />;
          acc += v;
          return el;
        })}
        <text x={x0 + 8} y="52" fontSize="13" fontWeight="800" fill="#3b1d02">CH₄ {EX.mix.CH4}%</text>
        <path d={`M${x0 + W - 22} 68 v6 H${x0 + W} v-6`} fill="none" stroke={MUTED} />
        <text x={x0 + W} y="88" textAnchor="end" fontSize="11" fill={MUTED}>나머지 {(total - (EX.mix.CH4 ?? 0)).toFixed(1)}% = 아래 목록</text>
      </svg>
      <ul className="legend legend-2col">
        {parts.map(([k, v]) => (
          <li key={k}>
            <span className="swatch" style={{ background: COLORS[k] }} />
            <span className="legend-name"><Formula text={k} /> {NAMES[k]}</span>
            <span className="legend-val">{v}%</span>
          </li>
        ))}
      </ul>
      <p className="muted small viz-cap">LNG 의 메탄은 대개 약 90–97 %. 실제 값은 공급사 성적서를 본다.</p>
      <svg viewBox="0 0 320 112" width="320" role="img"
        aria-label={`메탄 발열량: 고위발열량 HHV ${LNG_HHV.toFixed(1)}, 저위발열량 LHV ${LNG_LHV.toFixed(1)} MJ/Nm³`}>
        <text x="10" y="16" fontSize="13" fontWeight="800" fill={INK}>메탄 발열량 (MJ/Nm³)</text>
        {[
          { k: 'HHV 고위', v: LNG_HHV, c: FLAME_F, sub: '물이 응축(액체)' },
          { k: 'LHV 저위', v: LNG_LHV, c: BLUE_F, sub: '물은 수증기 — 버너 «화력» 기준' },
        ].map((b, i) => {
          const y = 28 + i * 42;
          return (
            <g key={b.k}>
              <text x="10" y={y + 15} fontSize="12.5" fontWeight="700" fill={INK}>{b.k}</text>
              <rect x="74" y={y + 2} width={bw(b.v)} height="18" rx="4" fill={b.c} />
              <text x={74 + bw(b.v) + 6} y={y + 16} fontSize="13" fontWeight="800" fill={INK}>{b.v.toFixed(1)}</text>
              <text x="74" y={y + 34} fontSize="11" fill={MUTED}>{b.sub}</text>
            </g>
          );
        })}
      </svg>
      <p className="muted small viz-cap">차이 {(LNG_HHV - LNG_LHV).toFixed(1)} MJ/Nm³ (약 {Math.round(((LNG_HHV - LNG_LHV) / LNG_HHV) * 100)} %) = 생긴 물의 증발 잠열. 0 °C·1 atm 기준.</p>
    </div>
  );
}
