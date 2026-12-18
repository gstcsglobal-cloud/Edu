// 탭 — 투표 논리 게임(IN19): 1oo1·1oo2·2oo2·2oo3 에 센서 고장을 넣어 트립·허위 트립·못 지킴을 본다
import { useState } from 'react';
import {
  ARCHS, archMN, CH_HINT, CH_NAME, CHALLENGES, evaluate, failProb, OUTCOME_NAME, POLICY_DEFAULT, responseTime, spuriousProb,
  type Arch, type ChState, type Outcome, type VotePolicy, type VoteResult,
} from './vote';
import { f, g } from './fmt';
import { COL, Errors, Hero, NumField, Presets, Seg, Steps, useDraft } from './ui';

const STATES: readonly ChState[] = ['ok', 'spurious', 'stuck', 'fault', 'bypass'];
const TONE: Record<Outcome, 'ok' | 'bad' | 'mid'> = { run: 'ok', trip: 'ok', spurious: 'mid', fail: 'bad' };
const SAY: Record<Outcome, string> = {
  run: '공정이 정상이고 논리도 서지 않았어요. 할 일을 잘 한 거예요.',
  trip: '공정이 위험했고 논리가 멈췄어요. 보호가 제 할 일을 했어요.',
  spurious: '공정은 멀쩡한데 멈췄어요 — 헛멈춤(허위 트립). 생산 손실, 그리고 «바이패스하자»는 유혹이 생겨요.',
  fail: '공정이 위험한데 멈추지 않았어요 — 가장 나쁜 결과. 숨은 고장은 겉으로 안 보이니 기능 시험으로 찾아요.',
};

export default function TabVote() {
  const [mode, setMode] = useState<'play' | 'quiz'>('play');
  return (
    <>
      <Seg label="방식" value={mode} options={[{ v: 'play', label: '놀이터(직접 고장 넣기)' }, { v: 'quiz', label: '문제 풀기' }]} onChange={setMode} />
      {mode === 'play' ? <Play /> : <Quiz />}
      <Probabilities />
      <Response />
    </>
  );
}

function Play() {
  const [arch, setArch] = useState<Arch>('2oo3');
  const [demand, setDemand] = useState(true);
  const [ch, setCh] = useState<ChState[]>(['stuck', 'ok', 'ok']);
  const [pol, setPol] = useState<VotePolicy>(POLICY_DEFAULT);
  const { N } = archMN(arch);
  const r = evaluate(arch, demand, ch, pol);
  const setOne = (k: number) => (s: ChState) => setCh((p) => p.map((x, j) => (j === k ? s : x)));
  const reset = () => setCh(['ok', 'ok', 'ok']);
  return (
    <section className="il-sec" aria-labelledby="il-vo-h">
      <h2 id="il-vo-h" className="il-h">센서 여러 개의 «다수결» — 고장을 넣어 보기</h2>
      <Seg label="투표 구조" value={arch} options={ARCHS.map((a) => ({ v: a, label: a }))} onChange={setArch} />
      <Seg label="공정 상태" value={demand ? 'd' : 'n'} options={[{ v: 'n', label: '공정 정상' }, { v: 'd', label: '실제로 위험' }]} onChange={(v) => setDemand(v === 'd')} />
      <VoteFig arch={arch} ch={ch} r={r} demand={demand} />
      <Hero label="결과" value={OUTCOME_NAME[r.outcome]} unit="" tone={TONE[r.outcome]} sub={`실효 구조 ${r.effective}`} testId="il-vo-out" />
      <p className="il-say small">{SAY[r.outcome]}</p>
      {r.alarms.length > 0 && <ul className="calc-notes small il-alarms">{r.alarms.map((a) => <li key={a}>{a}</li>)}</ul>}
      <fieldset className="conv-box">
        <legend>센서마다 상태 넣기</legend>
        {Array.from({ length: N }, (_, k) => (
          <div key={k} className="il-ch">
            <p className="il-ch-h">센서 {'ABC'[k]} — <span className="muted">{CH_HINT[ch[k]]}</span></p>
            <Seg label={`센서 ${'ABC'[k]} 상태`} value={ch[k]} options={STATES.map((s) => ({ v: s, label: CH_NAME[s] }))} onChange={setOne(k)} cols={3} />
          </div>
        ))}
        <button type="button" className="btn btn-wide" onClick={reset}>모두 정상으로</button>
      </fieldset>
      <fieldset className="conv-box">
        <legend>논리가 고장·바이패스를 세는 법(설계에서 정함)</legend>
        <p className="il-ch-h">고장 신호(3.6 mA 이하 등)</p>
        <Seg label="고장 신호 셈법" value={pol.fault} options={[{ v: 'danger', label: '위험 표로 셈' }, { v: 'exclude', label: '빼고 투표 + 알람' }]} onChange={(v) => setPol((p) => ({ ...p, fault: v }))} />
        <p className="il-ch-h">바이패스한 채널</p>
        <Seg label="바이패스 셈법" value={pol.bypass} options={[{ v: 'normal', label: '정상 표로 고정' }, { v: 'danger', label: '위험 표로 고정' }]} onChange={(v) => setPol((p) => ({ ...p, bypass: v }))} />
      </fieldset>
      <Steps steps={r.steps} formula="MooN: N 개 중 M 개가 «위험»이면 트립" />
      <ul className="calc-notes small">
        <li>해 보기: 2oo3 에서 A 를 «고장 신호»로 — «위험 표로 셈»이면 1oo2, «빼고»면 2oo2 로 내려가요.</li>
        <li>2oo3 에서 «숨은 고장» 둘이면? 1oo2 에서 «헛신호» 하나면?</li>
      </ul>
    </section>
  );
}

