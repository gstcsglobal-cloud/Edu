// 가상 조립도 탐색기(DR07) — 풍선을 누르면 부품표 줄이, 부품표 줄을 누르면 풍선이 켜진다. 퀴즈 «이 부품 번호는?». 표·판정은 assy.ts.
import { useId, useState, type ReactElement } from 'react';
import { PARTS, REVISIONS, TITLE, bomRowsTopDown, checkPartNo, partByNo, quizOrder, totalQty } from './assy';
import { Seg, Steps } from './ui';

const INK = '#111827';
/** 부품 모양(viewBox 360 × 250 — 단면 조립도). 볼트·스템·볼은 KS 약속대로 해칭하지 않는다(DR02). */
const H = (id: string) => `url(#${id})`;
/** 부품 모양(viewBox 360 × 252 — 단면 조립도). 잘린 몸체·엔드 캡·볼·시트는 해칭(이웃 부품은 방향을 달리),
 * 축(스템)·볼트·너트는 길이 방향으로 잘라도 해칭하지 않는 약속(DR02)이라 겉모양 그대로. */
const SHAPES: Record<number, (fill: string, sw: number) => ReactElement> = {
  1: (f, w) => { const d = 'M60,100 H70 V110 H155 V78 H205 V110 H240 V190 H70 V200 H60 Z'; return <g>
    <path d={d} fill={f} stroke={INK} strokeWidth={w} /><path d={d} fill={H('dl-hA')} />
    <rect x="60" y="138" width="80" height="24" fill="#fff" stroke={INK} strokeWidth="1" />
    <rect x="148" y="112" width="64" height="76" fill="#fff" /><rect x="166" y="80" width="28" height="32" fill="#fff" /></g>; },
  2: (f, w) => <g><rect x="240" y="100" width="40" height="100" fill={f} stroke={INK} strokeWidth={w} /><rect x="240" y="100" width="40" height="100" fill={H('dl-hB')} />
    <rect x="220" y="138" width="60" height="24" fill="#fff" stroke={INK} strokeWidth="1" /></g>,
  3: (f, w) => <g><circle cx="180" cy="150" r="30" fill={f} stroke={INK} strokeWidth={w} /><circle cx="180" cy="150" r="30" fill={H('dl-hB')} />
    <rect x="151" y="141" width="58" height="18" fill="#fff" stroke={INK} strokeWidth="1" /></g>,
  4: (f, w) => <g>{[140, 210].map((x) => <g key={x}><rect x={x} y="126" width="10" height="48" fill={f} stroke={INK} strokeWidth={w} /><rect x={x} y="126" width="10" height="48" fill={H('dl-hC')} /></g>)}</g>,
  5: (f, w) => <rect x="173" y="40" width="14" height="80" fill={f} stroke={INK} strokeWidth={w} />,
  6: (f, w) => <g><circle cx="170" cy="98" r="4" fill={f === '#fff' ? '#1f2937' : f} stroke={INK} strokeWidth={w} /><circle cx="190" cy="98" r="4" fill={f === '#fff' ? '#1f2937' : f} stroke={INK} strokeWidth={w} /></g>,
  7: (f, w) => <rect x="160" y="66" width="40" height="12" fill={f} stroke={INK} strokeWidth={w} />,
  8: (f, w) => <rect x="176" y="30" width="154" height="10" rx="3" fill={f} stroke={INK} strokeWidth={w} />,
  9: (f, w) => <rect x="170" y="20" width="20" height="10" fill={f} stroke={INK} strokeWidth={w} />,
  10: (f, w) => <g><rect x="226" y="104" width="56" height="7" fill={f} stroke={INK} strokeWidth={w} /><rect x="281" y="100" width="10" height="15" fill={f} stroke={INK} strokeWidth={w} />
    <rect x="226" y="189" width="56" height="7" fill={f} stroke={INK} strokeWidth={w} /><rect x="281" y="185" width="10" height="15" fill={f} stroke={INK} strokeWidth={w} /></g>,
};
const HATCH_DEFS = (
  <defs>
    <pattern id="dl-hA" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#475569" strokeWidth="0.8" /></pattern>
    <pattern id="dl-hB" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#475569" strokeWidth="0.8" /></pattern>
    <pattern id="dl-hC" width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3.5" stroke="#475569" strokeWidth="0.6" /></pattern>
  </defs>
);
/** 그리는 순서(뒤 → 앞) */
const DRAW_ORDER = [1, 2, 4, 3, 7, 5, 6, 10, 9, 8];
/** 풍선 자리와 지시선 끝(부품 안쪽 = 점) */
const BALLOONS: Record<number, { b: [number, number]; to: [number, number] }> = {
  9: { b: [40, 24], to: [176, 25] },
  5: { b: [40, 58], to: [180, 52] },
  7: { b: [40, 92], to: [165, 72] },
  6: { b: [250, 72], to: [190, 98] },
  8: { b: [300, 72], to: [300, 36] },
  1: { b: [40, 228], to: [100, 182] },
  3: { b: [140, 232], to: [176, 172] },
  4: { b: [208, 232], to: [215, 166] },
  2: { b: [330, 122], to: [272, 128] },
  10: { b: [322, 222], to: [262, 192] },
};
const TRI: Record<string, [number, number]> = { B: [326, 92], C: [346, 222] };

