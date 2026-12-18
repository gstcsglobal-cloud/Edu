// 탭 — 열화상 판독 퀴즈(MN07): 가상 열화상(가짜 색 SVG) + 세 상 전류 → 판독 고르기
import { useState } from 'react';
import { makeTQuestion, ironbow, PH, unbalancePct, type TQuestion, type Scene } from './thermal';
import { f, fx, newSeed } from './fmt';
import { InlineText } from '../../components/RichText';
import { Score, Sec } from './ui';

export default function TabThermal() {
  const [q, setQ] = useState<TQuestion>(() => makeTQuestion(newSeed(), 'conn'));
  const [pick, setPick] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const s = q.scene;
  const answered = pick !== null;
  const choose = (o: string) => {
    if (answered) return;
    setPick(o);
    setScore((x) => ({ right: x.right + (o === q.answer ? 1 : 0), done: x.done + 1 }));
  };
  const next = () => { setQ(makeTQuestion(newSeed())); setPick(null); };

  return (
    <Sec id="mn-th" title="열화상 판독 — 같은 조건끼리 비교">
      <Score right={score.right} done={score.done} />
      <ThermalImage s={s} />
      <table className="mn-table">
        <caption>같은 순간의 측정 — {s.note} 판넬 안 공기 {f(s.ambient)} °C</caption>
        <thead><tr><th scope="col">상</th><th scope="col">단자 온도</th><th scope="col">전류(정격 {s.rated} A)</th></tr></thead>
        <tbody>
          {PH.map((p, i) => <tr key={p}><td>{p}상 (Sp{i + 1})</td><td className="mn-readout">{fx(s.temps[i], 1)} °C</td><td className="mn-readout">{fx(s.currents[i], 1)} A</td></tr>)}
        </tbody>
      </table>
      <p className="small muted">전류 불평형 {fx(unbalancePct(s.currents), 1)} % (평균에서 가장 먼 차이 ÷ 평균)</p>
      <div className="mn-quiz-opts" role="group" aria-label="판독 고르기">
        {q.options.map((o) => {
          const right = answered && o === q.answer, wrong = answered && o === pick && o !== q.answer;
          return (
            <button key={o} type="button" className={`mn-opt${right ? ' right' : ''}${wrong ? ' wrong' : ''}`} aria-pressed={pick === o} onClick={() => choose(o)} disabled={answered && !right && !wrong}>
              {right && <span className="mn-mark">정답 ✓</span>}{wrong && <span className="mn-mark">내 답 ✗</span>}{o}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="mn-feedback" aria-live="polite">
          <p><b>{pick === q.answer ? '맞았어요.' : '정답을 보세요.'}</b></p>
          <ul>{q.why.map((l, i) => <li key={i}><InlineText text={l} /></li>)}</ul>
          <p className="small muted">구간(NETA 상간 비교 예): 1~3 °C 조사 · 4~15 °C 일정 잡아 수리 · 15 °C 초과 즉시 수리. 판넬 촬영은 사이트 절차에 따라 자격자가 보호구를 갖추고(가능하면 적외선 창으로), 조치는 LOTO 뒤에.</p>
        </div>
      )}
      <button type="button" className="btn btn-wide" onClick={next}>{answered ? '다음 문제' : '이 문제 건너뛰기'}</button>
    </Sec>
  );
}

const W = 340, H = 230, IW = 286;

function ThermalImage({ s }: { s: Scene }) {
  const tMin = s.ambient - 1, tMax = Math.max(...s.temps) + 3;
  const c = (t: number) => ironbow((t - tMin) / (tMax - tMin));
  const body = s.ambient + 4;
  const xs = [70, 143, 216];
  const id = `mn-th-${s.temps.join('-').replace(/\./g, '_')}`;
  const scale = Array.from({ length: 24 }, (_, i) => tMin + ((tMax - tMin) * i) / 23);
  return (
    <figure className="mn-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`가상 열화상: 접촉기 2차 측 단자 세 개. ${PH.map((p, i) => `${p}상 ${fx(s.temps[i], 1)}도`).join(', ')}. 주위 ${s.ambient}도.`}>
        <defs>
          {s.temps.map((t, i) => (
            <radialGradient key={i} id={`${id}-g${i}`} cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor={c(t)} />
              <stop offset="55%" stopColor={c(body + (t - body) * 0.55)} />
              <stop offset="100%" stopColor={c(body)} />
            </radialGradient>
          ))}
        </defs>
        <rect x="0" y="0" width={IW} height={H} fill={c(s.ambient)} />
        {/* 전선(위로) — 단자 열이 조금 타고 올라간다 */}
        {xs.map((x, i) => <rect key={`w${i}`} x={x - 7} y="0" width="14" height="92" fill={c(s.ambient + (s.temps[i] - s.ambient) * 0.35)} />)}
        <rect x="30" y="88" width="226" height="118" rx="10" fill={c(body)} />
        <rect x="52" y="168" width="182" height="20" rx="4" fill={c(body - 1)} />
        {xs.map((x, i) => <rect key={`t${i}`} x={x - 24} y="84" width="48" height="54" rx="8" fill={`url(#${id}-g${i})`} />)}
        {xs.map((x, i) => (
          <g key={`sp${i}`}>
            <line x1={x - 8} x2={x + 8} y1={111} y2={111} stroke="#fff" strokeWidth="1.5" />
            <line x1={x} x2={x} y1={103} y2={119} stroke="#fff" strokeWidth="1.5" />
            <text x={x} y={154} fontSize="11" textAnchor="middle" fill="#fff" stroke="#000" strokeWidth="2.6" paintOrder="stroke" fontWeight="700">Sp{i + 1} {fx(s.temps[i], 1)}</text>
            <text x={x} y={200} fontSize="11" textAnchor="middle" fill="#fff" stroke="#000" strokeWidth="2.6" paintOrder="stroke">{PH[i]}</text>
          </g>
        ))}
        <text x="6" y="14" fontSize="10" fill="#fff" stroke="#000" strokeWidth="2.4" paintOrder="stroke">ε 0.95 · 가상 이미지</text>
        {scale.map((t, i) => <rect key={i} x={IW + 14} y={H - 14 - ((i + 1) * (H - 28)) / scale.length} width="16" height={(H - 28) / scale.length + 0.5} fill={c(t)} />)}
        <text x={IW + 22} y={11} fontSize="10" textAnchor="middle" fill="var(--text)">{f(tMax, 0)}</text>
        <text x={IW + 22} y={H - 2} fontSize="10" textAnchor="middle" fill="var(--text)">{f(tMin, 0)}</text>
        <text x={IW + 46} y={H / 2} fontSize="10" textAnchor="middle" fill="var(--muted)" transform={`rotate(-90 ${IW + 46} ${H / 2})`}>°C</text>
      </svg>
      <figcaption>가짜 색: 어두운 보라 = 차갑다 → 빨강·주황 → 노랑·흰색 = 뜨겁다. 숫자(Sp)가 정본이고 색은 보조예요.</figcaption>
    </figure>
  );
}
