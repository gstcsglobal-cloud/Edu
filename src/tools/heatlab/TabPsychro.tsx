// 탭 — 습공기 선도 인터랙티브(TH10): 점을 끌어 건구·상대 습도·이슬점·절대 습도·엔탈피·습구를 읽는다.
import { useRef, useState, type PointerEvent as RPointerEvent, type KeyboardEvent } from 'react';
import { coolReheat, moistCheck, moistSteps, moistTPhi, psW, pvFromX, xFromPv, P_ATM } from './steam';
import { f } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, Steps, useDraft } from './ui';

const W = 340, H = 280, ML = 10, MR = 42, MT = 22, MB = 34;
const T0 = 0, T1 = 50, X1 = 50; // 가로 0–50 °C, 세로 0–50 g/kg′
const sx = (t: number) => ML + ((t - T0) / (T1 - T0)) * (W - ML - MR);
const sy = (xg: number) => MT + (1 - xg / X1) * (H - MT - MB);
const tOf = (px: number) => T0 + ((px - ML) / (W - ML - MR)) * (T1 - T0);
const xOf = (py: number) => (1 - (py - MT) / (H - MT - MB)) * X1;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r1 = (v: number) => Math.round(v * 10) / 10;

function Chart({ t, phi, P, td, onMove }: { t: number; phi: number; P: number; td: number; onMove: (t: number, phi: number) => void }) {
  const ref = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const ts: number[] = [];
  for (let v = T0; v <= T1 + 1e-9; v += 1) ts.push(v);
  const curve = (ph: number) => {
    const pts: string[] = [];
    for (const v of ts) {
      const xg = xFromPv(ph * psW(v), P) * 1000;
      if (xg > X1) { // 위 가장자리에서 자른다
        const prev = pts.length ? v - 1 : v;
        let lo = prev, hi = v;
        for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (xFromPv(ph * psW(m), P) * 1000 > X1) hi = m; else lo = m; }
        pts.push(`${sx(lo).toFixed(1)},${sy(X1).toFixed(1)}`);
        break;
      }
      pts.push(`${sx(v).toFixed(1)},${sy(xg).toFixed(1)}`);
    }
    return pts.join(' ');
  };
  // 엔탈피 일정선: x = (h − 1.006t)/(2,501 + 1.86t)
  const hLines = [20, 40, 60, 80, 100, 120].map((h) => {
    const pts: [number, number][] = [];
    for (let v = T0; v <= T1; v += 0.5) {
      const xg = ((h - 1.006 * v) / (2501 + 1.86 * v)) * 1000;
      const xs = xFromPv(psW(v), P) * 1000;
      if (xg < 0) break;
      if (xg <= xs && xg <= X1) pts.push([v, xg]);
    }
    return { h, pts };
  }).filter((l) => l.pts.length > 1);

  const fromEvent = (e: RPointerEvent<SVGSVGElement>) => {
    const svg = ref.current;
    if (!svg) return;
    const m = svg.getScreenCTM();
    if (!m) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const tt = clamp(tOf(pt.x), T0, T1);
    const xs = xFromPv(psW(tt), P);
    const xx = clamp(xOf(pt.y) / 1000, 0, Math.min(xs, X1 / 1000));
    onMove(r1(tt), r1((pvFromX(xx, P) / psW(tt)) * 100));
  };
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    const d: Record<string, [number, number]> = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    const k = d[e.key];
    if (!k) return;
    e.preventDefault();
    onMove(r1(clamp(t + k[0], T0, T1)), r1(clamp(phi * 100 + k[1], 0, 100)));
  };
  const x = xFromPv(phi * psW(t), P) * 1000;
  const inChart = t >= T0 && t <= T1 && x <= X1;
  const xTicks = [0, 10, 20, 30, 40, 50];
  return (
    <figure className="hl-fig">
      <svg ref={ref} className="hl-drag" viewBox={`0 0 ${W} ${H}`} tabIndex={0} role="img"
        aria-label={`습공기 선도. 지금 점: 건구 ${f(t, 1)} °C, 상대 습도 ${f(phi * 100, 1)} %. 끌거나 화살표 키로 옮겨요(좌우 온도, 위아래 습도).`}
        onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); fromEvent(e); }}
        onPointerMove={(e) => { if (drag.current) fromEvent(e); }}
        onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}
        onKeyDown={key}>
        {xTicks.map((v) => <line key={`gx${v}`} x1={sx(v)} y1={MT} x2={sx(v)} y2={H - MB} stroke="#e3e7ec" />)}
        {[0, 10, 20, 30, 40, 50].map((v) => <line key={`gy${v}`} x1={ML} y1={sy(v)} x2={W - MR} y2={sy(v)} stroke="#e3e7ec" />)}
        {hLines.map((l) => (
          <g key={l.h}>
            <polyline points={l.pts.map(([a, b]) => `${sx(a).toFixed(1)},${sy(b).toFixed(1)}`).join(' ')} fill="none" stroke="#c2410c" strokeWidth="0.8" strokeDasharray="4 3" opacity="0.6" />
            <text x={sx(l.pts[0][0]) - 2} y={sy(l.pts[0][1]) - 3} fontSize="9" fill="#c2410c" textAnchor="end">{l.h}</text>
          </g>
        ))}
        {[0.2, 0.4, 0.6, 0.8].map((ph) => <polyline key={ph} points={curve(ph)} fill="none" stroke="#2563eb" strokeWidth="0.9" opacity="0.55" />)}
        <polyline points={curve(1)} fill="none" stroke="#2563eb" strokeWidth="2.2" />
        {[0.2, 0.4, 0.6, 0.8].map((ph) => {
          const tt = 44, xg = xFromPv(ph * psW(tt), P) * 1000;
          return xg < X1 - 2 ? <text key={`l${ph}`} x={sx(tt)} y={sy(xg) - 2} fontSize="9" fill="#2563eb">{ph * 100}%</text> : null;
        })}
        <text x={sx(19)} y={sy(xFromPv(psW(19), P) * 1000) - 6} fontSize="10" fill="#2563eb" fontWeight="700" textAnchor="end">포화 100 %</text>
        <line x1={ML} y1={H - MB} x2={W - MR} y2={H - MB} stroke="#5b6472" />
        <line x1={W - MR} y1={MT} x2={W - MR} y2={H - MB} stroke="#5b6472" />
        {xTicks.map((v) => <text key={`tx${v}`} x={sx(v)} y={H - MB + 13} fontSize="10" textAnchor="middle" fill="#5b6472">{v}</text>)}
        {[0, 10, 20, 30, 40, 50].map((v) => <text key={`ty${v}`} x={W - MR + 4} y={sy(v) + 3} fontSize="10" fill="#5b6472">{v}</text>)}
        <text x={(ML + W - MR) / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="#5b6472">건구 온도 t [°C]</text>
        <text x={W - 2} y={MT - 8} fontSize="9.5" textAnchor="end" fill="#5b6472">x [g/kg′]</text>
        {inChart && (
          <g>
            {Number.isFinite(td) && td >= T0 && <>
              <line x1={sx(td)} y1={sy(x)} x2={sx(t)} y2={sy(x)} stroke="#15803d" strokeWidth="1.5" strokeDasharray="5 3" />
              <circle cx={sx(td)} cy={sy(x)} r="3.5" fill="#15803d" />
              <text x={sx(td) - 4} y={sy(x) + 13} fontSize="10" fill="#15803d" textAnchor="end">이슬점</text>
            </>}
            <line x1={sx(t)} y1={sy(x)} x2={sx(t)} y2={H - MB} stroke="#1f2937" strokeWidth="0.8" strokeDasharray="2 2" />
            <line x1={sx(t)} y1={sy(x)} x2={W - MR} y2={sy(x)} stroke="#1f2937" strokeWidth="0.8" strokeDasharray="2 2" />
            <circle cx={sx(t)} cy={sy(x)} r="9" fill="#2563eb" fillOpacity="0.18" />
            <circle cx={sx(t)} cy={sy(x)} r="5.5" fill="#fff" stroke="#1f2937" strokeWidth="2.5" />
          </g>
        )}
      </svg>
      <figcaption>점을 끌거나(키보드는 화살표) 아래 칸에 넣어요. 파란 곡선 = 상대 습도, 주황 점선 = 엔탈피 [kJ/kg′], 초록 = 이슬점까지 식힐 때의 길.{inChart ? '' : ' 지금 점은 그림 범위(0–50 °C, 50 g/kg′) 밖이에요.'}</figcaption>
    </figure>
  );
}

