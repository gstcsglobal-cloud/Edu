// 탭 — 탱크 수위(IN09): 밀도·거품·젖은 관·공기 온도를 바꾸면 방식마다 지시가 어떻게 갈라지나
import { useState } from 'react';
import { densityFromTaps, tank } from './level';
import { f, sf } from './fmt';
import { COL, Errors, Out, Presets, Slider, Steps } from './ui';

const MOUNT = 2.0, TCAL = 20, RHO_SET = 1000;

export default function TabLevel() {
  const [h, setH] = useState(1.0);
  const [rho, setRho] = useState(1050);
  const [foam, setFoam] = useState(0);
  const [leg, setLeg] = useState(0);
  const [tAir, setAir] = useState(20);
  const [ll, setLl] = useState(0.3);
  const r = tank({ h, rhoAct: rho, rhoSet: RHO_SET, foam, wetLeg: leg, mount: MOUNT, tCal: TCAL, tAir, ll });
  const set = (o: { h: number; rho: number; foam: number; leg: number; air: number }) => { setH(o.h); setRho(o.rho); setFoam(o.foam); setLeg(o.leg); setAir(o.air); };

  return (
    <section className="il-sec" aria-labelledby="il-lv-h">
      <h2 id="il-lv-h" className="il-h">탱크 하나, 레벨계 셋 — 누가 어떻게 속나</h2>
      <Presets items={[
        { label: '세정수 1,050 kg/m³', sub: 'IN09 풀이 ① → 1.00 m 가 1.050 m', on: () => set({ h: 1.0, rho: 1050, foam: 0, leg: 0, air: 20 }) },
        { label: '탱크 위 공기 40 °C', sub: 'IN09 풀이 ② → 초음파 0.970 m', on: () => set({ h: 0.936, rho: 1000, foam: 0, leg: 0, air: 40 }) },
        { label: 'L 측 관에 물 0.40 m', sub: 'IN09 → 0.40 m 낮게', on: () => set({ h: 1.0, rho: 1000, foam: 0, leg: 0.4, air: 20 }) },
        { label: '거품 15 cm', sub: '초음파는 거품 윗면을 봄', on: () => set({ h: 1.0, rho: 1000, foam: 0.15, leg: 0, air: 20 }) },
      ]} />
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <TankFig h={h} foam={foam} dp={r.dpLevel} us={r.usLevel} radar={r.radarLevel} ll={ll} llAct={r.llActual} leg={leg} />
          <table className="il-table">
            <caption className="muted small">실제 액면 {f(h, 3)} m 와 비교(차압식은 설정 밀도 {f(RHO_SET, 0)} kg/m³, 초음파는 {TCAL} °C 로 계산)</caption>
            <thead><tr><th scope="col">방식</th><th scope="col">지시</th><th scope="col">차이</th></tr></thead>
            <tbody>
              <tr><th scope="row">차압식</th><td data-testid="il-lv-dp">{f(r.dpLevel, 3)} m</td><td>{sf((r.dpLevel - h) * 100, 1)} cm</td></tr>
              <tr><th scope="row">초음파{r.usSeesFoam ? '*' : ''}</th><td data-testid="il-lv-us">{f(r.usLevel, 3)} m</td><td>{sf((r.usLevel - h) * 100, 1)} cm</td></tr>
              <tr><th scope="row">레이더**</th><td>{f(r.radarLevel, 3)} m</td><td>{sf(0, 1)} cm</td></tr>
            </tbody>
          </table>
          <p className="muted small">{r.usSeesFoam && '* 거품 윗면에서 반사된다고 본 값 — 실제로는 반사가 약해져 신호를 잃기도 해요. '}** 레이더는 밀도·공기 온도 영향이 작다고 보고 액면을 그대로 둠 — 거품·안테나 부착물에 따라 달라요(제조사 확인).</p>
        </>
      )}
      <fieldset className="conv-box">
        <legend>탱크 상태 바꾸기</legend>
        <Slider id="il-lv-h" label="실제 액면" value={h} min={0.1} max={1.7} step={0.01} unit="m" onChange={setH} fmt={(v) => f(v, 2)} />
        <Slider id="il-lv-rho" label="세정수 밀도" value={rho} min={950} max={1200} step={5} unit="kg/m³" onChange={setRho} fmt={(v) => f(v, 0)} />
        <Slider id="il-lv-foam" label="거품 두께" value={foam} min={0} max={0.3} step={0.01} unit="m" onChange={setFoam} fmt={(v) => f(v, 2)} />
        <Slider id="il-lv-leg" label="L 측 관에 고인 물" value={leg} min={0} max={0.5} step={0.01} unit="m" onChange={setLeg} fmt={(v) => f(v, 2)} />
        <Slider id="il-lv-air" label="탱크 위 공기 온도" value={tAir} min={0} max={60} step={1} unit="°C" onChange={setAir} />
        <Slider id="il-lv-ll" label="LL 정지 설정(차압식 지시)" value={ll} min={0.1} max={0.8} step={0.01} unit="m" onChange={setLl} fmt={(v) => f(v, 2)} />
      </fieldset>
      {r.ok && (
        <>
          <Out items={[{ k: 'LL 이 실제로 걸리는 높이', v: f(r.llActual, 3), u: 'm', id: 'il-lv-ll' }, { k: '설정과 차이', v: sf((r.llActual - ll) * 100, 1), u: 'cm' }]} />
          <p className="il-say small">{r.steps.ll[2]}. 밀도가 오르면 차압식은 «물이 더 있다»고 말해 낮은 쪽 보호가 늦어지고, HH 는 일찍 걸려요.</p>
          <Steps steps={[...r.steps.dp.map((l) => `차압식: ${l}`), ...r.steps.us.map((l) => `초음파: ${l}`), ...r.steps.ll.map((l) => `LL: ${l}`)]}
            formula="h = ΔP ÷ (ρ g) · 초음파 거리 = 빠르기 × 시간 ÷ 2 · 소리 빠르기 c = √(γRT/M)" />
          <p className="muted small">밀도 보정: 높이 차 0.50 m 인 두 탭의 압력 차가 5.15 kPa 면 ρ = 5,150 ÷ (9.80665 × 0.50) ≈ {f(densityFromTaps(5150, 0.5), 0)} kg/m³ (IN09).</p>
        </>
      )}
    </section>
  );
}

