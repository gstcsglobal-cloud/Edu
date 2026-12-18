// 가상 Burn-Wet 스크러버 P&ID — 손으로 그린 SVG(실제 장비 배치가 아니다). 글·레슨 연결은 map.ts, 자리 칸은 geom.ts.
// 눌리는 것은 모두 <Hit id>: 그 항목의 층(layer)이 꺼져 있으면 그리지 않는다.
import { createContext, useContext, type KeyboardEvent, type ReactNode } from 'react';
import { itemById, type LayerId } from './map';
import { BOXES, FLOW_BADGES, VIEW_H, VIEW_W } from './geom';

export interface PnidSvgProps {
  visible: ReadonlySet<LayerId>;
  selected: string | null;
  /** 흐름 따라가기에서 지금 걸음이 강조하는 자리 */
  focus: readonly string[];
  /** 흐름 따라가기의 지금 걸음 번호(1부터) */
  step: number;
  flowMode: boolean;
  width: number | '100%';
  onPick: (id: string) => void;
}

const INK = '#1f2937';
const PROC = '#9a3412';
const WATER = '#1d4ed8';
const GAS = '#4b5563';

interface HitCtx {
  visible: ReadonlySet<LayerId>; selected: string | null; focus: ReadonlySet<string>;
  flowMode: boolean; onPick: (id: string) => void;
}
const Ctx = createContext<HitCtx | null>(null);

/** 눌리는 자리 하나 — 층이 꺼져 있으면 그리지 않는다. 컴포넌트 밖에 두어야 다시 그릴 때 초점이 남는다. */
function Hit({ id, children }: { id: string; children: ReactNode }) {
  const c = useContext(Ctx)!;
  const it = itemById(id);
  const b = BOXES[id];
  if (!it || !b || !c.visible.has(it.layer)) return null;
  const [x, y, w, h] = b;
  const sel = c.selected === id;
  const hl = c.focus.has(id);
  const key = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.onPick(id); }
  };
  return (
    <g className={`pn-hit${hl ? ' pn-hl' : ''}${sel ? ' pn-sel' : ''}`} data-id={id} role="button" tabIndex={0}
      aria-label={`${it.tag ? `${it.tag} ` : ''}${it.name}`} aria-pressed={sel}
      onClick={() => c.onPick(id)} onKeyDown={key}>
      {children}
      <rect className="pn-area" x={x} y={y} width={w} height={h} rx={6} />
      {(sel || hl) && <rect className={sel ? 'pn-ring-sel' : 'pn-ring-hl'} x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={8} />}
    </g>
  );
}

