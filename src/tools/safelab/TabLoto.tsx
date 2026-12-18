// LOTO 지점 찾기 — 가상 스크러버 한 장에서 잠글 곳을 누르고, 정답표와 대조한다. 정답·채점·잔류 에너지 계산은 loto.ts.
// 그림은 연습용 손그림이다(실제 배치가 아니다). 살아 있는 작업·인터록 우회는 보여 주지 않는다.
import { useState, type KeyboardEvent } from 'react';
import { KIND_LABEL, POINTS, SCENARIOS, capEnergy, cylinderForce, dischargeTime, gradeLoto, type LotoResult, type Mark, type PointKind, type ScenarioId } from './loto';
import { Sec, Seg, SiteFirst, ScoreLine } from './ui';

const MARK_TXT: Record<Mark, string> = { hit: '맞음', miss: '빠뜨림', trap: '함정 — 제어는 차단이 아님', extra: '이 작업엔 꼭 필요하진 않음' };
const INK = '#1f2937', WATER = '#1d4ed8', GAS = '#4b5563', PROC = '#9a3412', ELEC = '#7c3aed';

export default function TabLoto() {
  const [sid, setSid] = useState<ScenarioId>('pump');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [res, setRes] = useState<LotoResult | null>(null);
  const [best, setBest] = useState<Partial<Record<ScenarioId, number>>>({});
  const sc = SCENARIOS.find((s) => s.id === sid)!;

  const toggle = (id: string) => {
    setRes(null);
    setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };
  const check = () => {
    const r = gradeLoto(sc, picked);
    setRes(r);
    const pts = Math.max(0, r.hits - r.traps);
    setBest((b) => ({ ...b, [sid]: Math.max(b[sid] ?? 0, pts) }));
  };
  const pick = (s: ScenarioId) => { setSid(s); setPicked(new Set()); setRes(null); };
  const kinds = [...new Set(POINTS.map((p) => p.kind))] as PointKind[];

  return (
    <>
      <Sec id="lt-sc" title="무슨 작업인가요?">
        <Seg label="작업 고르기" value={sid} cols={1} options={SCENARIOS.map((s) => ({ v: s.id, label: `${s.title} (${s.lesson})` }))} onChange={pick} />
        <p className="small">이 작업 전에 <b>잠글 곳(또는 열어서 빼 둘 곳)</b>을 모두 눌러요. 그림이나 아래 목록 어느 쪽을 눌러도 같아요. 다 고르면 «정답 확인».</p>
      </Sec>

      <figure className="sl-fig">
        <LotoSvg picked={picked} res={res} onPick={toggle} />
        <figcaption>연습용 가상 스크러버(실제 배치가 아니에요). 동그라미 = 누를 수 있는 자리, 자물쇠 글자 = 고른 자리.</figcaption>
      </figure>

      <Sec id="lt-list" title="자리 목록">
        {kinds.map((k) => (
          <div key={k} className="sl-group">
            <p className="sl-group-h small">{KIND_LABEL[k]}</p>
            {POINTS.filter((p) => p.kind === k).map((p) => {
              const on = picked.has(p.id), m = res?.marks[p.id];
              return (
                <button key={p.id} type="button" aria-pressed={on} className={`sl-pick${on ? ' on' : ''}${m ? ` m-${m}` : ''}`} onClick={() => toggle(p.id)}>
                  <span className="sl-pick-box" aria-hidden="true">{on ? '잠금' : ''}</span>
                  <span><b>{p.id}</b> {p.name}{m && <span className="sl-mark"> — {MARK_TXT[m]}</span>}</span>
                </button>
              );
            })}
          </div>
        ))}
        <div className="sl-row2">
          <button type="button" className="btn btn-primary" onClick={check}>정답 확인</button>
          <button type="button" className="btn" onClick={() => { setPicked(new Set()); setRes(null); }}>다시 고르기</button>
        </div>
        {best[sid] !== undefined && <ScoreLine label="이 작업 최고 점수" right={best[sid]!} total={sc.need.length} />}
      </Sec>

      {res && (
        <Sec id="lt-res" title={res.pass ? '빠짐없이 골랐어요' : '다시 볼 곳이 있어요'}>
          <p aria-live="polite">맞음 {res.hits} / {res.need}{res.traps ? ` · 함정 ${res.traps}` : ''}{res.extras ? ` · 범위 밖 ${res.extras}` : ''}</p>
          <ul className="sl-list">
            {sc.need.map((id) => {
              const p = POINTS.find((x) => x.id === id)!;
              return <li key={id}><b>{res.marks[id] === 'hit' ? '맞음' : '빠뜨림'} · {id}</b> {p.name} — {p.how}. <span className="small muted">{sc.why[id]}</span></li>;
            })}
            {POINTS.filter((p) => res.marks[p.id] === 'trap').map((p) => (
              <li key={p.id}><b>함정 · {p.id}</b> {p.name} — {p.trap}</li>
            ))}
          </ul>
          <p className="sl-h3">잠근 뒤 «0 임을 확인»</p>
          <ol className="sl-list">{sc.verify.map((v) => <li key={v}>{v}</li>)}</ol>
          <p className="small"><b>끈 것을 믿지 말고, 0 임을 확인한다.</b> 사람이 여럿이면 각자 자기 자물쇠, 교대는 «먼저 걸고 나중에 푼다».</p>
        </Sec>
      )}

      <Residual />
      <SiteFirst>실제 잠금 지점·순서·확인 방법은 그 장비의 LOTO 절차서가 정해요. 살아 있는 상태에서 하는 작업이나 인터록 우회는 이 앱이 다루지 않아요.</SiteFirst>
    </>
  );
}

