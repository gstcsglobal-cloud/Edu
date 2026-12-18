// 단선도 탐색기(DR11) — 차단기·UPS·바이패스를 눌러 내리면 꺼지는 부하와 아직 살아 있는 부하를 글로 보여 준다.
import { useMemo, useState, type ReactElement } from 'react';
import { NODES, energized, impact, isSwitchable, node, reach, taskResult, threePhaseCurrent, type SldNode } from './sld';
import { Steps } from './ui';

/** 그림 자리(viewBox 360 × 430) — 위 수전 → 아래 부하 */
const POS: Record<string, [number, number]> = {
  'UTIL': [180, 16], 'VCB-1': [180, 52], 'T-1': [180, 96], 'ACB-1': [180, 140], 'LV-A': [180, 172],
  'F-1': [36, 204], 'F-2': [100, 204], 'F-3': [190, 204], 'F-4': [302, 204],
  'DP-1': [36, 244], 'DP-2': [100, 244], 'DP-3': [190, 244],
  'UPS-1': [272, 252], 'BYP-1': [338, 252], 'UPS-OUT': [305, 296],
  'CB-1-1': [36, 284], 'CB-2-1': [100, 284], 'CB-3-1': [156, 284], 'CB-3-2': [222, 284],
  'CB-U-1': [278, 332], 'CB-U-2': [338, 332],
  'L-LT': [36, 332], 'L-EF': [100, 332], 'L-S1P': [156, 332], 'L-S2P': [222, 332], 'L-S1C': [278, 384], 'L-S2C': [338, 384],
};
const BUS_W: Record<string, [number, number]> = { 'LV-A': [24, 336], 'DP-3': [144, 234], 'UPS-OUT': [266, 344] };
const HALF: Partial<Record<SldNode['kind'], number>> = { breaker: 9, bypass: 9, ups: 12, transformer: 16, load: 11, source: 6, panel: 7 };

export default function TabSld() {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [focus, setFocus] = useState<string | null>(null);
  const imp = useMemo(() => impact(open), [open]);
  // 그림 색칠 — 전원(수전·운전 중 UPS 배터리)에서 닫힌 길로 닿는 노드
  const liveSet = useMemo(() => energized(open), [open]);
  const task = taskResult(open);

  const toggle = (id: string) => {
    setFocus(id);
    setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };
  const f = focus ? node(focus) : null;

  return (
    <section className="dl-sec" aria-labelledby="dl-sld-h">
      <h2 id="dl-sld-h" className="dl-h">가상 단선도 — 차단기를 눌러 내려 봐요</h2>
      <p className="small muted">한 줄 = 3상. 위 수전 → 아래 부하. 굵은 실선 = 전기 있음, 가는 파선 = 끊김.</p>
      <figure className="dl-fig">
        <svg viewBox="0 0 360 432" className="dl-wide dl-sld" role="group" aria-label="가상 단선 결선도">
          {NODES.filter((n) => n.from.length).map((n) => n.from.map((p) => <Wire key={`${p}-${n.id}`} from={p} to={n.id} on={liveSet.has(n.id) && liveSet.has(p)} />))}
          {NODES.map((n) => <NodeG key={n.id} n={n} isOpen={open.has(n.id)} on={liveSet.has(n.id)} focus={focus === n.id} onTap={isSwitchable(n) ? () => toggle(n.id) : undefined} />)}
        </svg>
      </figure>
      <div className="dl-btnrow">
        <button type="button" className="btn" onClick={() => { setOpen(new Set()); setFocus(null); }}>모두 다시 넣기</button>
      </div>

      {f && (
        <div className="dl-sub dl-focus" aria-live="polite">
          <p className="dl-q"><b>{f.label}</b> — {f.desc}{f.rating ? ` (${f.rating})` : ''} · 지금 <b>{open.has(f.id) ? (f.kind === 'ups' ? '정지' : '열림(내림)') : (f.kind === 'ups' ? '운전' : '닫힘')}</b></p>
          <p className="small">이것 <b>하나만</b> 내리면 꺼지는 부하: {reach(f.id).length ? reach(f.id).map((l) => l.desc).join(', ') : <b>없음</b>}
            {f.id === 'F-4' && ' — UPS 배터리가 출력을 이어 줘요.'}{f.id === 'UPS-1' && ' — UPS 를 멈추면 바이패스로 넘어가 출력이 살아 있어요.'}</p>
        </div>
      )}

      <div className="dl-sub">
        <p className="dl-q">지금 꺼진 부하 <b>{imp.off.length}</b> · 살아 있는 부하 <b>{imp.on.length}</b></p>
        <ul className="dl-loadlist">
          {[...imp.off, ...imp.on].map((l) => {
            const off = imp.off.includes(l);
            const bat = imp.viaBattery.includes(l);
            return <li key={l.id} className={off ? 'is-off' : 'is-on'}><b>{off ? '꺼짐' : bat ? '살아 있음(배터리)' : '살아 있음'}</b> · {l.desc}</li>;
          })}
        </ul>
      </div>

      <div className={`dl-task ${task.ok ? 'is-ok' : ''}`}>
        <p className="dl-q"><b>과제</b> · 스크러버 #1 내부 정비 — #1 의 전원을 <b>빠짐없이</b> 잠그고, 다른 설비(이웃 스크러버·배기 팬)는 계속 운전.</p>
        <p className="small" role="status">
          {task.ok ? '✓ 맞아요. 스크러버 #1 의 모든 전원 입력이 끊기고 다른 부하는 살아 있어요. 잠근 뒤 검전기로 «정말 죽었나»를 확인해요.'
            : !open.size ? '차단기를 눌러 잠글 곳을 골라 봐요.'
            : [
              task.stillLive.length ? `아직 살아 있음: ${task.stillLive.map((n) => n.desc).join(', ')} — 전원이 하나 더 있어요.` : '',
              task.collateral.length ? `함께 꺼진 다른 설비: ${task.collateral.map((n) => n.desc).join(', ')} — 너무 위에서 끊었어요.` : '',
            ].filter(Boolean).join(' ')}
        </p>
      </div>

      <Currents />
    </section>
  );
}

