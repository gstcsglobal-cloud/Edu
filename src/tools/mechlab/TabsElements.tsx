// 토크–축력(MD15) · 베어링 수명·호칭 번호(MD18) · 기어비(MD19) · O링 압축률(MD21)
import { useState } from 'react';
import { GRADES, THREADS, bearingLife, boltTorque, decodeBearing, gear, jointLoad, oring, stressArea } from './elements';
import { n } from './fmt';
import { COL, Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, Verdict, useDraft } from './ui';

// ─────────────────────────── 볼트 ───────────────────────────
export function TabBolt() {
  const [mode, setMode] = useState<'F2T' | 'T2F'>('F2T');
  const [size, setSize] = useState(10);
  const [grade, setGrade] = useState('8.8');
  const x = useDraft({ K: 0.2, F: 20, T: 40 });
  const th = THREADS.find((t) => t.d === size)!;
  const As = stressArea(th.d, th.p);
  const G = GRADES.find((q) => q.id === grade)!;
  const r = boltTorque({ mode, d: th.d, As, K: x.v.K, F: x.v.F * 1000, T: x.v.T, sy: G.sy });
  const j = useDraft({ Fi: 20, P: 8, kb: 232, km: 696 });
  const C = j.v.kb / (j.v.kb + j.v.km);
  const jr = jointLoad(j.v.Fi, j.v.P, C);
  const ld = (m: 'F2T' | 'T2F', d: number, v: Partial<typeof x.v>) => { setMode(m); setSize(d); setGrade('8.8'); x.load(v); };
  return (
    <>
      <Sec id="ml-bt-h" title="토크 ↔ 축력 — T = K · d · F">
        <Presets items={[
          { label: 'M10 · 20 kN · K 0.2', sub: 'MD15 → 40 N·m · 344.8 MPa (54 %)', on: () => ld('F2T', 10, { K: 0.2, F: 20 }) },
          { label: '40 N·m 인데 윤활 K 0.10', sub: 'MD15 풀이 ① → 40 kN · 689.7 MPa', on: () => ld('T2F', 10, { K: 0.1, T: 40 }) },
          { label: 'M12 · 30 kN · K 0.2', sub: 'MD15 q3 → 72 N·m', on: () => ld('F2T', 12, { K: 0.2, F: 30 }) },
          { label: '40 N·m · K 0.15', sub: 'MD15 q5 → 26.7 kN', on: () => ld('T2F', 10, { K: 0.15, T: 40 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>볼트</legend>
          <Seg label="크기" value={size} onChange={setSize} options={THREADS.map((t) => ({ v: t.d, label: `M${t.d}` }))} cols={4} />
          <p className="muted small ml-p">M{th.d} × {th.p} (보통 나사) · 유효 단면적 Aₛ = {n(As, 1)} mm² (ISO 898-1 식)</p>
          <Seg label="강도 구분" value={grade} onChange={setGrade} options={GRADES.map((q) => ({ v: q.id, label: `${q.id} (항복 ${n(q.sy, 0)})` }))} cols={3} />
          <Seg label="무엇을 구하나" value={mode} onChange={setMode} options={[{ v: 'F2T', label: '축력 → 토크' }, { v: 'T2F', label: '토크 → 축력' }]} />
          <div className="conv-row2">
            {mode === 'F2T' ? <NumField id="ml-bt-f" label="목표 축력 F" unit="kN" value={x.d.F} onChange={x.set('F')} />
              : <NumField id="ml-bt-t" label="체결 토크 T" unit="N·m" value={x.d.T} onChange={x.set('T')} />}
            <NumField id="ml-bt-k" label="토크 계수 K" unit="" value={x.d.K} onChange={x.set('K')} />
          </div>
          <p className="muted small ml-p">K 어림: 건조한 강 약 0.2 · 윤활하면 0.10~0.15 (가정값 — 체결 토크표·절차가 우선)</p>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label={mode === 'F2T' ? '체결 토크 T' : '볼트 축력 F'} value={mode === 'F2T' ? n(r.T, 1) : n(r.F / 1000, 1)} unit={mode === 'F2T' ? 'N·m' : 'kN'}
              testId="ml-bt-hero" tone={r.ratio > 1 ? 'bad' : undefined} sub={`볼트 응력 ${n(r.sigma, 1)} MPa = 항복의 ${n(r.ratio * 100, 0)} %`} />
            <div className="ml-bar" role="img" aria-label={`항복의 ${n(r.ratio * 100, 0)} %`}>
              <div className="ml-bar-fill" style={{ width: `${Math.min(100, r.ratio * 100)}%`, background: r.ratio > 1 ? '#dc2626' : r.ratio > 0.9 ? '#f59e0b' : COL.a }} />
              <span className="ml-bar-mark" style={{ left: '100%' }} />
            </div>
            <Verdict ok={r.ratio <= 0.9}>{r.ratio > 1 ? '항복을 넘어요 — 볼트가 영구히 늘어나 풀림·파단 위험.' : r.ratio > 0.9 ? '항복에 너무 가까워요.' : '항복 아래예요.'}</Verdict>
            <Steps steps={r.steps} formula="T = K × d × F (d 는 호칭 지름, m) · σ = F ÷ Aₛ" />
          </>
        )}
      </Sec>
      <Sec id="ml-jt-h" title="외력이 걸린 체결부 — 볼트는 얼마나 더 받나">
        <Presets items={[{ label: '예압 20 kN · 외력 8 kN · k_m = 3 k_b', sub: 'MD15 풀이 ② → 22 / 14 kN · 분리 26.7 kN', on: () => j.load({ Fi: 20, P: 8, kb: 232, km: 696 }) }]} />
        <fieldset className="conv-box">
          <legend>체결부</legend>
          <div className="conv-row2">
            <NumField id="ml-jt-fi" label="초기 축력 F_i" unit="kN" value={j.d.Fi} onChange={j.set('Fi')} />
            <NumField id="ml-jt-p" label="벌리는 외력 P" unit="kN" value={j.d.P} onChange={j.set('P')} />
            <NumField id="ml-jt-kb" label="볼트 강성 k_b" unit="kN/mm" value={j.d.kb} onChange={j.set('kb')} />
            <NumField id="ml-jt-km" label="부재 강성 k_m" unit="kN/mm" value={j.d.km} onChange={j.set('km')} />
          </div>
          <p className="muted small ml-p">하중 분담률 C = k_b ÷ (k_b + k_m) = {n(C, 3)}</p>
        </fieldset>
        {!jr.ok ? <Errors errors={jr.errors} /> : (
          <>
            <Out items={[{ k: '볼트 힘', v: n(jr.Fb, 1), u: 'kN', id: 'ml-jt-fb' }, { k: '부재 압축', v: n(jr.Fm, 1), u: 'kN' }, { k: '벌어지는 외력', v: n(jr.Psep, 1), u: 'kN' }, { k: '볼트 진폭', v: n(jr.dFa, 2), u: 'kN' }]} />
            <Verdict ok={jr.Fm > 0}>{jr.Fm > 0 ? '부재가 아직 눌려 있어요 — 새지 않아요.' : '벌어졌어요 — 외력이 볼트에 전부 걸리고 새요.'}</Verdict>
            <Steps steps={jr.steps} formula="F_b = F_i + C·P · F_m = F_i − (1 − C)·P · C = k_b ÷ (k_b + k_m)" />
          </>
        )}
      </Sec>
    </>
  );
}

// ─────────────────────────── 베어링 ───────────────────────────
export function TabBearing() {
  const [p, setP] = useState<3 | 3.333>(3);
  const x = useDraft({ C: 14000, Fr: 1400, Fa: 0, X: 0.56, Y: 1.5, rpm: 1800 });
  const r = bearingLife({ ...x.v, Fa: x.v.Fa > 0 ? x.v.Fa : 0, p });
  const [code, setCode] = useState('6205ZZ C3');
  const dec = decodeBearing(code);
  const ld = (pp: 3 | 3.333, v: Partial<typeof x.v>) => { setP(pp); x.load({ Fa: 0, ...v }); };
  return (
    <>
      <Sec id="ml-br-h" title="베어링 수명 L₁₀ — 하중 2배면 수명 1/8">
        <Presets items={[
          { label: 'C 14 kN · P 1.4 kN · 1,800 rpm', sub: 'MD18 풀이 ① → 9,259 h', on: () => ld(3, { C: 14000, Fr: 1400, rpm: 1800 }) },
          { label: '하중 2배 (2.8 kN)', sub: 'MD18 → 1,157 h (1/8)', on: () => ld(3, { C: 14000, Fr: 2800, rpm: 1800 }) },
          { label: 'C 20 · P 4 kN · 1,500 rpm', sub: 'MD18 q4 → 1,389 h', on: () => ld(3, { C: 20000, Fr: 4000, rpm: 1500 }) },
          { label: 'Fr 3,000 · Fa 1,000 N', sub: 'MD18 → P 3,180 N', on: () => ld(3, { Fr: 3000, Fa: 1000, X: 0.56, Y: 1.5 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>베어링과 하중</legend>
          <Seg label="종류" value={p} onChange={setP} options={[{ v: 3, label: '볼 (p = 3)' }, { v: 3.333, label: '롤러 (p = 10/3)' }]} />
          <div className="conv-row2">
            <NumField id="ml-br-c" label="기본 동정격 하중 C" unit="N" value={x.d.C} onChange={x.set('C')} />
            <NumField id="ml-br-n" label="회전수" unit="rpm" value={x.d.rpm} onChange={x.set('rpm')} />
            <NumField id="ml-br-fr" label="레이디얼 Fr" unit="N" value={x.d.Fr} onChange={x.set('Fr')} />
            <NumField id="ml-br-fa" label="축 방향 Fa (없으면 0)" unit="N" value={x.d.Fa} onChange={x.set('Fa')} />
            {x.v.Fa > 0 && <>
              <NumField id="ml-br-x" label="X (카탈로그)" unit="" value={x.d.X} onChange={x.set('X')} />
              <NumField id="ml-br-y" label="Y (카탈로그)" unit="" value={x.d.Y} onChange={x.set('Y')} />
            </>}
          </div>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="정격 수명 L₁₀h (90 % 가 이 이상 견딤)" value={n(r.L10h, 0)} unit="h" testId="ml-br-h" sub={`연속 운전 약 ${n(r.L10h / 8760, 2)}년 · ${n(r.L10, 0)} × 10⁶ 회전`} />
            <Steps steps={r.steps} formula="L₁₀ = (C ÷ P)^p × 10⁶ 회전 · L₁₀h = L₁₀ ÷ (60 n)" />
          </>
        )}
      </Sec>
      <Sec id="ml-bc-h" title="호칭 번호 해독기">
        <label className="conv-field" htmlFor="ml-bc-in">
          <span className="calc-label">베어링 번호</span>
          <span className="conv-input-wrap"><input id="ml-bc-in" className="sim-input conv-input" type="text" value={code} autoCapitalize="characters" onChange={(e) => setCode(e.target.value)} /></span>
        </label>
        <div className="calc-presets ml-presets ml-codes" aria-label="번호 예">
          {['6205ZZ C3', '6308', '6202-2RS', '608ZZ', 'NU205E', '30205', '7205B', '62/22'].map((c) => (
            <button key={c} type="button" className="chip-btn" onClick={() => setCode(c)}><span>{c}</span></button>
          ))}
        </div>
        {!dec.ok ? <Errors errors={dec.errors} /> : (
          <dl className="ml-dec">
            <div><dt>형식</dt><dd>{dec.type}</dd></div>
            {dec.series && <div><dt>치수 계열</dt><dd>{dec.series} — 같은 안지름에서 바깥지름·폭의 «체급»</dd></div>}
            <div><dt>안지름</dt><dd data-testid="ml-bc-bore"><b>{dec.bore} mm</b> · {dec.boreWhy}</dd></div>
            {dec.suffix.map((s, i) => <div key={i}><dt>{s.code}</dt><dd>{s.mean}</dd></div>)}
          </dl>
        )}
        <p className="muted small ml-p">바깥지름·폭은 계열 표(ISO 15)를 봐요 — 예: 6205 는 25 × 52 × 15 mm. 교체 땐 뒤 기호(실·틈새·케이지)까지 같은지 확인.</p>
      </Sec>
    </>
  );
}

// ─────────────────────────── 기어 ───────────────────────────
export function TabGear() {
  const x = useDraft({ m: 2, z1: 20, z2: 60, N1: 1750, T1: 0, eta: 0.98, b: 0, Y: 0.32, alpha: 20 });
  const r = gear(x.v);
  return (
    <Sec id="ml-gr-h" title="기어비 — 잇수가 속도와 토크를 바꾼다">
      <Presets items={[
        { label: 'm 2 · 20 / 60 · 1,750 rpm', sub: 'MD19 풀이 ① → i 3 · 583.3 rpm · a 80', on: () => x.load({ m: 2, z1: 20, z2: 60, N1: 1750, T1: 0, b: 0 }) },
        { label: 'T 20 N·m · 1,800 rpm · b 20', sub: 'MD19 풀이 ② → 1,000 N · 78.1 MPa · 600 Hz', on: () => x.load({ m: 2, z1: 20, z2: 60, N1: 1800, T1: 20, b: 20, Y: 0.32 }) },
        { label: '15 / 45 · 1,800 rpm', sub: 'MD19 q1 → 600 rpm', on: () => x.load({ z1: 15, z2: 45, N1: 1800, T1: 0 }) },
        { label: '피니언 14개', sub: '언더컷 경고 (17개 미만)', on: () => x.load({ z1: 14, z2: 42 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>기어 한 쌍</legend>
        <div className="conv-row2">
          <NumField id="ml-gr-m" label="모듈 m" unit="mm" value={x.d.m} onChange={x.set('m')} />
          <NumField id="ml-gr-a" label="압력각 α" unit="°" value={x.d.alpha} onChange={x.set('alpha')} />
          <NumField id="ml-gr-z1" label="구동(피니언) 잇수 z₁" unit="개" value={x.d.z1} onChange={x.set('z1')} />
          <NumField id="ml-gr-z2" label="피동(기어) 잇수 z₂" unit="개" value={x.d.z2} onChange={x.set('z2')} />
          <NumField id="ml-gr-n1" label="구동 회전수 N₁" unit="rpm" value={x.d.N1} onChange={x.set('N1')} />
          <NumField id="ml-gr-t1" label="구동 토크 T₁ (선택)" unit="N·m" value={x.d.T1} onChange={x.set('T1')} />
          <NumField id="ml-gr-eta" label="효율 η" unit="" value={x.d.eta} onChange={x.set('eta')} />
          <NumField id="ml-gr-b" label="이 폭 b (굽힘, 선택)" unit="mm" value={x.d.b} onChange={x.set('b')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <GearFig d1={r.d1} d2={r.d2} z1={x.v.z1} z2={x.v.z2} N1={x.v.N1} N2={r.N2} />
          <Hero label="피동 회전수 N₂" value={n(r.N2, 1)} unit="rpm" testId="ml-gr-n2" sub={`기어비 i = ${n(r.i, 3).replace(/\.?0+$/, '')} · 중심 거리 ${n(r.a, 1).replace(/\.0$/, '')} mm`} />
          <Out items={[
            { k: '피치원 d₁ / d₂', v: `${n(r.d1, 1).replace(/\.0$/, '')} / ${n(r.d2, 1).replace(/\.0$/, '')}`, u: 'mm' },
            { k: '맞물림 주파수 GMF', v: n(r.gmf, 1).replace(/\.0$/, ''), u: 'Hz', id: 'ml-gr-gmf' },
            ...(r.T2 !== undefined ? [{ k: '출력 토크 T₂', v: n(r.T2, 1), u: 'N·m' }, { k: '접선력 F_t', v: n(r.Ft!, 0), u: 'N' }] : [{ k: '피치원 속도', v: n(r.v, 3), u: 'm/s' }, { k: '바깥 지름 d_a1', v: n(r.da1, 1).replace(/\.0$/, ''), u: 'mm' }]),
          ]} />
          {x.v.z1 < Math.floor(r.zmin) && <Verdict ok={false}>피니언 {x.v.z1}개는 언더컷 한계({n(r.zmin, 1)})보다 적어요 — 이뿌리가 깎여 약해져요.</Verdict>}
          <Steps steps={r.steps} formula="i = z₂ ÷ z₁ = N₁ ÷ N₂ · d = m z · a = (d₁ + d₂) ÷ 2 · GMF = z × N/60" />
          <p className="muted small ml-p">GMF 와 옆 띠(축 회전 간격)는 진동 스펙트럼에서 기어 상태를 보는 단서예요 — <a href="#/tool/waves">파형 실험실</a>에서 사인파·고조파를 함께 보세요.</p>
        </>
      )}
    </Sec>
  );
}

function GearFig({ d1, d2, z1, z2, N1, N2 }: { d1: number; d2: number; z1: number; z2: number; N1: number; N2: number }) {
  const total = d1 + d2, k = 300 / total;
  const r1 = (d1 / 2) * k, r2 = (d2 / 2) * k, c1 = 30 + r1, c2 = c1 + r1 + r2, cy = 80;
  const teeth = (cx: number, r: number, z: number, col: string) => {
    const zz = Math.min(Math.max(Math.round(z), 3), 120);
    const pts: string[] = [];
    for (let i = 0; i < zz * 2; i++) {
      const a = (Math.PI * i) / zz, rr = i % 2 ? r * 0.93 : r * 1.05;
      pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
    }
    return <polygon points={pts.join(' ')} fill={col} fillOpacity={0.15} stroke={col} strokeWidth={1.2} />;
  };
  return (
    <figure className="ml-fig">
      <svg viewBox="0 0 360 165" role="img" aria-label={`기어 그림: 잇수 ${z1}개와 ${z2}개`}>
        {teeth(c1, r1, z1, COL.a)}
        {teeth(c2, r2, z2, COL.b)}
        <circle cx={c1} cy={cy} r={3} fill={COL.ink} /><circle cx={c2} cy={cy} r={3} fill={COL.ink} />
        <text x={c1} y={160} fontSize="9.5" textAnchor="middle" fill={COL.a} fontWeight={700}>z₁ {z1} · {n(N1, 0)} rpm</text>
        <text x={c2} y={160} fontSize="9.5" textAnchor="middle" fill={COL.b} fontWeight={700}>z₂ {z2} · {n(N2, 0)} rpm</text>
      </svg>
    </figure>
  );
}

// ─────────────────────────── O링 ───────────────────────────
export function TabOring() {
  const x = useDraft({ d2: 3.53, h: 2.75, b: 4.8, id: 44, seat: 45.5 });
  const r = oring(x.v);
  return (
    <Sec id="ml-or-h" title="O링 — 얼마나 누르나 · 얼마나 차나 · 얼마나 늘었나">
      <Presets items={[
        { label: '3.53 · 홈 2.75 × 4.80', sub: 'MD21 → 22.1 % · 74.1 %', on: () => x.load({ d2: 3.53, h: 2.75, b: 4.8, id: 44, seat: 45.5 }) },
        { label: '2.62 · 깊이 2.0', sub: 'MD21 q2 → 23.7 %', on: () => x.load({ d2: 2.62, h: 2.0, b: 3.6, id: 0, seat: 0 }) },
        { label: '5.33 · 홈 4.30 × 7.10', sub: 'MD21 q5 → 충전 73.1 %', on: () => x.load({ d2: 5.33, h: 4.3, b: 7.1, id: 0, seat: 0 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>O링과 홈</legend>
        <div className="conv-row2">
          <NumField id="ml-or-d2" label="단면 굵기 d₂" unit="mm" value={x.d.d2} onChange={x.set('d2')} />
          <NumField id="ml-or-h" label="홈 깊이 h (눌린 높이)" unit="mm" value={x.d.h} onChange={x.set('h')} />
          <NumField id="ml-or-b" label="홈 폭 b" unit="mm" value={x.d.b} onChange={x.set('b')} />
          <NumField id="ml-or-id" label="O링 안지름 (늘림, 선택)" unit="mm" value={x.d.id} onChange={x.set('id')} />
          <NumField id="ml-or-seat" label="홈 바닥 지름 (피스톤)" unit="mm" value={x.d.seat} onChange={x.set('seat')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <OringFig d2={x.v.d2} h={x.v.h} b={x.v.b} />
          <Hero label="찌그러짐률 (스퀴즈)" value={n(r.squeeze, 1)} unit="%" testId="ml-or-sq" tone={r.sqOk ? 'ok' : 'bad'} sub={`홈 충전율 ${n(r.fill, 1)} %${r.stretch !== undefined ? ` · 늘림 ${n(r.stretch, 2)} %` : ''}`} />
          <Out items={[
            { k: '찌그러짐 (정적 15~30 %)', v: `${n(r.squeeze, 1)} % ${r.sqOk ? '안' : '밖'}`, id: 'ml-or-sqv' },
            { k: '충전율 (85 % 이하)', v: `${n(r.fill, 1)} % ${r.fillOk ? '안' : '밖'}`, id: 'ml-or-fill' },
            ...(r.stretch !== undefined ? [{ k: '늘림률 (5 % 이하)', v: `${n(r.stretch, 2)} % ${r.stOk ? '안' : '밖'}` }] : []),
          ]} />
          <Verdict ok={r.sqOk && r.fillOk && r.stOk}>{!r.sqOk ? (r.squeeze < 15 ? '덜 눌려 샐 수 있어요.' : '너무 눌려 빨리 납작해져요(영구 줄음).') : !r.fillOk ? '홈이 너무 꽉 차요 — 팽윤·열팽창 때 밀려 잘려요.' : !r.stOk ? '너무 늘렸어요 — 단면이 가늘어져 덜 눌려요.' : '흔한 범위 안이에요.'}</Verdict>
          <Steps steps={r.steps} formula="찌그러짐 = (d₂ − h) ÷ d₂ · 충전율 = (π/4 · d₂²) ÷ (h × b)" />
        </>
      )}
    </Sec>
  );
}

function OringFig({ d2, h, b }: { d2: number; h: number; b: number }) {
  const s = 110 / Math.max(b, d2) / 1.4, x0 = 180 - (b * s) / 2, y0 = 130;
  const area = (Math.PI / 4) * d2 * d2;
  const ew = Math.min(b, area / h / (Math.PI / 4)); // 눌린 타원 폭(넓이 같게)
  return (
    <figure className="ml-fig">
      <svg viewBox="0 0 360 150" role="img" aria-label="눌린 O링 단면과 홈">
        <rect x={20} y={y0 - h * s - 14} width={320} height={14} fill="#e2e8f0" stroke={COL.axis} />
        <path d={`M20 ${y0 - h * s} H${x0} V${y0} H${x0 + b * s} V${y0 - h * s} H340`} fill="none" stroke={COL.ink} strokeWidth={1.4} />
        <circle cx={180} cy={y0 - (d2 * s) / 2} r={(d2 * s) / 2} fill="none" stroke={COL.axis} strokeDasharray="3 3" />
        <ellipse cx={180} cy={y0 - (h * s) / 2} rx={(ew * s) / 2} ry={(h * s) / 2} fill={COL.b} fillOpacity={0.35} stroke={COL.b} />
        <text x={180} y={146} fontSize="9" textAnchor="middle" fill={COL.text}>점선 = 누르기 전 · 주황 = 눌린 모양(넓이 같게 어림)</text>
      </svg>
    </figure>
  );
}
