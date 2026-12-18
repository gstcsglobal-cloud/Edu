// FTA AND/OR 게이트 확률 · 사건 나무 · LOPA → SIL. 계산은 fta.ts — 화면은 입력과 풀이 줄만.
import { useState } from 'react';
import { andGate, ductTree, evalTree, eventTree, lopa, orApprox, orGate, treeSteps, type Gate } from './fta';
import { Sec, Seg, SiteFirst, fmtP } from './ui';

const num = (s: string) => Number(s.replace(/,/g, '').replace(/×\s*10\^?/, 'e'));
const okP = (v: number) => Number.isFinite(v) && v >= 0 && v <= 1;

function P({ id, label, value, set, unit = '' }: { id: string; label: string; value: string; set: (s: string) => void; unit?: string }) {
  return (
    <label className="conv-field" htmlFor={id}><span className="calc-label">{label}</span>
      <span className="conv-input-wrap"><input id={id} className="sim-input conv-input" inputMode="decimal" value={value} onChange={(e) => set(e.target.value)} /><span className="conv-unit">{unit}</span></span></label>
  );
}

export default function TabFta() {
  return (<><Duct /><Free /><Eta /><Lopa />
    <SiteFirst>숫자는 연습용 가상값이에요. 곱하기는 «서로 독립»일 때만 맞아요 — 같은 전원·같은 정비 실수로 함께 망가지면(공통 원인 고장) 훨씬 자주 일어나요. 실제 SIL 산정은 IEC 61508·61511 원문과 자격 있는 전문가가 해요.</SiteFirst></>);
}

/** SF10 풀이 ① — 덕트 과열 나무 */
function Duct() {
  const [a, setA] = useState('0.1'), [b, setB] = useState('0.02'), [c, setC] = useState('0.01');
  const ok = [a, b, c].map(num).every(okP);
  const t = ductTree(num(a), num(b), num(c));
  const top = ok ? evalTree(t) : NaN;
  const or = ok ? orGate([num(a), num(b)]) : NaN;
  return (
    <Sec id="ft-duct" title="«덕트 과열» 결함 나무 (SF10 풀이 ①)">
      <svg viewBox="0 0 340 190" className="sl-tree" role="img" aria-label={`정상 사건 덕트 과열 = (펌프 정지 OR 수동 밸브 닫힘) AND 인터록 동작 실패 = ${fmtP(top)}`}>
        <g fontSize="10" fill="#111827" textAnchor="middle">
          <rect x="110" y="6" width="120" height="30" rx="6" fill="#fee2e2" stroke="#b91c1c" /><text x="170" y="20" fontWeight="800">덕트 과열</text><text x="170" y="31">{fmtP(top)}</text>
          <path d="M155 44h30v10a15 13 0 0 1-30 0z" fill="#fff" stroke="#111827" /><text x="170" y="54" fontSize="8.5" fontWeight="800">AND</text>
          <line x1="170" y1="36" x2="170" y2="44" stroke="#111827" />
          <path d="M170 67V78H90V92M170 78H260V92" fill="none" stroke="#111827" />
          <rect x="40" y="92" width="100" height="28" rx="6" fill="#fff7ed" stroke="#c2410c" /><text x="90" y="105" fontWeight="700">퀜치 유량 없음</text><text x="90" y="116">{fmtP(or)}</text>
          <path d="M76 128q14 -6 28 0q-2 14 -14 22q-12 -8 -14 -22z" fill="#fff" stroke="#111827" /><text x="90" y="140" fontSize="8.5" fontWeight="800">OR</text>
          <line x1="90" y1="120" x2="90" y2="128" stroke="#111827" />
          <path d="M90 150V158H40V166M90 158H140V166" fill="none" stroke="#111827" />
          <rect x="4" y="166" width="72" height="22" rx="11" fill="#fff" stroke="#6b7280" /><text x="40" y="181" fontSize="9">펌프 정지 {a}</text>
          <rect x="104" y="166" width="78" height="22" rx="11" fill="#fff" stroke="#6b7280" /><text x="143" y="181" fontSize="9">밸브 닫힘 {b}</text>
          <rect x="204" y="92" width="112" height="28" rx="14" fill="#fff" stroke="#6b7280" /><text x="260" y="105" fontSize="9">인터록 요구 시 고장</text><text x="260" y="116" fontSize="9">{c}</text>
        </g>
      </svg>
      <div className="sl-row3">
        <P id="ft-a" label="펌프 정지" value={a} set={setA} />
        <P id="ft-b" label="밸브 닫힘" value={b} set={setB} />
        <P id="ft-c" label="인터록 실패" value={c} set={setC} />
      </div>
      {ok ? (
        <ol className="step-lines small">
          {treeSteps(t, fmtP).map((l) => <li key={l}>{l}</li>)}
          <li>인터록 한 겹이 1 ÷ {c} = {fmtP(1 / num(c))}배 줄여 줘요. 가장 큰 몫부터(펌프 {a}) 손대면 효과가 커요.</li>
        </ol>
      ) : <p className="warn small" role="alert">확률은 0 ~ 1 사이 숫자로 넣어요(예: 0.01).</p>}
      <button type="button" className="btn" onClick={() => { setA('0.1'); setB('0.02'); setC('0.01'); }}>레슨 값으로</button>
    </Sec>
  );
}