function LotoSvg({ picked, res, onPick }: { picked: ReadonlySet<string>; res: LotoResult | null; onPick: (id: string) => void }) {
  const key = (id: string) => (e: KeyboardEvent<SVGGElement>) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(id); } };
  return (
    <svg viewBox="0 0 360 430" role="group" aria-label="가상 스크러버 LOTO 연습 그림">
      {/* 가스 줄 */}
      <g fill="none" strokeWidth="2.5">
        <path d="M6 40H196" stroke={GAS} />
        <path d="M128 40V18H176" stroke={GAS} strokeDasharray="4 3" />
        <path d="M6 78H196" stroke={GAS} />
        <path d="M6 116H196" stroke={GAS} />
        <path d="M110 116V260" stroke={GAS} />
        <path d="M354 22H226V26" stroke={PROC} strokeWidth="4" />
        <path d="M6 236H90V260" stroke={WATER} />
        <path d="M150 372H208" stroke={WATER} />
        <path d="M236 372H262V168H256" stroke={WATER} />
        <path d="M70 380V424" stroke={WATER} />
        <path d="M222 386V424" stroke={WATER} strokeDasharray="4 3" />
        <path d="M142 412H192V372" stroke="#0f766e" />
      </g>
      <g fill="none" stroke={ELEC} strokeWidth="1.5" strokeDasharray="3 3">
        <path d="M240 150V196H286" />
        <path d="M222 358V232H286" />
        <path d="M128 400V268H286" />
      </g>
      <g fontSize="9.5" fill={INK}>
        <text x="6" y="34">LNG</text><text x="6" y="72">O2/CDA</text><text x="6" y="110">N2</text>
        <text x="146" y="14">벤트</text>
        <text x="6" y="230" fill={WATER}>보충수</text>
        <text x="300" y="12" textAnchor="middle" fill={PROC}>공정 배기 →</text>
        <text x="74" y="426" fill={WATER}>배수</text>
      </g>
      {/* 장치 */}
      <rect x="196" y="26" width="60" height="124" rx="6" fill="#fff7ed" stroke={PROC} strokeWidth="2" />
      <text x="226" y="80" textAnchor="middle" fontSize="10" fontWeight="700" fill={PROC}>버너·</text>
      <text x="226" y="93" textAnchor="middle" fontSize="10" fontWeight="700" fill={PROC}>반응실</text>
      <text x="226" y="110" textAnchor="middle" fontSize="8.5" fill={INK}>뜨거움</text>
      <rect x="196" y="150" width="60" height="34" fill="#eff6ff" stroke={WATER} strokeWidth="2" />
      <text x="226" y="171" textAnchor="middle" fontSize="10" fontWeight="700" fill={WATER}>퀜치</text>
      <rect x="24" y="260" width="126" height="120" rx="4" fill="#eff6ff" stroke={WATER} strokeWidth="2" />
      <path d="M26 290H148" stroke={WATER} strokeDasharray="5 4" />
      <text x="60" y="336" fontSize="10.5" fontWeight="700" fill={WATER}>탱크 T-301</text>
      <circle cx="222" cy="372" r="14" fill="#fff" stroke={WATER} strokeWidth="2.5" />
      <text x="222" y="376" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={WATER}>P-301</text>
      <rect x="114" y="400" width="28" height="22" rx="4" fill="#f0fdfa" stroke="#0f766e" strokeWidth="2" />
      <text x="128" y="415" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#0f766e">P-302</text>
      <text x="96" y="396" fontSize="8" fill="#0f766e" textAnchor="end">NaOH</text>
      <rect x="282" y="176" width="74" height="112" rx="6" fill="#f5f3ff" stroke={ELEC} strokeWidth="1.5" />
      <text x="319" y="186" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={ELEC}>MCC</text>
      {/* XV-001B — 누를 자리는 아니고 그림만 */}
      <g><rect x="152" y="33" width="16" height="14" fill="#fff" stroke={GAS} strokeWidth="1.5" /><text x="160" y="58" textAnchor="middle" fontSize="7.5" fill={INK}>XV-001B</text></g>

      {POINTS.map((p) => {
        const on = picked.has(p.id), m = res?.marks[p.id];
        const ring = m === 'hit' ? '#15803d' : m === 'miss' ? '#b91c1c' : m === 'trap' ? '#b45309' : on ? '#1d4ed8' : '#6b7280';
        const right = p.x > 280;
        return (
          <g key={p.id} role="button" tabIndex={0} aria-pressed={on} aria-label={`${p.id} ${p.name}${m ? ` — ${MARK_TXT[m]}` : ''}`}
            className="sl-hit" onClick={() => onPick(p.id)} onKeyDown={key(p.id)}>
            <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
            <circle cx={p.x} cy={p.y} r="8.5" fill={on ? ring : '#fff'} stroke={ring} strokeWidth={m === 'miss' ? 3 : 2} strokeDasharray={m === 'miss' ? '3 2' : undefined} />
            {on && <text x={p.x} y={p.y + 3} textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff">L</text>}
            <text x={right ? p.x + 12 : p.x} y={right ? p.y + 3 : p.y + 22} textAnchor={right ? 'start' : 'middle'} fontSize="8" fontWeight="700" fill={INK}>{p.id}</text>
            {m && m !== 'extra' && <text x={right ? p.x + 12 : p.x} y={right ? p.y + 13 : p.y - 12} textAnchor={right ? 'start' : 'middle'} fontSize="8" fontWeight="800" fill={ring}>{m === 'hit' ? '맞음' : m === 'miss' ? '빠뜨림' : '함정'}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/** 잔류 에너지 — SF04 공식 카드·풀이 ①② */
function Residual() {
  const [p, setP] = useState('0.6'), [d, setD] = useState('63');
  const [c, setC] = useState('2200'), [v0, setV0] = useState('560'), [r, setR] = useState('47'), [v, setV] = useState('60');
  const n = (s: string) => Number(s.replace(/,/g, ''));
  const f = cylinderForce(n(p), n(d));
  const e = capEnergy(n(c), n(v0));
  const t = dischargeTime(n(r), n(c), n(v0), n(v));
  const ok1 = n(p) > 0 && n(d) > 0, ok2 = n(c) > 0 && n(v0) > 0 && n(r) > 0 && n(v) > 0 && n(v) < n(v0);
  const field = (id: string, label: string, unit: string, val: string, set: (s: string) => void) => (
    <label className="conv-field" htmlFor={id}>
      <span className="calc-label">{label}</span>
      <span className="conv-input-wrap"><input id={id} className="sim-input conv-input" inputMode="decimal" value={val} onChange={(x) => set(x.target.value)} /><span className="conv-unit">{unit}</span></span>
    </label>
  );
  return (
    <Sec id="lt-res-e" title="잔류 에너지 — 끈 뒤에도 남는 힘">
      <div className="calc-presets sl-presets">
        <button type="button" className="chip-btn" onClick={() => { setP('0.5'); setD('50'); }}><span>CDA 0.5 MPa · 50 mm</span><span className="chip-sub">SF04 공식 카드</span></button>
        <button type="button" className="chip-btn" onClick={() => { setP('0.6'); setD('63'); }}><span>0.6 MPa · 63 mm</span><span className="chip-sub">SF04 풀이 ①</span></button>
      </div>
      <div className="sl-row2">{field('lt-p', '갇힌 압력(게이지)', 'MPa', p, setP)}{field('lt-d', '실린더 안지름', 'mm', d, setD)}</div>
      {ok1 && (
        <ol className="step-lines small">
          <li>A = π × d² ÷ 4 = π × {(n(d) / 1000).toFixed(3)}² ÷ 4 = {f.area.toFixed(6)} m²</li>
          <li>F = P × A = {(n(p) * 1e6).toLocaleString('en-US')} Pa × {f.area.toFixed(6)} m² = <b>{Math.round(f.force).toLocaleString('en-US')} N</b></li>
          <li>{Math.round(f.force).toLocaleString('en-US')} ÷ 9.807 ≈ <b>{Math.round(f.kgf)} kgf</b> — 배기해서 압력계 0 확인 전에는 손대지 않아요</li>
        </ol>
      )}
      <div className="sl-row2">{field('lt-c', '커패시터', 'µF', c, setC)}{field('lt-v0', '끊는 순간 전압', 'V', v0, setV0)}</div>
      <div className="sl-row2">{field('lt-r', '방전 저항', 'kΩ', r, setR)}{field('lt-v', '목표 전압', 'V', v, setV)}</div>
      {ok2 && (
        <ol className="step-lines small">
          <li>E = ½ × C × V² = 0.5 × {(n(c) * 1e-6).toPrecision(3)} F × {n(v0)}² = <b>{Math.round(e)} J</b></li>
          <li>τ = R × C = {(n(r) * 1000).toLocaleString('en-US')} Ω × {(n(c) * 1e-6).toPrecision(3)} F = {t.tau.toFixed(1)} s</li>
          <li>t = τ × ln(V0 ÷ V) = {t.tau.toFixed(1)} × ln({n(v0)} ÷ {n(v)}) = <b>{Math.round(t.t)} s</b> ≈ {(t.t / 60).toFixed(1)}분</li>
          <li>대기 뒤에도 반드시 검전기로 0 확인 — 방전 저항이 끊어져 있으면 전압이 거의 안 떨어져요</li>
        </ol>
      )}
      <p className="small muted">기본값은 SF04 풀이 ①·② 예요(풀이 ② 를 바로 넣어 둠). 실제 대기 시간은 인버터에 표시된 값을 지켜요.</p>
    </Sec>
  );
}
