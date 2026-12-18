// 탭 — 와이블 플로터(MN03): 고장 시간 → 메디안 랭크 → 와이블 확률지 → β·η
import { useState } from 'react';
import { fitWeibull, parseTimes, wy, betaReading, R as wR, bLife, type WeibullOk } from './weibull';
import { f, fx } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, Steps, useDraft } from './ui';

const PRESETS = [
  { label: '베어링 5개 고장', sub: 'MN03 풀이 ① → β 2.15 · η 5,200 h', text: '2000\n3500\n4500\n5500\n7000' },
  { label: '검열 섞기', sub: '3,000 h 에 안 고장 난 채 뺀 2개(+)', text: '2000\n3000+\n3000+\n3500\n4500\n5500\n7000' },
  { label: '초기 고장형(가상)', sub: '조립 직후 몰림 → β < 1', text: '40\n150\n420\n1100\n2600\n6000' },
];

export default function TabWeibull() {
  const [txt, setTxt] = useState(PRESETS[0].text);
  const p = parseTimes(txt);
  const w = fitWeibull(p.obs);
  const q = useDraft({ t: 5000 });

  return (
    <Sec id="mn-wb" title="와이블 플로터 — 고장 시간으로 β·η 찾기">
      <Presets items={PRESETS.map((x) => ({ label: x.label, sub: x.sub, on: () => setTxt(x.text) }))} />
      <label className="conv-field" htmlFor="mn-wb-in">
        <span className="calc-label">고장 시간(h) — 한 줄에 하나. 아직 안 고장 나고 뺀 것은 뒤에 <b>+</b></span>
        <textarea id="mn-wb-in" className="mn-text" value={txt} onChange={(e) => setTxt(e.target.value)} rows={6} spellCheck={false} />
      </label>
      {p.bad.length > 0 && <Errors errors={[`읽지 못한 줄: ${p.bad.join(' / ')}`]} />}
      {!w.ok ? <Errors errors={w.errors} /> : (
        <>
          <Hero label="형상 모수 β" value={fx(w.beta, 2)} unit="" sub={`척도 모수 η ≈ ${f(w.eta, 0)} h (63.2 % 가 고장 나는 시간)`} testId="mn-wb-beta" />
          <p className="small mn-feedback" aria-live="polite">{betaReading(w.beta).text}</p>
          <WeibullPlot w={w} />
          <NumField id="mn-wb-t" label="이 시간에서 보기" unit="h" value={q.d.t} onChange={q.set('t')} />
          <Out items={[
            { k: `R(${f(q.n.t)} h) 살아남음`, v: q.n.t >= 0 ? fx(wR(q.n.t, w.beta, w.eta) * 100, 1) : '—', u: '%' },
            { k: `F(${f(q.n.t)} h) 고장`, v: q.n.t >= 0 ? fx((1 - wR(q.n.t, w.beta, w.eta)) * 100, 1) : '—', u: '%' },
            { k: 'B10 수명', v: f(bLife(0.1, w.beta, w.eta), 0), u: 'h' },
            { k: '점 개수', v: `${w.r} / ${w.n}` },
          ]} />
          <Steps steps={w.steps} formula="F(t) = 1 − exp(−(t/η)^β) → ln(−ln(1 − F)) = β·ln t − β·ln η" />
        </>
      )}
    </Sec>
  );
}

const W = 340, H = 300, L = 46, Rm = 10, T = 12, B = 40;
const F_TICKS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.3, 0.5, 0.632, 0.8, 0.9, 0.95, 0.99, 0.999];

