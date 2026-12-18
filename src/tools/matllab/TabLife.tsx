// 탭 — 두께 측정값 → 잔여 수명 외삽(MT13·MT15), 공식 계수(MT13), 쿠폰 부식 속도(MT12), 산화 포물선(MT15)
import { useState } from 'react';
import { coupon, lifeCalc, parabolic, pitting, type Pt } from './life';
import { f, g } from './fmt';
import { Axes, C, Legend, scales, type Frame } from './plot';
import { Errors, Hero, NumField, Out, parse, Presets, Sec, SeeAlso, show, Steps, useDraft } from './ui';

interface Row { t: string; x: string }
const toRows = (p: Pt[]): Row[] => p.map((q) => ({ t: show(q.t), x: show(q.x) }));
const FR: Frame = { W: 340, H: 230, ML: 40, MR: 10, MT: 18, MB: 30, x0: 0, x1: 10, y0: 0, y1: 8 };

export default function TabLife() {
  const [rows, setRows] = useState<Row[]>(toRows([{ t: 0, x: 6.0 }, { t: 0.5, x: 5.68 }, { t: 1.0, x: 5.42 }, { t: 1.5, x: 5.1 }]));
  const [minS, setMinS] = useState('3.0');
  const pts = rows.map((r) => ({ t: parse(r.t), x: parse(r.x) }));
  const min = parse(minS);
  const r = lifeCalc(pts, min);
  const setCell = (i: number, k: keyof Row) => (v: string) => setRows((s) => s.map((row, j) => (j === i ? { ...row, [k]: v } : row)));
  const load = (p: Pt[], m: number) => { setRows(toRows(p)); setMinS(show(m)); };

  const pp = useDraft({ avg: 0.02, yrs: 1, pit: 0.5, wall: 3 });
  const rp = pitting(pp.n.avg, pp.n.yrs, pp.n.pit, pp.n.wall);
  const cp = useDraft({ dm: 0.15, rho: 7.87, A: 20, h: 720, al: 3 });
  const rc = coupon(cp.n.dm, cp.n.rho, cp.n.A, cp.n.h, Number.isFinite(cp.n.al) ? cp.n.al : undefined);
  const px = useDraft({ t0: 1000, x0: 25, t: 4000 });
  const rx = parabolic(px.n.t0, px.n.x0, px.n.t);

  const good = pts.filter((p) => Number.isFinite(p.t) && Number.isFinite(p.x));
  let fig = null;
  if (r.ok) {
    const tEnd = r.last.t + r.life;
    const x1 = Math.max(1, Math.ceil(tEnd * 1.1 * 2) / 2);
    const y1 = Math.max(...good.map((p) => p.x)) * 1.1;
    const fr = { ...FR, x1, y1 };
    const { sx, sy, path } = scales(fr);
    const line = r.fit ? [[0, r.fit.a], [x1, r.fit.a + r.fit.b * x1]] as [number, number][] : [[good[0].t, good[0].x], [tEnd, min]] as [number, number][];
    fig = (
      <figure className="mt-fig">
        <svg viewBox={`0 0 ${fr.W} ${fr.H}`} role="img" aria-label={`두께 추세. 마지막 ${f(r.last.x, 2)} mm, 속도 ${f(r.rate, 3)} mm/년, 최소 두께 ${f(min, 2)} mm 까지 약 ${f(r.life, 1)}년`}>
          <Axes fr={fr} xLabel="시간 (년)" yLabel="두께 (mm)">
            <line x1={fr.ML} x2={fr.W - fr.MR} y1={sy(min)} y2={sy(min)} stroke={C.red} strokeWidth="1.5" strokeDasharray="6 3" />
            <path d={path(line)} stroke={C.blue} strokeWidth="1.5" strokeDasharray={r.fit ? undefined : '4 3'} fill="none" />
            <path d={path([[r.last.t, r.last.x], [tEnd, min]])} stroke={C.orange} strokeWidth="2.5" fill="none" />
            <line x1={sx(r.last.t + r.next)} x2={sx(r.last.t + r.next)} y1={fr.MT} y2={fr.H - fr.MB} stroke={C.green} strokeWidth="1.5" strokeDasharray="3 3" />
            {good.map((p, i) => <circle key={i} cx={sx(p.t)} cy={sy(p.x)} r="4" fill={C.ink} />)}
            <circle cx={sx(tEnd)} cy={sy(min)} r="5" fill="none" stroke={C.red} strokeWidth="2" />
          </Axes>
          <Legend x={fr.W - fr.MR - 92} y={fr.MT + 10} items={[{ label: '측정점', color: C.ink, dot: true }, { label: r.fit ? '최소제곱 선' : '두 점 선', color: C.blue }, { label: '남은 수명', color: C.orange }, { label: '최소 두께', color: C.red, dash: '6 3' }, { label: '다음 점검', color: C.green, dash: '3 3' }]} />
        </svg>
        <figcaption>주황 선 = 마지막 측정에서 쓰는 속도로 최소 두께까지 늘린 것(외삽). 초록 점선 = 남은 수명의 절반.</figcaption>
      </figure>
    );
  }

  return (
    <>
      <Sec id="mt-lf" title="두께 측정값 → 잔여 수명">
        <Presets items={[
          { label: '라이너 4회 측정', sub: 'MT15 풀이 ② → 3.5년', on: () => load([{ t: 0, x: 6.0 }, { t: 0.5, x: 5.68 }, { t: 1.0, x: 5.42 }, { t: 1.5, x: 5.1 }], 3.0) },
          { label: '배관 6.0 → 5.4(3년)', sub: 'MT13 풀이 ② → 12년', on: () => load([{ t: 0, x: 6.0 }, { t: 3, x: 5.4 }], 3.0) },
          { label: '8.0 → 6.8(4년)', sub: 'MT13 q6 → 8년', on: () => load([{ t: 0, x: 8.0 }, { t: 4, x: 6.8 }], 4.4) },
        ]} />
        <fieldset className="conv-box">
          <legend>같은 측정점의 두께(초음파)</legend>
          <div className="mt-pts">
            {rows.map((row, i) => (
              <div key={i} className="mt-pt">
                <NumField id={`mt-lf-t${i}`} label={`${i + 1}. 시점`} unit="년" value={row.t} onChange={setCell(i, 't')} />
                <NumField id={`mt-lf-x${i}`} label="두께" unit="mm" value={row.x} onChange={setCell(i, 'x')} />
                <button type="button" className="btn mt-del" aria-label={`${i + 1}번 측정 지우기`} disabled={rows.length <= 2} onClick={() => setRows((s) => s.filter((_, j) => j !== i))}>지우기</button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-wide mt-add" disabled={rows.length >= 8} onClick={() => setRows((s) => [...s, { t: '', x: '' }])}>측정점 더하기</button>
          <NumField id="mt-lf-min" label="최소 필요 두께(강도 계산값)" unit="mm" value={minS} onChange={setMinS} />
        </fieldset>
        {fig}
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="남은 수명" value={f(r.life, 2)} unit="년" sub={`다음 점검 ${f(r.next, 2)}년 이내 · 속도 ${f(r.rate, 3)} mm/년(${r.rL !== undefined && r.rL > 0 ? '최소제곱' : '두 점'})`} testId="mt-lf-life" />
            <Out items={[
              { k: '두 점 속도', v: f(r.r2, 3), u: 'mm/년' },
              ...(r.rL !== undefined ? [{ k: '최소제곱 속도', v: f(r.rL, 3), u: 'mm/년' }] : []),
              { k: '남은 수명(두 점)', v: f(r.life2, 2), u: '년' },
              ...(r.lifeL !== undefined ? [{ k: '남은 수명(최소제곱)', v: f(r.lifeL, 2), u: '년' }] : []),
            ]} />
            <Steps steps={r.steps} formula="남은 수명 = (지금 두께 − 최소 두께) ÷ 속도 · 다음 점검 = 남은 수명 ÷ 2" />
          </>
        )}
        <SeeAlso items={[{ href: '#/tool/mathlab/line', label: '직선 맞추기(수학 실험실)', sub: '점 위에 직선을 손으로 맞춰 보고 최소제곱과 견주기 — MA08' }]} />
      </Sec>

      <Sec id="mt-pf" title="평균이 숨기는 깊이 — 공식 계수">
        <Presets items={[
          { label: '0.02 mm/년 · 구멍 0.50 mm', sub: 'MT13 풀이 ① → 25 · 150년 vs 6년', on: () => pp.load({ avg: 0.02, yrs: 1, pit: 0.5, wall: 3 }) },
          { label: '0.04 · 구멍 0.80', sub: '기본 카드 → 20', on: () => pp.load({ avg: 0.04, yrs: 1, pit: 0.8, wall: 3 }) },
        ]} />
        <div className="mt-row3">
          <NumField id="mt-pf-a" label="평균 부식 속도(무게로)" unit="mm/년" value={pp.d.avg} onChange={pp.set('avg')} />
          <NumField id="mt-pf-y" label="노출 기간" unit="년" value={pp.d.yrs} onChange={pp.set('yrs')} />
          <NumField id="mt-pf-p" label="가장 깊은 구멍" unit="mm" value={pp.d.pit} onChange={pp.set('pit')} />
          <NumField id="mt-pf-w" label="벽 두께" unit="mm" value={pp.d.wall} onChange={pp.set('wall')} />
        </div>
        {!rp.ok ? <Errors errors={rp.errors} /> : (
          <>
            <Out items={[{ k: '공식 계수', v: f(rp.pf, 1), id: 'mt-pf-pf' }, { k: '평균으로 본 관통', v: f(rp.tAvg, 1), u: '년' }, { k: '구멍으로 본 관통', v: f(rp.tPit, 1), u: '년' }]} />
            <Steps steps={rp.steps} formula="공식 계수 = 가장 깊은 구멍 깊이 ÷ 평균 침투 깊이" />
          </>
        )}
      </Sec>

      <Sec id="mt-cp" title="쿠폰 무게 → 부식 속도(MT12)">
        <Presets items={[
          { label: '0.150 g · 20 cm² · 720 h', sub: '풀이 ① → 0.116 mm/년 · 약 26년', on: () => cp.load({ dm: 0.15, rho: 7.87, A: 20, h: 720, al: 3 }) },
          { label: '0.40 g · 25 cm² · 1,000 h', sub: 'q5 → 0.178 mm/년', on: () => cp.load({ dm: 0.4, rho: 7.87, A: 25, h: 1000, al: NaN }) },
        ]} />
        <div className="mt-row3">
          <NumField id="mt-cp-m" label="무게 감소 Δm" unit="g" value={cp.d.dm} onChange={cp.set('dm')} />
          <NumField id="mt-cp-r" label="밀도 ρ" unit="g/cm³" value={cp.d.rho} onChange={cp.set('rho')} />
          <NumField id="mt-cp-a" label="노출 넓이 A" unit="cm²" value={cp.d.A} onChange={cp.set('A')} />
          <NumField id="mt-cp-h" label="시간 t" unit="h" value={cp.d.h} onChange={cp.set('h')} />
          <NumField id="mt-cp-al" label="부식 여유(비우면 생략)" unit="mm" value={cp.d.al} onChange={cp.set('al')} />
        </div>
        {!rc.ok ? <Errors errors={rc.errors} /> : (
          <>
            <Hero label="평균 부식 속도" value={g(rc.rate, 3)} unit="mm/년" sub={rc.years !== undefined ? `부식 여유로 약 ${f(rc.years, 1)}년(균일 부식일 때)` : undefined} testId="mt-cp-rate" />
            <Steps steps={rc.steps} formula="부식 속도(mm/년) = 8.76 × 10⁴ × Δm ÷ (ρ × A × t)" />
            <p className="muted small">균일 부식 가정 — 쿠폰에 구멍이 있으면 위 «공식 계수»로 다시 봐요.</p>
          </>
        )}
      </Sec>

      <Sec id="mt-px" title="고온 산화막 — 포물선 법칙(MT15)">
        <Presets items={[
          { label: '100 h 10 µm → 400 h', sub: '→ 20 µm(직선이면 40)', on: () => px.load({ t0: 100, x0: 10, t: 400 }) },
          { label: '1,000 h 25 µm → 4,000 h', sub: '풀이 ① → 50 µm', on: () => px.load({ t0: 1000, x0: 25, t: 4000 }) },
          { label: '→ 9,000 h', sub: '풀이 ① → 75 µm', on: () => px.load({ t0: 1000, x0: 25, t: 9000 }) },
        ]} />
        <div className="mt-row3">
          <NumField id="mt-px-t0" label="잰 시간 t₀" unit="h" value={px.d.t0} onChange={px.set('t0')} />
          <NumField id="mt-px-x0" label="그때 두께 x₀" unit="µm" value={px.d.x0} onChange={px.set('x0')} />
          <NumField id="mt-px-t" label="알고 싶은 시간 t" unit="h" value={px.d.t} onChange={px.set('t')} />
        </div>
        {!rx.ok ? <Errors errors={rx.errors} /> : (
          <>
            <Hero label="산화막 두께" value={g(rx.x, 4)} unit="µm" sub={`직선으로 늘리면 ${g(rx.lin, 4)} µm — 과장`} testId="mt-px-x" />
            <Steps steps={rx.steps} formula="x² = k t (보호적인 막이 두꺼워질수록 느려짐)" />
            <p className="muted small">열 사이클이 막을 깨면 이 법칙이 무너져 다시 빨라져요(MT15). 그래서 실제 수명 판단은 위의 «두께 추세»로 해요.</p>
          </>
        )}
      </Sec>
    </>
  );
}
