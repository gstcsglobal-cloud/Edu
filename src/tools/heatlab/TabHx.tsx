// 탭 — 열교환기 LMTD·ε–NTU(TH18) · 승온·냉각 곡선(TH19)
import { useState } from 'react';
import { Cw, hxProfile, lmtdCalc, ntu, lumped, biot, type Arr } from './heat';
import { f, g } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, SeeAlso, Seg, Steps, useDraft } from './ui';

/* ───────────── 열교환기 ───────────── */
export function TabHx() {
  const [mode, setMode] = useState<'lmtd' | 'ntu'>('lmtd');
  const [arr, setArr] = useState<Arr>('counter');
  const o = useDraft({ fh: 48, fc: 40, cph: 4.18, cpc: 4.18, Thi: 35, Tho: 30, Tci: 18, U: 2000, A: 0, Uc: 0, UA: 1455 });
  const Ch = Cw(o.n.fh, o.n.cph), Cc = Cw(o.n.fc, o.n.cpc);
  const rl = mode === 'lmtd' ? lmtdCalc({ arr, Ch, Cc, Thi: o.n.Thi, Tho: o.n.Tho, Tci: o.n.Tci, U: o.n.U, A: o.n.A, Uclean: o.n.Uc }) : undefined;
  const rn = mode === 'ntu' ? ntu(arr, Ch, Cc, o.n.Thi, o.n.Tci, o.n.UA) : undefined;
  const prof = rl?.ok ? hxProfile(arr, Ch, Cc, o.n.Thi, o.n.Tci, rl.Tco, rl.UA) : rn?.ok ? hxProfile(arr, Ch, Cc, o.n.Thi, o.n.Tci, rn.Tco, o.n.UA) : undefined;
  const base = { fh: 48, fc: 40, cph: 4.18, cpc: 4.18, Thi: 35, Tho: 30, Tci: 18, U: 2000, A: 0, Uc: 0, UA: 1455 };
  const pre = (m: 'lmtd' | 'ntu', a: Arr, v: Partial<typeof base>) => { setMode(m); setArr(a); o.load({ ...base, ...v }); };
  return (
    <Sec id="hl-hx" title="열교환기 — 두 장부와 LMTD, 그리고 ε–NTU">
      <Presets items={[
        { label: '새 열교환기(대향류)', sub: 'TH18 풀이 ① → 0.727 m² · UA 1,455', on: () => pre('lmtd', 'counter', {}) },
        { label: '같은 조건, 병류', sub: 'TH18 → LMTD 10.56 (1.09배 넓이)', on: () => pre('lmtd', 'parallel', {}) },
        { label: '출구가 1 K 높아졌다', sub: 'TH18 풀이 ② → UA 73 % · R_f 1.8×10⁻⁴', on: () => pre('lmtd', 'counter', { Tho: 31, U: 0, A: 0.727, Uc: 2000 }) },
        { label: 'PCW 입구 22 °C 가 되면', sub: 'TH18 ε–NTU → 12.79 kW', on: () => pre('ntu', 'counter', { Tci: 22, UA: 16720 / ((12 - 11) / Math.log(12 / 11)) }) },
      ]} />
      <fieldset className="conv-box">
        <legend>무엇을 아나요</legend>
        <Seg label="계산 방식" value={mode} options={[{ v: 'lmtd', label: '출구 온도를 앎(LMTD)' }, { v: 'ntu', label: 'UA 를 앎(ε–NTU)' }]} onChange={setMode} />
        <Seg label="흐름 배치" value={arr} options={[{ v: 'counter', label: '대향류' }, { v: 'parallel', label: '병류' }]} onChange={setArr} />
      </fieldset>
      <fieldset className="conv-box">
        <legend>뜨거운 쪽(예: 세정수)</legend>
        <div className="hl-row3">
          <NumField id="hl-hx-fh" label="유량" unit="L/min" value={o.d.fh} onChange={o.set('fh')} />
          <NumField id="hl-hx-thi" label="입구" unit="°C" value={o.d.Thi} onChange={o.set('Thi')} />
          {mode === 'lmtd' && <NumField id="hl-hx-tho" label="출구" unit="°C" value={o.d.Tho} onChange={o.set('Tho')} />}
          <NumField id="hl-hx-cph" label="c_p" unit="kJ/kg·K" value={o.d.cph} onChange={o.set('cph')} />
        </div>
      </fieldset>
      <fieldset className="conv-box">
        <legend>찬 쪽(예: 냉수·PCW)</legend>
        <div className="hl-row3">
          <NumField id="hl-hx-fc" label="유량" unit="L/min" value={o.d.fc} onChange={o.set('fc')} />
          <NumField id="hl-hx-tci" label="입구" unit="°C" value={o.d.Tci} onChange={o.set('Tci')} />
          <NumField id="hl-hx-cpc" label="c_p" unit="kJ/kg·K" value={o.d.cpc} onChange={o.set('cpc')} />
        </div>
      </fieldset>
      <fieldset className="conv-box">
        <legend>{mode === 'lmtd' ? '넓이·U (아는 것만)' : 'UA'}</legend>
        {mode === 'lmtd' ? (
          <div className="hl-row3">
            <NumField id="hl-hx-u" label="설계 U" unit="W/m²K" value={o.d.U} onChange={o.set('U')} />
            <NumField id="hl-hx-a" label="실제 넓이 A" unit="m²" value={o.d.A} onChange={o.set('A')} />
            <NumField id="hl-hx-uc" label="새것 U" unit="W/m²K" value={o.d.Uc} onChange={o.set('Uc')} />
          </div>
        ) : <NumField id="hl-hx-ua" label="UA" unit="W/K" value={o.d.UA} onChange={o.set('UA')} />}
      </fieldset>
      {rl && (!rl.ok ? <Errors errors={rl.errors} /> : (
        <>
          <Hero label="LMTD" value={f(rl.lmtd, 2)} unit="K" sub={`Q ${g(rl.Q, 4)} kW · UA ${f(rl.UA, 0)} W/K${rl.Aneed ? ` · 필요 넓이 ${g(rl.Aneed, 3)} m²` : ''}`} testId="hl-hx-lmtd" />
          {prof && <HxFig p={prof} arr={arr} />}
          <Out items={[
            { k: '찬 쪽 출구', v: f(rl.Tco, 1), u: '°C' }, { k: 'ΔT₁ / ΔT₂', v: `${f(rl.d1, 2)} / ${f(rl.d2, 2)}`, u: 'K' },
            ...(rl.Ueff ? [{ k: '지금 U', v: f(rl.Ueff, 0), u: 'W/m²K' }] : []),
            ...(rl.Rf ? [{ k: '오염 저항 R_f', v: g(rl.Rf, 2), u: 'm²K/W', id: 'hl-hx-rf' }] : []),
          ]} />
          <Steps steps={rl.steps} formula="Q = C_h ΔT_h = C_c ΔT_c = UA × LMTD,   LMTD = (ΔT₁ − ΔT₂)/ln(ΔT₁/ΔT₂)" />
        </>
      ))}
      {rn && (!rn.ok ? <Errors errors={rn.errors} /> : (
        <>
          <Hero label="전달되는 열" value={g(rn.Q, 4)} unit="kW" sub={`ε ${f(rn.eps, 3)} · NTU ${f(rn.NTU, 3)} · 출구 ${f(rn.Tho, 1)} / ${f(rn.Tco, 1)} °C`} testId="hl-hx-q" />
          {prof && <HxFig p={prof} arr={arr} />}
          <Steps steps={rn.steps} formula="ε = Q / Q_max,   Q_max = C_min (T_h,in − T_c,in),   NTU = UA / C_min" />
        </>
      ))}
    </Sec>
  );
}

