// 신호 경로 퍼즐(DR10) — 장치 단자의 전선 번호를 정거장마다 찾아 PLC 채널까지. 데이터·판정은 signal.ts.
import { useState } from 'react';
import { AI_CHANNELS, CABLES, DEVICES, IO_TABLE, PUZZLES, STRIPS, addr, checkHop, coreCount, tracePath, type Hop, type Pol, type StationId } from './signal';
import { Seg, Steps } from './ui';

const INK = '#111827';
const HI_FILL = '#fecaca', HI_LINE = '#b91c1c';
const DEV_X: Record<string, number> = { 'PT-101': 4, 'PT-301': 84, 'LT-301': 151, 'TT-301': 218, 'FT-301': 285 };
const STRIP_GEOM: Record<'JB-3' | 'X3' | 'X2', { x: number; y: number; w: number }> = {
  'JB-3': { x: 92, y: 118, w: 21.5 },
  'X3': { x: 92, y: 222, w: 21.5 },
  'X2': { x: 14, y: 286, w: 21.5 },
};
const AI_GEOM = { x: 14, y: 352, w: 41.5 };
const polTxt = (p: Pol) => (p === '+' ? '+' : '−');

export default function TabSignal() {
  const [pi, setPi] = useState(1);
  const [step, setStep] = useState(0);
  const [station, setStation] = useState<StationId | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [tries, setTries] = useState(0);
  const pz = PUZZLES[pi];
  const path = tracePath(pz.tag, pz.pol);
  const done = step >= path.hops.length;
  const trail: Hop[] = path.hops.slice(0, step);

  const choose = (i: number) => { setPi(i); setStep(0); setStation(null); setMsg(null); setTries(0); };
  const pick = (n: number) => {
    if (!station || done) return;
    const r = checkHop(pz.tag, pz.pol, step, { station, n });
    setTries((t) => t + 1);
    setMsg({ ok: r.ok, text: r.msg });
    if (r.ok) { setStep((s) => s + 1); setStation(null); }
  };
  const termCount = station === 'AI-1' ? AI_CHANNELS.length : station ? STRIPS.find((s) => s.id === station)!.terms.length : 0;
  const isOnTrail = (s: StationId, n: number) => trail.some((h) => h.station === s && h.n === n);
  const io = IO_TABLE.find((r) => r.ch === path.hops.at(-1)!.n)!;

  return (
    <section className="dl-sec" aria-labelledby="dl-sig-h">
      <h2 id="dl-sig-h" className="dl-h">신호 경로 퍼즐 — 같은 전선 번호를 따라가요</h2>
      <p className="small muted">신호 하나 = 장치 단자 → 케이블 → 단자대 → PLC 채널. 이 도면은 «전기적으로 같은 점이면 같은 번호»(전위 번호) 방식이라, 장치 단자에 적힌 번호를 정거장마다 찾으면 길이 나와요.</p>

      <div className="dl-chips" role="radiogroup" aria-label="따라갈 신호 고르기">
        {PUZZLES.map((p, i) => (
          <button key={`${p.tag}${p.pol}`} type="button" role="radio" aria-checked={pi === i} className={`dl-chip${pi === i ? ' on' : ''}`} onClick={() => choose(i)}>
            {p.tag} {polTxt(p.pol)}
          </button>
        ))}
      </div>

      <figure className="dl-fig">
        <svg viewBox="0 0 360 412" className="dl-wide" role="img" aria-label={`가상 배선도 — 장치 5대, 중계 상자 JB-3, 제어반 단자대 X2·X3, 아날로그 입력 카드 AI-1. 지금까지 찾은 길: ${trail.map((h) => addr(h.station, h.n)).join(' → ') || '없음'}`}>
          {/* 케이블 */}
          {DEVICES.filter((d) => d.tag !== 'PT-101').map((d) => {
            const x = DEV_X[d.tag] + 32;
            const on = d.tag === pz.tag && step >= 1;
            return <g key={d.cable}><line x1={x} y1={58} x2={x} y2={104} stroke={on ? HI_LINE : INK} strokeWidth={on ? 2.2 : 1.2} />
              <text x={x + 3} y={84} fontSize="8" fill="#475569">{d.cable}</text></g>;
          })}
          <line x1={34} y1={58} x2={34} y2={286} stroke={pz.tag === 'PT-101' && step >= 1 ? HI_LINE : INK} strokeWidth={pz.tag === 'PT-101' && step >= 1 ? 2.2 : 1.2} />
          <text x={38} y={120} fontSize="8" fill="#475569">W-101</text>
          <line x1={221} y1={160} x2={221} y2={222} stroke={pz.tag !== 'PT-101' && step >= 2 ? HI_LINE : INK} strokeWidth={pz.tag !== 'PT-101' && step >= 2 ? 3.4 : 2.6} />
          <text x={226} y={186} fontSize="8.5" fill="#475569">W-300 · 12심 차폐</text>

          {/* 장치 */}
          {DEVICES.map((d) => {
            const x = DEV_X[d.tag];
            const me = d.tag === pz.tag;
            return (
              <g key={d.tag}>
                <rect x={x} y={8} width={64} height={50} rx="6" fill={me ? '#fff7ed' : '#fff'} stroke={me ? '#c2410c' : INK} strokeWidth={me ? 2 : 1.2} />
                <text x={x + 32} y={21} fontSize="10" fontWeight="800" textAnchor="middle" fill={INK}>{d.tag}</text>
                {(['+', '-'] as const).map((p, k) => (
                  <g key={p}>
                    <rect x={x + 6} y={26 + k * 15} width={52} height={13} rx="2" fill={me && p === pz.pol ? HI_FILL : '#f8fafc'} stroke={me && p === pz.pol ? HI_LINE : '#94a3b8'} strokeWidth="0.9" />
                    <text x={x + 12} y={36 + k * 15} fontSize="9" fontWeight="700" fill={INK}>{polTxt(p)}</text>
                    <text x={x + 52} y={36 + k * 15} fontSize="9" textAnchor="end" fill={INK}>{d.wires[p]}</text>
                  </g>
                ))}
              </g>
            );
          })}

          {/* 중계 상자 */}
          <rect x={84} y={100} width={272} height={60} rx="6" fill="none" stroke={INK} strokeWidth="1.4" strokeDasharray="5 3" />
          <text x={90} y={113} fontSize="9" fontWeight="800" fill={INK}>JB-3 중계 상자(현장)</text>
          <StripG sid="JB-3" isOn={isOnTrail} />

          {/* 제어반 */}
          <rect x={4} y={196} width={352} height={212} rx="8" fill="none" stroke={INK} strokeWidth="1.6" />
          <text x={10} y={209} fontSize="9.5" fontWeight="800" fill={INK}>제어반</text>
          <text x={92} y={218} fontSize="8.5" fontWeight="700" fill={INK}>단자대 X3</text>
          <StripG sid="X3" isOn={isOnTrail} />
          <text x={44} y={282} fontSize="8.5" fontWeight="700" fill={INK}>단자대 X2</text>
          <StripG sid="X2" isOn={isOnTrail} />
          <text x={210} y={302} fontSize="8" fill="#475569">↓ 반 내부 배선</text>
          <text x={14} y={346} fontSize="8.5" fontWeight="700" fill={INK}>아날로그 입력 카드 AI-1</text>
          {AI_CHANNELS.map((c) => {
            const x = AI_GEOM.x + c.ch * AI_GEOM.w;
            const on = isOnTrail('AI-1', c.ch);
            return (
              <g key={c.ch}>
                <text x={x + AI_GEOM.w / 2} y={AI_GEOM.y + 2} fontSize="8" fontWeight="700" textAnchor="middle" fill={INK}>{c.ch}번</text>
                {(['+', '-'] as const).map((p, k) => {
                  const hi = on && p === pz.pol;
                  return (
                    <g key={p}>
                      <rect x={x + 1 + k * 20} y={AI_GEOM.y + 6} width={19} height={40} rx="2" fill={hi ? HI_FILL : '#fff'} stroke={hi ? HI_LINE : '#64748b'} strokeWidth={hi ? 1.8 : 0.9} />
                      <text x={x + 10.5 + k * 20} y={AI_GEOM.y + 17} fontSize="8" fontWeight="700" textAnchor="middle" fill={INK}>{polTxt(p)}</text>
                      <text x={x + 10.5 + k * 20} y={AI_GEOM.y + 32} fontSize="7.5" textAnchor="middle" fill={INK}>{c.wires ? c.wires[p] : '—'}</text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
        <figcaption className="small muted">단자 위 작은 숫자 = 단자 번호, 아래 숫자 = 꽂힌 전선 번호(바깥·안쪽 같은 번호). «—» = 빈 단자(예비).</figcaption>
      </figure>

      <div className="dl-task">
        <p className="dl-q"><b>과제</b> · <b>{pz.tag}</b> 의 <b>{polTxt(pz.pol)}</b> 선(전선 번호 <b>{path.wire}</b>)을 PLC 채널까지 따라가요.</p>
        <ol className="dl-trail">
          <li>{pz.tag} 장치 단자 {polTxt(pz.pol)} — 전선 번호 {path.wire}</li>
          {trail.map((h, i) => <li key={i}><span className="small muted">{h.via} →</span> <b>{addr(h.station, h.n)}{h.pol ? ` (${polTxt(h.pol)})` : ''}</b></li>)}
        </ol>
      </div>

      {!done ? (
        <div className="dl-sub">
          <p className="dl-q"><b>{step + 1}번째 정거장</b> — 어디로 가나요? 케이블 목록을 보고 정거장을 고른 뒤, 그 안에서 전선 번호 {path.wire} 가 꽂힌 단자를 눌러요.</p>
          <Seg label="정거장 고르기" value={station ?? ('' as StationId)} onChange={(v) => { setStation(v); setMsg(null); }} cols={4}
            options={[{ v: 'JB-3', label: 'JB-3' }, { v: 'X2', label: 'X2' }, { v: 'X3', label: 'X3' }, { v: 'AI-1', label: 'AI-1 카드' }]} />
          {station && (
            <div className="dl-termgrid" role="group" aria-label={`${station} 단자 고르기`}>
              {Array.from({ length: termCount }, (_, k) => {
                const n = station === 'AI-1' ? k : k + 1;
                return <button key={n} type="button" className="dl-choice dl-num" onClick={() => pick(n)}>{station === 'AI-1' ? `${n}번` : `${station}:${n}`}</button>;
              })}
            </div>
          )}
          {msg && <p className={`dl-verdict ${msg.ok ? 'is-ok' : 'is-bad'}`} role="status"><b>{msg.ok ? '✓ ' : '✗ '}</b>{msg.text}</p>}
        </div>
      ) : (
        <div className="dl-sub">
          <p className="dl-verdict is-ok" role="status"><b>✓ 길 끝!</b> {pz.tag} {polTxt(pz.pol)} → {path.hops.map((h) => addr(h.station, h.n)).join(' → ')} ({tries}번 눌러서). I/O 할당표 {io.ch}번 줄도 «{io.tag} · {io.signal} · {io.range}» — 배선도와 표가 서로 맞아요.</p>
          <button type="button" className="btn btn-primary btn-wide" onClick={() => choose((pi + 1) % PUZZLES.length)}>다음 신호 →</button>
        </div>
      )}

      <div className="dl-sub">
        <h3 className="dl-h3">케이블 목록</h3>
        <div className="dl-tablewrap">
          <table className="dl-bom">
            <thead><tr><th scope="col">케이블</th><th scope="col">출발 → 도착</th><th scope="col">종류</th><th scope="col">사용·예비</th></tr></thead>
            <tbody>{CABLES.map((c) => <tr key={c.no}><td><b>{c.no}</b></td><td>{c.from} → {c.to}</td><td>{c.kind}</td><td>{c.used} · {c.cores - c.used}</td></tr>)}</tbody>
          </table>
        </div>
        <h3 className="dl-h3">I/O 할당표 — AI-1</h3>
        <div className="dl-tablewrap">
          <table className="dl-bom">
            <thead><tr><th scope="col">채널</th><th scope="col">태그</th><th scope="col">신호</th><th scope="col">범위</th></tr></thead>
            <tbody>{IO_TABLE.map((r) => <tr key={r.ch}><td className="dl-c">{r.ch}</td><td>{r.tag}</td><td>{r.signal}</td><td>{r.range}</td></tr>)}</tbody>
          </table>
        </div>
      </div>

      <div className="dl-sub">
        <h3 className="dl-h3">심선 세기 — 레슨 풀이</h3>
        <Steps title="W-300 풀이" steps={[...coreCount(12, [{ n: 4, wires: 2 }]).steps, '케이블 목록 한 줄: W-300 · 12심 차폐 · 중계 상자 JB-3 → 단자대 X3 · 사용 8 · 예비 4 — 그림의 JB-3 빈 단자도 4개']} />
        <Steps title="문항(16심) 풀이" steps={coreCount(16, [{ n: 5, wires: 2 }, { n: 1, wires: 3 }]).steps} />
      </div>
    </section>
  );
}

function StripG({ sid, isOn }: { sid: 'JB-3' | 'X3' | 'X2'; isOn: (s: StationId, n: number) => boolean }) {
  const g = STRIP_GEOM[sid];
  const s = STRIPS.find((x) => x.id === sid)!;
  return (
    <g>
      {s.terms.map((w, i) => {
        const x = g.x + i * g.w;
        const on = isOn(sid, i + 1);
        return (
          <g key={i}>
            <rect x={x} y={g.y} width={g.w - 1.5} height={34} rx="2" fill={on ? HI_FILL : '#fff'} stroke={on ? HI_LINE : '#64748b'} strokeWidth={on ? 1.8 : 0.9} />
            <text x={x + (g.w - 1.5) / 2} y={g.y + 11} fontSize="8" fontWeight="700" textAnchor="middle" fill="#475569">{i + 1}</text>
            <text x={x + (g.w - 1.5) / 2} y={g.y + 27} fontSize="8" fontWeight="700" textAnchor="middle" fill={INK}>{w ?? '—'}</text>
          </g>
        );
      })}
    </g>
  );
}
