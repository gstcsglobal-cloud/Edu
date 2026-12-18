// 탭 — 계 경계 그리기(TH01): 블록을 눌러 넣거나 사각형을 끌어 경계를 그으면 넘나드는 흐름이 자동으로 표시된다.
import { useRef, useState, type PointerEvent as RPE } from 'react';
import { analyze, BLOCKS, isCylHeat, inRect, KIND_NAME, PRESETS, STREAMS, SYS_NAME, type BlockId, type Crossing, type Kind, type Stream } from './boundary';
import { Hero, Presets, Sec, SeeAlso } from './ui';

const W = 360, H = 420, PAD = 8;
const KC: Record<Kind, { col: string; dash?: string }> = {
  mass: { col: '#1d4ed8' },
  heat: { col: '#dc2626', dash: '7 4' },
  work: { col: '#7c3aed', dash: '2 3' },
};
const num = (s: Stream) => STREAMS.indexOf(s) + 1;
const ptsStr = (p: [number, number][]) => p.map(([x, y]) => `${x},${y}`).join(' ');
/** 번호 배지 자리 — 가장 긴 선분의 가운데 */
function mid(p: [number, number][]): [number, number] {
  let best = 0, at: [number, number] = p[0];
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (d > best) { best = d; at = [(p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2]; }
  }
  return at;
}

