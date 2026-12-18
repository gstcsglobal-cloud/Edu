// 레드라인 연습(DR14) — 현장 상태와 도면 조각을 대조해 형광 체크·한 줄 긋기·빨강 쓰기·구름+번호로 표시하고 채점. 판정은 redline.ts.
import { useId, useState, type ReactElement } from 'react';
import { DRAWING, FIELD_NOTES, METHODS, TARGETS, UNIT_CASES, answerKey, convert, grade, memoLines, type Header, type Mark, type Tool } from './redline';
import { Seg, Steps } from './ui';

const INK = '#111827', RED = '#dc2626', GREEN = '#15803d';
type Box = { x: number; y: number; w: number; h: number };
/** 대상마다 누르는 자리(viewBox 360 × 240) */
const BOX: Record<string, Box> = {
  p301: { x: 14, y: 62, w: 52, h: 76 },
  segA: { x: 66, y: 72, w: 40, h: 36 },
  pi301: { x: 104, y: 24, w: 36, h: 52 },
  order: { x: 156, y: 50, w: 104, h: 56 },
  hv302: { x: 124, y: 120, w: 48, h: 64 },
  segB: { x: 262, y: 72, w: 42, h: 36 },
  tube: { x: 196, y: 156, w: 150, h: 24 },
};
type ToolX = Tool | 'cloud';
const TOOLS: readonly { v: ToolX; label: string }[] = [
  { v: 'hl', label: '형광 체크(맞음)' },
  { v: 'strike', label: '한 줄 긋기(없앰)' },
  { v: 'red', label: '빨강 쓰기(더함·바뀜)' },
  { v: 'cloud', label: '구름 + 번호' },
  { v: 'erase', label: '수정액으로 지우기' },
];

const bow = (x: number, y: number, s: number, vertical = false, color = INK) => vertical
  ? <polygon points={`${x - s},${y - s} ${x + s},${y - s} ${x - s},${y + s} ${x + s},${y + s}`} fill="#fff" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
  : <polygon points={`${x - s},${y - s} ${x + s},${y + s} ${x + s},${y - s} ${x - s},${y + s}`} fill="#fff" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />;

function cloudPath({ x, y, w, h }: Box, pad = 4): string {
  const X = x - pad, Y = y - pad, W = w + pad * 2, H = h + pad * 2;
  const pts: [number, number][] = [];
  const nx = Math.max(2, Math.round(W / 14)), ny = Math.max(2, Math.round(H / 14));
  for (let i = 0; i < nx; i++) pts.push([X + (W * i) / nx, Y]);
  for (let i = 0; i < ny; i++) pts.push([X + W, Y + (H * i) / ny]);
  for (let i = 0; i < nx; i++) pts.push([X + W - (W * i) / nx, Y + H]);
  for (let i = 0; i < ny; i++) pts.push([X, Y + H - (H * i) / ny]);
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 1; i <= pts.length; i++) {
    const [a, b] = pts[i - 1], [c, e] = pts[i % pts.length];
    const r = Math.hypot(c - a, e - b) / 2;
    d += ` A${r.toFixed(1)},${r.toFixed(1)} 0 0 1 ${c.toFixed(1)},${e.toFixed(1)}`;
  }
  return d;
}