function TankFig({ h, foam, dp, us, radar, ll, llAct, leg }: { h: number; foam: number; dp: number; us: number; radar: number; ll: number; llAct: number; leg: number }) {
  const X = 92, W = 138, TOP = 20, BOT = 200; // 2.0 m 가 TOP~BOT
  const y = (m: number) => BOT - (Math.min(MOUNT, Math.max(0, m)) / MOUNT) * (BOT - TOP);
  // 세 계기 값이 비슷하면 글자가 겹친다 — 높이 순으로 놓고 13 px 씩 벌린다(눈금선은 제자리)
  const marks = [
    { m: dp, label: '차압식', color: COL.d },
    { m: us, label: '초음파', color: COL.b },
    { m: radar, label: '레이더', color: COL.c },
  ].map((k) => ({ ...k, ty: y(k.m) + 4 })).sort((a, b) => a.ty - b.ty);
  for (let k = 1; k < marks.length; k++) marks[k].ty = Math.max(marks[k].ty, marks[k - 1].ty + 13);
  const over = marks[marks.length - 1].ty - (BOT + 4);
  if (over > 0) marks.forEach((k) => { k.ty -= over; });
  const llY = Math.min(y(llAct) - 5, BOT - 22); // 차압 상자(바닥 왼쪽)와 겹치지 않게
  return (
    <figure className="il-fig">
      <svg viewBox="0 0 340 230" className="il-chart" role="img"
        aria-label={`탱크 그림. 실제 액면 ${f(h, 2)} m, 거품 ${f(foam, 2)} m. 차압식 ${f(dp, 2)} m, 초음파 ${f(us, 2)} m, 레이더 ${f(radar, 2)} m. LL 실제 ${f(llAct, 2)} m`}>
        <rect x={X} y={TOP} width={W} height={BOT - TOP} fill="#fff" stroke={COL.axis} strokeWidth="2" />
        <rect x={X + 1} y={y(h)} width={W - 2} height={BOT - y(h)} fill="#bfdbfe" />
        {foam > 0 && <rect x={X + 1} y={y(h + foam)} width={W - 2} height={y(h) - y(h + foam)} fill="url(#il-foam)" />}
        <defs>
          <pattern id="il-foam" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#f8fafc" /><circle cx="4" cy="4" r="2.2" fill="#cbd5e1" />
          </pattern>
        </defs>
        <line x1={X} y1={y(h)} x2={X + W} y2={y(h)} stroke={COL.a} strokeWidth="1.5" />
        <text x={X + 6} y={y(h) + 14} fontSize="10.5" fill={COL.ink} fontWeight="700">실제 {f(h, 2)} m</text>
        {/* 초음파 센서 */}
        <rect x={X + W / 2 - 12} y={TOP - 12} width="24" height="10" rx="3" fill={COL.b} />
        <text x={X + W / 2 + 16} y={TOP - 4} fontSize="9.5" fill={COL.b}>초음파</text>
        {/* LL 설정(지시)과 실제로 걸리는 높이 */}
        <line x1={X - 14} y1={y(llAct)} x2={X} y2={y(llAct)} stroke={COL.bad} strokeWidth="2.5" />
        <text x={X - 4} y={llY} fontSize="10" fill={COL.bad} textAnchor="end" fontWeight="700">LL 실제 {f(llAct, 2)}</text>
        <line x1={X} y1={y(ll)} x2={X + 30} y2={y(ll)} stroke={COL.bad} strokeDasharray="3 2" />
        {/* 차압 전송기 */}
        <rect x={X - 30} y={BOT - 14} width="22" height="14" rx="3" fill="#f2f4f7" stroke={COL.muted} />
        <text x={X - 19} y={BOT + 12} fontSize="9.5" textAnchor="middle" fill={COL.muted}>차압</text>
        {leg > 0 && <text x={X - 19} y={BOT + 24} fontSize="9" textAnchor="middle" fill={COL.muted}>L 관 물 {f(leg, 2)}</text>}
        {marks.map((k) => (
          <g key={k.label}>
            <line x1={X + W} y1={y(k.m)} x2={X + W + 14} y2={y(k.m)} stroke={k.color} strokeWidth="2.5" />
            <text x={X + W + 18} y={k.ty} fontSize="10.5" fill={k.color} fontWeight="700">{k.label} {f(k.m, 2)}</text>
          </g>
        ))}
        <text x={X + W / 2} y={BOT + 16} fontSize="10" textAnchor="middle" fill={COL.muted}>바닥 0 m · 센서 {MOUNT} m</text>
      </svg>
    </figure>
  );
}
