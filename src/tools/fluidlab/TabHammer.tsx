// 탭 — 수격 압력(FL17): 주코프스키 ΔP = ρ a Δv, 임계 닫힘 시간 2L/a, 관 재질로 압력파 속도 a.
import { useState } from 'react';
import { fx, PATM, PIPE_E, waterHammer, waveSpeed } from './fluid';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Select, Steps, useDraft } from './ui';

export default function TabHammer() {
  const [aMode, setAMode] = useState<'pipe' | 'direct'>('direct');
  const [mat, setMat] = useState('steel');
  const s = useDraft({ a: 1200, E: 200, De: 20, K: 2.2, rho: 1000, dv: 1, L: 150, tc: 0, p0: 0.3 });
  const E = mat === 'custom' ? s.n.E : PIPE_E.find((x) => x.id === mat)!.E;
  const aCalc = waveSpeed(s.n.K, s.n.rho, E, s.n.De);
  const a = aMode === 'direct' ? s.n.a : aCalc;
  const r = waterHammer({ rho: s.n.rho, a, dv: s.n.dv, L: s.n.L, tc: s.n.tc, p0MPa: s.n.p0 });
  const load = (m: 'pipe' | 'direct', mt: string, o: Partial<Record<'a' | 'E' | 'De' | 'K' | 'rho' | 'dv' | 'L' | 'tc' | 'p0', number>>) => { setAMode(m); setMat(mt); s.load(o); };

  return (
    <Sec id="fl-wh-h" title="수격 압력 — 갑자기 멈춘 물이 치는 힘">
      <Presets items={[
        { label: 'a 1,200, 1 m/s 멈춤', sub: 'FL17 → 1.2 MPa', on: () => load('direct', 'steel', { a: 1200, dv: 1, L: 150, tc: 0, p0: 0.3 }) },
        { label: '2 m/s, 5초에 닫기', sub: 'FL17 풀이 ① → 0.12 MPa', on: () => load('direct', 'steel', { a: 1200, dv: 2, L: 150, tc: 5, p0: 0.3 }) },
        { label: 'PVC, 1.5 m/s 트립', sub: 'FL17 풀이 ② → 0.56 MPa, 최저 −0.26', on: () => load('direct', 'pvc', { a: 375, dv: 1.5, L: 150, tc: 0, p0: 0.3 }) },
        { label: '관 재질로 a 구하기', sub: 'FL17 강관 D/e 20 → 1,343 m/s', on: () => load('pipe', 'steel', { De: 20, K: 2.2, rho: 1000, dv: 1, L: 150, tc: 0, p0: 0.3 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>압력파 속도 a</legend>
        <Seg label="a 를 무엇으로" value={aMode} onChange={setAMode} options={[{ v: 'direct', label: 'a 직접' }, { v: 'pipe', label: '관 재질로 계산' }]} />
        {aMode === 'direct'
          ? <NumField id="fl-wh-a" label="압력파 속도 a (물 강관 약 1,200~1,400)" unit="m/s" value={s.d.a} onChange={s.set('a')} />
          : (
            <>
              <Select id="fl-wh-mat" label="관 재질" value={mat} onChange={setMat} options={[...PIPE_E.map((x) => ({ v: x.id, label: x.label })), { v: 'custom', label: '탄성 계수 직접' }]} />
              <div className="conv-row2">
                {mat === 'custom' && <NumField id="fl-wh-e" label="관 탄성 계수 E" unit="GPa" value={s.d.E} onChange={s.set('E')} />}
                <NumField id="fl-wh-de" label="안지름 ÷ 두께 D/e" unit="" value={s.d.De} onChange={s.set('De')} />
                <NumField id="fl-wh-k" label="물 체적 탄성 계수 K" unit="GPa" value={s.d.K} onChange={s.set('K')} />
              </div>
              <p className="muted small conv-hint">a = √[(K/ρ) ÷ (1 + K·D/(E·e))] = <b>{fx(aCalc, 0)} m/s</b> (단단한 관이면 √(K/ρ) ≈ 1,483 m/s)</p>
            </>
          )}
      </fieldset>
      <fieldset className="conv-box">
        <legend>흐름과 밸브</legend>
        <div className="conv-row2">
          <NumField id="fl-wh-dv" label="멈춘 유속 Δv" unit="m/s" value={s.d.dv} onChange={s.set('dv')} />
          <NumField id="fl-wh-l" label="밸브까지 관 길이 L" unit="m" value={s.d.L} onChange={s.set('L')} />
        </div>
        <div className="conv-row2">
          <NumField id="fl-wh-tc" label="닫힘 시간 (순간 = 0)" unit="s" value={s.d.tc} onChange={s.set('tc')} />
          <NumField id="fl-wh-p0" label="평소 압력(게이지)" unit="MPa" value={s.d.p0} onChange={s.set('p0')} />
        </div>
        <NumField id="fl-wh-rho" label="밀도" unit="kg/m³" value={s.d.rho} onChange={s.set('rho')} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label={r.fast ? '압력 상승 (급폐쇄 — 주코프스키)' : '압력 상승 (완폐쇄 어림)'} value={fx(r.dP / 1e6, 3)} unit="MPa" testId="fl-wh-dp"
            tone={r.vacuum || r.dP / 1e6 > Math.max(0.1, s.n.p0) ? 'bad' : undefined} sub={`수두 ${fx(r.dH, 1)} m · 평소의 ${s.n.p0 > 0 ? fx(r.dP / 1e6 / s.n.p0, 1) : '—'}배가 더해짐`} />
          <Out items={[
            { k: '임계 닫힘 시간 2L/a', v: fx(r.tcrit, 3), u: 's', id: 'fl-wh-tcrit' },
            { k: '압력파 속도 a', v: fx(a, 0), u: 'm/s' },
            { k: '최고 압력', v: fx(r.pMax, 2), u: 'MPa(g)', id: 'fl-wh-max' },
            { k: '최저 압력', v: fx(r.pMin, 2), u: 'MPa(g)', id: 'fl-wh-min' },
          ]} />
          <PBar p0={s.n.p0} pMax={r.pMax} pMin={r.pMin} />
          {r.vacuum && <p className="warn small" role="status">최저 압력이 절대 0(−{fx(PATM / 1000, 3)} MPa 게이지)보다 낮아요 — 실제로는 물이 증기로 끊어졌다가(수주 분리) 다시 부딪혀 더 큰 충격이 나요. 플라스틱 관은 이 부압에도 약해요(FL17 풀이 ②).</p>}
          <Steps steps={r.steps} formula="ΔP = ρ a Δv (t ≤ 2L/a) · ΔP ≈ 2ρLΔv ÷ t (t > 2L/a)" />
          <p className="muted small conv-hint">관 길이와 원래 압력은 주코프스키 식에 없어요 — «천천히 흐르니 괜찮다»가 통하지 않는 이유(FL17). 2L/a 보다 오래 걸려 닫으면 크게 줄어요.</p>
        </>
      )}
    </Sec>
  );
}

function PBar({ p0, pMax, pMin }: { p0: number; pMax: number; pMin: number }) {
  const W = 340, H = 92, L = 10, R = 10;
  const vac = -PATM / 1000;
  const lo = Math.min(vac, pMin) - 0.05, hi = Math.max(pMax, p0, 0.1) * 1.08;
  const x = (p: number) => L + ((p - lo) / (hi - lo)) * (W - L - R);
  const mark = (p: number, label: string, color: string, yy: number) => (
    <g>
      <line x1={x(p)} x2={x(p)} y1="26" y2="50" stroke={color} strokeWidth="3" />
      <text x={Math.min(W - 34, Math.max(34, x(p)))} y={yy} textAnchor="middle" fontSize="11" fontWeight="700" fill={color}>{label} {fx(p, 2)}</text>
    </g>
  );
  return (
    <figure className="fl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`압력 흔들림: 최저 ${fx(pMin, 2)}, 평소 ${fx(p0, 2)}, 최고 ${fx(pMax, 2)} MPa 게이지`}>
        <rect x={x(lo)} y="32" width={x(vac) - x(lo)} height="12" fill="#fee2e2" />
        <rect x={x(pMin)} y="34" width={Math.max(1, x(pMax) - x(pMin))} height="8" fill="#dbeafe" stroke="#2563eb" />
        <line x1={x(vac)} x2={x(vac)} y1="22" y2="54" stroke="#b91c1c" strokeDasharray="3 2" />
        <text x={x(vac) + 3} y="66" fontSize="9.5" fill="#b91c1c">절대 0</text>
        <line x1={x(0)} x2={x(0)} y1="22" y2="54" stroke="#94a3b8" />
        <text x={x(0) + 3} y="66" fontSize="9.5" fill="#5b6472">대기압</text>
        {mark(pMin, '최저', '#2563eb', 84)}
        {mark(p0, '평소', '#1f2937', 18)}
        {mark(pMax, '최고', '#c2410c', 84)}
      </svg>
      <figcaption className="muted small">압력이 평소 값 위아래로 같은 크기만큼 흔들려요(MPa, 게이지).</figcaption>
    </figure>
  );
}