/** 도면 그림(검정) */
function Base() {
  return (
    <g aria-hidden="true">
      <line x1="58" y1="90" x2="300" y2="90" stroke={INK} strokeWidth="2" />
      <polygon points="300,84 312,90 300,96" fill={INK} />
      <text x="316" y="86" fontSize="9" fontWeight="700" fill={INK}>퀜치</text><text x="316" y="98" fontSize="9" fontWeight="700" fill={INK}>탱크로</text>
      {/* 펌프 */}
      <circle cx="40" cy="90" r="18" fill="#fff" stroke={INK} strokeWidth="1.8" />
      <line x1="40" y1="72" x2="58" y2="72" stroke={INK} strokeWidth="1.8" /><line x1="58" y1="72" x2="58" y2="90" stroke={INK} strokeWidth="1.8" />
      <text x="40" y="128" fontSize="10" fontWeight="800" textAnchor="middle" fill={INK}>P-301</text>
      <polygon points="80,86 88,90 80,94" fill={INK} />
      {/* 압력계 */}
      <line x1="122" y1="90" x2="122" y2="62" stroke={INK} strokeWidth="1.4" />
      <circle cx="122" cy="48" r="13" fill="#fff" stroke={INK} strokeWidth="1.4" />
      <text x="122" y="46" fontSize="8" fontWeight="800" textAnchor="middle" fill={INK}>PI</text><text x="122" y="56" fontSize="8" textAnchor="middle" fill={INK}>301</text>
      {/* 체크 밸브 → HV-301 */}
      {bow(180, 90, 9)}<line x1="171" y1="99" x2="189" y2="81" stroke={INK} strokeWidth="1.2" /><polygon points="176,72 186,75 176,78" fill={INK} />
      <text x="180" y="116" fontSize="8.5" textAnchor="middle" fill={INK}>체크</text>
      {bow(234, 90, 9)}<line x1="234" y1="90" x2="234" y2="70" stroke={INK} strokeWidth="1.4" /><line x1="226" y1="70" x2="242" y2="70" stroke={INK} strokeWidth="1.4" />
      <text x="234" y="116" fontSize="8.5" fontWeight="700" textAnchor="middle" fill={INK}>HV-301</text>
      {/* 드레인 */}
      <line x1="148" y1="90" x2="148" y2="140" stroke={INK} strokeWidth="1.4" />
      {bow(148, 150, 8, true)}<line x1="148" y1="158" x2="148" y2="166" stroke={INK} strokeWidth="1.4" />
      <text x="158" y="148" fontSize="8.5" fontWeight="700" fill={INK}>HV-302</text><text x="158" y="160" fontSize="8" fill={INK}>드레인</text>
      {/* N2 퍼지 튜브 */}
      <line x1="292" y1="92" x2="292" y2="150" stroke={INK} strokeWidth="1" strokeDasharray="5 2" />
      <text x="204" y="172" fontSize="9.5" fontWeight="700" fill={INK}>N2 퍼지 1/4" 튜브</text>
      {/* 표제란 한 줄 */}
      <rect x="6" y="210" width="348" height="24" fill="none" stroke={INK} strokeWidth="1" />
      <text x="12" y="226" fontSize="9" fill={INK}>도번 <tspan fontWeight="800">{DRAWING.dwgNo}</tspan> · 개정 <tspan fontWeight="800">{DRAWING.rev}</tspan> · P-301 토출부(가상)</text>
    </g>
  );
}

/** 표시 한 겹 — 형광은 그림 아래, 나머지는 위 */
function MarkG({ id, m, delColor }: { id: string; m: Mark; delColor: string }): ReactElement | null {
  const b = BOX[id];
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const strikeLine = (c: string) => <line x1={b.x + 2} y1={cy + 2} x2={b.x + b.w - 2} y2={cy - 6} stroke={c} strokeWidth="2" />;
  switch (m.kind) {
    case 'hl': return null;
    case 'erase': return <g><rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#fff" /><rect x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke="#94a3b8" strokeDasharray="3 3" /></g>;
    case 'strike': return strikeLine(delColor);
    case 'red': {
      if (!m.value) return null;
      if (id === 'segB' || id === 'segA') {
        const v = m.value;
        const sym = v.includes('수동') ? <>{bow(cx, 90, 8, false, RED)}<line x1={cx} y1={90} x2={cx} y2={72} stroke={RED} strokeWidth="1.6" /><line x1={cx - 7} y1={72} x2={cx + 7} y2={72} stroke={RED} strokeWidth="1.6" /></>
          : v.includes('체크') ? <>{bow(cx, 90, 8, false, RED)}<line x1={cx - 8} y1={98} x2={cx + 8} y2={82} stroke={RED} strokeWidth="1.2" /></>
          : <><line x1={cx} y1={90} x2={cx} y2={70} stroke={RED} strokeWidth="1.4" /><circle cx={cx} cy={62} r="9" fill="#fff" stroke={RED} strokeWidth="1.6" /><text x={cx} y={65} fontSize="7" textAnchor="middle" fill={RED}>PI</text></>;
        return <g>{sym}<text x={cx} y={120} fontSize="8" fontWeight="700" textAnchor="middle" fill={RED}>{v.replace('수동 밸브 ', '')}</text></g>;
      }
      const ty = id === 'tube' ? b.y + b.h + 12 : b.y - 10;
      return <g>{strikeLine(delColor)}<text x={id === 'tube' ? b.x + 4 : cx} y={ty} fontSize="9" fontWeight="800" textAnchor={id === 'tube' ? 'start' : 'middle'} fill={RED} stroke="#fff" strokeWidth="3" paintOrder="stroke">{m.value}</text></g>;
    }
  }
}

const EMPTY: Header = { date: '', role: '', dwg: '', method: '' };