export function PnidSvg({ visible, selected, focus, step, flowMode, width, onPick }: PnidSvgProps) {
  const on = (l: LayerId) => visible.has(l);
  const ctx: HitCtx = { visible, selected, focus: new Set(focus), flowMode, onPick };

  return (
    <Ctx.Provider value={ctx}>
    <svg className={`pn-svg${flowMode && focus.length ? ' pn-dimming' : ''}`} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      width={width} role="group" aria-label="가상 Burn-Wet 스크러버 P&ID — 항목을 누르면 설명">
      <defs>
        <marker id="pn-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={INK} />
        </marker>
        <pattern id="pn-pack" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M0,0 L10,10 M10,0 L0,10" stroke="#94a3b8" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={VIEW_W} height={VIEW_H} fill="#fff" />
      <text x={990} y={764} className="pn-title" textAnchor="end">연습용 가상 P&ID · PID-001 바탕 · 실제 장비와 다름</text>

      {/* ── 선(배관) ── 공정 = 굵은 실선 · 물/가스 = 가는 실선 */}
      {on('proc') && (
        <g className="pn-proc" fill="none" stroke={PROC} strokeWidth={4.5} strokeLinejoin="round">
          <path d="M80,78 H330 V133" markerEnd="url(#pn-arr)" />
          <path d="M90,78 V30 H836" markerEnd="url(#pn-arr)" />
          <path d="M330,456 V488 H516" markerEnd="url(#pn-arr)" />
          <path d="M560,123 V85 H746" />
          <path d="M792,85 H876" markerEnd="url(#pn-arr)" />
          <text x={846} y={26} className="pn-lbl" stroke="none" fill={INK}>비상 바이패스 덕트</text>
          <text x={846} y={40} className="pn-lbl pn-mut" stroke="none">(처리 없이 나감)</text>
        </g>
      )}
      {on('gas') && (
        <g fill="none" stroke={GAS} strokeWidth={2.2} strokeLinejoin="round">
          <path d="M205,125 V80" markerEnd="url(#pn-arr)" />
          <path d="M178,245 V300" markerEnd="url(#pn-arr)" />
          <text x={188} y={306} className="pn-lbl" stroke="none" fill={INK}>벤트</text>
          <path d="M100,245 V180 H250 V165 H288" markerEnd="url(#pn-arr)" />
          <text x={124} y={176} className="pn-lbl pn-mut" stroke="none">파일럿</text>
        </g>
      )}
      {on('water') && (
        <g fill="none" stroke={WATER} strokeWidth={2.2} strokeLinejoin="round">
          {/* 순환 펌프 → 위로 → 타워 스프레이 */}
          <path d="M720,639 V215 H602" markerEnd="url(#pn-arr)" />
          {/* 퀜치 갈래 */}
          <path d="M720,530 H280 V410 H298" markerEnd="url(#pn-arr)" />
          {/* 탱크 → 펌프 흡입 */}
          <path d="M662,655 H702" />
          {/* 리턴(FO-305) → 탱크 */}
          <path d="M720,560 H630 V578" markerEnd="url(#pn-arr)" />
          {/* 타워 바닥 → 탱크(퀜치 갈래와 엇갈림 = 건너뛰기 표시) */}
          <path d="M560,510 V524 A6,6 0 0 1 560,536 V578" markerEnd="url(#pn-arr)" />
          {/* 보충수 · NaOH */}
          <path d="M380,600 H498" markerEnd="url(#pn-arr)" />
          <path d="M380,632 H498" markerEnd="url(#pn-arr)" />
          <text x={378} y={596} className="pn-lbl" textAnchor="end" stroke="none" fill={INK}>보충수</text>
          <text x={378} y={636} className="pn-lbl" textAnchor="end" stroke="none" fill={INK}>NaOH</text>
          {/* PCW ↔ 열교환기 */}
          <path d="M790,444 H738" markerEnd="url(#pn-arr)" />
          <path d="M738,456 H790" markerEnd="url(#pn-arr)" />
          <text x={745} y={434} className="pn-lbl" stroke="none" fill={INK}>PCW(칠러)</text>
        </g>
      )}
      {on('elec') && (
        <g fill="none" stroke={INK} strokeWidth={1.2} strokeDasharray="5 3">
          {/* 인버터 → MCC, MCC → 순환 펌프 전동기 */}
          <path d="M786,135 H826 V380 H840" />
          <path d="M840,395 H812 V655 H738" />
          {/* 수위 루프 LT-301 → LIC-301 → LV-301 */}
          <path d="M565,723 V729" />
          <path d="M549,745 H425 V612" />
          {/* pH 루프 AT-302 → AIC-302 → P-302 */}
          <path d="M502,705 H486" />
          <path d="M470,689 V663" />
          {/* 전도도 AT-303 → XV-303 */}
          <path d="M626,705 H700 V712" />
          {/* 화염 감시기 → (PLC) */}
          <path d="M770,103 V117" />
        </g>
      )}

      {/* ── 선 항목(이름표를 누르면 그 공급선 설명) ── */}
      <Hit id="inlet">
        <path d="M10,78 H80" stroke={PROC} strokeWidth={4.5} fill="none" />
        <text x={10} y={70} className="pn-lbl pn-b">공정 배기 →</text>
      </Hit>
      <Hit id="line-n2">
        <path d="M38,125 H235 V148 H288" stroke={GAS} strokeWidth={2.2} fill="none" markerEnd="url(#pn-arr)" />
        <path className="pn-fat" d="M38,125 H235 V148 H288" />
        <text x={12} y={129} className="pn-lbl pn-b">N2</text>
      </Hit>
      <Hit id="line-lng">
        <path d="M36,245 H262 V182 H288" stroke={GAS} strokeWidth={2.2} fill="none" markerEnd="url(#pn-arr)" />
        <path className="pn-fat" d="M36,245 H262 V182 H288" />
        <text x={10} y={249} className="pn-lbl pn-b">LNG</text>
      </Hit>
      <Hit id="line-o2">
        <path d="M52,340 H276 V199 H288" stroke={GAS} strokeWidth={2.2} fill="none" markerEnd="url(#pn-arr)" />
        <path className="pn-fat" d="M52,340 H276 V199 H288" />
        <text x={10} y={338} className="pn-lbl pn-b">O2/</text>
        <text x={10} y={350} className="pn-lbl pn-b">CDA</text>
      </Hit>
      <Hit id="line-pcw">
        <path d="M42,375 H298" stroke={WATER} strokeWidth={2.2} fill="none" markerEnd="url(#pn-arr)" />
        <path className="pn-fat" d="M42,375 H298" />
        <text x={10} y={379} className="pn-lbl pn-b">PCW</text>
        <text x={120} y={391} className="pn-lbl pn-mut">버너·반응실 냉각 재킷</text>
      </Hit>

      {/* ── 장치 ── */}
      <Hit id="burner">
        <rect x={290} y={135} width={80} height={75} fill="#fff7ed" stroke={INK} strokeWidth={1.8} />
        <path d="M322,196 q8,-22 8,-34 q8,14 8,34 z" fill="#fdba74" stroke={PROC} strokeWidth={1} />
        <path d="M305,200 q4,-10 4,-16 q4,6 4,16 z" fill="#fed7aa" stroke={PROC} strokeWidth={0.8} />
        <text x={352} y={150} className="pn-lbl pn-b" textAnchor="middle">버너</text>
      </Hit>
      <Hit id="chamber">
        <rect x={300} y={210} width={60} height={175} fill="#fffbeb" stroke={INK} strokeWidth={1.8} />
        <text x={330} y={300} className="pn-lbl pn-b" textAnchor="middle">반응실</text>
      </Hit>
      <Hit id="quench">
        <rect x={300} y={385} width={60} height={70} fill="#eff6ff" stroke={INK} strokeWidth={1.8} />
        <path d="M302,410 l14,-6 M302,410 l14,0 M302,410 l14,6" stroke={WATER} strokeWidth={1.2} />
        <text x={336} y={440} className="pn-lbl pn-b" textAnchor="middle">퀜치</text>
      </Hit>
      <Hit id="tower">
        <rect x={520} y={125} width={80} height={385} fill="#f8fafc" stroke={INK} strokeWidth={1.8} rx={4} />
        <rect x={521} y={235} width={78} height={110} fill="url(#pn-pack)" />
        <line x1={524} y1={215} x2={596} y2={215} stroke={WATER} strokeWidth={1.6} />
        {[536, 560, 584].map((x) => <path key={x} d={`M${x},215 l-5,10 h10 z`} fill={WATER} />)}
        <text x={560} y={298} className="pn-lbl pn-b pn-bg" textAnchor="middle">충전물</text>
        <text x={560} y={420} className="pn-lbl pn-b" textAnchor="middle">습식</text>
        <text x={560} y={434} className="pn-lbl pn-b" textAnchor="middle">타워</text>
      </Hit>
      <Hit id="demister">
        <path d="M524,165 l8,-12 l8,24 l8,-24 l8,24 l8,-24 l8,24 l8,-24 l8,24 l8,-12" fill="none" stroke={INK} strokeWidth={1.4} />
      </Hit>
      <Hit id="T-301">
        <rect x={500} y={580} width={160} height={80} fill="#eff6ff" stroke={INK} strokeWidth={1.8} rx={4} />
        <path d="M502,608 q10,-5 20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t16,0" fill="none" stroke={WATER} strokeWidth={1.2} />
        <text x={580} y={640} className="pn-lbl pn-b" textAnchor="middle">T-301 탱크</text>
      </Hit>
      <Hit id="P-301">
        <circle cx={720} cy={655} r={16} fill="#fff" stroke={INK} strokeWidth={1.8} />
        <path d="M708,664 L720,640 L732,664" fill="none" stroke={INK} strokeWidth={1.2} />
        <text x={746} y={683} className="pn-lbl pn-b">P-301</text>
      </Hit>
      <Hit id="P-302">
        <circle cx={465} cy={632} r={11} fill="#fff" stroke={INK} strokeWidth={1.6} />
        <path d="M458,638 L465,624 L472,638" fill="none" stroke={INK} strokeWidth={1} />
        <text x={465} y={658} className="pn-lbl" textAnchor="middle">P-302</text>
      </Hit>
      <Hit id="HX-301">
        <circle cx={720} cy={450} r={16} fill="#fff" stroke={INK} strokeWidth={1.8} />
        <path d="M704,450 l6,-8 l6,16 l6,-16 l6,16 l4,-8" fill="none" stroke={INK} strokeWidth={1.2} />
        <text x={698} y={454} className="pn-lbl pn-b" textAnchor="end">HX-301</text>
      </Hit>
      <Hit id="EF-501">
        <circle cx={770} cy={85} r={22} fill="#fff" stroke={INK} strokeWidth={1.8} />
        <path d="M770,85 l12,-12 M770,85 l-12,12 M770,85 l12,12 M770,85 l-12,-12" stroke={INK} strokeWidth={1.4} />
        <text x={770} y={56} className="pn-lbl pn-b" textAnchor="middle">EF-501 팬</text>
      </Hit>
      <Hit id="stack">
        <rect x={880} y={60} width={40} height={170} fill="#f1f5f9" stroke={INK} strokeWidth={1.8} />
        <path d="M900,60 V42" stroke={PROC} strokeWidth={4} markerEnd="url(#pn-arr)" />
        <text x={893} y={56} className="pn-lbl" textAnchor="end">대기로</text>
        <text x={900} y={150} className="pn-lbl pn-b" textAnchor="middle" transform="rotate(-90 900 150)">배기 덕트·스택</text>
      </Hit>
      <Hit id="drain">
        <text x={774} y={729} className="pn-lbl pn-b">배수·드레인 →</text>
      </Hit>
      <Hit id="PLC">
        <rect x={840} y={270} width={150} height={60} fill="#f8fafc" stroke={INK} strokeWidth={1.4} rx={6} />
        <text x={915} y={295} className="pn-lbl pn-b" textAnchor="middle">PLC · 버너 관리(BMS)</text>
        <text x={915} y={314} className="pn-lbl pn-mut" textAnchor="middle">계기 신호는 모두 여기로</text>
      </Hit>
      <Hit id="MCC">
        <rect x={840} y={350} width={150} height={60} fill="#f8fafc" stroke={INK} strokeWidth={1.4} rx={6} />
        <text x={915} y={375} className="pn-lbl pn-b" textAnchor="middle">MCC 전동기 제어반</text>
        <text x={915} y={394} className="pn-lbl pn-mut" textAnchor="middle">펌프·팬 전원·보호</text>
      </Hit>

      {/* ── 밸브 ── */}
      <Hit id="XV-010"><Valve x={150} y={78} act="S" tag="XV-010" fail="FC" tagBelow /></Hit>
      <Hit id="XV-011"><Valve x={170} y={30} act="S" tag="XV-011" fail="FO" tagBelow /></Hit>
      <Hit id="XV-402"><Valve x={50} y={125} act="S" tag="XV-402" tagBelow /></Hit>
      <Hit id="XV-009"><Valve x={165} y={180} act="S" tag="XV-009" fail="FC" /></Hit>
      <Hit id="HV-005"><Valve x={50} y={245} act="H" tag="HV-005" tagBelow /></Hit>
      <Hit id="PCV-006"><Valve x={82} y={245} act="D" tag="PCV-006" /></Hit>
      <Hit id="XV-001A"><Valve x={145} y={245} act="S" tag="XV-001A" fail="FC" /></Hit>
      <Hit id="XV-001B"><Valve x={205} y={245} act="S" tag="XV-001B" fail="FC" /></Hit>
      <Hit id="XV-002">
        <VValve x={178} y={278} />
        <line x1={169} y1={278} x2={167} y2={278} stroke={INK} />
        <rect x={156} y={272} width={11} height={11} fill="#fff" stroke={INK} strokeWidth={1.2} />
        <text x={161.5} y={281} className="pn-act" textAnchor="middle">S</text>
        <text x={190} y={282} className="pn-tag">XV-002 FO</text>
      </Hit>
      <Hit id="FCV-008"><Valve x={240} y={245} act="D" tag="FCV-008" tagBelow /></Hit>
      <Hit id="XV-401"><Valve x={75} y={340} act="S" tag="XV-401" /></Hit>
      <Hit id="FCV-401"><Valve x={195} y={340} act="D" tag="FCV-401" tagBelow /></Hit>
      <Hit id="check-401">
        <path d="M232,333 L232,347 L246,340 Z" fill="#fff" stroke={INK} strokeWidth={1.4} />
        <line x1={248} y1={332} x2={248} y2={348} stroke={INK} strokeWidth={1.6} />
      </Hit>
      <Hit id="check-301">
        <path d="M713,626 L727,626 L720,612 Z" fill="#fff" stroke={INK} strokeWidth={1.4} />
        <line x1={712} y1={610} x2={728} y2={610} stroke={INK} strokeWidth={1.6} />
      </Hit>
      <Hit id="HV-301">
        <VValve x={720} y={598} />
        <line x1={729} y1={598} x2={736} y2={598} stroke={INK} strokeWidth={1.2} />
        <line x1={736} y1={592} x2={736} y2={604} stroke={INK} strokeWidth={1.6} />
        <text x={702} y={601} className="pn-tag" textAnchor="end">HV-301</text>
      </Hit>
      <Hit id="FO-305">
        <line x1={677} y1={553} x2={677} y2={567} stroke={INK} strokeWidth={2} />
        <line x1={683} y1={553} x2={683} y2={567} stroke={INK} strokeWidth={2} />
        <text x={680} y={549} className="pn-tag" textAnchor="middle">FO-305</text>
      </Hit>
      <Hit id="LV-301"><Valve x={425} y={600} act="D" tag="LV-301" /></Hit>
      <Hit id="XV-303"><Valve x={700} y={725} act="S" tag="XV-303" /></Hit>
      {on('water') && <path d="M650,662 V725 H690 M710,725 H770" fill="none" stroke={WATER} strokeWidth={2.2} markerEnd="url(#pn-arr)" />}

      {/* ── 계기 풍선(빈 원 = 현장 계기) · 사각형 속 마름모 = PLC 기능 ── */}
      <Hit id="PT-004"><Tap x1={265} y1={78} x2={265} y2={89} /><Bubble x={265} y={105} a="PT" n="004" /></Hit>
      <Hit id="PSL-402"><Tap x1={100} y1={125} x2={100} y2={115} /><Bubble x={100} y={99} a="PSL" n="402" /></Hit>
      <Hit id="FI-403"><Bubble x={150} y={125} a="FI" n="403" r={14} /></Hit>
      <Hit id="PSL-003"><Tap x1={118} y1={245} x2={118} y2={261} /><Bubble x={118} y={277} a="PSL" n="003" /></Hit>
      <Hit id="FT-401"><Tap x1={120} y1={340} x2={120} y2={329} /><Bubble x={120} y={313} a="FT" n="401" /></Hit>
      <Hit id="BE-001"><Tap x1={370} y1={160} x2={389} y2={160} /><Bubble x={405} y={160} a="BE" n="001" /></Hit>
      <Hit id="TI-103"><Tap x1={360} y1={290} x2={389} y2={290} /><Bubble x={405} y={290} a="TI" n="103" /></Hit>
      <Hit id="TT-102"><Tap x1={395} y1={488} x2={395} y2={478} /><Bubble x={395} y={462} a="TT" n="102" /></Hit>
      <Hit id="TSHH-102"><Tap x1={440} y1={488} x2={440} y2={478} /><Bubble x={440} y={462} a="TSHH" n="102" /></Hit>
      <Hit id="FT-101"><Tap x1={330} y1={530} x2={330} y2={541} /><Bubble x={330} y={557} a="FT" n="101" /></Hit>
      <Hit id="FSL-101"><Tap x1={375} y1={530} x2={375} y2={541} /><Bubble x={375} y={557} a="FSL" n="101" /></Hit>
      <Hit id="PDIT-201"><Tap x1={496} y1={160} x2={520} y2={148} /><Tap x1={496} y1={170} x2={520} y2={186} /><Bubble x={480} y={165} a="PDIT" n="201" /></Hit>
      <Hit id="PDIT-202"><Tap x1={496} y1={285} x2={520} y2={232} /><Tap x1={496} y1={295} x2={520} y2={350} /><Bubble x={480} y={290} a="PDIT" n="202" /></Hit>
      <Hit id="FT-203"><Tap x1={660} y1={215} x2={660} y2={206} /><Bubble x={660} y={190} a="FT" n="203" /></Hit>
      <Hit id="PT-301"><Tap x1={720} y1={633} x2={746} y2={633} /><Bubble x={762} y={633} a="PT" n="301" /></Hit>
      <Hit id="FT-301"><Tap x1={720} y1={580} x2={746} y2={580} /><Bubble x={762} y={580} a="FT" n="301" /></Hit>
      <Hit id="LT-301"><Tap x1={565} y1={660} x2={565} y2={689} /><Bubble x={565} y={705} a="LT" n="301" /></Hit>
      <Hit id="AT-302"><Tap x1={520} y1={660} x2={520} y2={689} /><Bubble x={520} y={705} a="AT" n="302" /></Hit>
      <Hit id="AT-303"><Tap x1={610} y1={660} x2={610} y2={689} /><Bubble x={610} y={705} a="AT" n="303" /></Hit>
      <Hit id="LIC-301"><PlcFn x={565} y={745} a="LIC" n="301" /></Hit>
      <Hit id="AIC-302"><PlcFn x={470} y={705} a="AIC" n="302" /></Hit>
      <Hit id="PT-501"><Tap x1={640} y1={85} x2={640} y2={96} /><Bubble x={640} y={112} a="PT" n="501" /></Hit>
      <Hit id="PSH-501"><Tap x1={690} y1={85} x2={690} y2={96} /><Bubble x={690} y={112} a="PSH" n="501" /></Hit>
      <Hit id="SC-501"><Bubble x={770} y={135} a="SC" n="501" /></Hit>
      <Hit id="AT-601"><Tap x1={920} y1={150} x2={939} y2={150} /><Bubble x={955} y={150} a="AT" n="601" /></Hit>

      {/* ── 인터록(마름모 I) · 비상 정지 ── */}
      <Hit id="I-01"><Ilk x={440} y={135} n="01" /></Hit>
      <Hit id="I-02"><Ilk x={296} y={575} n="02" /></Hit>
      <Hit id="I-03"><Ilk x={482} y={455} n="03" /></Hit>
      <Hit id="I-04"><Ilk x={610} y={745} n="04" /></Hit>
      <Hit id="I-05"><Ilk x={84} y={286} n="05" /></Hit>
      <Hit id="I-06"><Ilk x={726} y={128} n="06" /></Hit>
      <Hit id="ESD">
        <circle cx={905} cy={450} r={15} fill="#fee2e2" stroke="#b91c1c" strokeWidth={2} />
        <text x={905} y={454} className="pn-tag pn-b" textAnchor="middle">ESD</text>
      </Hit>
      {/* ── 흐름 따라가기: 걸음 번호(가스 길 순서) — 흐리게 하지 않고 맨 위에 ── */}
      {flowMode && (
        <g aria-hidden="true">
          {FLOW_BADGES.map(([bx, by], k) => (
            <g key={k} className={`pn-badge${k + 1 === step ? ' pn-badge-now' : ''}`}>
              <circle cx={bx} cy={by} r={k + 1 === step ? 13 : 10} />
              <text x={bx} y={by + 4} textAnchor="middle">{k + 1}</text>
            </g>
          ))}
        </g>
      )}
    </svg>
    </Ctx.Provider>
  );
}