function HxFig({ p, arr }: { p: ReturnType<typeof hxProfile>; arr: Arr }) {
  const W = 340, H = 180, L = 34, R = 34, T = 14, B = 26;
  const all = [...p.Th, ...p.Tc];
  const lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.1 || 1;
  const X = (a: number) => L + a * (W - L - R);
  const Y = (t: number) => T + (1 - (t - lo + pad) / (hi - lo + 2 * pad)) * (H - T - B);
  const line = (ts: number[]) => ts.map((t, i) => `${i ? 'L' : 'M'}${X(p.a[i]).toFixed(1)},${Y(t).toFixed(1)}`).join(' ');
  const n = p.a.length - 1;
  return (
    <figure className="hl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${arr === 'counter' ? '대향류' : '병류'} 온도 곡선: 뜨거운 쪽 ${f(p.Th[0], 1)} → ${f(p.Th[n], 1)} °C, 찬 쪽 ${arr === 'counter' ? `${f(p.Tc[n], 1)} → ${f(p.Tc[0], 1)}` : `${f(p.Tc[0], 1)} → ${f(p.Tc[n], 1)}`} °C`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="#5b6472" />
        <path d={line(p.Th)} fill="none" stroke="#b91c1c" strokeWidth="2.5" />
        <path d={line(p.Tc)} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeDasharray="7 3" />
        <text x={L - 3} y={Y(p.Th[0]) + 4} fontSize="10" textAnchor="end" fill="#b91c1c">{f(p.Th[0], 1)}</text>
        <text x={W - R + 3} y={Y(p.Th[n]) + 4} fontSize="10" fill="#b91c1c">{f(p.Th[n], 1)}</text>
        <text x={L - 3} y={Y(p.Tc[0]) + 4} fontSize="10" textAnchor="end" fill="#2563eb">{f(p.Tc[0], 1)}</text>
        <text x={W - R + 3} y={Y(p.Tc[n]) + 4} fontSize="10" fill="#2563eb">{f(p.Tc[n], 1)}</text>
        <text x={X(0.5)} y={Y(p.Th[n / 2]) - 7} fontSize="10" textAnchor="middle" fill="#b91c1c">뜨거운 쪽 →</text>
        <text x={X(0.5)} y={Y(p.Tc[n / 2]) + 14} fontSize="10" textAnchor="middle" fill="#2563eb">{arr === 'counter' ? '← 찬 쪽(거꾸로)' : '찬 쪽 →'}</text>
        <text x={(L + W - R) / 2} y={H - 8} fontSize="10" textAnchor="middle" fill="#5b6472">열교환기 길이(넓이) — 뜨거운 쪽 입구에서</text>
      </svg>
      <figcaption>빨간 실선 = 뜨거운 쪽, 파란 점선 = 찬 쪽 [°C]. 두 선 사이 간격이 그 자리의 온도 차예요.</figcaption>
    </figure>
  );
}