/** 게이트 하나 — 입력 여러 개 */
function Free() {
  const [gate, setGate] = useState<Gate>('OR');
  const [ps, setPs] = useState(['0.1', '0.02']);
  const v = ps.map(num);
  const ok = v.every(okP);
  return (
    <Sec id="ft-free" title="게이트 계산기">
      <Seg label="게이트" value={gate} options={[{ v: 'AND', label: 'AND — 모두 일어나야' }, { v: 'OR', label: 'OR — 하나만 일어나도' }]} onChange={setGate} />
      <div className="sl-row3">
        {ps.map((s, k) => <P key={k} id={`ft-p${k}`} label={`P${k + 1}`} value={s} set={(x) => setPs((a) => a.map((y, j) => (j === k ? x : y)))} />)}
      </div>
      <div className="sl-row2">
        <button type="button" className="btn" disabled={ps.length >= 6} onClick={() => setPs((a) => [...a, '0.01'])}>입력 더하기</button>
        <button type="button" className="btn" disabled={ps.length <= 2} onClick={() => setPs((a) => a.slice(0, -1))}>하나 빼기</button>
      </div>
      {ok ? (
        <ol className="step-lines small">
          {gate === 'AND' ? <li>P = {v.map(fmtP).join(' × ')} = <b>{fmtP(andGate(v))}</b></li> : <>
            <li>정확: 1 − {v.map((p) => `(1 − ${fmtP(p)})`).join('')} = <b>{fmtP(orGate(v))}</b></li>
            <li>어림(합): {v.map(fmtP).join(' + ')} = {fmtP(orApprox(v))} — 조금 크게(보수적으로) 나와요{orApprox(v) > 1 ? ' · 1 을 넘으면 어림이 깨진 거예요' : ''}</li>
          </>}
        </ol>
      ) : <p className="warn small" role="alert">확률은 0 ~ 1 사이 숫자로 넣어요.</p>}
    </Sec>
  );
}

/** 사건 나무 — SF10 심화 카드 */
function Eta() {
  const [f, setF] = useState('0.02'), [d, setD] = useState('0.9'), [ig, setIg] = useState('0.3');
  const ok = num(f) >= 0 && okP(num(d)) && okP(num(ig));
  const e = eventTree(num(f), num(d), num(ig));
  return (
    <Sec id="ft-eta" title="사건 나무 — 누출에서 결과까지">
      <div className="sl-row3">
        <P id="et-f" label="시작 사건" value={f} set={setF} unit="/년" />
        <P id="et-d" label="감지·차단 성공" value={d} set={setD} />
        <P id="et-i" label="(실패 때) 점화" value={ig} set={setIg} />
      </div>
      {ok && (
        <ol className="step-lines small">
          <li>감지·차단: {f} × {d} = <b>{fmtP(e.detected)} /년</b></li>
          <li>감지 실패·미점화: {f} × {fmtP(1 - num(d))} × {fmtP(1 - num(ig))} = <b>{fmtP(e.dispersed)} /년</b></li>
          <li>감지 실패·점화(화재·폭발): {f} × {fmtP(1 - num(d))} × {ig} = <b>{fmtP(e.fire)} /년</b>{e.fire > 0 ? ` (약 ${Math.round(1 / e.fire).toLocaleString('en-US')}년에 1번 꼴)` : ''}</li>
          <li>검산: 합 {fmtP(e.sum)} — 시작 사건 빈도로 돌아와요. 시작은 «빈도», 갈래는 «확률», 곱하면 결과 «빈도».</li>
        </ol>
      )}
    </Sec>
  );
}

/** LOPA — SF10 풀이 ② */
function Lopa() {
  const [f, setF] = useState('0.2'), [ipl, setIpl] = useState('0.1'), [tg, setTg] = useState('0.0001');
  const ok = num(f) > 0 && okP(num(ipl)) && num(tg) > 0;
  const r = lopa(num(f), [num(ipl)], num(tg));
  return (
    <Sec id="ft-lopa" title="LOPA — 추가 안전 계장 기능은 몇 등급?">
      <div className="sl-row3">
        <P id="lp-f" label="시작 사건" value={f} set={setF} unit="/년" />
        <P id="lp-i" label="기존 IPL 고장 확률" value={ipl} set={setIpl} />
        <P id="lp-t" label="허용 빈도" value={tg} set={setTg} unit="/년" />
      </div>
      {ok && (
        <ol className="step-lines small">
          <li>지금 빈도 = {f} × {ipl} = {fmtP(r.now)} /년</li>
          <li>필요한 추가 감소 = {fmtP(r.now)} ÷ {fmtP(num(tg))} = {fmtP(r.rrf)}배</li>
          <li>새 기능의 요구 시 고장 확률 ≤ {fmtP(num(tg))} ÷ {fmtP(r.now)} = <b>{fmtP(r.needPfd)}</b></li>
          <li>{r.rrf <= 1 ? '이미 허용 빈도 아래 — 추가 기능이 숫자로는 필요 없어요' : r.sil === 0 ? 'PFD 0.1 이상이면 SIL 이 필요 없는 범위예요(다른 방호로)' : <>SIL 범위(저빈도 요구): SIL 1 10⁻²~10⁻¹ · SIL 2 10⁻³~10⁻² · SIL 3 10⁻⁴~10⁻³ → <b>SIL {r.sil}</b></>}</li>
          <li>새 기능의 센서가 기존 경보와 같은 센서라면 독립이 아니라서 두 겹으로 셀 수 없어요.</li>
        </ol>
      )}
    </Sec>
  );
}