export default function TabPsychro() {
  const s = useDraft({ t: 25, rh: 50, P: P_ATM });
  const errs = moistCheck(s.n.t, s.n.rh, s.n.P);
  const m = errs.length ? undefined : moistTPhi(s.n.t, s.n.rh / 100, s.n.P);
  const c = useDraft({ t2: 10 });
  const rc = m ? coolReheat(s.n.t, s.n.rh / 100, c.n.t2, s.n.P) : undefined;
  const [showCool, setShowCool] = useState(false);
  return (
    <>
      <Sec id="hl-ps" title="습공기 선도 — 점을 끌어 상태 읽기">
        <Presets items={[
          { label: '25 °C · 50 %', sub: 'TH10 → 이슬점 13.9 · 9.88 g', on: () => s.load({ t: 25, rh: 50, P: P_ATM }) },
          { label: '40 °C 포화(습식 타워 출구)', sub: 'TH10 현장 → 48.9 g/kg′', on: () => s.load({ t: 40, rh: 100, P: P_ATM }) },
          { label: '30 °C · 60 %', sub: 'TH10 q4 → 16.0 g/kg′', on: () => s.load({ t: 30, rh: 60, P: P_ATM }) },
          { label: '20 °C · 50 %', sub: 'TH10 q3 → p_v 1.17 kPa', on: () => s.load({ t: 20, rh: 50, P: P_ATM }) },
        ]} />
        {m && <Chart t={s.n.t} phi={s.n.rh / 100} P={s.n.P} td={m.td} onMove={(t, rh) => s.load({ t, rh })} />}
        <fieldset className="conv-box">
          <legend>상태</legend>
          <div className="hl-row3">
            <NumField id="hl-ps-t" label="건구 온도" unit="°C" value={s.d.t} onChange={s.set('t')} />
            <NumField id="hl-ps-rh" label="상대 습도" unit="%" value={s.d.rh} onChange={s.set('rh')} />
            <NumField id="hl-ps-p" label="전체 압력" unit="kPa" value={s.d.P} onChange={s.set('P')} />
          </div>
          <p className="muted small conv-hint">압력을 바꾸면 같은 상대 습도라도 x 가 달라지고 선도가 새로 그려져요(압축 공기는 TH10 «압력 노점»).</p>
        </fieldset>
        {!m ? <Errors errors={errs} /> : (
          <>
            <Hero label="이슬점" value={f(m.td, 1)} unit="°C" sub={m.frost ? '0 °C 아래 — 얼음 위 서리점' : `벽이 이보다 차가우면 맺혀요`} testId="hl-ps-td" />
            <Out items={[
              { k: '절대 습도 x', v: f(m.x * 1000, 2), u: 'g/kg′', id: 'hl-ps-x' },
              { k: '엔탈피 h', v: f(m.h, 1), u: 'kJ/kg′', id: 'hl-ps-h' },
              { k: '습구(단열 포화)', v: f(m.tw, 1), u: '°C', id: 'hl-ps-tw' },
              { k: '수증기 분압 p_v', v: f(m.pv, 3), u: 'kPa' },
              { k: '포화 증기압 p_s', v: f(m.ps, 3), u: 'kPa' },
              { k: '비체적', v: f(m.v, 3), u: 'm³/kg′' },
            ]} />
            <Steps steps={moistSteps(m)} formula="x = 0.622 p_v/(P − p_v)   ·   h = 1.006 t + x(2,501 + 1.86 t)   ·   φ = p_v/p_s(t)" />
          </>
        )}
      </Sec>
      <Sec id="hl-cool" title="냉각 코일로 식히면 — 감습과 재열">
        <button type="button" className="btn btn-wide" aria-expanded={showCool} onClick={() => setShowCool((v) => !v)}>{showCool ? '접기' : '위 상태를 코일로 식혀 보기'}</button>
        {showCool && (
          <>
            <Presets items={[{ label: '25 °C 50 % → 10 °C', sub: 'TH10 풀이 ①② → 20.9 · 38.7 %', on: () => { s.load({ t: 25, rh: 50, P: P_ATM }); c.load({ t2: 10 }); } }]} />
            <NumField id="hl-cool-t2" label="코일 출구 온도" unit="°C" value={c.d.t2} onChange={c.set('t2')} />
            {rc && (!rc.ok ? <Errors errors={rc.errors} /> : (
              <>
                <Out items={[
                  { k: '맺히는 물', v: f(rc.condensed * 1000, 2), u: 'g/kg′' }, { k: '빼는 열', v: f(rc.Qcool, 1), u: 'kJ/kg′' },
                  { k: '재열 뒤 φ', v: f(rc.c.phi * 100, 1), u: '%' }, { k: '재열 열', v: f(rc.Qreheat, 1), u: 'kJ/kg′' },
                ]} />
                <Steps steps={rc.steps} formula="빼는 열 = h₁ − h₂ − (x₁ − x₂)·4.18·t₂" />
              </>
            ))}
          </>
        )}
      </Sec>
    </>
  );
}
