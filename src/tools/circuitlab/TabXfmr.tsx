// 탭 — 변압기 권수비 (EL13). 계산은 physics.ts 의 xfmr.
import { useState } from 'react';
import { xfmr } from './physics';
import { amp, f, g } from './fmt';
import { Chips, Fig, Out, Seg, Slider, Steps } from './ui';

export default function TabXfmr() {
  const [N1, setN1] = useState(1100);
  const [N2, setN2] = useState(120);
  const [V1, setV1] = useState(220);
  const [RL, setRL] = useState(12);
  const [hz, setHz] = useState<50 | 60>(60);
  const r = xfmr(V1, N1, N2, RL, hz);
  const coil = (n: number) => Math.max(2, Math.min(12, Math.round(n / 100)));
  const step = (up: boolean) => (up ? '승압' : '강압');

  return (
    <section className="cl-sec" aria-labelledby="cl-xf-h">
      <h2 id="cl-xf-h" className="cl-h">감은 수의 비 = 전압의 비</h2>
      <Chips items={[
        { label: '제어 트랜스 1,100:120', sub: 'EL13 → 220 V → 24 V', on: () => { setN1(1100); setN2(120); setV1(220); setRL(12); setHz(60); } },
        { label: '거꾸로 물림 120:1,100', sub: 'EL13 q1 → 약 2,017 V', on: () => { setN1(120); setN2(1100); setV1(220); setRL(200); setHz(60); } },
        { label: '380:220 탭에 220 V', sub: 'EL13 → 약 127 V', on: () => { setN1(380); setN2(220); setV1(220); setRL(100); setHz(60); } },
        { label: '같은 것을 50 Hz 에', sub: 'EL13 → 자속 1.2배', on: () => { setN1(1100); setN2(120); setV1(220); setRL(12); setHz(50); } },
      ]} />
      <Fig caption={`그림의 감은 수는 대략(100회에 한 바퀴). ${r.a > 1 ? '1차가 많으면 2차 전압은 내려가고 2차 전류는 커져요.' : r.a < 1 ? '2차가 많으면 전압이 올라가요 — 2차 고전압은 위험해요.' : ''}`}>
        <svg viewBox="0 0 360 170" className="cl-svg" role="img" aria-label={`1차 ${N1}회 ${V1} V, 2차 ${N2}회 ${f(r.V2, 1)} V`}>
          <rect x={150} y={20} width={60} height={130} rx={4} fill="#e5e7eb" stroke="#6b7280" />
          <rect x={166} y={36} width={28} height={98} fill="#fff" stroke="#6b7280" />
          {Array.from({ length: coil(N1) }, (_, i) => <ellipse key={`a${i}`} cx={158} cy={40 + (i * 90) / Math.max(1, coil(N1) - 1)} rx={14} ry={4} fill="none" stroke="#b45309" strokeWidth={2} />)}
          {Array.from({ length: coil(N2) }, (_, i) => <ellipse key={`b${i}`} cx={202} cy={40 + (i * 90) / Math.max(1, coil(N2) - 1)} rx={14} ry={4} fill="none" stroke="#2563eb" strokeWidth={2} />)}
          <text x={70} y={60} fontSize={12} fontWeight={800} textAnchor="middle" fill="#1f2937">1차 {f(N1, 0)}회</text>
          <text x={70} y={80} fontSize={12} textAnchor="middle" fill="#1f2937">{f(V1, 0)} V</text>
          <text x={70} y={98} fontSize={11} textAnchor="middle" fill="#475569">I₁ {amp(r.I1)}</text>
          <text x={290} y={60} fontSize={12} fontWeight={800} textAnchor="middle" fill="#1f2937">2차 {f(N2, 0)}회</text>
          <text x={290} y={80} fontSize={12} textAnchor="middle" fill="#1f2937" data-testid="cl-xf-v2">{f(r.V2, 1)} V</text>
          <text x={290} y={98} fontSize={11} textAnchor="middle" fill="#475569">I₂ {amp(r.I2)}</text>
          <text x={290} y={128} fontSize={10} textAnchor="middle" fill="#475569">부하 {g(RL, 4)} Ω</text>
          <text x={180} y={165} fontSize={10} textAnchor="middle" fill="#475569">{r.a === 1 ? '1:1 (절연 변압기)' : `${step(r.a < 1)} — a = ${f(r.a, 3)}`}</text>
        </svg>
      </Fig>
      <Slider label="1차 감은 수 N₁" unit="회" value={N1} min={50} max={2000} step={10} onChange={setN1} />
      <Slider label="2차 감은 수 N₂" unit="회" value={N2} min={50} max={2000} step={10} onChange={setN2} />
      <Slider label="1차 전압 V₁" unit="V" value={V1} min={24} max={440} step={1} onChange={setV1} />
      <Slider label="2차 부하 저항" unit="Ω" value={RL} min={1} max={200} step={1} onChange={setRL} />
      <Seg label="주파수" value={hz} onChange={setHz} options={[{ v: 60, label: '60 Hz' }, { v: 50, label: '50 Hz' }]} />
      <Out items={[
        { k: '2차 전압 V₂', v: `${f(r.V2, 1)} V`, id: 'cl-xf-out' },
        { k: '2차 전류 I₂', v: amp(r.I2) },
        { k: '1차 전류 I₁', v: amp(r.I1), sub: '전압이 높은 쪽은 전류가 작아요' },
        { k: '피상 전력', v: `${g(r.S, 4)} VA`, sub: '1차 = 2차(이상)' },
        { k: '1차에서 본 부하', v: `${g(r.Z1, 4)} Ω`, sub: 'a² × R' },
        { k: '최대 자속 Φm', v: `${f(r.phi * 1000, 3)} mWb` },
      ]} />
      <Steps lines={[
        `a = N₁ ÷ N₂ = ${f(N1, 0)} ÷ ${f(N2, 0)} ≈ ${f(r.a, 3)}`,
        `V₂ = V₁ × N₂ ÷ N₁ = ${f(V1, 0)} × ${f(N2, 0)} ÷ ${f(N1, 0)} = ${f(r.V2, 2)} V`,
        `I₂ = V₂ ÷ R = ${f(r.V2, 2)} ÷ ${g(RL, 4)} = ${g(r.I2, 4)} A → I₁ = I₂ × N₂ ÷ N₁ = ${g(r.I1, 3)} A`,
        `V₂ × I₂ = ${g(r.S, 4)} VA = V₁ × I₁ (이상 변압기는 전력이 그대로)`,
        `Φm = V₁ ÷ (4.44 × f × N₁) = ${f(V1, 0)} ÷ (4.44 × ${hz} × ${f(N1, 0)}) = ${f(r.phi * 1000, 3)} mWb${hz === 50 ? ' — 60 Hz 설계를 50 Hz 에 쓰면 자속이 60/50 = 1.2배(과열 위험)' : ''}`,
      ]} />
      <p className="small muted cl-p">점화 트랜스처럼 2차가 수 kV 인 변압기는 전원을 끈 뒤에도 절연 확인 전엔 만지지 않아요(EL13·EL29).</p>
    </section>
  );
}