function WeibullPlot({ w }: { w: WeibullOk }) {
  const ts = w.points.map((p) => p.t);
  // 가로 범위는 자료 둘레만(10배 단위로 넓히면 점이 한쪽에 몰린다)
  const x0 = Math.log10(Math.min(...ts, w.eta) / 1.6);
  const x1 = Math.log10(Math.max(...ts, w.eta) * 1.6);
  const ys = w.points.map((p) => p.y);
  const y0 = Math.min(wy(0.05), ...ys) - 0.3, y1 = Math.max(wy(0.95), ...ys) + 0.3;
  const X = (t: number) => L + ((Math.log10(t) - x0) / (x1 - x0)) * (W - L - Rm);
  const Y = (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const lineY = (t: number) => w.beta * (Math.log(t) - Math.log(w.eta));
  const tA = 10 ** x0, tB = 10 ** x1;
  const xt: number[] = [];
  for (let k = Math.floor(x0); k <= Math.ceil(x1); k++) for (const m of [1, 2, 5]) { const v = m * 10 ** k; if (v >= tA && v <= tB) xt.push(v); }
  const yt = F_TICKS.filter((F) => wy(F) >= y0 && wy(F) <= y1);
  const clipY = (y: number) => Math.max(y0, Math.min(y1, y));
  // 직선을 그림 안쪽으로 자른다(t 를 y 범위에서 역산)
  const tAt = (y: number) => w.eta * Math.exp(y / w.beta);
  const ta = Math.max(tA, tAt(y0)), tb = Math.min(tB, tAt(y1));
  return (
    <figure className="mn-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`와이블 확률지: 점 ${w.r}개, 맞춘 직선 β ${fx(w.beta, 2)}, η ${f(w.eta, 0)} 시간`}>
        {xt.map((v) => (
          <g key={`x${v}`}>
            <line x1={X(v)} x2={X(v)} y1={T} y2={H - B} stroke="var(--line)" strokeWidth={String(v)[0] === '1' ? 1.2 : 0.6} />
            {(String(v)[0] !== '2' || x1 - x0 < 1.3) && <text x={X(v)} y={H - B + 14} fontSize="10" textAnchor="middle" fill="var(--muted)">{v >= 1000 ? `${v / 1000}k` : v}</text>}
          </g>
        ))}
        {yt.map((F) => (
          <g key={`y${F}`}>
            <line x1={L} x2={W - Rm} y1={Y(wy(F))} y2={Y(wy(F))} stroke={F === 0.632 ? 'var(--flame-fill)' : 'var(--line)'} strokeDasharray={F === 0.632 ? '4 3' : undefined} strokeWidth={F === 0.632 ? 1.2 : 0.8} />
            <text x={L - 4} y={Y(wy(F)) + 3} fontSize="10" textAnchor="end" fill="var(--muted)">{F === 0.632 ? '63.2' : F * 100 < 1 ? (F * 100).toFixed(1) : F * 100}</text>
          </g>
        ))}
        <line x1={X(w.eta)} x2={X(w.eta)} y1={Y(clipY(0))} y2={H - B} stroke="var(--flame-fill)" strokeDasharray="4 3" />
        <text x={X(w.eta) + 3} y={H - B - 4} fontSize="10" fill="var(--flame)">η</text>
        <line x1={X(ta)} y1={Y(lineY(ta))} x2={X(tb)} y2={Y(lineY(tb))} stroke="var(--accent)" strokeWidth="2" />
        {w.points.map((p, i) => <circle key={i} cx={X(p.t)} cy={Y(p.y)} r="4.5" fill="var(--panel)" stroke="var(--text)" strokeWidth="1.8" />)}
        <text x={(L + W - Rm) / 2} y={H - 6} fontSize="11" textAnchor="middle" fill="var(--text)">시간 t (h, 로그 눈금)</text>
        <text x={12} y={(T + H - B) / 2} fontSize="11" textAnchor="middle" fill="var(--text)" transform={`rotate(-90 12 ${(T + H - B) / 2})`}>누적 고장 F (%)</text>
      </svg>
      <figcaption>와이블 확률지 — 가로 ln t, 세로 ln(−ln(1 − F)). 점(○)이 직선에 붙으면 와이블이 맞고, 기울기가 β. 점선: F = 63.2 % 와 η.</figcaption>
    </figure>
  );
}