export default function TabRedline() {
  const [tool, setTool] = useState<ToolX>('hl');
  const [marks, setMarks] = useState<Record<string, Mark | undefined>>({});
  const [clouds, setClouds] = useState<string[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [header, setHeader] = useState<Header>(EMPTY);
  const [green, setGreen] = useState(false);
  const [shown, setShown] = useState(false);
  const [lastMsg, setLastMsg] = useState('');
  const id = useId();
  const delColor = green ? GREEN : RED;

  const tap = (tid: string) => {
    setShown(false);
    const t = TARGETS.find((x) => x.id === tid)!;
    if (tool === 'cloud') {
      setClouds((c) => (c.includes(tid) ? c.filter((x) => x !== tid) : [...c, tid]));
      setLastMsg(`${t.label}: 구름 ${clouds.includes(tid) ? '뺌' : '두름'}`);
      return;
    }
    if (tool === 'red') { setPending(tid); setLastMsg(`${t.label}: 아래에서 빨강으로 쓸 내용을 골라요`); return; }
    setPending(null);
    setMarks((m) => ({ ...m, [tid]: m[tid]?.kind === tool ? undefined : { kind: tool } }));
    setLastMsg(`${t.label}: ${marks[tid]?.kind === tool ? '표시 뺌' : TOOLS.find((x) => x.v === tool)!.label}`);
  };
  const writeRed = (v: string) => {
    if (!pending) return;
    setMarks((m) => ({ ...m, [pending]: { kind: 'red', value: v } }));
    setLastMsg(`${TARGETS.find((x) => x.id === pending)!.label}: 빨강 «${v}»`);
    setPending(null);
  };
  const reset = () => { setMarks({}); setClouds([]); setPending(null); setShown(false); setLastMsg('표시를 모두 지웠어요(연습장이라 괜찮아요).'); };
  const showKey = () => { const k = answerKey(); setMarks(k.marks); setClouds(k.clouds); setPending(null); setShown(true); };
  const g = grade(marks, clouds, header);
  const pt = pending ? TARGETS.find((x) => x.id === pending)! : null;
  const memos = memoLines(marks, clouds);

  return (
    <section className="dl-sec" aria-labelledby="dl-red-h">
      <h2 id="dl-red-h" className="dl-h">레드라인 연습 — 현장 상태와 대조해 표시해요</h2>
      <div className="dl-note small">
        <b>현장 상태</b>(도면 {DRAWING.dwgNo} REV {DRAWING.rev} 들고 걸으며 본 것)
        <ol className="dl-fieldnotes">{FIELD_NOTES.map((n) => <li key={n}>{n}</li>)}</ol>
      </div>

      <Seg label="펜 고르기" value={tool} onChange={(v) => { setTool(v); setPending(null); }} options={TOOLS} cols={2} />
      <label className="dl-check"><input type="checkbox" checked={green} onChange={(e) => setGreen(e.target.checked)} /> 우리 회사 규칙: 지울 것은 초록</label>

      <figure className="dl-fig">
        <svg viewBox="0 0 360 240" className="dl-wide dl-redsvg" role="group" aria-label={`도면 조각 ${DRAWING.dwgNo} REV ${DRAWING.rev} — 눌러서 표시`}>
          <rect x="0" y="0" width="360" height="240" fill="#fff" />
          {TARGETS.map((t) => marks[t.id]?.kind === 'hl' && <rect key={`h${t.id}`} x={BOX[t.id].x} y={BOX[t.id].y} width={BOX[t.id].w} height={BOX[t.id].h} rx="4" fill="#fde047" fillOpacity="0.55" />)}
          <Base />
          {TARGETS.map((t) => { const m = marks[t.id]; return m ? <MarkG key={`m${t.id}`} id={t.id} m={m} delColor={delColor} /> : null; })}
          {clouds.map((cid, i) => {
            const b = BOX[cid];
            return <g key={`c${cid}`}><path d={cloudPath(b)} fill="none" stroke={RED} strokeWidth="1.4" />
              <circle cx={b.x - 2} cy={b.y + b.h + 2} r="8" fill="#fff" stroke={RED} strokeWidth="1.4" />
              <text x={b.x - 2} y={b.y + b.h + 5.5} fontSize="9" fontWeight="800" textAnchor="middle" fill={RED}>{i + 1}</text></g>;
          })}
          {TARGETS.map((t) => {
            const b = BOX[t.id];
            const act = () => tap(t.id);
            return (
              <rect key={`t${t.id}`} x={b.x} y={b.y} width={b.w} height={b.h} rx="4" fill="transparent"
                stroke={pending === t.id ? '#2563eb' : 'transparent'} strokeWidth="2" strokeDasharray="4 2"
                role="button" tabIndex={0} aria-label={`${t.label}(도면: ${t.drawn}) — ${TOOLS.find((x) => x.v === tool)!.label}`}
                className="dl-tap" onClick={act}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } }} />
            );
          })}
        </svg>
        <figcaption className="small muted" aria-live="polite">{lastMsg || '펜을 고르고 도면의 기호·글자·배관을 눌러요. 같은 펜으로 한 번 더 누르면 빠져요.'}</figcaption>
      </figure>

      {pt && pt.options && (
        <div className="dl-sub dl-focus">
          <p className="dl-q"><b>{pt.label}</b> — 빨강으로 무엇을 쓸까요?{pt.type === 'element' ? ' (원래 것은 한 줄로 긋고 그 옆에 써요)' : ' (이 배관에 그려 넣어요)'}</p>
          <div className="dl-choices">{pt.options.map((o) => <button key={o} type="button" className="dl-choice" onClick={() => writeRed(o)}>{o}</button>)}</div>
        </div>
      )}
      {pt && !pt.options && <p className="dl-verdict is-bad small" role="status">{pt.label} 은(는) 빨강으로 고쳐 쓸 내용이 없어요 — 현장 상태를 다시 봐요.</p>}

      <fieldset className="dl-fs">
        <legend className="small"><b>레드라인과 함께 적기</b></legend>
        <div className="dl-row2">
          <label className="conv-field" htmlFor={`${id}-d`}><span className="small">날짜</span>
            <input id={`${id}-d`} type="date" className="sim-input" value={header.date} onChange={(e) => setHeader({ ...header, date: e.target.value })} /></label>
          <label className="conv-field" htmlFor={`${id}-r`}><span className="small">확인한 사람(직무)</span>
            <input id={`${id}-r`} className="sim-input" placeholder="예: 설비 엔지니어" value={header.role} onChange={(e) => setHeader({ ...header, role: e.target.value })} /></label>
        </div>
        <label className="conv-field" htmlFor={`${id}-w`}><span className="small">도번·개정(표제란 그대로)</span>
          <input id={`${id}-w`} className="sim-input" placeholder="예: DWG-0000 REV ?" value={header.dwg} onChange={(e) => setHeader({ ...header, dwg: e.target.value })} /></label>
        <Seg label="확인 방법" value={header.method} onChange={(v) => setHeader({ ...header, method: v })} options={METHODS.map((m) => ({ v: m, label: m }))} cols={1} />
      </fieldset>

      {memos.length > 0 && (
        <div className="dl-sub">
          <h3 className="dl-h3">구름 번호와 짝인 메모</h3>
          <ol className="dl-memo">{memos.map((m) => <li key={m}>{m.replace(/^\d+\. /, '')}</li>)}</ol>
        </div>
      )}

      <div className="dl-btnrow">
        <button type="button" className="btn" onClick={reset}>표시 모두 지우기</button>
        <button type="button" className="btn" onClick={showKey}>정답 표시 보기</button>
      </div>

      <div className={`dl-task ${g.perfect ? 'is-ok' : ''}`} aria-live="polite">
        <p className="dl-q"><b>채점 {g.score} / {g.total}</b>{shown ? ' (정답 표시 — 기록 칸은 직접 채워요)' : ''}{g.perfect ? ' — ✓ 레드라인 완성! 이제 보고해요: 무엇이 어떻게 다른가 · 영향 · 결정 요청.' : ''}</p>
        <ul className="dl-gradelist">
          {[...g.items, ...g.header].map((x) => <li key={x.id} className={x.ok ? 'is-ok' : 'is-bad'}><b>{x.ok ? '✓' : '✗'} {x.label}</b> — {x.msg}</li>)}
        </ul>
        <p className="small muted">레드라인은 «확인한 사실»의 기록이지 도면을 바꾸는 승인이 아니에요. 현장 원복이냐 도면 개정이냐는 변경 관리가 정해요.</p>
      </div>

      <UnitMemo />
    </section>
  );
}

function UnitMemo() {
  const [i, setI] = useState(0);
  const r = convert(UNIT_CASES[i]);
  return (
    <div className="dl-sub">
      <h3 className="dl-h3">메모의 단위 — 원래 값을 먼저, 환산은 괄호에</h3>
      <div className="dl-chips" role="radiogroup" aria-label="해외 도면 노트 고르기">
        {UNIT_CASES.map((c, k) => <button key={c.id} type="button" role="radio" aria-checked={i === k} className={`dl-chip${i === k ? ' on' : ''}`} onClick={() => setI(k)}>{c.label}</button>)}
      </div>
      <p className="dl-result" aria-live="polite">메모: <b>{r.memo}</b></p>
      <Steps steps={r.steps} />
    </div>
  );
}
