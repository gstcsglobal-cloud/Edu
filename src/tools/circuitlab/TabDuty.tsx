// 탭 — 듀티비–온도 (EL19·IN14): 시간 비례 SSR + 1차 지연 히터 + 과온 차단기(수동 리셋).
import { useMemo, useState } from 'react';
import { heaterSim, switching } from './physics';
import { f, g } from './fmt';
import { COL, Chips, Fig, Out, Plot, Seg, Slider, Steps, linePath } from './ui';

export default function TabDuty() {
  const [P, setP] = useState(3);         // kW
  const [duty, setDuty] = useState(40);  // %
  const [period, setPeriod] = useState(2);
  const [tau, setTau] = useState(300);
  const [rise, setRise] = useState(300);
  const [cutoff, setCutoff] = useState(250);
  const [ssrShort, setShort] = useState(false);
  const [dev, setDev] = useState<'ssr' | 'mc'>('ssr');
  const tEnd = 5 * tau;
  const r = useMemo(() => heaterSim({ P: P * 1000, duty: duty / 100, period, tau, rise, Ta: 25, cutoff, ssrShort, tEnd }),
    [P, duty, period, tau, rise, cutoff, ssrShort, tEnd]);
  const sw = switching(period, dev === 'mc' ? 1e6 : Infinity);

  const step = Math.max(1, Math.floor(r.pts.length / 600));
  const pts = r.pts.filter((_, i) => i % step === 0).map((p) => ({ x: p.t, y: p.T }));
  const y1 = Math.max(cutoff, 25 + rise) * 1.08;
  const box = { left: 38, top: 14, w: 312, h: 150 };
  const X = (t: number) => box.left + (t / tEnd) * box.w;
  const Y = (T: number) => box.top + box.h - (T / y1) * box.h;
  const tail = r.pts.filter((p) => p.t >= tEnd - period).map((p) => p.T); // 마지막 한 주기
  const lastT = r.pts[r.pts.length - 1].T;

  return (
    <section className="cl-sec" aria-labelledby="cl-duty-h">
      <h2 id="cl-duty-h" className="cl-h">켜는 시간의 비율로 온도를 맞춘다</h2>
      <Chips items={[
        { label: '3 kW · 2 s 중 0.8 s', sub: 'EL19 → 40 % · 1.2 kW', on: () => { setP(3); setDuty(40); setPeriod(2); setShort(false); setDev('ssr'); } },
        { label: '주기를 60 s 로', sub: '출렁임이 커져요', on: () => { setPeriod(60); setShort(false); } },
        { label: '접촉기 10 s 주기', sub: 'EL19 → 하루 8,640회 · 약 116일', on: () => { setDev('mc'); setPeriod(10); setShort(false); } },
        { label: 'SSR 단락 고장', sub: 'EL19 현장 → 과온 차단', on: () => { setShort(true); setDev('ssr'); } },
      ]} />
      <Fig caption={r.tripAt !== null ? `과온 차단기가 ${f(r.tripAt, 0)} s 에 끊었어요 — 수동 리셋 전엔 다시 켜지지 않아요.` : `평균 온도 ≈ 25 + ${f(duty / 100, 2)} × ${rise} = ${f(r.Tmean, 0)} °C 근처에서 주기마다 출렁여요.`}>
        <Plot box={box} x0={0} x1={tEnd} y0={0} y1={y1} label="히터 온도 곡선"
          xTicks={[0, 1, 2, 3, 4, 5].map((k) => ({ v: k * tau, t: f(k * tau, 0) }))}
          yTicks={[0, 100, 200, 300, 400].filter((v) => v <= y1).map((v) => ({ v, t: String(v) }))}
          xLabel="시간 s" yLabel="온도 °C">
          <line x1={box.left} x2={box.left + box.w} y1={Y(cutoff)} y2={Y(cutoff)} stroke={COL.red} strokeDasharray="5 3" />
          <text x={box.left + box.w - 2} y={Y(cutoff) - 4} fontSize={9.5} textAnchor="end" fill={COL.red} fontWeight={700}>과온 차단 {cutoff} °C</text>
          <path d={linePath(pts, box, 0, tEnd, 0, y1)} fill="none" stroke={COL.b} strokeWidth={2.2} />
          {r.tripAt !== null && <line x1={X(r.tripAt)} x2={X(r.tripAt)} y1={box.top} y2={box.top + box.h} stroke={COL.red} />}
        </Plot>
      </Fig>
      <Slider label="듀티비(켬 비율)" unit="%" value={duty} min={0} max={100} step={1} onChange={setDuty} hint={`주기 ${f(period, 0)} s 중 ${f((period * duty) / 100, 2)} s 켬`} />
      <Slider label="주기" unit="s" value={period} min={1} max={120} step={1} onChange={setPeriod} />
      <Slider label="정격 출력" unit="kW" value={P} min={0.5} max={10} step={0.5} onChange={setP} />
      <details className="cl-more">
        <summary>히터·보호 설정(설명용 숫자)</summary>
        <Slider label="열 시상수 τ" unit="s" value={tau} min={30} max={900} step={10} onChange={setTau} />
        <Slider label="100 % 로 계속 켜면 오르는 폭" unit="K" value={rise} min={50} max={500} step={10} onChange={setRise} />
        <Slider label="과온 차단 설정" unit="°C" value={cutoff} min={60} max={500} step={5} onChange={setCutoff} />
      </details>
      <Seg label="켜고 끄는 장치" value={dev} onChange={setDev} options={[{ v: 'ssr', label: 'SSR(반도체)' }, { v: 'mc', label: '전자 접촉기' }]} />
      <button type="button" className={`btn btn-wide${ssrShort ? ' btn-primary' : ''}`} aria-pressed={ssrShort} onClick={() => setShort((s) => !s)}>
        {ssrShort ? 'SSR 단락 고장 넣음 — 눌러서 빼기' : 'SSR 단락 고장 넣기(켜진 채 붙음)'}
      </button>
      <Out items={[
        { k: '평균 출력', v: `${g((P * duty) / 100, 3)} kW`, sub: `${f(P, 1)} × ${f(duty / 100, 2)}`, id: 'cl-duty-p' },
        { k: '정상 평균 온도', v: `${f(r.Tmean, 0)} °C`, sub: ssrShort ? '고장 땐 의미 없음' : '' },
        { k: '출렁임(꼭대기−바닥)', v: `${f(r.ripple, 1)} K`, sub: tail.length && r.tripAt === null ? `그림 마지막 주기 ${f(Math.max(...tail) - Math.min(...tail), 1)} K` : '' },
        { k: dev === 'mc' ? '접점 수명(100만 회)' : '하루 개폐', v: dev === 'mc' ? `약 ${f(sw.days, 0)}일` : `${f(sw.perDay, 0)}회`, sub: dev === 'mc' ? `하루 ${f(sw.perDay, 0)}회` : '닳는 접점 없음' },
      ]} />
      <p className={`small cl-p ${r.tripAt !== null ? 'warn' : ''}`}>
        {ssrShort
          ? (r.tripAt !== null ? `SSR 이 붙으면 제어기가 꺼도 계속 데워요. 마지막 방어선은 제어와 따로 보고 따로 끊는 과온 차단기(수동 리셋)예요 — ${f(r.tripAt, 0)} s 에 끊었고 지금 ${f(lastT, 0)} °C 로 내려가는 중.` : `과온 차단 설정(${cutoff} °C)이 히터가 갈 수 있는 끝 온도(${f(25 + rise, 0)} °C)보다 높아 끊지 못해요 — 설정을 확인해요.`)
          : '듀티비를 바꾸면 평균 온도가, 주기를 바꾸면 출렁임이 바뀌어요. 주기는 열 시상수보다 훨씬 짧게(IN14).'}
      </p>
      <Steps lines={[
        `듀티비 = 켠 시간 ÷ 주기 = ${f((period * duty) / 100, 2)} ÷ ${f(period, 0)} = ${f(duty / 100, 2)}`,
        `평균 출력 = 정격 × 듀티비 = ${f(P, 1)} × ${f(duty / 100, 2)} = ${g((P * duty) / 100, 3)} kW`,
        `정상 평균 온도 = 주변 25 °C + 듀티비 × 오르는 폭 = 25 + ${f(duty / 100, 2)} × ${rise} = ${f(r.Tmean, 0)} °C`,
        `출렁임 = 폭 × (1 − e^(−DT/τ))(1 − e^(−(1−D)T/τ)) ÷ (1 − e^(−T/τ)) = ${f(r.ripple, 2)} K (주기 T ≪ τ 이면 ≈ 폭 × D(1−D) × T ÷ τ)`,
        `개폐 횟수 = 86,400 ÷ ${f(period, 0)} = ${f(sw.perDay, 0)}회/일${dev === 'mc' ? ` → 100만 회 ÷ ${f(sw.perDay, 0)} ≈ ${f(sw.days, 0)}일` : ''}`,
      ]} />
      <p className="small cl-p">닫힌 고리(측정 온도로 듀티비를 자동으로 바꾸기)는 <a href="#/tool/pid">PID 제어 시뮬레이터</a>에서 해 보세요 — 그 «출력 %»가 여기 듀티비예요.</p>
      <p className="small muted cl-p">과온 차단기·접촉기 같은 보호 장치의 설정·우회는 사이트 절차와 제조사 매뉴얼이 우선이에요(EL19·EL25).</p>
    </section>
  );
}
