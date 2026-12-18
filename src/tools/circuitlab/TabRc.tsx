// 탭 — RC·RL 충방전 (EL07). 계산은 physics.ts 의 transient·flyback.
import { useState } from 'react';
import { flyback, tauPct, transient, type RcMode } from './physics';
import { amp, f, g } from './fmt';
import { COL, Chips, Fig, NumField, Out, Plot, Seg, Slider, Steps, linePath, num } from './ui';

const timeTxt = (s: number) => (s < 1 ? `${g(s * 1000, 3)} ms` : `${g(s, 3)} s`);

export default function TabRc() {
  const [mode, setMode] = useState<RcMode>('rc-charge');
  const [d, setD] = useState({ V: '24', R: '10000', C: '470', L: '0.2', dt: '10' });
  const [k, setK] = useState(1); // 몇 τ 지점
  const set = (key: keyof typeof d) => (s: string) => setD((p) => ({ ...p, [key]: s }));
  const rc = mode.startsWith('rc');
  const V = num(d.V), R = num(d.R), x = rc ? num(d.C) * 1e-6 : num(d.L);
  const okIn = [V, R, x].every((v) => Number.isFinite(v) && v > 0);
  const tr = okIn ? transient(mode, V, R, x) : null;

  const load = (m: RcMode, o: Partial<typeof d>) => { setMode(m); setD((p) => ({ ...p, ...o })); setK(1); };
  const box = { left: 38, top: 16, w: 310, h: 150 };
  const ymax = tr ? (rc ? V : V / R) : 1;
  const unitY = rc ? 'V' : 'A';
  const curve = tr ? Array.from({ length: 121 }, (_, i) => ({ x: (5 * i) / 120, y: tr.at((5 * i) / 120 * tr.tau) })) : [];
  const tNow = tr ? k * tr.tau : 0;
  const vNow = tr ? tr.at(tNow) : 0;
  const Xp = (v: number) => box.left + (v / 5) * box.w;
  const Yp = (v: number) => box.top + box.h - (v / ymax) * box.h;
  const fb = !rc && tr ? flyback(x, V / R, num(d.dt) * 1e-6) : NaN;

  return (
    <section className="cl-sec" aria-labelledby="cl-rc-h">
      <h2 id="cl-rc-h" className="cl-h">커패시터는 물통, 코일은 관성 — 시상수 τ</h2>
      <Chips items={[
        { label: 'RC 10 kΩ · 470 µF · 24 V', sub: 'EL07 풀이 ① → τ 4.7 s', on: () => load('rc-charge', { V: '24', R: '10000', C: '470' }) },
        { label: 'RC 10 kΩ · 100 µF', sub: 'EL07 → τ 1 s', on: () => load('rc-charge', { V: '24', R: '10000', C: '100' }) },
        { label: '코일 0.2 H · 48 Ω · 24 V', sub: 'EL07 풀이 ② → τ 4.17 ms', on: () => load('rl-on', { V: '24', R: '48', L: '0.2', dt: '10' }) },
      ]} />
      <Seg label="회로·동작" value={mode} onChange={setMode} cols={2} options={[
        { v: 'rc-charge', label: 'RC 충전' }, { v: 'rc-discharge', label: 'RC 방전' },
        { v: 'rl-on', label: 'RL 켬' }, { v: 'rl-off', label: 'RL 끔(다이오드로 돎)' },
      ]} />
      <div className="cl-row3">
        <NumField id="cl-rc-v" label="전원" unit="V" value={d.V} onChange={set('V')} />
        <NumField id="cl-rc-r" label="저항 R" unit="Ω" value={d.R} onChange={set('R')} />
        {rc ? <NumField id="cl-rc-c" label="용량 C" unit="µF" value={d.C} onChange={set('C')} />
          : <NumField id="cl-rc-l" label="인덕턴스 L" unit="H" value={d.L} onChange={set('L')} />}
      </div>
      {!tr ? <p className="warn small">전압·저항·{rc ? '용량' : '인덕턴스'}는 0 보다 큰 수로 넣어 주세요.</p> : (
        <>
          <Fig caption={`가로축은 τ 단위 — τ = ${rc ? 'R × C' : 'L ÷ R'} = ${timeTxt(tr.tau)}. 점은 지금 고른 ${k}τ.`}>
            <Plot box={box} x0={0} x1={5} y0={0} y1={ymax} label={`${rc ? '커패시터 전압' : '코일 전류'} 곡선`}
              xTicks={[0, 1, 2, 3, 4, 5].map((v) => ({ v, t: `${v}τ` }))}
              yTicks={[0, 0.5, 1].map((p) => ({ v: p * ymax, t: rc ? f(p * ymax, 1) : f(p * ymax, 3) }))}
              xLabel="시간" yLabel={rc ? '커패시터 전압 V' : '코일 전류 A'}>
              <path d={linePath(curve, box, 0, 5, 0, ymax)} fill="none" stroke={COL.a} strokeWidth={2.5} />
              <line x1={Xp(k)} x2={Xp(k)} y1={box.top} y2={box.top + box.h} stroke={COL.b} strokeDasharray="4 3" />
              <circle cx={Xp(k)} cy={Yp(vNow)} r={5} fill={COL.b} />
              <text x={Math.min(Xp(k) + 6, 300)} y={Math.max(Yp(vNow) - 8, 26)} fontSize={10} fontWeight={700} fill={COL.b}>{rc ? `${f(vNow, 2)} V` : `${f(vNow, 3)} A`}</text>
            </Plot>
          </Fig>
          <Slider label="지점" unit="τ" value={k} min={0} max={5} step={0.1} onChange={setK} hint={`= ${timeTxt(tNow)} 뒤`} />
          <Out items={[
            { k: '시상수 τ', v: timeTxt(tr.tau), id: 'cl-rc-tau' },
            { k: `${f(k, 1)}τ 의 ${rc ? '전압' : '전류'}`, v: rc ? `${f(vNow, 2)} V` : amp(vNow), sub: `${f((vNow / ymax) * 100, 1)} %` },
            { k: '처음 전류', v: amp(tr.i0) },
            { k: rc ? '가득 찼을 때 에너지 ½CV²' : '흐를 때 에너지 ½LI²', v: `${g(tr.energy, 3)} J` },
          ]} />
          {!rc && (
            <div className="conv-box">
              <NumField id="cl-rc-dt" label="전류를 끊는 데 걸린 시간 Δt (다이오드 없음)" unit="µs" value={d.dt} onChange={set('dt')} />
              <p className="small cl-p"><b>역기전력 ≈ L × I ÷ Δt = {f(x, 3)} × {f(V / R, 3)} ÷ {g(num(d.dt) * 1e-6, 3)} s ≈ {Number.isFinite(fb) ? f(fb, 0) : '—'} V</b> — 24 V 코일인데 수천 V 가 튀어 PLC 출력·접점을 상하게 해요. 그래서 코일에 플라이휠 다이오드(또는 RC 스너버)를 달아 전류가 «RL 끔» 곡선처럼 천천히 줄게 해요.</p>
            </div>
          )}
          <Steps lines={[
            rc ? `τ = R × C = ${f(R, 0)} Ω × ${g(x, 4)} F = ${timeTxt(tr.tau)}` : `τ = L ÷ R = ${f(x, 3)} ÷ ${f(R, 1)} = ${timeTxt(tr.tau)}`,
            `1τ ${f(tauPct(1), 1)} % · 2τ ${f(tauPct(2), 1)} % · 3τ ${f(tauPct(3), 1)} % · 4τ ${f(tauPct(4), 1)} % · 5τ ${f(tauPct(5), 1)} % (충전 꼴, 1 − e⁻ⁿ)`,
            mode === 'rc-charge' ? `v(t) = V(1 − e^(−t/τ)) → ${f(k, 1)}τ: ${f(V, 0)} × ${f(1 - Math.exp(-k), 3)} = ${f(vNow, 2)} V`
              : mode === 'rc-discharge' ? `v(t) = V·e^(−t/τ) → ${f(k, 1)}τ: ${f(V, 0)} × ${f(Math.exp(-k), 3)} = ${f(vNow, 2)} V`
              : mode === 'rl-on' ? `i(t) = (V/R)(1 − e^(−t/τ)) → ${f(k, 1)}τ: ${f(V / R, 3)} × ${f(1 - Math.exp(-k), 3)} = ${f(vNow, 3)} A`
              : `i(t) = (V/R)·e^(−t/τ) → ${f(k, 1)}τ: ${f(V / R, 3)} × ${f(Math.exp(-k), 3)} = ${f(vNow, 3)} A`,
            rc ? `에너지 ½CV² = 0.5 × ${g(x, 4)} × ${f(V, 0)}² = ${g(tr.energy, 3)} J` : `에너지 ½LI² = 0.5 × ${f(x, 3)} × ${f(V / R, 3)}² = ${g(tr.energy, 3)} J`,
          ]} />
          {rc && <p className="small muted cl-p">큰 커패시터(인버터 DC 링크)는 전원을 끈 뒤에도 수 분 동안 전압이 남아요 — 정해진 대기 시간과 검전 뒤에 만져요(EL07·SF05).</p>}
        </>
      )}
    </section>
  );
}