function Quiz() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<Outcome | null>(null);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const c = CHALLENGES[i];
  const r = evaluate(c.arch, c.demand, c.ch, c.pol);
  const answer = (o: Outcome) => {
    if (pick) return;
    setPick(o);
    setScore((s) => ({ right: s.right + (o === r.outcome ? 1 : 0), done: s.done + 1 }));
  };
  const next = () => { setPick(null); setI((k) => (k + 1) % CHALLENGES.length); };
  const restart = () => { setPick(null); setI(0); setScore({ right: 0, done: 0 }); };
  return (
    <section className="il-sec" aria-labelledby="il-q-h">
      <h2 id="il-q-h" className="il-h">문제 {i + 1} / {CHALLENGES.length} — 결과를 맞혀 보세요</h2>
      <p className="il-story">{c.story}</p>
      <VoteFig arch={c.arch} ch={c.ch} r={r} demand={c.demand} hide={!pick} />
      <div className="il-answers" role="group" aria-label="결과 고르기">
        {(['run', 'trip', 'spurious', 'fail'] as Outcome[]).map((o) => {
          const cls = pick ? (o === r.outcome ? ' is-right' : o === pick ? ' is-wrong' : '') : '';
          return (
            <button key={o} type="button" className={`chip-btn il-ans${cls}`} aria-pressed={pick === o} onClick={() => answer(o)} disabled={!!pick && o !== pick && o !== r.outcome}>
              {OUTCOME_NAME[o]}{pick && o === r.outcome ? ' ✓' : pick === o ? ' ✗' : ''}
            </button>
          );
        })}
      </div>
      {pick && (
        <div className={`il-feedback ${pick === r.outcome ? 'is-ok' : 'is-bad'}`} role="status">
          <p><b>{pick === r.outcome ? '맞았어요!' : `아쉬워요 — 정답은 «${OUTCOME_NAME[r.outcome]}».`}</b> {c.why}</p>
          <ol className="step-lines il-steps">{r.steps.map((l, k) => <li key={k}>{l}</li>)}</ol>
        </div>
      )}
      <div className="il-quiz-foot">
        <span className="small muted">맞힌 문제 {score.right} / {score.done}</span>
        <button type="button" className="btn" onClick={next} disabled={!pick}>다음 문제</button>
        <button type="button" className="btn" onClick={restart}>처음부터</button>
      </div>
    </section>
  );
}

