// 아레니우스 k = A·exp(−Ea/RT). 두 Ea(50·100 kJ/mol)를 골라 300~600 K 곡선을 그린다(A 는 지워지도록 k/k(600 K) 로 정규화).
// R = 8.314462618 J/(mol·K). 예: 300→310 K 에서 k 비 = exp(Ea/R·(1/300−1/310)) = 1.91 (50 kJ/mol), 3.64 (100 kJ/mol).
import { useState } from 'react';

const R = 8.314462618;
const T0 = 300, T1 = 600;

export function rateRatio(EaKJ: number, Ta: number, Tb: number): number {
  return Math.exp(((EaKJ * 1000) / R) * (1 / Ta - 1 / Tb));
}

export function Arrhenius() {
  const [Ea, setEa] = useState(50);
  const x = (T: number) => 44 + ((T - T0) / (T1 - T0)) * 262;
  const y = (v: number) => 186 - v * 160;
  const pts: string[] = [];
  for (let T = T0; T <= T1; T += 5) pts.push(`${x(T).toFixed(1)},${y(1 / rateRatio(Ea, T, T1)).toFixed(1)}`);
  const r10 = rateRatio(Ea, 300, 310);
  return (
    <div className="viz" data-noswipe>
      <div className="seg seg-sm" role="radiogroup" aria-label="활성화 에너지">
        {[50, 100].map((v) => (
          <button key={v} type="button" role="radio" aria-checked={Ea === v} className={`seg-btn${Ea === v ? ' on' : ''}`} onClick={() => setEa(v)}>
            Ea {v} kJ/mol
          </button>
        ))}
      </div>
      <svg viewBox="0 0 320 222" width="320" role="img" aria-label={`Ea ${Ea} kJ/mol 일 때 온도에 따른 반응 속도 곡선. 300 K 에서 310 K 로 올리면 ${r10.toFixed(1)}배`}>
        <line x1="44" y1="20" x2="44" y2="186" stroke="#64748b" />
        <line x1="44" y1="186" x2="308" y2="186" stroke="#64748b" />
        {[0, 0.5, 1].map((v) => (
          <g key={v}><line x1="40" y1={y(v)} x2="44" y2={y(v)} stroke="#64748b" /><text x="36" y={y(v) + 4} fontSize="12" fill="#94a3b8" textAnchor="end">{v}</text></g>
        ))}
        {[300, 400, 500, 600].map((T) => (
          <g key={T}><line x1={x(T)} y1="186" x2={x(T)} y2="190" stroke="#64748b" /><text x={x(T)} y="203" fontSize="12" fill="#94a3b8" textAnchor="middle">{T}</text></g>
        ))}
        <polyline points={pts.join(' ')} fill="none" stroke="#f97316" strokeWidth="3" />
        <text x="176" y="218" fontSize="12.5" fill="#e2e8f0" textAnchor="middle">온도 T (K)</text>
        <text x="50" y="14" fontSize="12.5" fill="#e2e8f0">상대 속도 k / k(600 K)</text>
      </svg>
      <p className="small viz-cap">300 K → 310 K (10 K 올림): 속도 <b>×{r10.toFixed(1)}</b>. Ea 가 클수록 온도에 더 민감하다.</p>
    </div>
  );
}