type Mode = 'explore' | 'quiz';

export default function TabAssy() {
  const [mode, setMode] = useState<Mode>('explore');
  const [sel, setSel] = useState<number | null>(null);
  const [seed] = useState(() => 1 + Math.floor(Math.random() * 1e6));
  const [qi, setQi] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, tried: 0 });
  const order = quizOrder(seed);
  const target = order[qi % order.length];
  const res = pick !== null ? checkPartNo(target, pick) : null;

  const answer = (n: number) => {
    if (pick !== null) return;
    setPick(n);
    setSel(target);
    const ok = n === target;
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), tried: s.tried + 1 }));
  };
  const nextQ = () => { setQi((i) => i + 1); setPick(null); setSel(null); };
  const switchMode = (m: Mode) => { setMode(m); setSel(null); setPick(null); };

  const fillOf = (no: number) => {
    if (mode === 'quiz' && no === target) return '#fb923c';
    if (sel === no) return '#fde047';
    return '#fff';
  };
  const sp = sel !== null ? partByNo(sel) : undefined;

  return (
    <section className="dl-sec" aria-labelledby="dl-assy-h">
      <h2 id="dl-assy-h" className="dl-h">가상 조립도 — 풍선 숫자 = 부품표 품번</h2>
      <Seg label="연습 고르기" value={mode} onChange={switchMode} options={[{ v: 'explore', label: '풍선 눌러 보기' }, { v: 'quiz', label: '퀴즈: 이 부품 번호는?' }]} />

      <figure className="dl-fig">
        <svg viewBox="0 0 360 252" className="dl-wide dl-assy" role="group" aria-label={`가상 조립도 ${TITLE.dwgNo} REV ${TITLE.rev} — 단면, 풍선 ${PARTS.length}개`}>
          {HATCH_DEFS}
          <line x1="50" y1="150" x2="300" y2="150" stroke="#64748b" strokeWidth="0.7" strokeDasharray="10 3 2 3" aria-hidden="true" />
          <line x1="180" y1="10" x2="180" y2="200" stroke="#64748b" strokeWidth="0.7" strokeDasharray="10 3 2 3" aria-hidden="true" />
          <g aria-hidden="true">{DRAW_ORDER.map((no) => <g key={no}>{SHAPES[no](fillOf(no), (mode === 'quiz' && no === target) || sel === no ? 2.4 : 1.4)}</g>)}</g>
          {Object.entries(TRI).map(([r, [x, y]]) => (
            <g key={r} aria-hidden="true"><polygon points={`${x},${y - 9} ${x + 9},${y + 7} ${x - 9},${y + 7}`} fill="#fff" stroke={INK} strokeWidth="1.3" />
              <text x={x} y={y + 5} fontSize="9" fontWeight="800" textAnchor="middle" fill={INK}>{r}</text></g>
          ))}
          {PARTS.map((p) => {
            const { b: [bx, by], to: [tx, ty] } = BALLOONS[p.no];
            const on = sel === p.no;
            const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy);
            const sx = bx + (dx / L) * 11, sy = by + (dy / L) * 11;
            const g = <>
              <line x1={sx} y1={sy} x2={tx} y2={ty} stroke={INK} strokeWidth="0.9" />
              <circle cx={tx} cy={ty} r="2" fill={INK} />
              <circle cx={bx} cy={by} r="11" fill={on ? '#2563eb' : '#fff'} stroke={INK} strokeWidth="1.3" />
              <text x={bx} y={by + 4} fontSize="11" fontWeight="800" textAnchor="middle" fill={on ? '#fff' : INK}>{p.no}</text>
            </>;
            if (mode === 'quiz') return <g key={p.no} aria-hidden="true">{g}</g>;
            return (
              <g key={p.no} role="button" tabIndex={0} aria-pressed={on} aria-label={`풍선 ${p.no}`} className="dl-tap"
                onClick={() => setSel(on ? null : p.no)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(on ? null : p.no); } }}>
                <circle cx={bx} cy={by} r="20" fill="transparent" />{g}
              </g>
            );
          })}
        </svg>
      </figure>

      {mode === 'explore' && (
        <p className="dl-note small" aria-live="polite">
          {sp ? <><b>풍선 {sp.no} → 품번 {sp.no} 줄</b>: {sp.name} · {sp.material} · 수량 {sp.qty}{sp.std ? ' · 규격품(부품도 없이 규격만)' : ''}{sp.rev ? ` · △${sp.rev} 판에서 바뀜 — 개정 이력 ${sp.rev} 줄을 봐요` : ''}</>
            : '풍선(동그라미 숫자)이나 아래 부품표 줄을 눌러 보세요. 지시선 끝의 점이 닿은 부품이 그 번호예요.'}
        </p>
      )}

      {mode === 'quiz' && (
        <div className="dl-sub">
          <div className="dl-row-between">
            <p className="dl-q"><b>문제 {qi + 1}</b> · 주황색으로 칠한 부품의 번호는?</p>
            <span className="small muted" aria-live="polite">맞힘 {score.right} / {score.tried}</span>
          </div>
          <div className="dl-numgrid" role="group" aria-label="품번 고르기">
            {PARTS.map((p) => {
              const st = pick === null ? '' : p.no === target ? ' is-ok' : p.no === pick ? ' is-bad' : ' is-dim';
              return <button key={p.no} type="button" className={`dl-choice dl-num${st}`} onClick={() => answer(p.no)} aria-label={`${p.no}번`}>{p.no}</button>;
            })}
          </div>
          {res && <p className={`dl-verdict ${res.ok ? 'is-ok' : 'is-bad'}`} role="status"><b>{res.ok ? '✓ 맞아요. ' : '✗ 다시 봐요. '}</b>{res.msg}</p>}
          {pick !== null && <button type="button" className="btn btn-primary btn-wide" onClick={nextQ}>다음 부품 →</button>}
        </div>
      )}

      <div className="dl-sub">
        <h3 className="dl-h3">부품표(BOM) — 표제란 바로 위라 아래에서 위로 번호</h3>
        <div className="dl-tablewrap">
          <table className="dl-bom">
            <thead><tr><th scope="col">품번</th><th scope="col">품명</th><th scope="col">재질</th><th scope="col">수량</th><th scope="col">비고</th></tr></thead>
            <tbody>
              {bomRowsTopDown().map((p) => {
                const on = sel === p.no;
                const canTap = mode === 'explore' || pick !== null;
                return (
                  <tr key={p.no} className={on ? 'is-on' : ''} aria-selected={on}
                    onClick={canTap ? () => setSel(on ? null : p.no) : undefined}>
                    <td>{canTap
                      ? <button type="button" className="dl-rowbtn" aria-pressed={on} onClick={(e) => { e.stopPropagation(); setSel(on ? null : p.no); }}>{p.no}</button>
                      : <span className="dl-rowbtn is-plain">{p.no}</span>}</td>
                    <td>{p.name}</td><td>{p.material}</td><td className="dl-c">{p.qty}</td>
                    <td>{p.note}{p.rev && <span className="dl-revmark" aria-label={`개정 ${p.rev}`}>△{p.rev}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="dl-titleblock" aria-label="표제란">
          <div className="dl-tb-wide"><span>도명</span><b>{TITLE.title}</b></div>
          <div><span>도번</span><b>{TITLE.dwgNo}</b></div>
          <div><span>개정</span><b>{TITLE.rev}</b></div>
          <div><span>척도</span><b>{TITLE.scale}</b></div>
          <div><span>투상법</span><b>{TITLE.projection}</b></div>
          <div><span>단위</span><b>{TITLE.unit}</b></div>
          <div><span>작성·검도·승인</span><b>✓ · ✓ · ✓</b></div>
        </div>
        <table className="dl-bom dl-revtable">
          <caption className="small">개정 이력 표 — 마지막 줄이 지금 판</caption>
          <thead><tr><th scope="col">개정</th><th scope="col">내용</th></tr></thead>
          <tbody>{REVISIONS.map((r) => <tr key={r.rev}><td className="dl-c">{r.rev}</td><td>{r.what}</td></tr>)}</tbody>
        </table>
        <p className="small muted">도면을 펼치면 <b>도번 + 개정</b>({TITLE.dwgNo} REV {TITLE.rev})부터. 그림의 △B·△C 는 «그 판에서 바뀐 곳» 표시예요.</p>
      </div>

      <QtyCalc />
    </section>
  );
}

const PRESETS = [
  { label: '레슨 풀이 · O링', a: 3, b: 4, c: 2, names: ['스크러버(대)', '노즐 조립품', 'O링'] },
  { label: '레슨 풀이 · 볼트', a: 3, b: 4, c: 4, names: ['스크러버(대)', '노즐 조립품', '볼트 M6 × 16'] },
  { label: '레슨 문항 · 가스켓', a: 2, b: 3, c: 2, names: ['장비(대)', '필터 조립품', '가스켓'] },
  { label: '이 밸브 · 볼트(품번 10)', a: 2, b: 3, c: 4, names: ['설비(대)', '볼 밸브 조립품', '볼트 M6 × 16'] },
] as const;

function QtyCalc() {
  const [p, setP] = useState(0);
  const [a, setA] = useState('3'), [b, setB] = useState('4'), [c, setC] = useState('2');
  const id = useId();
  const names = PRESETS[p].names;
  const nums = [a, b, c].map((s) => Number(s));
  const valid = nums.every((n) => Number.isInteger(n) && n >= 0 && n <= 9999);
  const r = valid ? totalQty(names.map((label, i) => ({ label, qty: nums[i] }))) : null;
  const use = (i: number) => { setP(i); setA(String(PRESETS[i].a)); setB(String(PRESETS[i].b)); setC(String(PRESETS[i].c)); };
  const fields: [string, string, (v: string) => void, string][] = [
    [names[0], a, setA, '몇 대'], [names[1], b, setB, '1대당 개수'], [names[2], c, setC, '조립품 1개당(부품표 수량)'],
  ];
  return (
    <div className="dl-sub">
      <h3 className="dl-h3">몇 개 주문하나 — 수량은 «그 조립품 하나당»</h3>
      <div className="chips dl-presets" role="group" aria-label="예제 고르기">
        {PRESETS.map((x, i) => <button key={x.label} type="button" className={`chip-btn${p === i ? ' on' : ''}`} aria-pressed={p === i} onClick={() => use(i)}>{x.label}</button>)}
      </div>
      <div className="dl-row3">
        {fields.map(([lab, v, set, hint], i) => (
          <label key={i} className="conv-field" htmlFor={`${id}-${i}`}>
            <span className="small"><b>{lab}</b> · {hint}</span>
            <input id={`${id}-${i}`} className="sim-input conv-input" inputMode="numeric" value={v} onChange={(e) => set(e.target.value.replace(/[^0-9]/g, ''))} />
          </label>
        ))}
      </div>
      {r ? <>
        <p className="dl-result" aria-live="polite"><b>{names[2]} {r.total.toLocaleString('ko-KR')} 개</b></p>
        <Steps steps={r.steps} />
      </> : <p className="small" role="status">0 이상의 정수를 넣어 주세요.</p>}
    </div>
  );
}