function VoteFig({ arch, ch, r, demand, hide = false }: { arch: Arch; ch: ChState[]; r: VoteResult; demand: boolean; hide?: boolean }) {
  const { N } = archMN(arch);
  const ys = N === 1 ? [70] : N === 2 ? [45, 100] : [28, 72, 116];
  const voteTxt = (k: number) => (r.votes[k] === 'danger' ? '위험' : r.votes[k] === 'normal' ? '정상' : '제외');
  const voteCol = (k: number) => (r.votes[k] === 'danger' ? COL.bad : r.votes[k] === 'normal' ? COL.c : COL.muted);
  const closed = r.trip;
  return (
    <figure className="il-fig">
      <svg viewBox="0 0 340 150" className="il-chart" role="img"
        aria-label={`${arch} 투표. 공정 ${demand ? '실제로 위험' : '정상'}. ${ch.slice(0, N).map((s, k) => `${'ABC'[k]} ${CH_NAME[s]}${hide ? '' : `(${voteTxt(k)})`}`).join(', ')}. ${hide ? '결과는 답을 고르면 보여요' : `결과 ${OUTCOME_NAME[r.outcome]}`}`}>
        <rect x="4" y="4" width="56" height="140" rx="8" fill={demand ? '#fef2f2' : '#ecfdf3'} stroke={demand ? COL.bad : COL.c} />
        <text x="32" y="64" fontSize="11" textAnchor="middle" fill={demand ? COL.bad : COL.c} fontWeight="800">공정</text>
        <text x="32" y="80" fontSize="11" textAnchor="middle" fill={demand ? COL.bad : COL.c} fontWeight="800">{demand ? '위험' : '정상'}</text>
        {ys.map((y, k) => (
          <g key={k}>
            <rect x="72" y={y - 18} width="98" height="36" rx="7" fill="#fff" stroke={ch[k] === 'ok' ? COL.axis : COL.b} strokeWidth={ch[k] === 'ok' ? 1 : 2} />
            <text x="80" y={y - 3} fontSize="11" fill={COL.ink} fontWeight="800">{'ABC'[k]}</text>
            <text x="92" y={y - 3} fontSize="10.5" fill={ch[k] === 'ok' ? COL.muted : COL.b} fontWeight="700">{CH_NAME[ch[k]]}</text>
            {!hide && <text x="80" y={y + 12} fontSize="10.5" fill={voteCol(k)} fontWeight="800">표: {voteTxt(k)}</text>}
            <line x1="170" y1={y} x2="206" y2="74" stroke={!hide && r.votes[k] === 'danger' ? COL.bad : COL.axis} strokeWidth={!hide && r.votes[k] === 'danger' ? 2.2 : 1.2} strokeDasharray={!hide && r.votes[k] === 'out' ? '3 3' : undefined} />
          </g>
        ))}
        <rect x="206" y="52" width="56" height="44" rx="8" fill="#eef3fe" stroke={COL.a} />
        <text x="234" y="72" fontSize="12" textAnchor="middle" fill={COL.a} fontWeight="800">{arch}</text>
        <text x="234" y="87" fontSize="10" textAnchor="middle" fill={COL.muted}>{hide ? '?' : `${r.dangerCount}/${r.need} 표`}</text>
        <line x1="262" y1="74" x2="282" y2="74" stroke={COL.axis} strokeWidth="1.5" />
        {/* 차단 밸브(나비 모양) */}
        <g transform="translate(300 74)">
          <path d="M-16,-12 L0,0 L-16,12 Z M16,-12 L0,0 L16,12 Z" fill={hide ? '#e5e7eb' : closed ? '#fee2e2' : '#dcfce7'} stroke={hide ? COL.axis : closed ? COL.bad : COL.c} strokeWidth="1.5" />
        </g>
        <text x="300" y="104" fontSize="10.5" textAnchor="middle" fill={hide ? COL.muted : closed ? COL.bad : COL.c} fontWeight="800">{hide ? '?' : closed ? '닫힘(트립)' : '열림(운전)'}</text>
        <text x="300" y="118" fontSize="9.5" textAnchor="middle" fill={COL.muted}>차단 밸브</text>
      </svg>
    </figure>
  );
}

