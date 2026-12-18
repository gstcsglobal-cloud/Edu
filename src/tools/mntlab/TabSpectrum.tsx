// 탭 — 스펙트럼 판독 퀴즈(MN05): 가상 스펙트럼(H·V·A) → 원인 고르기 → 숫자가 든 풀이
import { useMemo, useState } from 'react';
import { makeQuestion, lessonQuestion, explain, CAUSE_TEXT, DIRS, DIR_TEXT, type Question, type Spectrum, type Dir } from './spectrum';
import { f, fx, rng, newSeed } from './fmt';
import { InlineText } from '../../components/RichText';
import { Score, Sec } from './ui';

export default function TabSpectrum() {
  const [q, setQ] = useState<Question>(() => lessonQuestion(newSeed()));
  const [seed, setSeed] = useState(1);
  const [pick, setPick] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const [orders, setOrders] = useState(true);
  const s = q.spec;
  const answered = pick !== null;
  const choose = (c: string) => {
    if (answered) return;
    setPick(c);
    setScore((x) => ({ right: x.right + (c === q.answer ? 1 : 0), done: x.done + 1 }));
  };
  const next = () => { const sd = newSeed(); setSeed(sd); setQ(makeQuestion(sd)); setPick(null); };

  return (
    <Sec id="mn-sp" title="스펙트럼 판독 — 큰 막대가 범인 후보">
      <Score right={score.right} done={score.done} />
      <div className="mn-card-q">
        <b>{s.machine} · {f(s.rpm)} rpm · 날개 {s.blades}장</b>
        <span className="small">베어링: 볼 {s.bearing.n}개, d/D = {f(s.bearing.r, 2)}, 외륜 고정 · 전체 {fx(s.overall, 1)} mm/s rms (예시표 구역 {s.zone})</span>
        <span className="small muted">단서: {s.clue}</span>
      </div>
      <label className="mn-check"><input type="checkbox" checked={orders} onChange={(e) => setOrders(e.target.checked)} /> 1× 의 배수 자리 점선 보이기</label>
      {DIRS.map((d) => <SpecChart key={d} s={s} dir={d} orders={orders} seed={seed} reveal={answered} />)}
      <p className="small muted">세 그림은 같은 세로 눈금(mm/s rms)이에요 — 방향끼리 크기를 바로 비교해요.</p>
      <div className="mn-quiz-opts" role="group" aria-label="원인 고르기">
        {q.options.map((c) => {
          const right = answered && c === q.answer, wrong = answered && c === pick && c !== q.answer;
          return (
            <button key={c} type="button" className={`mn-opt${right ? ' right' : ''}${wrong ? ' wrong' : ''}`} aria-pressed={pick === c} onClick={() => choose(c)} disabled={answered && !right && !wrong}>
              {right && <span className="mn-mark">정답 ✓</span>}{wrong && <span className="mn-mark">내 답 ✗</span>}{CAUSE_TEXT[c as keyof typeof CAUSE_TEXT]}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="mn-feedback" aria-live="polite">
          <p><b>{pick === q.answer ? '맞았어요.' : `정답은 «${CAUSE_TEXT[q.answer]}».`}</b></p>
          <ul>{explain(s).map((l, i) => <li key={i}><InlineText text={l} /></li>)}</ul>
          <p className="small muted">다음 증거: 위상(불평형 H·V 약 90°, 정렬 불량 축 방향 약 180°), 엔벨로프, 전원 차단 시험 — 판정은 사이트·제조사 기준이 우선.</p>
        </div>
      )}
      <button type="button" className="btn btn-wide" onClick={next}>{answered ? '다음 문제' : '이 문제 건너뛰기'}</button>
    </Sec>
  );
}

const W = 340, H = 118, L = 34, Rm = 8, T = 16, B = 22;

function SpecChart({ s, dir, orders, seed, reveal }: { s: Spectrum; dir: Dir; orders: boolean; seed: number; reveal: boolean }) {
  const yMax = useMemo(() => Math.max(...s.peaks.flatMap((p) => DIRS.map((d) => p.amp[d]))) * 1.15, [s]);
  // 바닥 잡음 — 씨앗으로 정해 다시 그려도 같은 그림
  const floor = useMemo(() => {
    const r = rng(seed * 7 + dir.charCodeAt(0));
    return Array.from({ length: 90 }, (_, i) => ({ f: ((i + r()) / 90) * s.fmax, a: 0.02 + r() * 0.05 }));
  }, [s, seed, dir]);
  const X = (fq: number) => L + (fq / s.fmax) * (W - L - Rm);
  const Y = (a: number) => T + (1 - a / yMax) * (H - T - B);
  const ticks: number[] = [];
  const step = s.fmax > 500 ? 100 : s.fmax > 200 ? 50 : 25;
  for (let v = 0; v <= s.fmax; v += step) ticks.push(v);
  const ks: number[] = [];
  for (let k = 1; k * s.fr <= s.fmax; k++) ks.push(k);
  const top = [...s.peaks].sort((a, b) => b.amp[dir] - a.amp[dir]).slice(0, 2);
  return (
    <figure className="mn-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${DIR_TEXT[dir]} 방향 스펙트럼. 큰 봉우리: ${top.map((p) => `${fx(p.f, 1)} Hz ${fx(p.amp[dir], 2)} mm/s`).join(', ')}`}>
        <text x={L} y={11} fontSize="11" fontWeight="700" fill="var(--text)">{DIR_TEXT[dir]}</text>
        <text x={W - Rm} y={11} fontSize="10" textAnchor="end" fill="var(--muted)">mm/s</text>
        {[0, 0.5, 1].map((k) => (
          <g key={k}>
            <line x1={L} x2={W - Rm} y1={Y(yMax * k / 1.15)} y2={Y(yMax * k / 1.15)} stroke="var(--line)" />
            <text x={L - 4} y={Y(yMax * k / 1.15) + 3} fontSize="9" textAnchor="end" fill="var(--muted)">{fx(yMax * k / 1.15, 1)}</text>
          </g>
        ))}
        {orders && ks.map((k) => (
          <g key={k}>
            <line x1={X(k * s.fr)} x2={X(k * s.fr)} y1={T} y2={H - B} stroke="var(--deep)" strokeOpacity="0.35" strokeDasharray="2 3" />
            {k <= 3 && <text x={X(k * s.fr)} y={T + 8} fontSize="9" textAnchor="middle" fill="var(--deep)">{k}×</text>}
          </g>
        ))}
        {floor.map((p, i) => <line key={i} x1={X(p.f)} x2={X(p.f)} y1={Y(0)} y2={Y(p.a)} stroke="var(--line-strong)" strokeWidth="1.2" />)}
        {s.peaks.map((p, i) => <rect key={i} x={X(p.f) - 1.6} y={Y(p.amp[dir])} width="3.2" height={Math.max(0.5, Y(0) - Y(p.amp[dir]))} fill="var(--accent)" />)}
        {reveal && top.filter((p) => p.amp[dir] > yMax * 0.2).map((p, i) => (
          <text key={`l${i}`} x={Math.min(X(p.f) + 4, W - 60)} y={Math.max(Y(p.amp[dir]) + 10, T + 18)} fontSize="9" fill="var(--text)">{p.label}</text>
        ))}
        <line x1={L} x2={W - Rm} y1={Y(0)} y2={Y(0)} stroke="var(--text)" />
        {ticks.filter((v) => X(v) < W - Rm - 22).map((v) => <text key={v} x={X(v)} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--muted)">{v}</text>)}
        <text x={W - Rm} y={H - 8} fontSize="9" textAnchor="end" fill="var(--muted)">Hz</text>
      </svg>
    </figure>
  );
}
