// 탭 — 에너지 흐름(생키) 그림(MA18): 전기 입력 → 모터 손실 → 펌프 손실 → 물이 받은 동력. 띠 굵기 = 에너지 흐름.
import { useState } from 'react';
import { energyHyd, energyShaft, f, g } from './calc';
import { Errors, Hero, NumField, Out, Presets, Seg, Steps, useDraft } from './ui';

type Mode = 'hyd' | 'shaft';

function ribbon(x0: number, p0: number, p1: number, x1: number, q0: number, q1: number) {
  const xm = (x0 + x1) / 2;
  return `M${x0},${p0} C${xm},${p0} ${xm},${q0} ${x1},${q0} L${x1},${q1} C${xm},${q1} ${xm},${p1} ${x0},${p1} Z`;
}

function Sankey({ Pin, Pshaft, Pw, lossM, lossP }: { Pin: number; Pshaft: number; Pw?: number; lossM: number; lossP: number }) {
  const T = 70, s = T / Pin, top = 26, th = (v: number) => Math.max(1.5, v * s);
  const yS = top + th(Pshaft);
  const out = Pw ?? Pshaft;
  const yW = top + th(out);
  const pct = (v: number) => `${f((v / Pin) * 100, 1)} %`;
  return (
    <svg viewBox="0 0 340 240" role="img"
      aria-label={`에너지 흐름: 전기 입력 ${f(Pin, 0)} W, 모터 손실 ${f(lossM, 0)} W${Pw !== undefined ? `, 펌프 손실 ${f(lossP, 0)} W, 물이 받은 동력 ${f(Pw, 0)} W` : `, 축 출력 ${f(Pshaft, 0)} W`}`}>
      <rect x={8} y={top} width={102} height={th(Pin)} fill="#93c5fd" />
      <text x={8} y={top - 8} className="mth-lbl">전기 입력 {f(Pin, 0)} W</text>
      <path d={ribbon(110, yS, top + th(Pin), 170, 150, 150 + th(lossM))} fill="#fca5a5" />
      <text x={150} y={150 + th(lossM) + 14} className="mth-lbl" textAnchor="middle">모터 손실(열) {f(lossM, 0)} W · {pct(lossM)}</text>
      {Pw !== undefined ? (
        <>
          <rect x={110} y={top} width={110} height={th(Pshaft)} fill="#93c5fd" />
          <text x={165} y={top - 8} className="mth-lbl" textAnchor="middle">축 {f(Pshaft, 0)} W</text>
          <path d={ribbon(220, yW, yS, 280, 108, 108 + th(lossP))} fill="#fdba74" />
          <text x={262} y={108 + th(lossP) + 14} className="mth-lbl" textAnchor="middle">펌프 손실 {f(lossP, 0)} W · {pct(lossP)}</text>
          <rect x={220} y={top} width={112} height={th(Pw)} fill="#60a5fa" />
          <text x={332} y={top - 8} className="mth-lbl" textAnchor="end">물이 받음 {f(Pw, 0)} W · {pct(Pw)}</text>
        </>
      ) : (
        <>
          <rect x={110} y={top} width={222} height={th(Pshaft)} fill="#60a5fa" />
          <text x={332} y={top - 8} className="mth-lbl" textAnchor="end">축 출력 {f(Pshaft, 0)} W · {pct(Pshaft)}</text>
        </>
      )}
    </svg>
  );
}

export default function TabSankey() {
  const [mode, setMode] = useState<Mode>('hyd');
  const o = useDraft({ Q: 200, H: 25, eP: 0.6, eM: 0.88, P: 2.2, eM2: 0.85, h: 8760, price: 150 });
  const r = mode === 'hyd' ? energyHyd(o.n.Q, o.n.H, o.n.eP, o.n.eM, o.n.h, o.n.price) : energyShaft(o.n.P, o.n.eM2, o.n.h, o.n.price);

  return (
    <section className="mth-sec" aria-labelledby="mth-sk-h">
      <h2 id="mth-sk-h" className="mth-h">에너지 흐름 — 효율은 곱해서 줄어든다</h2>
      <Presets items={[
        { label: '세정수 펌프 200 L/min·25 m', sub: 'MA18 풀이 ① → 입력 1.55 kW', on: () => { setMode('hyd'); o.load({ Q: 200, H: 25, eP: 0.6, eM: 0.88, h: 8760 }); } },
        { label: '명판 2.2 kW, 효율 0.85', sub: 'MA18 현장 ② → 22,670 kWh/년', on: () => { setMode('shaft'); o.load({ P: 2.2, eM2: 0.85, h: 8760, price: 150 }); } },
        { label: '명판 2.2 kW 단순 계산', sub: '현장 ① 부하율 1 → 19,272 kWh', on: () => { setMode('shaft'); o.load({ P: 2.2, eM2: 1, h: 8760, price: 150 }); } },
      ]} />
      <Seg label="어디서 시작할까요" value={mode} options={[{ v: 'hyd', label: '펌프 유량·양정에서' }, { v: 'shaft', label: '명판 kW(축 출력)에서' }]} onChange={setMode} />
      <fieldset className="conv-box">
        <legend>{mode === 'hyd' ? '펌프와 모터' : '모터'}</legend>
        {mode === 'hyd' ? (
          <div className="conv-row2">
            <NumField id="mth-sk-q" label="유량 Q" unit="L/min" value={o.d.Q} onChange={o.set('Q')} />
            <NumField id="mth-sk-h" label="양정 H" unit="m" value={o.d.H} onChange={o.set('H')} />
            <NumField id="mth-sk-ep" label="펌프 효율" unit="(0–1)" value={o.d.eP} onChange={o.set('eP')} />
            <NumField id="mth-sk-em" label="모터 효율" unit="(0–1)" value={o.d.eM} onChange={o.set('eM')} />
          </div>
        ) : (
          <div className="conv-row2">
            <NumField id="mth-sk-p" label="명판 축 출력" unit="kW" value={o.d.P} onChange={o.set('P')} />
            <NumField id="mth-sk-em2" label="모터 효율" unit="(0–1)" value={o.d.eM2} onChange={o.set('eM2')} />
          </div>
        )}
        <div className="conv-row2">
          <NumField id="mth-sk-hr" label="운전 시간" unit="h" value={o.d.h} onChange={o.set('h')} />
          <NumField id="mth-sk-pr" label="전기 단가(가상)" unit="원/kWh" value={o.d.price} onChange={o.set('price')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="전기 입력" value={g(r.Pin / 1000, 4)} unit="kW" sub={`종합 효율 ${f(r.overall * 100, 1)} % · ${f(r.kWh, 0)} kWh`} testId="mth-sk-in" />
          <figure className="mth-fig"><Sankey Pin={r.Pin} Pshaft={r.Pshaft} Pw={r.Pw} lossM={r.lossMotor} lossP={r.lossPump} /></figure>
          <Out items={[
            ...(r.Pw !== undefined ? [{ k: '수동력(물이 받음)', v: f(r.Pw, 1), u: 'W' }] : []),
            { k: '축동력', v: f(r.Pshaft, 0), u: 'W' },
            { k: '전력량', v: f(r.kWh, 0), u: 'kWh' },
            { k: '전기 요금(가상 단가)', v: f(r.cost, 0), u: '원' },
          ]} />
          <Steps steps={r.steps} formula={mode === 'hyd' ? '수동력 = ρgQH → ÷ η펌프 = 축동력 → ÷ η모터 = 전기 입력' : '전기 입력 = 축 출력 ÷ η모터'} />
        </>
      )}
    </section>
  );
}