function Probabilities() {
  const p = useDraft({ q: 0.01, s: 0.1 });
  const ok = p.n.q >= 0 && p.n.q <= 1 && p.n.s >= 0 && p.n.s <= 1;
  return (
    <section className="il-sec" aria-labelledby="il-pr-h">
      <h2 id="il-pr-h" className="il-h">구조별 «못 지킬 확률»과 «헛멈춤 확률»</h2>
      <Presets items={[{ label: 'q 0.01 · s 0.1', sub: 'IN19 풀이 ① 연습용 가상값', on: () => p.load({ q: 0.01, s: 0.1 }) }]} />
      <div className="conv-row2">
        <NumField id="il-pr-q" label="숨은 고장 확률 q" unit="" value={p.d.q} onChange={p.set('q')} />
        <NumField id="il-pr-s" label="1년 헛신호 확률 s" unit="" value={p.d.s} onChange={p.set('s')} />
      </div>
      {!ok ? <Errors errors={['확률은 0~1 사이로 넣어 주세요.']} /> : (
        <table className="il-table">
          <caption className="muted small">센서끼리 독립, 공통 원인 고장은 무시한 비교(실제는 공통 원인이 크게 작용해요)</caption>
          <thead><tr><th scope="col">구조</th><th scope="col">못 지킴</th><th scope="col">헛멈춤</th></tr></thead>
          <tbody>
            {ARCHS.map((a) => (
              <tr key={a}><th scope="row">{a}</th><td data-testid={`il-pr-f-${a}`}>{g(failProb(a, p.n.q), 3)}</td><td>{g(spuriousProb(a, p.n.s), 3)}</td></tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="il-say small">외우는 요령: M 이 작을수록 «잘 멈추고»(안전 쪽), M 이 N 에 가까울수록 «덜 멈춘다»(가동 쪽). 2oo3 는 둘 다 1oo1 보다 좋아요.</p>
    </section>
  );
}

function Response() {
  const t = useDraft({ a: 1, b: 5, c: 0.5, d: 2, pst: 30 });
  const r = responseTime([t.n.a, t.n.b, t.n.c, t.n.d], t.n.pst);
  const ok = [t.n.a, t.n.b, t.n.c, t.n.d, t.n.pst].every((v) => Number.isFinite(v) && v >= 0);
  return (
    <section className="il-sec" aria-labelledby="il-rt-h">
      <h2 id="il-rt-h" className="il-h">트립은 공정 안전 시간 안에 끝나야</h2>
      <Presets items={[
        { label: '지연 5 s', sub: 'IN19 풀이 ② → 8.5 s 만족', on: () => t.load({ a: 1, b: 5, c: 0.5, d: 2, pst: 30 }) },
        { label: '지연 20 s 로 늘림', sub: 'IN19 풀이 ② → 23.5 s 불만족', on: () => t.load({ a: 1, b: 20, c: 0.5, d: 2, pst: 30 }) },
      ]} />
      <div className="conv-row2">
        <NumField id="il-rt-a" label="센서 감지" unit="s" value={t.d.a} onChange={t.set('a')} />
        <NumField id="il-rt-b" label="헛트립 방지 지연" unit="s" value={t.d.b} onChange={t.set('b')} />
      </div>
      <div className="conv-row2">
        <NumField id="il-rt-c" label="논리 장치" unit="s" value={t.d.c} onChange={t.set('c')} />
        <NumField id="il-rt-d" label="밸브 닫힘" unit="s" value={t.d.d} onChange={t.set('d')} />
      </div>
      <NumField id="il-rt-p" label="공정 안전 시간(기준 = 절반, 연습용)" unit="s" value={t.d.pst} onChange={t.set('pst')} />
      {!ok ? <Errors errors={['시간은 0 이상으로 넣어 주세요.']} /> : (
        <>
          <Hero label="반응 시간" value={f(r.total, 2)} unit="s" tone={r.pass ? 'ok' : 'bad'} sub={`기준 ${f(r.limit, 2)} s → ${r.pass ? '만족' : '불만족'}`} />
          <Steps steps={r.steps} />
        </>
      )}
      <p className="muted small">지연은 «귀찮음»이 아니라 «반응 시간»이라 바꾸려면 변경 관리를 거쳐요(IN19).</p>
    </section>
  );
}