export default function TabBoundary() {
  const [inside, setInside] = useState<Set<BlockId>>(() => new Set(['burner']));
  const [noHeat, setNoHeat] = useState(false);
  const [rect, setRect] = useState<[number, number, number, number] | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const down = useRef<{ x: number; y: number; block: BlockId | null; moved: boolean } | null>(null);
  const iso = noHeat && inside.has('cyl');
  const v = analyze(inside, iso);
  const crossById = new Map(v.crossings.map((c) => [c.s.id, c]));
  const internalIds = new Set(v.internal.map((s) => s.id));

  const toggle = (id: BlockId) => setInside((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const at = (e: RPE<SVGSVGElement>) => {
    const b = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - b.left) / b.width) * W, y: ((e.clientY - b.top) / b.height) * H };
  };
  const onDown = (e: RPE<SVGSVGElement>) => {
    const p = at(e);
    const blk = (e.target as Element).closest?.('[data-block]')?.getAttribute('data-block') as BlockId | null;
    down.current = { ...p, block: blk ?? null, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: RPE<SVGSVGElement>) => {
    const d = down.current;
    if (!d) return;
    const p = at(e);
    if (!d.moved && Math.hypot(p.x - d.x, p.y - d.y) < 10) return;
    d.moved = true;
    setRect([d.x, d.y, p.x, p.y]);
  };
  const onUp = () => {
    const d = down.current;
    down.current = null;
    if (!d) return;
    if (d.moved && rect) { setInside(new Set(inRect(...rect))); setNoHeat(false); }
    else if (d.block) toggle(d.block);
    setRect(null);
  };

  const ins = v.crossings.filter((c) => c.dir === 'in');
  const outs = v.crossings.filter((c) => c.dir === 'out');
  const line = (c: Crossing) => (
    <li key={c.s.id}><b className="hl-bd-no">{num(c.s)}</b> <span className={`hl-bd-k hl-bd-${c.s.kind}`}>{KIND_NAME[c.s.kind]}</span> {c.s.name}</li>
  );

  return (
    <>
      <Sec id="hl-bd" title="계 경계 그리기 — 어디까지를 볼 건가">
        <p className="muted small">블록을 눌러 계 안에 넣거나 빼요. 빈 곳에서 손가락으로 사각형을 끌면 그 안의 블록이 한꺼번에 계가 돼요.</p>
        <Presets items={PRESETS.map((p) => ({ label: p.label, sub: p.sub, on: () => { setInside(new Set(p.inside)); setNoHeat(!!p.noHeat); } }))} />
        <div className="hl-bd-chips" role="group" aria-label="계 안에 넣을 블록">
          {BLOCKS.map((b) => (
            <button key={b.id} type="button" className="hl-bd-chip" aria-pressed={inside.has(b.id)} onClick={() => toggle(b.id)}>
              {inside.has(b.id) ? '✓ ' : ''}{b.name}
            </button>
          ))}
        </div>
        {inside.has('cyl') && (
          <label className="hl-bd-check">
            <input type="checkbox" checked={noHeat} onChange={(e) => setNoHeat(e.target.checked)} />
            <span>실린더를 두꺼운 단열재로 감싸고 아주 짧은 시간만 본다(열 흐름 무시 — 이상화)</span>
          </label>
        )}
        <figure className="hl-fig">
          <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="hl-drag" role="img" data-testid="hl-bd-svg"
            aria-label={`스크러버 모식도. 계 안: ${v.inside.length ? v.inside.map((id) => BLOCKS.find((b) => b.id === id)!.name).join(', ') : '없음'}. ${SYS_NAME[v.type]}, 경계를 넘는 흐름 ${v.crossings.length}개`}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { down.current = null; setRect(null); }}>
            <defs>
              {(['mass', 'heat', 'work', 'idle'] as const).map((k) => (
                <marker key={k} id={`hl-bd-ar-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10 Z" fill={k === 'idle' ? '#94a3b8' : KC[k].col} />
                </marker>
              ))}
            </defs>
            {/* 경계(계 안 블록 둘레) */}
            {BLOCKS.filter((b) => inside.has(b.id)).map((b) => (
              <rect key={`bd-${b.id}`} x={b.x - PAD} y={b.y - PAD} width={b.w + 2 * PAD} height={b.h + 2 * PAD} rx="10"
                fill="#fff4ed" stroke="#c2410c" strokeWidth="2" strokeDasharray="6 4" />
            ))}
            {/* 흐름 */}
            {STREAMS.map((s) => {
              const c = crossById.get(s.id);
              const inner = internalIds.has(s.id);
              const off = iso && isCylHeat(s);
              return (
                <polyline key={s.id} points={ptsStr(s.pts)} fill="none"
                  stroke={c ? KC[s.kind].col : inner ? '#94a3b8' : '#cbd5e1'} strokeWidth={c ? 3.2 : 1.6}
                  strokeDasharray={off ? '1 5' : KC[s.kind].dash} opacity={off ? 0.4 : 1}
                  markerEnd={`url(#hl-bd-ar-${c ? s.kind : 'idle'})`} />
              );
            })}
            {/* 블록 */}
            {BLOCKS.map((b) => {
              const on = inside.has(b.id);
              const lines = b.short.split('\n');
              return (
                <g key={b.id} data-block={b.id} style={{ cursor: 'pointer' }}>
                  <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="8" fill={on ? '#ffedd5' : '#f1f5f9'} stroke={on ? '#9a3412' : '#64748b'} strokeWidth={on ? 2 : 1.2} />
                  {lines.map((l, i) => (
                    <text key={i} x={b.x + b.w / 2} y={b.y + b.h / 2 + (i - (lines.length - 1) / 2) * 13 + 4} fontSize="11.5" fontWeight="700" textAnchor="middle" fill={on ? '#7c2d12' : '#334155'}>{l}</text>
                  ))}
                </g>
              );
            })}
            {/* 경계를 넘는 흐름의 번호 */}
            {v.crossings.map((c) => {
              const [x, y] = mid(c.s.pts);
              return (
                <g key={`n-${c.s.id}`} pointerEvents="none">
                  <circle cx={x} cy={y} r="8.5" fill="#fff" stroke={KC[c.s.kind].col} strokeWidth="2" />
                  <text x={x} y={y + 3.8} fontSize="10.5" fontWeight="700" textAnchor="middle" fill={KC[c.s.kind].col}>{num(c.s)}</text>
                </g>
              );
            })}
            {rect && (
              <rect x={Math.min(rect[0], rect[2])} y={Math.min(rect[1], rect[3])} width={Math.abs(rect[2] - rect[0])} height={Math.abs(rect[3] - rect[1])}
                fill="rgba(194,65,12,0.08)" stroke="#c2410c" strokeWidth="2" strokeDasharray="4 3" pointerEvents="none" />
            )}
          </svg>
          <figcaption>
            점선 상자 = 경계. 굵은 선 = 경계를 넘는 흐름(번호): <span className="hl-bd-k hl-bd-mass">물질</span> 실선 · <span className="hl-bd-k hl-bd-heat">열</span> 긴 점선 · <span className="hl-bd-k hl-bd-work">일</span> 짧은 점선. 옅은 회색 = 경계 안에서만 오가거나 계와 상관없는 흐름. 가상 모식도예요(실제 설비마다 배치가 달라요).
          </figcaption>
        </figure>

        <Hero label="이 계는" value={SYS_NAME[v.type]} unit="" sub={v.why} testId="hl-bd-type" tone={v.type === 'none' ? 'bad' : undefined} />

        {v.type !== 'none' && (
          <div className="hl-bd-lists">
            <div className="hl-bd-box" data-testid="hl-bd-in">
              <b>들어옴 ({ins.length})</b>
              {ins.length ? <ul>{ins.map(line)}</ul> : <p className="muted small">없음</p>}
            </div>
            <div className="hl-bd-box" data-testid="hl-bd-out">
              <b>나감 ({outs.length})</b>
              {outs.length ? <ul>{outs.map(line)}</ul> : <p className="muted small">없음</p>}
            </div>
            {v.internal.length > 0 && (
              <div className="hl-bd-box hl-bd-inner">
                <b>경계 안에서만 오가는 것 ({v.internal.length})</b>
                <p className="muted small">경계를 넘지 않으니 이 계의 장부에는 적지 않아요 — 지갑 대신 «집 전체»를 보면 엄마가 준 만원이 안에서 옮겨 다닌 돈이 되는 것과 같아요.</p>
                <ul>{v.internal.map((s) => <li key={s.id}><span className={`hl-bd-k hl-bd-${s.kind}`}>{KIND_NAME[s.kind]}</span> {s.name}</li>)}</ul>
              </div>
            )}
          </div>
        )}
        <p className="muted small">물질 흐름은 질량만이 아니라 그 안의 에너지(엔탈피)도 함께 싣고 넘어요. 정상 상태라면 들어온 질량 = 나간 질량(L06) — 에너지 장부는 «에너지 수지» 탭(TH04)에서 맞춰요.</p>
        <SeeAlso items={[
          { href: '#/tool/heatlab/energy', label: '에너지 수지(열 계산기)', sub: '경계를 그은 다음 단계 — 들어옴·나감 숫자 맞추기(TH04)' },
          { href: '#/tool/pnid', label: '장비 지도', sub: '실제 P&ID 기호로 흐름 따라가기' },
        ]} />
      </Sec>
    </>
  );
}
