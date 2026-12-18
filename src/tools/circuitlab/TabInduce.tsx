// 탭 — 코일–자석 유도 (EL08). 자석을 빨리 넣고 뺄수록 유도 전압이 크다(패러데이), 방향은 반대(렌츠).
import { useEffect, useRef, useState } from 'react';
import { blv, magnetPass } from './physics';
import { f, g } from './fmt';
import { Chips, Fig, Out, Slider, Steps, reduceMotion } from './ui';

const LEN = 0.1;   // 자석이 지나는 길이 m (자속이 바뀌는 구간)
const SLOW = 20;   // 화면은 20배 느리게

export default function TabInduce() {
  const [N, setN] = useState(200);
  const [dPhi, setDPhi] = useState(10); // mWb
  const [v, setV] = useState(1);
  const [pos, setPos] = useState(0);    // 0 = 밖, 1 = 코일 안
  const [dir, setDir] = useState<0 | 1 | -1>(0);
  const raf = useRef(0);
  const posRef = useRef(0);
  const r = magnetPass(N, dPhi / 1000, LEN, v);

  useEffect(() => {
    if (dir === 0) return;
    if (reduceMotion()) { posRef.current = dir > 0 ? 1 : 0; setPos(posRef.current); const id = setTimeout(() => setDir(0), 900); return () => clearTimeout(id); }
    let last: number | null = null;
    const span = r.dt * SLOW; // 화면에서 걸리는 시간 s
    const tick = (now: number) => {
      if (last !== null) {
        const step = (now - last) / 1000 / span;
        const n = Math.max(0, Math.min(1, posRef.current + dir * step));
        posRef.current = n;
        setPos(n);
        if (n === 0 || n === 1) { setDir(0); return; }
      }
      last = now;
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [dir, r.dt]);

  const e = dir * r.e; // 넣을 때 +, 뺄 때 −
  const needle = Math.max(-1, Math.min(1, e / 50)) * 60; // ±50 V 눈금 → ±60°
  const [B, setB] = useState(0.5), [l, setL] = useState(0.2), [vc, setVc] = useState(10);

  const mx = 30 + pos * 150; // 자석 왼쪽 끝 x
  return (
    <section className="cl-sec" aria-labelledby="cl-ind-h">
      <h2 id="cl-ind-h" className="cl-h">자석을 움직이면 전기가 생긴다</h2>
      <Chips items={[
        { label: '200회 · 0.01 Wb · 0.1 s', sub: 'EL08 풀이 ① → 20 V', on: () => { setN(200); setDPhi(10); setV(1); } },
        { label: '두 배 빠르게', sub: '0.05 s → 40 V', on: () => { setN(200); setDPhi(10); setV(2); } },
      ]} />
      <Fig caption="화면은 20배 느리게 보여 줘요. 바늘은 움직이는 동안만 흔들리고, 넣을 때와 뺄 때 방향이 반대예요(렌츠).">
        <svg viewBox="0 0 360 190" className="cl-svg" role="img" aria-label={`유도 전압 ${f(e, 1)} V`}>
          {/* 코일 */}
          {Array.from({ length: 9 }, (_, i) => (
            <ellipse key={i} cx={205 + i * 12} cy={70} rx={6} ry={32} fill="none" stroke="#b45309" strokeWidth={2.5} />
          ))}
          <text x={253} y={24} fontSize={11} textAnchor="middle" fontWeight={700} fill="#1f2937">코일 {N}회</text>
          {/* 자석 */}
          <g transform={`translate(${mx} 56)`}>
            <rect width={60} height={28} fill="#ef4444" stroke="#7f1d1d" strokeWidth={1.5} />
            <rect x={60} width={60} height={28} fill="#3b82f6" stroke="#1e3a8a" strokeWidth={1.5} />
            <text x={30} y={19} fontSize={13} fontWeight={800} fill="#fff" textAnchor="middle">S</text>
            <text x={90} y={19} fontSize={13} fontWeight={800} fill="#fff" textAnchor="middle">N</text>
          </g>
          {/* 계기 */}
          <g transform="translate(180 178)">
            <path d="M-60 0 A 60 60 0 0 1 60 0" fill="#f8fafc" stroke="#475569" strokeWidth={1.5} />
            <text x={-52} y={-4} fontSize={9} fill="#475569">−</text><text x={48} y={-4} fontSize={9} fill="#475569">+</text>
            <text x={0} y={-44} fontSize={9} textAnchor="middle" fill="#475569">0</text>
            <line x1={0} y1={0} x2={0} y2={-52} stroke="#dc2626" strokeWidth={2.5} transform={`rotate(${needle})`} strokeLinecap="round" />
            <circle r={4} fill="#1f2937" />
          </g>
          <text x={300} y={160} fontSize={12} fontWeight={800} fill="#1f2937" textAnchor="middle" data-testid="cl-ind-e">{dir === 0 ? '0 V' : `${e > 0 ? '+' : '−'}${f(Math.abs(e), 1)} V`}</text>
          <text x={300} y={175} fontSize={9} fill="#475569" textAnchor="middle">{dir === 0 ? '멈춤 → 0' : dir > 0 ? '넣는 중' : '빼는 중'}</text>
        </svg>
      </Fig>
      <div className="cl-row2">
        <button type="button" className="btn btn-primary" disabled={dir !== 0 || pos >= 1} onClick={() => setDir(1)}>자석 밀어 넣기</button>
        <button type="button" className="btn" disabled={dir !== 0 || pos <= 0} onClick={() => setDir(-1)}>자석 빼기</button>
      </div>
      <Slider label="감은 수 N" unit="회" value={N} min={10} max={500} step={10} onChange={setN} />
      <Slider label="자속 변화 ΔΦ" unit="mWb" value={dPhi} min={1} max={20} step={1} onChange={setDPhi} />
      <Slider label="자석 속도" unit="m/s" value={v} min={0.2} max={5} step={0.1} onChange={setV} hint={`0.1 m 를 지나는 시간 Δt = 0.1 ÷ ${f(v, 1)} = ${g(r.dt, 3)} s`} />
      <Out items={[{ k: '유도 전압(움직이는 동안)', v: `${f(r.e, 2)} V`, id: 'cl-ind-out' }, { k: 'Δt', v: `${g(r.dt, 3)} s` }]} />
      <Steps lines={[
        `Δt = 길이 ÷ 속도 = ${LEN} ÷ ${f(v, 1)} = ${g(r.dt, 3)} s`,
        `e = N × ΔΦ ÷ Δt = ${N} × ${g(dPhi / 1000, 3)} ÷ ${g(r.dt, 3)} = ${f(r.e, 2)} V`,
        '빠를수록(Δt 작게), 많이 감을수록(N 크게), 센 자석일수록(ΔΦ 크게) 전압이 커져요.',
      ]} />

      <h3 className="cl-h3">움직이는 도선 — e = B × l × v</h3>
      <Chips items={[
        { label: '0.5 T · 0.2 m · 10 m/s', sub: 'EL08 → 1 V', on: () => { setB(0.5); setL(0.2); setVc(10); } },
        { label: '0.8 T · 0.3 m · 5 m/s', sub: 'EL08 풀이 ① → 1.2 V', on: () => { setB(0.8); setL(0.3); setVc(5); } },
      ]} />
      <Slider label="자기장 B" unit="T" value={B} min={0.1} max={1.5} step={0.1} onChange={setB} />
      <Slider label="도선 길이 l" unit="m" value={l} min={0.05} max={1} step={0.05} onChange={setL} />
      <Slider label="속도 v" unit="m/s" value={vc} min={0.5} max={20} step={0.5} onChange={setVc} />
      <Out items={[{ k: '유도 전압', v: `${f(blv(B, l, vc), 3)} V`, sub: `${f(B, 1)} × ${f(l, 2)} × ${f(vc, 1)}` }]} />
      <p className="small muted cl-p">현장: 신호선을 동력선 옆에 깔면 변하는 자기장이 신호선에 전압을 «유도»해 4–20 mA 값이 흔들려요 — 띄워서 깔고 꼬임선·차폐선을 써요(EL08).</p>
    </section>
  );
}
