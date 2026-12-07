// 원자 = 레고 블록, 분자 = 블록을 끼워 만든 조립품.
import { ELEMENT_COLOR } from '../Molecule';

function Brick({ x, y, w, e }: { x: number; y: number; w: number; e: string }) {
  const fill = ELEMENT_COLOR[e] ?? '#64748b';
  const studs = Math.max(1, Math.round(w / 22));
  const text = e === 'H' ? '#0f172a' : '#fff';
  return (
    <g>
      {Array.from({ length: studs }, (_, i) => (
        <rect key={i} x={x + (w / studs) * i + w / studs / 2 - 6} y={y - 6} width="12" height="7" rx="2" fill={fill} stroke="#374151" strokeWidth="1" />
      ))}
      <rect x={x} y={y} width={w} height="26" rx="4" fill={fill} stroke="#374151" strokeWidth="1.5" />
      <text x={x + w / 2} y={y + 18} textAnchor="middle" fontSize="13" fontWeight="700" fill={text}>{e}</text>
    </g>
  );
}

export function AtomLego() {
  return (
    <div className="viz">
      <svg viewBox="0 0 320 210" width="100%" role="img" aria-label="원자 블록 C, H, O 와 이를 조립한 CH4, CO2">
        <text x="10" y="20" fontSize="12" fill="#4b5563">원자 = 낱개 블록</text>
        <Brick x={14} y={38} w={44} e="C" />
        <Brick x={74} y={38} w={22} e="H" />
        <Brick x={112} y={38} w={44} e="O" />
        <Brick x={172} y={38} w={44} e="N" />
        <text x="10" y="102" fontSize="12" fill="#4b5563">분자 = 블록 조립품</text>
        {/* CH4: C 위에 H 넷 */}
        <Brick x={20} y={150} w={88} e="C" />
        <Brick x={20} y={124} w={22} e="H" />
        <Brick x={42} y={124} w={22} e="H" />
        <Brick x={64} y={124} w={22} e="H" />
        <Brick x={86} y={124} w={22} e="H" />
        <text x="64" y="198" textAnchor="middle" fontSize="13" fill="#1f2937">CH₄ (C 1 + H 4)</text>
        {/* CO2: O-C-O */}
        <Brick x={170} y={150} w={44} e="O" />
        <Brick x={214} y={150} w={44} e="C" />
        <Brick x={258} y={150} w={44} e="O" />
        <text x="236" y="198" textAnchor="middle" fontSize="13" fill="#1f2937">CO₂ (C 1 + O 2)</text>
      </svg>
    </div>
  );
}
