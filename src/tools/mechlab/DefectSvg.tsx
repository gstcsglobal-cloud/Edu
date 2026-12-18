// 용접 결함 손그림(MD22 결함 카드용) — 사진 대신 단순한 단면·윗면 그림. 크기·모양은 «알아보기용» 과장이다.
// 단면: 맞대기(V 개선) 용접을 잘라 본 모습. 윗면: 용접 비드를 위에서 본 모습.
import type { ReactNode } from 'react';
import type { DefectId } from './defect';
import { defectOf } from './defect';

const BASE = '#d5dbe2';
const BASE_LINE = '#6b7785';
const WELD = '#9aa7b6';
const WELD_LINE = '#4b5563';
const DARK = '#1f2937';
const BG = '#ffffff';

/** 가리키는 화살표 + «여기» — 답의 이름은 쓰지 않는다 */
function Pointer({ x, y, fromX, fromY }: { x: number; y: number; fromX: number; fromY: number }) {
  const ang = Math.atan2(y - fromY, x - fromX);
  const hx = x - 9 * Math.cos(ang), hy = y - 9 * Math.sin(ang);
  const px = 5 * Math.sin(ang), py = -5 * Math.cos(ang);
  return (
    <g>
      <line x1={fromX} y1={fromY} x2={hx} y2={hy} stroke="#c2410c" strokeWidth={2.5} />
      <polygon points={`${x},${y} ${hx + px},${hy + py} ${hx - px},${hy - py}`} fill="#c2410c" />
      <text x={fromX} y={fromY < y ? Math.max(12, fromY - 6) : Math.min(166, fromY + 14)} textAnchor="middle" fontSize={13} fontWeight={700} fill="#9a3412">여기</text>
    </g>
  );
}

/** 단면 바탕: 두 판(V 개선) */
function Plates() {
  return (
    <g stroke={BASE_LINE} strokeWidth={1.5}>
      <polygon points="10,72 120,72 150,122 10,122" fill={BASE} />
      <polygon points="200,72 310,72 310,122 170,122" fill={BASE} />
      <text x={40} y={102} fontSize={12} fill="#475569" stroke="none">모재</text>
      <text x={262} y={102} fontSize={12} fill="#475569" stroke="none">모재</text>
    </g>
  );
}
/** 단면의 용접 금속(덧살 포함). rootY 가 122 보다 작으면 뿌리까지 안 채운다 */
function WeldSection({ rootY = 122, layers = false }: { rootY?: number; layers?: boolean }) {
  const t = (rootY - 72) / 50; // 개선 면 위의 비율
  const lx = 120 + 30 * t, rx = 200 - 30 * t;
  return (
    <g>
      <path d={`M114,72 C126,56 194,56 206,72 L200,72 L${rx},${rootY} L${lx},${rootY} L120,72 Z`} fill={WELD} stroke={WELD_LINE} strokeWidth={1.5} />
      {rootY >= 122 && <path d="M150,122 C154,128 166,128 170,122" fill={WELD} stroke={WELD_LINE} strokeWidth={1.5} />}
      {layers && (
        <g fill="none" stroke={WELD_LINE} strokeWidth={1} strokeDasharray="3 3">
          <path d="M141,107 C150,101 170,101 179,107" />
          <path d="M131,90 C146,82 174,82 189,90" />
        </g>
      )}
      <text x={160} y={50} textAnchor="middle" fontSize={12} fill="#475569">용접 금속</text>
    </g>
  );
}

/** 윗면 바탕: 판 + 비드(물결 무늬) */
function BeadTop({ children }: { children?: ReactNode }) {
  const ripples = Array.from({ length: 13 }, (_, i) => 30 + i * 21);
  return (
    <g>
      <rect x={10} y={20} width={300} height={130} rx={6} fill={BASE} stroke={BASE_LINE} strokeWidth={1.5} />
      <line x1={10} y1={85} x2={310} y2={85} stroke={BASE_LINE} strokeWidth={1} strokeDasharray="2 4" />
      {children}
      <rect x={14} y={66} width={292} height={38} rx={18} fill={WELD} stroke={WELD_LINE} strokeWidth={1.5} />
      <g fill="none" stroke={WELD_LINE} strokeWidth={1}>
        {ripples.map((x) => <path key={x} d={`M${x},70 Q${x + 12},85 ${x},100`} />)}
      </g>
      <text x={24} y={38} fontSize={12} fill="#475569">모재</text>
      <text x={24} y={142} fontSize={12} fill="#475569">모재</text>
    </g>
  );
}

