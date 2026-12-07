// 공 모형 분자 — 원소 색: C 짙은 회색, H 흰색(밝은 바탕에서 보이게 회색 테), O 빨강, N 파랑.
import { Formula } from './Formula';

export const ELEMENT_COLOR: Record<string, string> = { C: '#4b5563', H: '#ffffff', O: '#ef4444', N: '#3b82f6', F: '#a3e635', Ar: '#c084fc' };
const RADIUS: Record<string, number> = { C: 0.44, H: 0.3, O: 0.42, N: 0.42, F: 0.38, Ar: 0.48 };

interface Atom { e: string; x: number; y: number }
interface Model { atoms: Atom[]; bonds: [number, number, number][] } // [a, b, 결합 차수]

const MODELS: Record<string, Model> = {
  C: { atoms: [{ e: 'C', x: 0, y: 0 }], bonds: [] },
  Ar: { atoms: [{ e: 'Ar', x: 0, y: 0 }], bonds: [] },
  H2: { atoms: [{ e: 'H', x: -0.38, y: 0 }, { e: 'H', x: 0.38, y: 0 }], bonds: [[0, 1, 1]] },
  O2: { atoms: [{ e: 'O', x: -0.55, y: 0 }, { e: 'O', x: 0.55, y: 0 }], bonds: [[0, 1, 2]] },
  N2: { atoms: [{ e: 'N', x: -0.55, y: 0 }, { e: 'N', x: 0.55, y: 0 }], bonds: [[0, 1, 3]] },
  CO: { atoms: [{ e: 'C', x: -0.56, y: 0 }, { e: 'O', x: 0.56, y: 0 }], bonds: [[0, 1, 3]] },
  CO2: { atoms: [{ e: 'O', x: -1.05, y: 0 }, { e: 'C', x: 0, y: 0 }, { e: 'O', x: 1.05, y: 0 }], bonds: [[0, 1, 2], [1, 2, 2]] },
  H2O: { atoms: [{ e: 'O', x: 0, y: -0.2 }, { e: 'H', x: -0.72, y: 0.42 }, { e: 'H', x: 0.72, y: 0.42 }], bonds: [[0, 1, 1], [0, 2, 1]] },
  CH4: {
    atoms: [
      { e: 'C', x: 0, y: 0 }, { e: 'H', x: -0.72, y: -0.62 }, { e: 'H', x: 0.72, y: -0.62 },
      { e: 'H', x: -0.72, y: 0.62 }, { e: 'H', x: 0.72, y: 0.62 },
    ],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
  },
};

export function hasModel(formula: string): boolean { return formula in MODELS; }

export function Molecule({ formula, size = 64, label = false }: { formula: string; size?: number; label?: boolean }) {
  const m = MODELS[formula];
  if (!m) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={formula}>
        <rect x="8" y="24" width="84" height="52" rx="10" fill="#f1f5f9" stroke="#9ca3af" />
        <text x="50" y="57" textAnchor="middle" fontSize="22" fill="#1f2937">{formula}</text>
      </svg>
    );
  }
  const pad = 0.1;
  const xs = m.atoms.map((a) => [a.x - (RADIUS[a.e] ?? 0.4), a.x + (RADIUS[a.e] ?? 0.4)]).flat();
  const ys = m.atoms.map((a) => [a.y - (RADIUS[a.e] ?? 0.4), a.y + (RADIUS[a.e] ?? 0.4)]).flat();
  const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad;
  const minY = Math.min(...ys) - pad, maxY = Math.max(...ys) + pad;
  const w = maxX - minX, h = maxY - minY;
  const side = Math.max(w, h);
  const vb = `${minX - (side - w) / 2} ${minY - (side - h) / 2} ${side} ${side}`;
  return (
    <figure className="molecule">
      <svg width={size} height={size} viewBox={vb} role="img" aria-label={`${formula} 분자 모형`}>
        {m.bonds.map(([a, b, order], i) => {
          const A = m.atoms[a], B = m.atoms[b];
          const dx = B.x - A.x, dy = B.y - A.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const offs = order === 1 ? [0] : order === 2 ? [-0.07, 0.07] : [-0.11, 0, 0.11];
          return offs.map((o, j) => (
            <line key={`${i}-${j}`} x1={A.x + nx * o} y1={A.y + ny * o} x2={B.x + nx * o} y2={B.y + ny * o}
              stroke="#6b7280" strokeWidth={0.06} strokeLinecap="round" />
          ));
        })}
        {m.atoms.map((a, i) => (
          <g key={i}>
            <circle cx={a.x} cy={a.y} r={RADIUS[a.e] ?? 0.4} fill={ELEMENT_COLOR[a.e] ?? '#64748b'} stroke={a.e === 'H' ? '#6b7280' : '#374151'} strokeWidth={a.e === 'H' ? 0.05 : 0.04} />
            <circle cx={a.x - (RADIUS[a.e] ?? 0.4) * 0.35} cy={a.y - (RADIUS[a.e] ?? 0.4) * 0.35} r={(RADIUS[a.e] ?? 0.4) * 0.25} fill="#ffffff" opacity={a.e === 'H' ? 0.0 : 0.25} />
            {size >= 56 && (
              <text x={a.x} y={a.y + 0.1} textAnchor="middle" fontSize={0.28} fontWeight={700} fill={a.e === 'H' ? '#0f172a' : '#ffffff'}>{a.e}</text>
            )}
          </g>
        ))}
      </svg>
      {label && <figcaption><Formula text={formula} /></figcaption>}
    </figure>
  );
}
