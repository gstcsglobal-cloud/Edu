// 탭 — 고장 전류 경로 (EL27·SF05): TN 과 TT, 외함 접지 끊김 — 지락 전류·외함 전압·누가 끊나.
import { useState } from 'react';
import { earthFault, ttRaMax, type EarthSys } from './physics';
import { amp, f } from './fmt';
import { Chips, Fig, Out, Safety, Seg, Slider, Steps } from './ui';

export default function TabEarth() {
  const [sys, setSys] = useState<EarthSys>('TT');
  const [RA, setRA] = useState(40);
  const [Zs, setZs] = useState(0.6);
  const [touch, setTouch] = useState(false);
  const [rcd, setRcd] = useState(false);
  const r = earthFault({ sys, U0: 220, RB: 10, RA, Zs, Rpe: Math.min(0.3, Zs / 2), Rbody: 1000, touch, In: 20, mult: 10, rcd: rcd ? 0.03 : null });

  const red = '#dc2626';
  const path = sys === 'TN' ? 'M80 42 L222 42 L222 70 M262 112 L262 142 L50 142 L50 92'
    : sys === 'TT' ? 'M80 42 L222 42 L222 70 M262 112 L262 188 L262 196 L50 196 L50 92'
    : touch ? 'M80 42 L222 42 L222 70 M302 76 L326 96 L326 190 L326 196 L50 196 L50 92' : '';
  const flowing = r.If > 0;
  const verdict = r.cleared ? (r.mcbTrips ? '과전류 차단기가 순간에 끊어요' : '누전차단기가 끊어요') : flowing ? '아무것도 안 끊어요 — 외함에 전압이 계속 남아요' : '전류가 안 새서 아무 차단기도 몰라요';

  return (
    <section className="cl-sec" aria-labelledby="cl-ea-h">
      <h2 id="cl-ea-h" className="cl-h">전선이 외함에 닿으면, 전류는 어디로?</h2>
      <Chips items={[
        { label: 'TN-S · Z_s 0.6 Ω', sub: 'EL27 → 366.7 A · 110 V', on: () => { setSys('TN'); setZs(0.6); setTouch(false); setRcd(false); } },
        { label: 'TT · 10 Ω + 40 Ω', sub: 'EL27 → 4.4 A · 176 V', on: () => { setSys('TT'); setRA(40); setTouch(false); setRcd(false); } },
        { label: 'TT + 30 mA 누전차단기', sub: 'EL27 (다) → 바로 끊음', on: () => { setSys('TT'); setRA(40); setRcd(true); } },
        { label: 'R_A 를 4 Ω 으로', sub: 'SF05 → 62.9 V', on: () => { setSys('TT'); setRA(4); setTouch(false); setRcd(false); } },
        { label: '외함 접지 끊김 + 만짐', sub: 'SF05 → 218 mA', on: () => { setSys('TT-noPE'); setTouch(true); setRcd(false); } },
      ]} />
      <Seg label="접지 계통" value={sys} onChange={setSys} options={[{ v: 'TN', label: 'TN-S' }, { v: 'TT', label: 'TT' }, { v: 'TT-noPE', label: '외함 접지 끊김' }]} />

      <Fig caption={flowing ? `붉은 굵은 선 = 고장 전류 길(${amp(r.If)}). ${verdict}.` : verdict}>
        <svg viewBox="0 0 360 215" className="cl-svg" role="img" aria-label={`고장 전류 ${f(r.If, 2)} A, 외함 전압 ${f(r.Vencl, 0)} V`}>
          {/* 전원 변압기 */}
          <rect x={20} y={28} width={60} height={64} rx={6} fill="#f8fafc" stroke="#475569" />
          <text x={50} y={58} fontSize={10} textAnchor="middle" fontWeight={700}>변압기</text>
          <text x={50} y={72} fontSize={9} textAnchor="middle" fill="#475569">220 V</text>
          <text x={86} y={36} fontSize={9} fill="#475569">L</text>
          <line x1={80} y1={42} x2={222} y2={42} stroke="#374151" strokeWidth={2} />
          {/* 계통 접지 R_B */}
          <line x1={50} y1={92} x2={50} y2={196} stroke="#374151" strokeWidth={2} />
          <rect x={44} y={160} width={12} height={22} fill="#fff" stroke="#374151" />
          <text x={60} y={175} fontSize={9} fill="#475569">R_B 10 Ω</text>
          {/* 장비 외함 */}
          <rect x={222} y={42} width={80} height={70} rx={4} fill="#f1f5f9" stroke="#334155" strokeWidth={2} />
          <text x={262} y={84} fontSize={10} textAnchor="middle" fontWeight={700}>장비 외함</text>
          <text x={262} y={98} fontSize={9.5} textAnchor="middle" fill={r.Vencl > 50 ? red : '#166534'} fontWeight={800}>{f(r.Vencl, r.Vencl < 100 ? 1 : 0)} V</text>
          <path d="M222 56 l8 6 l-6 2 l8 6" fill="none" stroke={red} strokeWidth={2} />
          <text x={232} y={56} fontSize={8.5} fill={red} fontWeight={700}>지락</text>
          {/* 보호 도체·접지 */}
          {sys === 'TN' && <><line x1={262} y1={112} x2={262} y2={142} stroke="#15803d" strokeWidth={2} /><line x1={262} y1={142} x2={50} y2={142} stroke="#15803d" strokeWidth={2} />
            <text x={160} y={136} fontSize={9} textAnchor="middle" fill="#15803d">보호 도체 PE (전원 중성점으로)</text></>}
          {sys === 'TT' && <><line x1={262} y1={112} x2={262} y2={196} stroke="#15803d" strokeWidth={2} /><rect x={256} y={150} width={12} height={22} fill="#fff" stroke="#15803d" />
            <text x={252} y={165} fontSize={9} textAnchor="end" fill="#15803d">R_A {f(RA, 0)} Ω</text></>}
          {sys === 'TT-noPE' && <><line x1={262} y1={112} x2={262} y2={132} stroke="#15803d" strokeWidth={2} /><text x={256} y={146} fontSize={9} textAnchor="end" fill={red} fontWeight={700}>✕ 접지선 끊김</text></>}
          {/* 땅 */}
          <line x1={30} y1={196} x2={345} y2={196} stroke="#a16207" strokeWidth={2} />
          <text x={186} y={210} fontSize={9} textAnchor="middle" fill="#a16207">땅(대지)</text>
          {/* 사람 */}
          <g opacity={touch ? 1 : 0.35}>
            <circle cx={330} cy={88} r={7} fill="#fff" stroke="#1f2937" strokeWidth={1.5} />
            <line x1={330} y1={95} x2={330} y2={150} stroke="#1f2937" strokeWidth={2} />
            <line x1={330} y1={108} x2={touch ? 302 : 318} y2={touch ? 78 : 126} stroke="#1f2937" strokeWidth={2} />
            <line x1={330} y1={150} x2={322} y2={194} stroke="#1f2937" strokeWidth={2} />
            <line x1={330} y1={150} x2={338} y2={194} stroke="#1f2937" strokeWidth={2} />
            <text x={346} y={84} fontSize={8.5} textAnchor="end" fill="#1f2937">{touch ? `${f(r.Ibody * 1000, 0)} mA` : '사람'}</text>
          </g>
          {/* 고장 전류 길 */}
          {path && <path d={path} fill="none" stroke={red} strokeWidth={5} strokeOpacity={0.55} strokeLinejoin="round" />}
          {flowing && <text x={150} y={34} fontSize={10} textAnchor="middle" fill={red} fontWeight={800}>→ {amp(r.If)}</text>}
        </svg>
      </Fig>

      {sys === 'TN' && <Slider label="고장 루프 임피던스 Z_s" unit="Ω" value={Zs} min={0.2} max={3} step={0.1} onChange={setZs} hint="그중 보호 도체 0.3 Ω(Z_s 의 절반을 넘지 않게)로 봐요." />}
      {sys === 'TT' && <Slider label="장비 쪽 접지 저항 R_A" unit="Ω" value={RA} min={1} max={200} step={1} onChange={setRA} hint={`30 mA 누전차단기 조건 R_A × I_Δn ≤ 50 V → R_A ≤ ${f(ttRaMax(0.03), 0)} Ω`} />}
      <div className="cl-row2">
        <button type="button" className={`btn${touch ? ' btn-primary' : ''}`} aria-pressed={touch} onClick={() => setTouch((t) => !t)}>{touch ? '사람이 만짐 — 떼기' : '사람이 외함을 만지면?'}</button>
        <button type="button" className={`btn${rcd ? ' btn-primary' : ''}`} aria-pressed={rcd} onClick={() => setRcd((x) => !x)}>{rcd ? '누전차단기 30 mA 있음' : '누전차단기 없음'}</button>
      </div>
      <div className={`cl-verdict ${r.cleared ? 'ok' : flowing || sys === 'TT-noPE' ? 'bad' : ''}`} role="status" data-testid="cl-ea-verdict"><b>{verdict}.</b></div>
      <Out items={[
        { k: '지락 전류 I_f', v: amp(r.If), id: 'cl-ea-if' },
        { k: '외함 전압', v: `${f(r.Vencl, 1)} V`, sub: r.Vencl > 50 ? '관례 한계 50 V 넘음' : '50 V 이하' },
        { k: '사람 전류', v: touch ? amp(r.Ibody) : '— (안 만짐)' },
        { k: '20 A 차단기 순간 동작', v: r.mcbTrips ? '예' : '아니오', sub: '10 × 20 = 200 A 이상' },
      ]} />
      <Steps open lines={r.steps} />
      <p className="small cl-p">TN 은 «큰 전류 → 과전류 차단기», TT 는 «작은 전류 → 누전차단기». 외함 접지가 끊기면 첫 사람이 전류의 길이 돼요 — 접지는 «길을 만들고, 빨리 끊고, 차이를 없애기»(EL27).</p>
      <Safety>외함에서 «찌릿»하면 더 만지지 말고 주변을 통제하고 보고해요. 확인은 자격자가 전원 차단·LOTO·검전 뒤에 해요. 누전차단기를 떼거나 우회하지 않아요 — 사이트 절차·제조사 매뉴얼이 우선이에요(EL27·SF05).</Safety>
    </section>
  );
}