// ── 기호 ────────────────────────────────────────────────────────────
/** 가로 밸브(나비넥타이) + 작동기: S 솔레노이드 · D 공압 다이어프램(돔) · H 손잡이 */
function Valve({ x, y, act, tag, fail, tagBelow }: { x: number; y: number; act: 'S' | 'D' | 'H'; tag: string; fail?: 'FC' | 'FO'; tagBelow?: boolean }) {
  return (
    <g>
      <path d={`M${x - 9},${y - 6} L${x - 9},${y + 6} L${x},${y} Z M${x + 9},${y - 6} L${x + 9},${y + 6} L${x},${y} Z`} fill="#fff" stroke={INK} strokeWidth={1.4} />
      <line x1={x} y1={y} x2={x} y2={y - (act === 'S' ? 13 : 11)} stroke={INK} strokeWidth={1.2} />
      {act === 'S' && <><rect x={x - 6} y={y - 24} width={12} height={11} fill="#fff" stroke={INK} strokeWidth={1.2} /><text x={x} y={y - 15.5} className="pn-act" textAnchor="middle">S</text></>}
      {act === 'D' && <path d={`M${x - 8},${y - 11} A8,8 0 0 1 ${x + 8},${y - 11} Z`} fill="#fff" stroke={INK} strokeWidth={1.2} />}
      {act === 'H' && <line x1={x - 6} y1={y - 11} x2={x + 6} y2={y - 11} stroke={INK} strokeWidth={1.8} />}
      {tagBelow
        ? <text x={x} y={y + 20} className="pn-tag" textAnchor="middle">{tag}{fail ? ` ${fail}` : ''}</text>
        : <>
            <text x={x} y={y - 28} className="pn-tag" textAnchor="middle">{tag}</text>
            {fail && <text x={x} y={y + 18} className="pn-tag pn-fail" textAnchor="middle">{fail}</text>}
          </>}
    </g>
  );
}

