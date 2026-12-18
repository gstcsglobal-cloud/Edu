// 기호 사전 그림 — symbols.ts 의 id 마다 80 × 40 칸에 손으로 그린다(레슨 본문이 말로 그린 모양 그대로).
const K = '#111827';
const st = { fill: 'none', stroke: K, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const thin = { ...st, strokeWidth: 1.1 };

function Draw({ id }: { id: string }) {
  switch (id) {
    case 'iec-no': return <><line x1="4" y1="28" x2="30" y2="28" {...st} /><line x1="30" y1="28" x2="50" y2="14" {...st} /><line x1="52" y1="22" x2="52" y2="28" {...st} /><line x1="52" y1="28" x2="76" y2="28" {...st} /></>;
    case 'iec-nc': return <><line x1="4" y1="28" x2="30" y2="28" {...st} /><line x1="30" y1="28" x2="56" y2="18" {...st} /><line x1="52" y1="16" x2="52" y2="28" {...st} /><line x1="52" y1="28" x2="76" y2="28" {...st} /></>;
    case 'ansi-no': return <><line x1="4" y1="20" x2="33" y2="20" {...st} /><line x1="33" y1="8" x2="33" y2="32" {...st} /><line x1="47" y1="8" x2="47" y2="32" {...st} /><line x1="47" y1="20" x2="76" y2="20" {...st} /></>;
    case 'ansi-nc': return <><line x1="4" y1="20" x2="33" y2="20" {...st} /><line x1="33" y1="8" x2="33" y2="32" {...st} /><line x1="47" y1="8" x2="47" y2="32" {...st} /><line x1="47" y1="20" x2="76" y2="20" {...st} /><line x1="28" y1="34" x2="52" y2="6" {...st} /></>;
    case 'iec-coil': return <><line x1="4" y1="20" x2="26" y2="20" {...st} /><rect x="26" y="10" width="28" height="20" {...st} /><line x1="54" y1="20" x2="76" y2="20" {...st} /><text x="40" y="39" fontSize="8" textAnchor="middle" fill={K}>K1</text></>;
    case 'ansi-coil': return <><line x1="4" y1="20" x2="28" y2="20" {...st} /><circle cx="40" cy="20" r="12" {...st} /><line x1="52" y1="20" x2="76" y2="20" {...st} /><text x="40" y="24" fontSize="10" fontWeight="700" textAnchor="middle" fill={K}>CR</text></>;
    case 'iec-lamp': return <><line x1="4" y1="20" x2="28" y2="20" {...st} /><circle cx="40" cy="20" r="12" {...st} /><line x1="31.5" y1="11.5" x2="48.5" y2="28.5" {...st} /><line x1="48.5" y1="11.5" x2="31.5" y2="28.5" {...st} /><line x1="52" y1="20" x2="76" y2="20" {...st} /></>;
    case 'ansi-lamp': return <><line x1="4" y1="20" x2="29" y2="20" {...st} /><circle cx="40" cy="20" r="10" {...st} /><line x1="51" y1="20" x2="76" y2="20" {...st} />
      {[-60, -30, 0, 30, 60, 120, 150, 180, 210, 240].filter((a) => a !== 0 && a !== 180).map((a) => { const r = (a * Math.PI) / 180; return <line key={a} x1={40 + 12 * Math.sin(r)} y1={20 - 12 * Math.cos(r)} x2={40 + 17 * Math.sin(r)} y2={20 - 17 * Math.cos(r)} {...thin} />; })}
      <text x="40" y="24" fontSize="10" fontWeight="700" textAnchor="middle" fill={K}>R</text></>;
    case 'motor': return <><line x1="4" y1="20" x2="27" y2="20" {...st} /><circle cx="40" cy="20" r="13" {...st} /><text x="40" y="25" fontSize="14" fontWeight="700" textAnchor="middle" fill={K}>M</text><line x1="53" y1="20" x2="76" y2="20" {...st} /></>;
    case 'iec-pb-no': return <><line x1="4" y1="32" x2="30" y2="32" {...st} /><line x1="30" y1="32" x2="50" y2="20" {...st} /><line x1="52" y1="27" x2="52" y2="32" {...st} /><line x1="52" y1="32" x2="76" y2="32" {...st} /><line x1="40" y1="26" x2="40" y2="8" {...thin} strokeDasharray="3 2" /><path d="M32,12 L32,8 L48,8 L48,12" {...st} /></>;
    case 'iec-pb-nc': return <><line x1="4" y1="32" x2="30" y2="32" {...st} /><line x1="30" y1="32" x2="56" y2="23" {...st} /><line x1="52" y1="21" x2="52" y2="32" {...st} /><line x1="52" y1="32" x2="76" y2="32" {...st} /><line x1="42" y1="28" x2="42" y2="8" {...thin} strokeDasharray="3 2" /><path d="M34,12 L34,8 L50,8 L50,12" {...st} /></>;
    case 'ansi-pb-no': return <><line x1="4" y1="32" x2="26" y2="32" {...st} /><circle cx="29" cy="32" r="3" {...st} /><circle cx="51" cy="32" r="3" {...st} /><line x1="54" y1="32" x2="76" y2="32" {...st} /><line x1="24" y1="22" x2="56" y2="22" {...st} /><line x1="40" y1="22" x2="40" y2="8" {...st} /><line x1="34" y1="8" x2="46" y2="8" {...st} /></>;
    case 'term': return <><line x1="4" y1="28" x2="30" y2="28" {...st} /><line x1="30" y1="28" x2="50" y2="14" {...st} /><line x1="52" y1="22" x2="52" y2="28" {...st} /><line x1="52" y1="28" x2="76" y2="28" {...st} /><text x="24" y="20" fontSize="10" fontWeight="700" textAnchor="middle" fill={K}>13</text><text x="62" y="20" fontSize="10" fontWeight="700" textAnchor="middle" fill={K}>14</text></>;
    case 'xfmr': return <><line x1="40" y1="0" x2="40" y2="6" {...st} /><circle cx="40" cy="15" r="9" {...st} /><circle cx="40" cy="27" r="9" {...st} /><line x1="40" y1="36" x2="40" y2="40" {...st} /></>;
    case 'cb-sld': return <><line x1="40" y1="0" x2="40" y2="10" {...st} /><rect x="31" y="10" width="18" height="20" {...st} /><line x1="40" y1="30" x2="40" y2="40" {...st} /></>;
    case 'bus': return <><line x1="6" y1="14" x2="74" y2="14" stroke={K} strokeWidth="5" strokeLinecap="square" /><line x1="20" y1="14" x2="20" y2="36" {...st} /><line x1="40" y1="14" x2="40" y2="36" {...st} /><line x1="60" y1="14" x2="60" y2="36" {...st} /></>;
    case 'ieee52': return <><line x1="40" y1="0" x2="40" y2="8" {...st} /><rect x="27" y="8" width="26" height="24" {...st} /><text x="40" y="25" fontSize="12" fontWeight="700" textAnchor="middle" fill={K}>52</text><line x1="40" y1="32" x2="40" y2="40" {...st} /></>;
    case 'weld-fillet': return <><WeldBase /><polygon points="40,24 40,12 52,24" {...st} /></>;
    case 'weld-v': return <><WeldBase /><path d="M34,10 L40,24 L46,10" {...st} /></>;
    case 'weld-i': return <><WeldBase /><line x1="37" y1="12" x2="37" y2="24" {...st} /><line x1="43" y1="12" x2="43" y2="24" {...st} /></>;
    case 'weld-field': return <><WeldBase /><line x1="20" y1="24" x2="20" y2="6" {...st} /><polygon points="20,6 30,9 20,12" fill={K} stroke={K} strokeWidth="1" /></>;
    case 'weld-around': return <><WeldBase /><circle cx="20" cy="24" r="4" {...st} /></>;
    case 'weld-tail': return <><WeldBase /><path d="M76,16 L70,24 L76,32" {...st} /></>;
    case 'weld-isoA': return <><WeldBase /><line x1="20" y1="29" x2="70" y2="29" {...thin} strokeDasharray="4 3" /><polygon points="40,24 40,12 52,24" {...st} /></>;
    case 'weld-aws': return <><WeldBase /><polygon points="40,24 40,36 52,24" {...st} /></>;
    case 'pipe-weld': return <><line x1="4" y1="20" x2="76" y2="20" {...st} /><circle cx="40" cy="20" r="4" fill={K} /></>;
    case 'pipe-flange': return <><line x1="4" y1="20" x2="76" y2="20" {...st} /><line x1="37" y1="10" x2="37" y2="30" {...st} /><line x1="43" y1="10" x2="43" y2="30" {...st} /></>;
    case 'pipe-thread': return <><line x1="4" y1="20" x2="76" y2="20" {...st} /><line x1="40" y1="10" x2="40" y2="30" {...st} /></>;
    case 'pipe-valve': return <><line x1="4" y1="20" x2="26" y2="20" {...st} /><polygon points="26,10 26,30 40,20" {...st} /><polygon points="54,10 54,30 40,20" {...st} /><line x1="54" y1="20" x2="76" y2="20" {...st} /></>;
    case 'pipe-flow': return <><line x1="4" y1="20" x2="76" y2="20" {...st} /><polygon points="36,13 50,20 36,27" fill={K} /></>;
    case 'pipe-north': return <><line x1="40" y1="36" x2="40" y2="8" {...st} /><polygon points="34,14 40,3 46,14" fill={K} /><text x="52" y="14" fontSize="11" fontWeight="700" fill={K}>N</text></>;
    case 'thr-ext': return <><rect x="8" y="8" width="64" height="24" {...st} /><line x1="8" y1="11.5" x2="62" y2="11.5" {...thin} /><line x1="8" y1="28.5" x2="62" y2="28.5" {...thin} /><line x1="62" y1="8" x2="62" y2="32" {...st} /></>;
    case 'thr-int': return <>
      <defs><pattern id="sym-h" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke={K} strokeWidth="0.8" /></pattern></defs>
      <rect x="6" y="4" width="68" height="9" fill="url(#sym-h)" stroke="none" /><rect x="6" y="27" width="68" height="9" fill="url(#sym-h)" stroke="none" />
      <line x1="6" y1="13" x2="74" y2="13" {...st} /><line x1="6" y1="27" x2="74" y2="27" {...st} />
      <line x1="6" y1="10" x2="74" y2="10" {...thin} /><line x1="6" y1="30" x2="74" y2="30" {...thin} /></>;
    case 'thr-end': return <><circle cx="40" cy="20" r="11" {...st} /><path d="M40,6 A14,14 0 1 1 26,20" {...thin} /></>;
    case 'proj-3rd': return <><polygon points="8,8 30,13 30,27 8,32" {...thin} strokeWidth="1.6" /><circle cx="58" cy="20" r="12" {...thin} strokeWidth="1.6" /><circle cx="58" cy="20" r="6.5" {...thin} strokeWidth="1.6" /></>;
    case 'proj-1st': return <><circle cx="20" cy="20" r="12" {...thin} strokeWidth="1.6" /><circle cx="20" cy="20" r="6.5" {...thin} strokeWidth="1.6" /><polygon points="48,8 70,13 70,27 48,32" {...thin} strokeWidth="1.6" /></>;
    case 'cut-line': return <><line x1="10" y1="22" x2="70" y2="22" {...thin} strokeDasharray="12 3 2 3" /><line x1="10" y1="22" x2="18" y2="22" stroke={K} strokeWidth="3" /><line x1="62" y1="22" x2="70" y2="22" stroke={K} strokeWidth="3" />
      <line x1="10" y1="22" x2="10" y2="10" {...st} /><polygon points="6,12 10,4 14,12" fill={K} /><line x1="70" y1="22" x2="70" y2="10" {...st} /><polygon points="66,12 70,4 74,12" fill={K} />
      <text x="20" y="36" fontSize="10" fontWeight="700" fill={K}>A</text><text x="56" y="36" fontSize="10" fontWeight="700" fill={K}>A</text></>;
    case 'hatch': return <>
      <defs><pattern id="sym-h2" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke={K} strokeWidth="1" /></pattern></defs>
      <rect x="8" y="6" width="64" height="10" {...st} fill="url(#sym-h2)" /><rect x="8" y="24" width="64" height="10" {...st} fill="url(#sym-h2)" /></>;
    case 'line-hidden': return <line x1="6" y1="20" x2="74" y2="20" {...st} strokeLinecap="butt" strokeDasharray="7 4" />;
    case 'line-center': return <line x1="4" y1="20" x2="76" y2="20" {...thin} strokeDasharray="16 3 2 3" />;
    case 'line-phantom': return <line x1="4" y1="20" x2="76" y2="20" {...thin} strokeDasharray="16 3 2 3 2 3" />;
    default: return <text x="40" y="24" fontSize="10" textAnchor="middle" fill={K}>?</text>;
  }
}

/** 용접 기호 바탕: 화살표 + 기준선 */
function WeldBase() {
  return <><line x1="4" y1="38" x2="20" y2="24" {...st} /><polygon points="2,40 4,33 9,37" fill={K} /><line x1="20" y1="24" x2="70" y2="24" {...st} /></>;
}

export function SymbolSvg({ id, label, size = 80 }: { id: string; label: string; size?: number }) {
  return (
    <svg viewBox="0 0 80 40" width={size} height={size / 2} role="img" aria-label={label} className="dl-sym">
      <Draw id={id} />
    </svg>
  );
}
