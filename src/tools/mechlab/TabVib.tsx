// 스프링–질량 진동 (MD25 · MD17) — k·m·ζ·가진 박자 → 증폭률·전달률 곡선 위 운전점. 계산은 vib.ts.
import { useEffect, useState } from 'react';
import { isolatorPick, magnif, transm, vib, type VibIn } from './vib';
import { clamp, n } from './fmt';
import { COL, Errors, Hero, NumField, Out, Plot, Presets, Sec, Seg, Slider, Steps, Verdict, pathOf, useDraft } from './ui';

const reduce = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function TabVib() {
  const [mode, setMode] = useState<VibIn['mode']>('delta');
  const [fUnit, setFUnit] = useState<VibIn['fUnit']>('rpm');
  const [zeta, setZeta] = useState(0.05);
  const x = useDraft({ m: 400, k: 1000, delta: 4, fn: 29.17, f: 1750, U: 0 });
  const r = vib({ mode, fUnit, zeta, ...x.v, U: x.v.U > 0 ? x.v.U : 0 });
  const ld = (m: VibIn['mode'], u: VibIn['fUnit'], z: number, v: Partial<typeof x.v>) => { setMode(m); setFUnit(u); setZeta(z); x.load({ U: 0, ...v }); };
  const p = useDraft({ f: 29.17, cut: 90, mass: 400, mounts: 4 });
  const pk = isolatorPick(p.v.f, p.v.cut, p.v.mass, p.v.mounts);

  return (
    <>
      <Sec id="ml-vb-h" title="스프링–질량 진동 — 공진을 피하고, √2 를 넘겨라">
        <Presets items={[
          { label: '마운트 처짐 4 mm · 1,750 rpm', sub: 'MD25 풀이 ② → 7.88 Hz · r 3.70 · TR 0.084', on: () => ld('delta', 'rpm', 0.05, { delta: 4, f: 1750 }) },
          { label: '불평형 0.003 kg·m · 공진', sub: 'MD25 풀이 ① → 100.8 N · 252 µm', on: () => ld('fn', 'rpm', 0.05, { fn: 1750 / 60, k: 4000, f: 1750, U: 0.003 }) },
          { label: '단단한 받침 r 0.5', sub: 'MD25 풀이 ① → 6.30 × 1.33 = 8.38 µm', on: () => ld('fn', 'rpm', 0.05, { fn: 1750 / 30, k: 16000, f: 1750, U: 0.003 }) },
          { label: 'fₙ 25 Hz · 30 Hz 가진', sub: 'MD25 q3 → r 1.2 (위험 구역)', on: () => ld('fn', 'Hz', 0.05, { fn: 25, f: 30 }) },
          { label: '100 kg · 1,000 N/mm', sub: 'fₙ = √(k/m) ÷ 2π = 15.92 Hz', on: () => ld('mk', 'Hz', 0.05, { m: 100, k: 1000, f: 30 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>받침(스프링)과 기계</legend>
          <Seg label="고유 진동수를 무엇으로" value={mode} onChange={setMode} options={[{ v: 'mk', label: '질량·강성' }, { v: 'delta', label: '눌린 길이 δ' }, { v: 'fn', label: 'fₙ 직접' }]} />
          <div className="conv-row2">
            {mode === 'mk' && <NumField id="ml-vb-m" label="질량 m" unit="kg" value={x.d.m} onChange={x.set('m')} />}
            {mode === 'delta' && <NumField id="ml-vb-d" label="정적 처짐 δ" unit="mm" value={x.d.delta} onChange={x.set('delta')} />}
            {mode === 'fn' && <NumField id="ml-vb-fn" label="고유 진동수 fₙ" unit="Hz" value={x.d.fn} onChange={x.set('fn')} />}
            <NumField id="ml-vb-k" label={mode === 'mk' ? '전체 강성 k' : '전체 강성 k (진폭 보기, 선택)'} unit="N/mm" value={x.d.k} onChange={x.set('k')} />
          </div>
          <Slider label="감쇠비 ζ" unit="" value={zeta} min={0} max={0.5} step={0.01} onChange={setZeta} digits={2} />
        </fieldset>
        <fieldset className="conv-box">
          <legend>미는 박자(가진)</legend>
          <Seg label="단위" value={fUnit} onChange={setFUnit} options={[{ v: 'rpm', label: '회전수 rpm' }, { v: 'Hz', label: '주파수 Hz' }]} />
          <div className="conv-row2">
            <NumField id="ml-vb-f" label={fUnit === 'rpm' ? '회전수' : '가진 주파수'} unit={fUnit} value={x.d.f} onChange={x.set('f')} />
            <NumField id="ml-vb-u" label="불평형 m·e (선택)" unit="kg·m" value={x.d.U} onChange={x.set('U')} />
          </div>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="전달률 TR (바닥으로 넘어가는 몫)" value={n(r.TR, 3)} unit="" testId="ml-vb-tr" tone={r.TR < 1 ? 'ok' : 'bad'}
              sub={`fₙ ${n(r.fn, 2)} Hz · r ${n(r.r, 2)} · 증폭률 M ${n(r.M, 2)}`} />
            <Plot x0={0} x1={4} y0={0.02} y1={50} ylog xTicks={[0, 1, Math.SQRT2, 2, 3, 4]} yTicks={[0.1, 1, 10]} xFmt={(v) => (Math.abs(v - Math.SQRT2) < 1e-9 ? '√2' : String(v))}
              xLabel="주파수비 r = f ÷ fₙ" yLabel="배율 (로그)" title={`증폭률·전달률 곡선과 운전점 r ${n(r.r, 2)}`}
              caption="파랑 = 증폭률 M(흔들림) · 초록 = 전달률 TR(바닥 힘) · 회색 띠 = 공진 ±20 % · 점 = 지금 운전점">
              {(px, py) => {
                const mp: [number, number][] = [], tp: [number, number][] = [];
                for (let q = 0; q <= 4.0001; q += 0.01) { mp.push([q, clamp(magnif(q, zeta), 0.02, 60)]); tp.push([q, clamp(transm(q, zeta), 0.02, 60)]); }
                const rr = Math.min(r.r, 3.98);
                return (
                  <>
                    <rect x={px(0.8)} y={py(50)} width={px(1.2) - px(0.8)} height={py(0.02) - py(50)} fill="#fee2e2" fillOpacity={0.7} />
                    <line x1={px(Math.SQRT2)} x2={px(Math.SQRT2)} y1={py(50)} y2={py(0.02)} stroke={COL.text} strokeDasharray="3 3" />
                    <line x1={px(0)} x2={px(4)} y1={py(1)} y2={py(1)} stroke={COL.axis} />
                    <path d={pathOf(mp, px, py)} fill="none" stroke={COL.a} strokeWidth={2} />
                    <path d={pathOf(tp, px, py)} fill="none" stroke={COL.c} strokeWidth={2} />
                    <circle cx={px(rr)} cy={py(clamp(r.M, 0.02, 50))} r={5} fill={COL.a} stroke="#fff" strokeWidth={1.5} />
                    <circle cx={px(rr)} cy={py(clamp(r.TR, 0.02, 50))} r={5} fill={COL.c} stroke="#fff" strokeWidth={1.5} />
                  </>
                );
              }}
            </Plot>
            <Bouncer r={r.r} M={r.M} ph={r.ph} />
            <Out items={[
              { k: '고유 진동수 fₙ', v: n(r.fn, 2), u: `Hz (${n(r.fn * 60, 0)} rpm)`, id: 'ml-vb-fn' },
              { k: '주파수비 r', v: n(r.r, 2), id: 'ml-vb-r' },
              { k: '증폭률 M', v: n(r.M, 3) },
              { k: r.TR < 1 ? '차단율' : '전달률 TR', v: r.TR < 1 ? n(r.iso, 1) : n(r.TR, 2), u: r.TR < 1 ? '%' : '배' },
              ...(r.F !== undefined ? [{ k: '불평형 힘', v: n(r.F, 1), u: 'N', id: 'ml-vb-F' }] : []),
              ...(r.X !== undefined ? [{ k: '흔들림 진폭', v: n(r.X, 2), u: 'µm', id: 'ml-vb-X' }] : []),
            ]} />
            <Verdict ok={r.r < 0.8 || r.r > Math.SQRT2}>{r.r >= 0.8 && r.r <= 1.25 ? '공진 근처예요 — 받침을 단단하게(fₙ ↑) 하거나 부드럽게(√2 너머로) 옮기세요.' : r.r > 1.25 && r.r <= Math.SQRT2 ? '공진은 지났지만 √2 아래 — 아직 힘을 키워서 넘겨요.' : r.r > Math.SQRT2 ? `방진 구역 — 바닥 힘 ${n(r.iso, 0)} % 차단. 기동·정지 때 공진을 지나가요.` : '공진 아래 — 단단한 받침처럼 힘이 거의 그대로 넘어가요.'}</Verdict>
            <Steps steps={r.steps} formula="fₙ = (1/2π)√(k/m) = 15.76 ÷ √δ · M = 1 ÷ √((1 − r²)² + (2ζr)²) · TR = √(1 + (2ζr)²) × M" />
          </>
        )}
      </Sec>
      <Sec id="ml-vi-h" title="방진 고무 고르기 — 차단율에서 거꾸로">
        <Presets items={[{ label: '1,750 rpm · 90 % · 400 kg · 4개', sub: 'MD25 풀이 ② → δ ≥ 3.21 mm · k ≤ 306 N/mm', on: () => p.load({ f: 1750 / 60, cut: 90, mass: 400, mounts: 4 }) }]} />
        <fieldset className="conv-box">
          <legend>조건</legend>
          <div className="conv-row2">
            <NumField id="ml-vi-f" label="가장 낮은 운전 박자" unit="Hz" value={p.d.f} onChange={p.set('f')} />
            <NumField id="ml-vi-c" label="원하는 차단율" unit="%" value={p.d.cut} onChange={p.set('cut')} />
            <NumField id="ml-vi-m" label="기계 질량" unit="kg" value={p.d.mass} onChange={p.set('mass')} />
            <NumField id="ml-vi-n" label="마운트 수" unit="개" value={p.d.mounts} onChange={p.set('mounts')} />
          </div>
        </fieldset>
        {!pk.ok ? <Errors errors={pk.errors} /> : (
          <>
            <Out items={[{ k: '필요 주파수비 r', v: n(pk.r, 2) }, { k: 'fₙ 상한', v: n(pk.fnMax, 2), u: 'Hz' }, { k: '정적 처짐 하한', v: n(pk.dMin, 2), u: 'mm', id: 'ml-vi-d' }, { k: '마운트 하나 k 상한', v: n(pk.kMax, 0), u: 'N/mm', id: 'ml-vi-k' }]} />
            <Steps steps={pk.steps} formula="TR ≈ 1 ÷ (r² − 1) · fₙ = f ÷ r · δ = (15.76 ÷ fₙ)²" />
          </>
        )}
      </Sec>
    </>
  );
}

/** 움직이는 그림: 미는 힘(회색)과 흔들림(파랑)의 크기·늦음. 움직임 줄이기 설정이면 멈춘 그림. */
function Bouncer({ r, M, ph }: { r: number; M: number; ph: number }) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (reduce()) return;
    let raf = 0, last = 0;
    const tick = (now: number) => { if (last) setT((x) => (x + (now - last) / 1000) % 1000); last = now; raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const w = 2 * Math.PI * 0.8 * t; // 보기 좋은 느린 박자(실제 주파수 아님)
  const amp = clamp(M, 0, 6) * 7;
  const yF = Math.sin(w) * 14, yX = Math.sin(w - (ph * Math.PI) / 180) * amp;
  const coil = (y0: number, y1: number) => {
    let d = `M60 ${y0}`;
    for (let i = 1; i <= 8; i++) d += ` L${i % 2 ? 48 : 72} ${y0 + ((y1 - y0) * i) / 8.5}`;
    return d + ` L60 ${y1}`;
  };
  const top = 54 + yX;
  return (
    <figure className="ml-fig">
      <svg viewBox="0 0 360 130" role="img" aria-label={`흔들림은 미는 힘의 ${n(M, 2)}배, ${n(ph, 0)}° 늦게 (r ${n(r, 2)})`}>
        <rect x={20} y={118} width={80} height={6} fill={COL.axis} />
        <path d={coil(top + 26, 118)} fill="none" stroke={COL.ink} strokeWidth={1.5} />
        <rect x={38} y={top} width={44} height={26} rx={4} fill={COL.a} fillOpacity={0.3} stroke={COL.a} strokeWidth={1.5} />
        <text x={60} y={top + 17} fontSize="10" textAnchor="middle" fill={COL.ink} fontWeight={700}>m</text>
        <line x1={130} x2={340} y1={65} y2={65} stroke={COL.grid} />
        {Array.from({ length: 70 }, (_, i) => {
          const s = i / 69, xx = 130 + s * 210, ang = w - s * 6;
          return <g key={i}>
            <circle cx={xx} cy={65 - Math.sin(ang) * 14} r={1.1} fill={COL.text} />
            <circle cx={xx} cy={65 - Math.sin(ang - (ph * Math.PI) / 180) * amp} r={1.3} fill={COL.a} />
          </g>;
        })}
        <text x={130} y={14} fontSize="9" fill={COL.text}>회색 = 미는 힘 · 파랑 = 흔들림 (×{n(M, 2)}, {n(ph, 0)}° 늦음)</text>
        <line x1={96} x2={112} y1={65 - yF} y2={65 - yF} stroke={COL.text} />
      </svg>
    </figure>
  );
}
