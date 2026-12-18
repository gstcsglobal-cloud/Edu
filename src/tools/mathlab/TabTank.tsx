// 탭 — 관·탱크 계산기(MA12): 관 유속(Q = A·v), 세운 원통 탱크(부피 ∝ 수위), 누운 원통(활꼴 — 비례 아님).
import { f, g, horizFrac, horizTank, pipe, vertTank } from './calc';
import { Errors, Hero, NumField, Out, Presets, Range, Steps, useDraft } from './ui';

export default function TabTank() {
  return (
    <>
      <Pipe />
      <Vert />
      <Horiz />
    </>
  );
}

function Pipe() {
  const o = useDraft({ Q: 100, d: 40 });
  const r = pipe(o.n.Q, o.n.d);
  return (
    <section className="mth-sec" aria-labelledby="mth-tp-h">
      <h2 id="mth-tp-h" className="mth-h">관 속 평균 유속 — v = Q ÷ A</h2>
      <Presets items={[
        { label: '100 L/min · 40 mm', sub: 'MA12 풀이 ① → 1.33 m/s', on: () => o.load({ Q: 100, d: 40 }) },
        { label: '같은 유량 · 20 mm', sub: '지름 ½ → 유속 4배 5.31', on: () => o.load({ Q: 100, d: 20 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>유량과 안지름</legend>
        <div className="conv-row2">
          <NumField id="mth-tp-q" label="유량 Q" unit="L/min" value={o.d.Q} onChange={o.set('Q')} />
          <NumField id="mth-tp-d" label="안지름 d" unit="mm" value={o.d.d} onChange={o.set('d')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="평균 유속" value={g(r.v, 3)} unit="m/s" sub={`단면적 ${g(r.A * 1e6, 4)} mm² = ${g(r.A, 4)} m²`} testId="mth-tp-v" />
          <Steps steps={r.steps} formula="A = π d² ÷ 4, v = Q ÷ A — 지름 2배 → 단면 4배 → 유속 ¼" />
        </>
      )}
    </section>
  );
}

function TankSvg({ frac, horizontal }: { frac: number; horizontal: boolean }) {
  const p = Math.min(1, Math.max(0, frac));
  if (!horizontal) {
    const x = 120, w = 100, top = 14, hgt = 132, wy = top + hgt * (1 - p);
    return (
      <svg viewBox="0 0 340 160" role="img" aria-label={`세운 원통 탱크, 수위 ${f(p * 100, 0)} %`}>
        <rect x={x} y={wy} width={w} height={top + hgt - wy} className="mth-water" />
        <rect x={x} y={top} width={w} height={hgt} fill="none" stroke="var(--text)" strokeWidth={2} />
        <text x={x + w + 8} y={wy + 4} className="mth-lbl">수위 {f(p * 100, 0)} %</text>
      </svg>
    );
  }
  const cx = 170, cy = 80, r = 64, wy = cy + r - 2 * r * p;
  return (
    <svg viewBox="0 0 340 160" role="img" aria-label={`누운 원통 단면, 수위 ${f(p * 100, 0)} %, 부피 ${f(horizFrac(p) * 100, 1)} %`}>
      <defs><clipPath id="mth-hclip"><circle cx={cx} cy={cy} r={r} /></clipPath></defs>
      <rect x={cx - r} y={wy} width={2 * r} height={cy + r - wy} className="mth-water" clipPath="url(#mth-hclip)" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--text)" strokeWidth={2} />
      <line x1={cx - r - 10} x2={cx + r + 10} y1={wy} y2={wy} className="mth-dash" />
      <text x={cx + r + 12} y={wy + 4} className="mth-lbl">수위 {f(p * 100, 0)} %</text>
      <text x={8} y={20} className="mth-lbl">부피 {f(horizFrac(p) * 100, 1)} %</text>
    </svg>
  );
}

function Vert() {
  const o = useDraft({ D: 0.8, H: 1.5, h: 0.1 });
  const r = vertTank(o.n.D, o.n.H, o.n.h);
  return (
    <section className="mth-sec" aria-labelledby="mth-tv-h">
      <h2 id="mth-tv-h" className="mth-h">세운 원통 탱크 — 부피는 수위에 비례</h2>
      <Presets items={[
        { label: '세정수 탱크 ø0.8 m', sub: 'MA12 → 수위 10 cm ≈ 50 L', on: () => o.load({ D: 0.8, H: 1.5, h: 0.1 }) },
        { label: '약품 탱크 ø1.2 × 1.5 m', sub: '풀이 ② → 80 % 1,357 L', on: () => o.load({ D: 1.2, H: 1.5, h: 1.2 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>탱크 치수</legend>
        <div className="mth-row3">
          <NumField id="mth-tv-d" label="안지름" unit="m" value={o.d.D} onChange={o.set('D')} />
          <NumField id="mth-tv-hh" label="높이" unit="m" value={o.d.H} onChange={o.set('H')} />
          <NumField id="mth-tv-h" label="수위" unit="m" value={o.d.h} onChange={o.set('h')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label={`수위 ${g(o.n.h, 3)} m 의 양`} value={f(r.V, 1)} unit="L" sub={`가득 ${f(r.Vfull, 0)} L · 수위 1 cm = ${g(r.perCm, 3)} L`} testId="mth-tv-v" />
          <figure className="mth-fig"><TankSvg frac={o.n.h / o.n.H} horizontal={false} /></figure>
          <Steps steps={r.steps} formula="V = π D² ÷ 4 × 수위" />
        </>
      )}
    </section>
  );
}

function Horiz() {
  const o = useDraft({ D: 1, L: 2, p: 25 });
  const h = (o.n.p / 100) * o.n.D;
  const r = horizTank(o.n.D, o.n.L, h);
  return (
    <section className="mth-sec" aria-labelledby="mth-th-h">
      <h2 id="mth-th-h" className="mth-h">누운 원통 탱크 — 수위 %와 부피 %가 다르다</h2>
      <fieldset className="conv-box">
        <legend>탱크와 수위</legend>
        <div className="conv-row2">
          <NumField id="mth-th-d" label="안지름" unit="m" value={o.d.D} onChange={o.set('D')} />
          <NumField id="mth-th-l" label="길이(몸통)" unit="m" value={o.d.L} onChange={o.set('L')} />
        </div>
        <Range id="mth-th-p" label="수위(지름의 %)" value={Number.isFinite(o.n.p) ? o.n.p : 0} min={0} max={100} step={1}
          onChange={(v) => o.load({ p: v })} text={`${f(o.n.p, 0)} %`} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label={`수위 ${f(o.n.p, 0)} % 의 양`} value={f(r.V, 0)} unit="L" sub={`부피 ${f(r.frac * 100, 1)} % · 가득 ${f(r.Vfull, 0)} L`} testId="mth-th-v" />
          <figure className="mth-fig"><TankSvg frac={o.n.p / 100} horizontal /></figure>
          <Out items={[10, 25, 50, 75].map((p) => ({ k: `수위 ${p} %`, v: `부피 ${f(horizFrac(p / 100) * 100, 1)}`, u: '%' }))} />
          <Steps steps={r.steps} formula="활꼴 A = r² arccos((r − h) ÷ r) − (r − h)√(2rh − h²), V = A × 길이" />
        </>
      )}
    </section>
  );
}