function VValve({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - 6},${y - 9} L${x + 6},${y - 9} L${x},${y} Z M${x - 6},${y + 9} L${x + 6},${y + 9} L${x},${y} Z`} fill="#fff" stroke={INK} strokeWidth={1.4} />;
}

function Tap({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={1} />;
}

/** 계기 풍선 — 빈 원 = 현장에 붙은 계기(ISA-5.1). 위 = 기능 글자, 아래 = 루프 번호 */
function Bubble({ x, y, a, n, r = 16 }: { x: number; y: number; a: string; n: string; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#fff" stroke={INK} strokeWidth={1.4} />
      <text x={x} y={y - 1} className={`pn-bub${a.length >= 4 ? ' pn-bub-s' : ''}`} textAnchor="middle">{a}</text>
      <text x={x} y={y + 9} className="pn-bubn" textAnchor="middle">{n}</text>
    </g>
  );
}

/** 사각형 속 마름모 = PLC 안의 기능 */
function PlcFn({ x, y, a, n }: { x: number; y: number; a: string; n: string }) {
  return (
    <g>
      <rect x={x - 15} y={y - 15} width={30} height={30} fill="#fff" stroke={INK} strokeWidth={1.2} />
      <path d={`M${x},${y - 15} L${x + 15},${y} L${x},${y + 15} L${x - 15},${y} Z`} fill="none" stroke={INK} strokeWidth={1} />
      <text x={x} y={y - 1} className="pn-bub pn-bub-s" textAnchor="middle">{a}</text>
      <text x={x} y={y + 8} className="pn-bubn" textAnchor="middle">{n}</text>
    </g>
  );
}

/** 인터록 표시 — 마름모 안 I 와 번호(이 지도의 약속) */
function Ilk({ x, y, n }: { x: number; y: number; n: string }) {
  return (
    <g>
      <path d={`M${x},${y - 15} L${x + 15},${y} L${x},${y + 15} L${x - 15},${y} Z`} fill="#fef3c7" stroke="#92400e" strokeWidth={1.6} />
      <text x={x} y={y - 2} className="pn-ilk" textAnchor="middle">I</text>
      <text x={x} y={y + 8} className="pn-ilkn" textAnchor="middle">{n}</text>
    </g>
  );
}
