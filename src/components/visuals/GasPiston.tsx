// 피스톤 속 이상기체 1 mol — PV = nRT. 온도·부피 슬라이더를 움직이면 압력이 바뀐다.
// R = 8.314462618 J/(mol·K) (CODATA/SI 2019). 기준점: 273.15 K, 22.414 L → 101.3 kPa = 1.00 atm (1 atm = 101.325 kPa).
import { useState } from 'react';

const R = 8.314462618;
const N = 1;

// 고정 입자 자리(0~1) — 그림이 매번 같게(난수 없이).
const DOTS = Array.from({ length: 18 }, (_, i) => ({ x: ((i * 37) % 97) / 97, y: ((i * 53 + 11) % 89) / 89 }));

export function pressureKPa(T: number, VL: number): number {
  return (N * R * T) / (VL / 1000) / 1000;
}

export function GasPiston() {
  const [T, setT] = useState(273);
  const [V, setV] = useState(22.4);
  const P = pressureKPa(T, V);
  const atm = P / 101.325;
  // 부피 11.2~44.8 L → 기체 칸 높이 60~200
  const gh = 60 + ((V - 11.2) / (44.8 - 11.2)) * 140;
  const top = 230 - gh;
  const hot = Math.min(1, Math.max(0, (T - 200) / 400));
  const dotColor = `rgb(${Math.round(56 + hot * 193)}, ${Math.round(189 - hot * 74)}, ${Math.round(248 - hot * 226)})`;
  const gauge = Math.min(1, P / 400);
  return (
    <div className="viz" data-noswipe>
      <svg viewBox="0 0 320 250" width="320" role="img" aria-label={`온도 ${T} K, 부피 ${V.toFixed(1)} L 일 때 압력 ${P.toFixed(1)} kPa`}>
        {/* 실린더 */}
        <path d="M40 20 V230 H170 V20" fill="none" stroke="#94a3b8" strokeWidth="3" />
        <rect x="43" y={top} width="124" height={gh} fill="rgba(56,189,248,0.08)" />
        {DOTS.map((d, i) => (
          <circle key={i} cx={50 + d.x * 108} cy={top + 8 + d.y * (gh - 16)} r="4.5" fill={dotColor} />
        ))}
        {/* 피스톤 */}
        <rect x="43" y={top - 14} width="124" height="14" rx="3" fill="#64748b" />
        <rect x="100" y="8" width="10" height={Math.max(0, top - 22)} fill="#475569" />
        {/* 압력 게이지 */}
        <text x="250" y="36" textAnchor="middle" fontSize="13" fill="#94a3b8">압력 P</text>
        <rect x="232" y="46" width="36" height="150" rx="6" fill="#0b1222" stroke="#334155" />
        <rect x="232" y={46 + 150 * (1 - gauge)} width="36" height={150 * gauge} rx="6" fill="#f97316" />
        <text x="250" y="216" textAnchor="middle" fontSize="16" fontWeight="800" fill="#e2e8f0">{P.toFixed(1)} kPa</text>
        <text x="250" y="236" textAnchor="middle" fontSize="12.5" fill="#94a3b8">= {atm.toFixed(2)} atm</text>
      </svg>
      <div className="sliders">
        <label><span>온도 T <b>{T} K</b> <span className="muted">({T - 273} °C)</span></span>
          <input type="range" min={200} max={600} step={1} value={T} onChange={(e) => setT(Number(e.target.value))} />
        </label>
        <label><span>부피 V <b>{V.toFixed(1)} L</b></span>
          <input type="range" min={11.2} max={44.8} step={0.1} value={V} onChange={(e) => setV(Number(e.target.value))} />
        </label>
      </div>
      <p className="muted small viz-cap">기체 1 mol · P = nRT / V · R = 8.314 J/(mol·K). 0 °C·22.4 L 에서 약 1 atm.</p>
    </div>
  );
}