function Wire({ from, to, on }: { from: string; to: string; on: boolean }) {
  const [px, py] = POS[from], [cx, cy] = POS[to];
  const pn = node(from), cn = node(to);
  const sx = BUS_W[from] ? cx : px;
  const sy = BUS_W[from] ? py : py + (HALF[pn.kind] ?? 6);
  const ey = BUS_W[to] ? cy : cy - (HALF[cn.kind] ?? 6);
  const ex = BUS_W[to] ? (px < BUS_W[to][0] || px > BUS_W[to][1] ? Math.min(Math.max(px, BUS_W[to][0]), BUS_W[to][1]) : px) : cx;
  const my = (sy + ey) / 2;
  const d = sx === ex ? `M${sx},${sy} L${ex},${ey}` : `M${sx},${sy} L${sx},${my} L${ex},${my} L${ex},${ey}`;
  return <path d={d} fill="none" stroke={on ? '#b91c1c' : '#94a3b8'} strokeWidth={on ? 2.2 : 1.3} strokeDasharray={on ? undefined : '4 3'} />;
}

function NodeG({ n, isOpen, on, focus, onTap }: { n: SldNode; isOpen: boolean; on: boolean; focus: boolean; onTap?: () => void }) {
  const [x, y] = POS[n.id];
  const ink = on ? '#111827' : '#94a3b8';
  const lab = (dx: number, anchor: 'start' | 'end' | 'middle' = 'start', dy = 4) =>
    <text x={x + dx} y={y + dy} fontSize="9.5" fontWeight="700" fill="#111827" textAnchor={anchor}>{n.label}</text>;
  let g: ReactElement;
  switch (n.kind) {
    case 'source': g = <><circle cx={x} cy={y} r="5" fill={ink} />{lab(9)}</>; break;
    case 'transformer': g = <><circle cx={x} cy={y - 6} r="10" fill="#fff" stroke={ink} strokeWidth="1.8" /><circle cx={x} cy={y + 6} r="10" fill="#fff" stroke={ink} strokeWidth="1.8" />{lab(16)}<text x={x + 16} y={y + 15} fontSize="8.5" fill="#5b6472">1,000 kVA 22.9 kV/380 V</text></>; break;
    case 'bus': { const [a, b] = BUS_W[n.id]; g = <><line x1={a} y1={y} x2={b} y2={y} stroke={ink} strokeWidth="5" />{<text x={a} y={y - 6} fontSize="9.5" fontWeight="700" fill="#111827">{n.label}</text>}</>; break; }
    case 'panel': {
      const w = BUS_W[n.id];
      g = w ? <><line x1={w[0]} y1={y} x2={w[1]} y2={y} stroke={ink} strokeWidth="4" /><text x={w[1] + 3} y={y + 3} fontSize="9" fontWeight="700" fill="#111827" textAnchor={w[1] > 330 ? 'end' : 'start'} dy={w[1] > 330 ? -8 : 0}>{n.label}</text></>
        : <><rect x={x - 10} y={y - 7} width="20" height="14" fill="#fff" stroke={ink} strokeWidth="1.6" />{lab(13, 'start', 3)}</>;
      break;
    }
    case 'load': g = <><circle cx={x} cy={y} r="11" fill={on ? '#fff' : '#f1f5f9'} stroke={ink} strokeWidth="1.8" /><text x={x} y={y + 3.5} fontSize="9" fontWeight="700" textAnchor="middle" fill={ink}>{n.id.includes('S') && n.id !== 'L-LT' ? 'M' : n.id === 'L-EF' ? 'M' : 'L'}</text>
      <text x={x} y={y + 22} fontSize="8.5" fontWeight="700" textAnchor="middle" fill="#111827">{n.label}</text>
      <text x={x} y={y + 32} fontSize="8.5" textAnchor="middle" fill={on ? '#15803d' : '#b91c1c'}>{on ? '운전' : '꺼짐'}</text></>; break;
    case 'ups': g = <><rect x={x - 13} y={y - 12} width="26" height="24" rx="3" fill={isOpen ? '#f1f5f9' : '#fff'} stroke={ink} strokeWidth="1.8" /><text x={x} y={y + 3.5} fontSize="8" fontWeight="700" textAnchor="middle" fill={ink}>UPS</text><text x={x} y={y + 22} fontSize="8.5" fill="#111827" textAnchor="middle">{isOpen ? '정지' : '운전'}</text></>; break;
    default: { // breaker · bypass
      g = <><rect x={x - 9} y={y - 9} width="18" height="18" fill={isOpen ? '#fff' : on ? '#fee2e2' : '#f1f5f9'} stroke={ink} strokeWidth="1.8" />
        {isOpen ? <line x1={x - 6} y1={y + 6} x2={x + 6} y2={y - 6} stroke="#111827" strokeWidth="1.8" /> : <line x1={x} y1={y - 6} x2={x} y2={y + 6} stroke={ink} strokeWidth="1.8" />}
        <text x={x + 12} y={y - 3} fontSize="8.5" fontWeight="700" fill="#111827" textAnchor={x > 260 ? 'end' : 'start'} dx={x > 260 ? -24 : 0}>{n.label}</text>
        {isOpen && <text x={x + 12} y={y + 8} fontSize="8" fill="#b91c1c" textAnchor={x > 260 ? 'end' : 'start'} dx={x > 260 ? -24 : 0}>열림</text>}</>;
    }
  }
  if (!onTap) return <g aria-hidden="true">{g}</g>;
  return (
    <g role="button" tabIndex={0} aria-pressed={isOpen} aria-label={`${n.label} ${n.desc} — ${isOpen ? '내려짐, 눌러서 다시 넣기' : '눌러서 내리기'}`}
      className={`dl-tap${focus ? ' is-focus' : ''}`} onClick={onTap}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } }}>
      <rect x={x - 22} y={y - 22} width="44" height="44" fill="transparent" />
      {g}
    </g>
  );
}

function Currents() {
  const i2 = threePhaseCurrent(1000, 380), i1 = threePhaseCurrent(1000, 22900), is = threePhaseCurrent(40, 380);
  return (
    <div className="dl-sub">
      <h3 className="dl-h3">용량을 보면 전류가 보인다 — I = S ÷ (√3 × V)</h3>
      <Steps title="레슨 풀이" steps={[
        `T-1 2차: 1,000,000 VA ÷ (1.732 × 380 V) ≈ ${Math.round(i2).toLocaleString('ko-KR')} A`,
        `T-1 1차: 1,000,000 VA ÷ (1.732 × 22,900 V) ≈ ${i1.toFixed(1)} A — 전압비 ≈ 전류비 ≈ ${(22900 / 380).toFixed(1)}`,
        `스크러버 40 kVA: 40,000 ÷ (1.732 × 380) ≈ ${is.toFixed(1)} A`,
        `CB-3-1 75 AT ÷ ${is.toFixed(1)} A ≈ ${(75 / is).toFixed(2)} 배 → 평소 전류로는 트립하지 않는다(최종 선정은 전선·기동 전류·협조까지 — 설계 문서)`,
      ]} />
    </div>
  );
}
