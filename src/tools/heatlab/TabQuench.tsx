// 탭 — 퀜치 계산기(TH21): 목표 온도 → 필요한 물 / 물 유량 → 출구 온도
import { useState } from 'react';
import { quenchNeed, quenchOut, waterTakes, HFG, CW, CPV } from './quench';
import { f, g } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, SeeAlso, Seg, Steps, useDraft } from './ui';

export default function TabQuench() {
  const [mode, setMode] = useState<'need' | 'out'>('need');
  const o = useDraft({ mg: 0.010, cpg: 1.15, Mg: 28.96, Tin: 1000, Tw: 25, P: 101.325, Tout: 200, lpm: 0.1 });
  const p = { mg: o.n.mg, cpg: o.n.cpg, Mg: o.n.Mg, Tin: o.n.Tin, Tw: o.n.Tw, P: o.n.P };
  const rn = mode === 'need' ? quenchNeed(p, o.n.Tout) : undefined;
  const ro = mode === 'out' ? quenchOut(p, o.n.lpm) : undefined;
  const base = { mg: 0.010, cpg: 1.15, Mg: 28.96, Tin: 1000, Tw: 25, P: 101.325, Tout: 200, lpm: 0.1 };
  const pre = (m: 'need' | 'out', v: Partial<typeof base>) => { setMode(m); o.load({ ...base, ...v }); };
  return (
    <Sec id="hl-qn" title="퀜치 — 물을 뿌려 뜨거운 배기를 식히기">
      <Presets items={[
        { label: '0.010 kg/s, 1,000 → 200 °C', sub: 'TH21 풀이 ① → 11.95 kg/h · 이슬점 72.9 °C', on: () => pre('need', {}) },
        { label: '노즐이 막혀 물 0.10 L/min', sub: 'TH21 풀이 ② → 출구 약 509 °C', on: () => pre('out', { lpm: 0.1 }) },
        { label: '0.020 kg/s, 900 → 200 °C', sub: 'TH21 q4 → 20.9 kg/h', on: () => pre('need', { mg: 0.02, Tin: 900 }) },
        { label: '배기 1 kg 를 1,000 → 200 °C', sub: 'TH21 → 물 0.33 kg (데우기만 2.93)', on: () => pre('need', { mg: 1 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>배기</legend>
        <div className="hl-row3">
          <NumField id="hl-qn-mg" label="질량 유량" unit="kg/s" value={o.d.mg} onChange={o.set('mg')} />
          <NumField id="hl-qn-tin" label="입구 온도" unit="°C" value={o.d.Tin} onChange={o.set('Tin')} />
          <NumField id="hl-qn-cp" label="평균 c_p" unit="kJ/kg·K" value={o.d.cpg} onChange={o.set('cpg')} />
        </div>
        <div className="hl-row3">
          <NumField id="hl-qn-m" label="몰질량" unit="g/mol" value={o.d.Mg} onChange={o.set('Mg')} />
          <NumField id="hl-qn-tw" label="물 온도" unit="°C" value={o.d.Tw} onChange={o.set('Tw')} />
          <NumField id="hl-qn-p" label="압력" unit="kPa" value={o.d.P} onChange={o.set('P')} />
        </div>
      </fieldset>
      <fieldset className="conv-box">
        <legend>무엇을 구하나</legend>
        <Seg label="구할 값" value={mode} options={[{ v: 'need', label: '필요한 물' }, { v: 'out', label: '출구 온도' }]} onChange={setMode} />
        {mode === 'need'
          ? <NumField id="hl-qn-to" label="목표 출구 온도" unit="°C" value={o.d.Tout} onChange={o.set('Tout')} />
          : <NumField id="hl-qn-l" label="물 유량" unit="L/min" value={o.d.lpm} onChange={o.set('lpm')} />}
      </fieldset>
      {rn && (!rn.ok ? <Errors errors={rn.errors} /> : (
        <>
          <Hero label="필요한 물(전부 증발)" value={f(rn.kgh, 2)} unit="kg/h" sub={`≈ ${f(rn.lpm, 3)} L/min · 빼는 열 ${g(rn.Q, 4)} kW`} testId="hl-qn-need" />
          <WaterBar Tw={o.n.Tw} Tout={o.n.Tout} />
          <Out items={[
            { k: '물 1 kg 이 받는 열', v: f(rn.qw, 1), u: 'kJ/kg' },
            { k: '출구 이슬점', v: f(rn.Td, 1), u: '°C', id: 'hl-qn-td' },
            { k: '수증기 몰분율', v: f(rn.y, 3) },
            { k: '데우기만 하면 물', v: `${f(rn.sensOnly / (rn.mw / o.n.mg), 1)}배` },
          ]} />
          <Steps steps={rn.steps} formula="ṁ_g c_p (T_in − T_out) = ṁ_w [4.18(100 − T_w) + 2,257 + 2.0(T_out − 100)]" />
        </>
      ))}
      {ro && (!ro.ok ? <Errors errors={ro.errors} /> : (
        <>
          <Hero label="출구 온도" value={f(ro.Tout, 0)} unit="°C" sub={`빼는 열 ${g(ro.Q, 3)} kW${ro.valid ? '' : ' · ⚠ 물이 다 증발하지 못함'}`} tone={ro.valid ? undefined : 'bad'} testId="hl-qn-out" />
          <Steps steps={ro.steps} formula="ṁ_g c_p (T_in − T) = ṁ_w [4.18(100 − T_w) + 2,257 + 2.0(T − 100)] 을 T 로 풀기" />
        </>
      ))}
      <p className="muted small">⚠ 퀜치 물이 끊기면 뒤쪽 배관·플라스틱 재질이 한계 온도를 넘어요(TH21). 인터록·경보 설정은 설계 기준과 제조사 자료를 따라요.</p>
      <SeeAlso items={[{ href: '#/tool/heatlab/energy', label: '에너지 수지', sub: '물 없이 섞기·데우기 장부' }]} />
    </Sec>
  );
}

/** 물 1 kg 이 받는 열을 셋으로 나눈 막대 */
function WaterBar({ Tw, Tout }: { Tw: number; Tout: number }) {
  const a = CW * (100 - Tw), b = HFG, c = CPV * (Tout - 100), tot = waterTakes(Tw, Tout);
  if (!(a > 0 && c >= 0 && tot > 0)) return null;
  const W = 340, L = 6, R = 6, w = W - L - R;
  const xs = [a, b, c].map((v) => (v / tot) * w);
  const cols = ['#bfdbfe', '#2563eb', '#fdba74'];
  const names = ['물 데우기', '증발(잠열)', '수증기 데우기'];
  let x = L;
  return (
    <figure className="hl-fig">
      <svg viewBox={`0 0 ${W} 74`} role="img" aria-label={`물 1 kg 이 받는 열 ${f(tot, 1)} kJ: 데우기 ${f(a, 1)}, 증발 ${f(b, 0)}, 수증기 ${f(c, 1)}`}>
        {xs.map((wd, i) => { const x0 = x; x += wd; return <rect key={i} x={x0} y={10} width={wd} height={26} fill={cols[i]} stroke="#fff" />; })}
        <text x={L} y={52} fontSize="10" fill="#1f2937">데우기 {f(a, 1)}</text>
        <text x={L + xs[0] + xs[1] / 2} y={28} fontSize="11" fill="#fff" fontWeight="700" textAnchor="middle">증발 {f(b, 0)} ({f((b / tot) * 100, 0)} %)</text>
        <text x={W - R} y={52} fontSize="10" textAnchor="end" fill="#1f2937">수증기 {f(c, 1)}</text>
        <text x={W / 2} y={68} fontSize="9.5" textAnchor="middle" fill="#5b6472">물 1 kg 이 받는 열 {f(tot, 1)} kJ — {names.join(' · ')}</text>
      </svg>
    </figure>
  );
}