function Body({ id }: { id: DefectId }) {
  switch (id) {
    case 'porosity': {
      const holes = [[48, 80, 3], [70, 92, 2.5], [96, 78, 3.5], [131, 88, 2.5], [150, 76, 3], [178, 94, 3], [205, 82, 2.5], [232, 90, 3.5], [262, 79, 2.5], [281, 93, 3]];
      return (<>
        <BeadTop />
        {holes.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={DARK} />)}
        <Pointer x={150} y={79} fromX={150} fromY={148} />
      </>);
    }
    case 'crack':
      return (<>
        <BeadTop />
        <polyline points="40,86 62,83 80,88 101,84 118,87 140,82 161,87 182,84 203,89 226,84 248,87 270,83" fill="none" stroke={DARK} strokeWidth={2.5} strokeLinejoin="round" />
        <Pointer x={161} y={87} fromX={160} fromY={148} />
      </>);
    case 'tint': {
      const bands = [['#e8c66a', 6], ['#b7793c', 5], ['#6b4fa0', 4], ['#3f6fb5', 4]] as const;
      let up = 66, dn = 104;
      return (<>
        <BeadTop>
          {bands.map(([c, h]) => {
            up -= h;
            const top = <rect key={`u${c}`} x={14} y={up} width={292} height={h} fill={c} opacity={0.85} />;
            const bot = <rect key={`d${c}`} x={14} y={dn} width={292} height={h} fill={c} opacity={0.85} />;
            dn += h;
            return [top, bot];
          })}
        </BeadTop>
        <Pointer x={230} y={50} fromX={262} fromY={18} />
      </>);
    }
    case 'undercut':
      return (<>
        <Plates />
        <WeldSection />
        <path d="M100,72 Q107,82 114,72 Z" fill={BG} stroke={BASE_LINE} strokeWidth={1.5} />
        <Pointer x={107} y={78} fromX={60} fromY={30} />
      </>);
    case 'overlap':
      return (<>
        <Plates />
        <WeldSection />
        <path d="M118,64 C108,64 96,66 88,71 L114,71 Z" fill={WELD} stroke={WELD_LINE} strokeWidth={1.5} />
        <line x1={88} y1={71.5} x2={114} y2={71.5} stroke={DARK} strokeWidth={2} />
        <Pointer x={96} y={70} fromX={50} fromY={30} />
      </>);
    case 'fusion':
      return (<>
        <Plates />
        <WeldSection />
        <line x1={124} y1={76} x2={146} y2={113} stroke={DARK} strokeWidth={3} strokeLinecap="round" />
        <Pointer x={135} y={95} fromX={60} fromY={30} />
      </>);
    case 'penetration':
      return (<>
        <Plates />
        <WeldSection rootY={106} />
        <Pointer x={160} y={116} fromX={225} fromY={150} />
      </>);
    case 'slag':
      return (<>
        <Plates />
        <WeldSection layers />
        <path d="M150,99 C156,93 168,95 172,99 C170,104 158,106 150,99 Z" fill={DARK} />
        <Pointer x={162} y={100} fromX={250} fromY={30} />
      </>);
  }
}

export function DefectSvg({ id, label }: { id: DefectId; label?: string }) {
  const d = defectOf(id);
  return (
    <svg viewBox="0 0 320 170" role="img" aria-label={label ?? `결함 그림 — ${d.view}`}>
      <rect x={0} y={0} width={320} height={170} fill={BG} />
      <Body id={id} />
    </svg>
  );
}