/* ───────────── 승온·냉각 곡선 ───────────── */
export function TabWarmup() {
  const o = useDraft({ m: 20, c: 477, hA: 4, P: 3000, T0: 25, Ta: 25, Tt: 650 });
  const r = lumped({ m: o.n.m, c: o.n.c, hA: o.n.hA, P: o.n.P, T0: o.n.T0, Ta: o.n.Ta, Tt: o.n.Tt });
  const t = useDraft({ tau: 40, T0: 400, Ta: 25, Tt: 50 });
  const rt = lumped({ m: t.n.tau * 60, c: 1, hA: 1, P: 0, T0: t.n.T0, Ta: t.n.Ta, Tt: t.n.Tt });
  const b = useDraft({ h: 10, V: 1000, A: 0.06, k: 60.5 });
  const Lc = b.n.V / 1e6 / b.n.A, Bi = biot(b.n.h, Lc, b.n.k);
  return (
    <>
      <Sec id="hl-wu" title="승온 곡선 — 히터는 채우고 손실은 뺀다">
        <Presets items={[
          { label: '반응관 20 kg, 3 kW 히터', sub: 'TH19 풀이 ① → 650 °C 까지 71.2분', on: () => o.load({ m: 20, c: 477, hA: 4, P: 3000, T0: 25, Ta: 25, Tt: 650 }) },
          { label: '같은 관, 목표 775 °C', sub: 'TH19 q6 → 끝 온도라 닿지 않음', on: () => o.load({ m: 20, c: 477, hA: 4, P: 3000, T0: 25, Ta: 25, Tt: 775 }) },
          { label: '반응관 8 kg 식히기(팬 없음)', sub: 'TH19 풀이 ② → 300→50 °C 30.5분', on: () => o.load({ m: 8, c: 477, hA: 5, P: 0, T0: 300, Ta: 25, Tt: 50 }) },
          { label: '팬으로 hA 3배', sub: 'TH19 풀이 ② → 10.2분', on: () => o.load({ m: 8, c: 477, hA: 15, P: 0, T0: 300, Ta: 25, Tt: 50 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>물체·히터·손실</legend>
          <div className="hl-row3">
            <NumField id="hl-wu-m" label="질량 m" unit="kg" value={o.d.m} onChange={o.set('m')} />
            <NumField id="hl-wu-c" label="비열 c" unit="J/kg·K" value={o.d.c} onChange={o.set('c')} />
            <NumField id="hl-wu-ha" label="손실 hA" unit="W/K" value={o.d.hA} onChange={o.set('hA')} />
          </div>
          <div className="conv-row2">
            <NumField id="hl-wu-p" label="히터 출력 P (식힘 = 0)" unit="W" value={o.d.P} onChange={o.set('P')} />
            <NumField id="hl-wu-tt" label="목표 온도" unit="°C" value={o.d.Tt} onChange={o.set('Tt')} />
          </div>
          <div className="conv-row2">
            <NumField id="hl-wu-t0" label="처음 온도" unit="°C" value={o.d.T0} onChange={o.set('T0')} />
            <NumField id="hl-wu-ta" label="주위 온도" unit="°C" value={o.d.Ta} onChange={o.set('Ta')} />
          </div>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label={r.tReach !== undefined ? '목표까지' : '목표에 닿지 않아요'} value={r.tReach !== undefined ? f(r.tReach / 60, 1) : '—'} unit={r.tReach !== undefined ? '분' : ''}
              sub={`끝 온도 ${f(r.Tf, 1)} °C · τ ${f(r.tau / 60, 2)}분`} tone={r.tReach === undefined ? 'bad' : undefined} testId="hl-wu-t" />
            <CurveFig T={r.T} tau={r.tau} T0={o.n.T0} Tf={r.Tf} Tt={o.n.Tt} tReach={r.tReach} P={o.n.P} mc={r.mc} />
            <Steps steps={r.steps} formula="mc dT/dt = P − hA(T − T_주위)  →  T = T_끝 + (T₀ − T_끝)e^(−t/τ),  τ = mc/hA" />
          </>
        )}
        <SeeAlso items={[{ href: '#/tool/pid', label: 'PID 제어 시뮬레이터', sub: '히터 온도를 ON/OFF·PID 로 붙잡기(IN14–IN17)' }]} />
      </Sec>
      <Sec id="hl-tau" title="τ 만 알 때 — 정비 전 냉각 대기">
        <Presets items={[{ label: 'τ 40분, 400 → 50 °C', sub: 'TH19 → 약 108분', on: () => t.load({ tau: 40, T0: 400, Ta: 25, Tt: 50 }) }]} />
        <fieldset className="conv-box">
          <legend>시정수와 온도</legend>
          <div className="conv-row2">
            <NumField id="hl-tau-t" label="시정수 τ" unit="분" value={t.d.tau} onChange={t.set('tau')} />
            <NumField id="hl-tau-tt" label="목표 온도" unit="°C" value={t.d.Tt} onChange={t.set('Tt')} />
          </div>
          <div className="conv-row2">
            <NumField id="hl-tau-t0" label="처음 온도" unit="°C" value={t.d.T0} onChange={t.set('T0')} />
            <NumField id="hl-tau-ta" label="주위 온도" unit="°C" value={t.d.Ta} onChange={t.set('Ta')} />
          </div>
        </fieldset>
        {!rt.ok ? <Errors errors={rt.errors} /> : rt.tReach === undefined ? <Errors errors={['목표 온도가 처음 온도와 주위 온도 사이에 있어야 해요.']} /> : (
          <Out items={[
            { k: '걸리는 시간', v: f(rt.tReach / 60, 1), u: '분', id: 'hl-tau-out' },
            { k: '(T₀ − T_주위)/(T − T_주위)', v: f((t.n.T0 - t.n.Ta) / (t.n.Tt - t.n.Ta), 3), u: '' },
            { k: '3τ 뒤', v: f(rt.T(3 * rt.tau), 0), u: '°C' },
          ]} />
        )}
      </Sec>
      <Sec id="hl-bi" title="이 방법을 써도 되나 — 비오 수 Bi < 0.1">
        <Presets items={[
          { label: '강 덩어리 10 cm 정육면체, 공기', sub: 'TH19 → Bi 0.0028', on: () => b.load({ h: 10, V: 1000, A: 0.06, k: 60.5 }) },
          { label: '같은 것을 물에(h 1,000)', sub: 'TH19 → Bi 0.28 — 안 맞음', on: () => b.load({ h: 1000, V: 1000, A: 0.06, k: 60.5 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>모양·재료</legend>
          <div className="conv-row2">
            <NumField id="hl-bi-v" label="부피 V" unit="cm³" value={b.d.V} onChange={b.set('V')} />
            <NumField id="hl-bi-a" label="겉넓이 A" unit="m²" value={b.d.A} onChange={b.set('A')} />
          </div>
          <div className="conv-row2">
            <NumField id="hl-bi-h" label="h" unit="W/m²K" value={b.d.h} onChange={b.set('h')} />
            <NumField id="hl-bi-k" label="재료 k" unit="W/m·K" value={b.d.k} onChange={b.set('k')} />
          </div>
        </fieldset>
        {Number.isFinite(Bi) && Bi > 0
          ? <p className="small" role="status">L_c = V ÷ A = {g(Lc, 3)} m → Bi = hL_c/k = {g(b.n.h, 4)} × {g(Lc, 3)} ÷ {g(b.n.k, 4)} ≈ <b>{g(Bi, 2)}</b> — <span className={Bi < 0.1 ? 'hl-ok' : 'hl-bad'}>{Bi < 0.1 ? '0.1 보다 작아 집중 용량법을 써도 돼요' : '0.1 보다 커서 속과 겉 온도 차가 커요 — 이 곡선은 맞지 않아요'}</span></p>
          : <Errors errors={['부피·겉넓이·h·k 를 0보다 크게 넣어 주세요.']} />}
      </Sec>
    </>
  );
}

function CurveFig({ T, tau, T0, Tf, Tt, tReach, P, mc }: { T: (t: number) => number; tau: number; T0: number; Tf: number; Tt: number; tReach?: number; P: number; mc: number }) {
  const W = 340, H = 200, L = 40, R = 12, Tp = 14, B = 28;
  const tEnd = Math.max(5 * tau, (tReach ?? 0) * 1.15);
  const lo = Math.min(T0, Tf, Number.isFinite(Tt) ? Tt : T0), hi = Math.max(T0, Tf, Number.isFinite(Tt) ? Tt : T0);
  const pad = (hi - lo) * 0.08 || 1;
  const X = (t: number) => L + (t / tEnd) * (W - L - R);
  const Y = (v: number) => Tp + (1 - (v - lo + pad) / (hi - lo + 2 * pad)) * (H - Tp - B);
  const pts = Array.from({ length: 81 }, (_, i) => (i / 80) * tEnd);
  const curve = pts.map((t, i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)},${Y(T(t)).toFixed(1)}`).join(' ');
  const tNo = P > 0 ? Math.min(tEnd, (mc * (hi + pad - T0)) / P) : 0;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((s) => s * tEnd);
  return (
    <figure className="hl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`온도-시간 곡선: ${f(T0, 0)} °C 에서 끝 온도 ${f(Tf, 0)} °C 쪽으로, 시정수 ${f(tau / 60, 1)}분${tReach !== undefined ? `, 목표 ${f(Tt, 0)} °C 는 ${f(tReach / 60, 1)}분` : ''}`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="#5b6472" />
        <line x1={L} y1={Tp} x2={L} y2={H - B} stroke="#5b6472" />
        {ticks.map((t) => <text key={t} x={X(t)} y={H - B + 13} fontSize="9.5" textAnchor="middle" fill="#5b6472">{f(t / 60, 0)}</text>)}
        <text x={W - R} y={H - 3} fontSize="9.5" textAnchor="end" fill="#5b6472">시간 [분]</text>
        <line x1={L} y1={Y(Tf)} x2={W - R} y2={Y(Tf)} stroke="#5b6472" strokeDasharray="4 3" />
        <text x={W - R} y={Y(Tf) - 4} fontSize="9.5" textAnchor="end" fill="#5b6472">끝 {f(Tf, 0)} °C</text>
        {Number.isFinite(Tt) && <><line x1={L} y1={Y(Tt)} x2={W - R} y2={Y(Tt)} stroke="#15803d" strokeDasharray="2 3" />
          <text x={L + 3} y={Y(Tt) - 4} fontSize="9.5" fill="#15803d">목표 {f(Tt, 0)} °C</text></>}
        {P > 0 && <line x1={X(0)} y1={Y(T0)} x2={X(tNo)} y2={Y(T0 + (P * tNo) / mc)} stroke="#c2410c" strokeDasharray="6 3" strokeWidth="1.2" />}
        <line x1={X(tau)} y1={H - B} x2={X(tau)} y2={Y(T(tau))} stroke="#2563eb" strokeDasharray="2 2" />
        <text x={X(tau) + 3} y={H - B - 4} fontSize="9.5" fill="#2563eb">τ</text>
        <path d={curve} fill="none" stroke="#b91c1c" strokeWidth="2.5" />
        {tReach !== undefined && <circle cx={X(tReach)} cy={Y(Tt)} r="4.5" fill="#15803d" />}
        <text x={L - 3} y={Y(T0) + 4} fontSize="9.5" textAnchor="end" fill="#1f2937">{f(T0, 0)}</text>
      </svg>
      <figcaption>빨간 곡선 = 온도 [°C]{P > 0 ? ', 주황 점선 = 손실이 없을 때(곧은 선)' : ''}. τ 마다 남은 차이가 37 % 로 줄어요.</figcaption>
    </figure>
  );
}
