// 탭 — 물–전기 비유 (EL01·EL02): 탱크 높이 = 전압, 관 굵기 = 저항(가늘수록 큼), 물줄기 = 전류.
import { useState } from 'react';
import { flow } from './physics';
import { amp, f, g, sci } from './fmt';
import { Chips, Fig, Out, PlayBtn, Slider, Steps, useAnim } from './ui';

export default function TabFlow() {
  const [V, setV] = useState(24);
  const [R, setR] = useState(48);
  const [t, setT] = useState(10);
  const { t: clock, playing, toggle } = useAnim();
  const r = flow(V, R, t);

  // 그림 크기: 물 높이 ∝ V(최대 48 V), 관 굵기 ∝ 1/√R
  const level = 18 + (V / 48) * 112;
  const pipeW = Math.max(4, Math.min(30, 30 * Math.sqrt(4 / R)));
  const speed = Math.min(220, r.I * 60); // px/s
  const off = playing ? (clock * speed) % 24 : 0;

  // 관 길: 탱크 바닥(70,150) → 오른쪽(300,150) → 아래 수조 → 펌프로 탱크 위(위로 되돌림)
  const route: [number, number][] = [[140, 150], [300, 150], [300, 196], [40, 196], [40, 40], [82, 40]];
  const total = route.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - route[i][0], p[1] - route[i][1]), 0);
  const dots = Array.from({ length: Math.floor(total / 24) }, (_, i) => along(route, (i * 24 + off) % total));

  return (
    <section className="cl-sec" aria-labelledby="cl-flow-h">
      <h2 id="cl-flow-h" className="cl-h">물이 흐르는 관 — 전압·저항·전류</h2>
      <Chips items={[
        { label: '24 V · 48 Ω', sub: 'EL01 풀이 → 0.5 A', on: () => { setV(24); setR(48); setT(10); } },
        { label: '24 V · 24 Ω', sub: '관을 두 배 굵게 → 1 A', on: () => { setV(24); setR(24); setT(10); } },
        { label: '12 V · 48 Ω', sub: '탱크를 절반으로 → 0.25 A', on: () => { setV(12); setR(48); setT(10); } },
      ]} />
      <Fig caption={<span className="cl-cap"><span>탱크 높이 = 전압, 가는 관 = 큰 저항, 물줄기 = 전류. 펌프(전원)가 물을 다시 올려 «고리»가 돼요.</span><PlayBtn playing={playing} toggle={toggle} /></span>}>
        <svg viewBox="0 0 360 215" className="cl-svg" role="img" aria-label={`물탱크 높이 ${V} V, 관 저항 ${R} Ω, 물줄기 ${f(r.I, 3)} A`}>
          {/* 탱크 */}
          <rect x={80} y={20} width={60} height={130} fill="#f8fafc" stroke="#475569" strokeWidth={2} />
          <rect x={82} y={150 - level + 18} width={56} height={level - 18} fill="#93c5fd" />
          <text x={110} y={14} fontSize={11} textAnchor="middle" fill="#1f2937" fontWeight={700}>높이 {f(V, 0)} V</text>
          {/* 관(굵기 = 1/저항) */}
          <line x1={140} y1={150} x2={300} y2={150} stroke="#cbd5e1" strokeWidth={pipeW + 4} strokeLinecap="round" />
          <line x1={140} y1={150} x2={300} y2={150} stroke="#bfdbfe" strokeWidth={pipeW} strokeLinecap="round" />
          <text x={220} y={150 - pipeW / 2 - 8} fontSize={11} textAnchor="middle" fill="#1f2937" fontWeight={700}>관 {f(R, 0)} Ω {R >= 48 ? '(가늘다)' : R <= 12 ? '(굵다)' : ''}</text>
          {/* 돌아오는 길·펌프 */}
          <path d="M300 150 L300 196 L40 196 L40 40 L80 40" fill="none" stroke="#cbd5e1" strokeWidth={6} />
          {/* 흐르는 알갱이(전류) */}
          {r.I > 0 && dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={Math.max(2, Math.min(4.5, pipeW / 3))} fill="#2563eb" />)}
          <circle cx={40} cy={120} r={14} fill="#fff" stroke="#475569" strokeWidth={2} />
          <text x={40} y={124} fontSize={10} textAnchor="middle" fontWeight={800} fill="#1f2937">펌프</text>
          {!playing && <text x={205} y={182} fontSize={11} textAnchor="middle" fill="#2563eb" fontWeight={700}>→ → 물줄기 {amp(r.I)} → →</text>}
          <text x={205} y={212} fontSize={10} textAnchor="middle" fill="#475569">물줄기(전류) = 높이 ÷ 관의 막음 = {f(V, 0)} ÷ {f(R, 0)} = {g(r.I, 3)} A</text>
        </svg>
      </Fig>
      <Slider label="탱크 높이 = 전압" unit="V" value={V} min={0} max={48} step={1} onChange={setV} />
      <Slider label="관의 막음 = 저항" unit="Ω" value={R} min={4} max={96} step={1} onChange={setR} hint="저항이 크면 관이 가늘어져 같은 높이에서도 물이 적게 흘러요." />
      <Slider label="흐른 시간" unit="s" value={t} min={1} max={60} step={1} onChange={setT} />
      <Out items={[
        { k: '전류 I', v: amp(r.I), id: 'cl-flow-i' },
        { k: `${f(t, 0)} s 동안 전하 Q`, v: `${g(r.Q, 4)} C` },
        { k: '1초에 지나는 전자', v: `${sci(r.perSec, 2)}개` },
        { k: `${f(t, 0)} s 동안 일 W = QV`, v: `${g(r.W, 4)} J`, sub: `전력 ${g(r.P, 4)} W` },
      ]} />
      <Steps lines={[
        `I = V ÷ R = ${f(V, 0)} ÷ ${f(R, 0)} = ${g(r.I, 4)} A (1 A = 1 C/s)`,
        `Q = I × t = ${g(r.I, 4)} × ${f(t, 0)} = ${g(r.Q, 4)} C`,
        `전자 수 = Q ÷ 1.602×10⁻¹⁹ C = ${sci(r.count, 2)}개 (1초에 ${sci(r.perSec, 2)}개)`,
        `W = Q × V = ${g(r.Q, 4)} × ${f(V, 0)} = ${g(r.W, 4)} J → P = W ÷ t = ${g(r.P, 4)} W`,
      ]} />
      <p className="small muted cl-p">비유의 한계: 물은 관이 터지면 쏟아지지만 전기는 선이 끊기면 그냥 멈춰요(고리가 끊김). 탱크 높이가 있어도 관이 막혀 있으면(스위치 열림) 물줄기는 0 — «전압은 있는데 전류가 없다».</p>
    </section>
  );
}

/** 꺾인 선 위에서 처음부터 거리 d 인 점 */
function along(pts: [number, number][], d: number): [number, number] {
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (d <= L) return [x0 + ((x1 - x0) * d) / L, y0 + ((y1 - y0) * d) / L];
    d -= L;
  }
  return pts[pts.length - 1];
}
