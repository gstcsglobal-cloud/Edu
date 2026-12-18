// 탭 — 열전대 회로(IN05): 냉접점 온도·보상·보상 도선 극성 → 지시 오차
import { useState } from 'react';
import { emfK, thermocouple, type TcWiring } from './temp';
import { f, sf } from './fmt';
import { COL, Errors, Hero, Presets, Seg, Slider, Steps } from './ui';

const WIRING: readonly { v: TcWiring; label: string }[] = [
  { v: 'ext', label: '보상 도선 정상' }, { v: 'reversed', label: '극성 반대' },
  { v: 'copper', label: '구리선' }, { v: 'short', label: '단자 근처 단락' },
];

export default function TabTc() {
  const [tHot, setHot] = useState(800);
  const [tHead, setHead] = useState(25);
  const [tTerm, setTerm] = useState(25);
  const [cjcErr, setCjcErr] = useState(0); // 보상 센서 − 실제 단자
  const [cjc, setCjc] = useState(true);
  const [wiring, setWiring] = useState<TcWiring>('ext');
  const tCjc = tTerm + cjcErr;
  const r = thermocouple({ tHot, tHead, tTerm, tCjc, cjc, wiring });
  const set = (o: { hot: number; head: number; term: number; cjcErr: number; cjc: boolean; w: TcWiring }) => {
    setHot(o.hot); setHead(o.head); setTerm(o.term); setCjcErr(o.cjcErr); setCjc(o.cjc); setWiring(o.w);
  };

  return (
    <section className="il-sec" aria-labelledby="il-tc-h">
      <h2 id="il-tc-h" className="il-h">K형 열전대 — «온도 차 저울»의 냉접점</h2>
      <Presets items={[
        { label: '800 °C · 보상 없음', sub: 'IN05 풀이 ① → 약 775.7 °C', on: () => set({ hot: 800, head: 25, term: 25, cjcErr: 0, cjc: false, w: 'ext' }) },
        { label: '단자 35 °C, 보상 센서 25', sub: 'IN05 풀이 ① → 약 790.1 °C', on: () => set({ hot: 800, head: 35, term: 35, cjcErr: -10, cjc: true, w: 'ext' }) },
        { label: '머리 60 °C · 극성 반대', sub: 'IN05 풀이 ② → 약 730.5 °C', on: () => set({ hot: 800, head: 60, term: 25, cjcErr: 0, cjc: true, w: 'reversed' }) },
        { label: '머리 60 °C · 구리선', sub: 'IN05 풀이 ② → 약 765.1 °C', on: () => set({ hot: 800, head: 60, term: 25, cjcErr: 0, cjc: true, w: 'copper' }) },
      ]} />
      <TcFigure tHot={tHot} tHead={tHead} tTerm={tTerm} wiring={wiring} cjc={cjc} tCjc={tCjc} shown={r.ok ? r.indicated : NaN} />
      <fieldset className="conv-box">
        <legend>온도와 결선</legend>
        <Slider id="il-tc-hot" label="측온 접점(공정)" value={tHot} min={0} max={1200} step={5} unit="°C" onChange={setHot} />
        <Slider id="il-tc-head" label="센서 머리(헤드)" value={tHead} min={0} max={150} step={1} unit="°C" onChange={setHead} />
        <Slider id="il-tc-term" label="계기 단자(냉접점)" value={tTerm} min={0} max={60} step={1} unit="°C" onChange={setTerm} />
        <Slider id="il-tc-cjc" label="보상 센서가 틀린 만큼" value={cjcErr} min={-15} max={15} step={1} unit="°C" onChange={setCjcErr} fmt={(v) => sf(v, 0)} />
        <Seg label="머리 → 계기 결선" value={wiring} options={WIRING} onChange={setWiring} cols={2} />
        <label className="conv-toggle"><input type="checkbox" checked={cjc} onChange={(e) => setCjc(e.target.checked)} /> 계기의 냉접점 보상 켜기</label>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="계기 지시" value={f(r.indicated, 1)} unit="°C" tone={Math.abs(r.err) < 1 ? 'ok' : 'bad'}
            sub={`실제 ${f(tHot, 0)} °C 보다 ${sf(r.err, 1)} °C · 단자 기전력 ${f(r.eTerm, 3)} mV`} testId="il-tc-ind" />
          <Steps steps={r.steps} start formula="E ≈ 0.041 mV/°C × (T측온 − T냉접점) · 정확히는 기전력 표(냉접점 0 °C)" />
          <p className="il-say small">
            K형 기전력 표(냉접점 0 °C): 25 °C {f(emfK(25), 3)} · 100 °C {f(emfK(100), 3)} · 800 °C {f(emfK(800), 3)} mV.
            {wiring === 'reversed' && ' 극성 반대 오차 ≈ −2 × (머리 − 단자) 에 해당하는 전압이에요.'}
            {wiring === 'copper' && ' 구리선은 냉접점을 머리로 옮겨, 오차 ≈ −(머리 − 단자) 예요.'}
            {wiring === 'short' && ' 지시가 상온 근처면 단자에서 mV 를 재 봐요 — 약 0 mV 면 단락부터.'}
          </p>
        </>
      )}
    </section>
  );
}

/** 회로 그림 — 측온 접점 · 열전대 선 · 머리 · 보상 도선(또는 구리선) · 계기 단자 */
function TcFigure({ tHot, tHead, tTerm, wiring, cjc, tCjc, shown }: { tHot: number; tHead: number; tTerm: number; wiring: TcWiring; cjc: boolean; tCjc: number; shown: number }) {
  const ext = wiring === 'copper' ? '#a16207' : COL.d;
  const rev = wiring === 'reversed';
  return (
    <figure className="il-fig">
      <svg viewBox="0 0 340 150" className="il-chart" role="img"
        aria-label={`열전대 회로. 측온 접점 ${tHot} °C, 머리 ${tHead} °C, 단자 ${tTerm} °C, ${WIRING.find((w) => w.v === wiring)!.label}, 지시 ${Number.isFinite(shown) ? shown.toFixed(1) : '—'} °C`}>
        <rect x="6" y="40" width="58" height="70" rx="10" fill="#fff7ed" stroke={COL.b} />
        <text x="35" y="58" fontSize="11" textAnchor="middle" fill={COL.b} fontWeight="700">공정</text>
        <text x="35" y="98" fontSize="12" textAnchor="middle" fill={COL.ink} fontWeight="700">{tHot} °C</text>
        <circle cx="52" cy="75" r="5" fill={COL.b} />
        {/* 열전대 선 + / − */}
        <line x1="52" y1="71" x2="140" y2="60" stroke="#ca8a04" strokeWidth="3" />
        <line x1="52" y1="79" x2="140" y2="90" stroke="#64748b" strokeWidth="3" />
        <text x="96" y="55" fontSize="10" fill={COL.muted} textAnchor="middle">+ 선</text>
        <text x="96" y="104" fontSize="10" fill={COL.muted} textAnchor="middle">− 선</text>
        <rect x="140" y="48" width="44" height="54" rx="6" fill="#f2f4f7" stroke={COL.axis} />
        <text x="162" y="42" fontSize="10.5" textAnchor="middle" fill={COL.muted}>머리 {tHead} °C</text>
        {/* 머리 → 계기 */}
        {wiring === 'short' ? (
          <>
            <line x1="184" y1="60" x2="262" y2="60" stroke={ext} strokeWidth="3" />
            <line x1="184" y1="90" x2="262" y2="90" stroke={ext} strokeWidth="3" />
            <line x1="252" y1="60" x2="252" y2="90" stroke={COL.bad} strokeWidth="3" />
            <text x="236" y="80" fontSize="10" fill={COL.bad} textAnchor="end" fontWeight="700">닿음</text>
          </>
        ) : (
          <>
            <line x1="184" y1="60" x2="262" y2={rev ? 90 : 60} stroke={wiring === 'copper' ? ext : '#ca8a04'} strokeWidth="3" strokeDasharray={wiring === 'copper' ? undefined : '7 3'} />
            <line x1="184" y1="90" x2="262" y2={rev ? 60 : 90} stroke={wiring === 'copper' ? ext : '#64748b'} strokeWidth="3" strokeDasharray={wiring === 'copper' ? undefined : '7 3'} />
          </>
        )}
        <text x="223" y="118" fontSize="10" fill={COL.muted} textAnchor="middle">{wiring === 'copper' ? '구리선' : wiring === 'reversed' ? '보상 도선(반대로)' : '보상 도선'}</text>
        <rect x="262" y="34" width="72" height="84" rx="8" fill="#eef3fe" stroke={COL.a} />
        <text x="298" y="50" fontSize="10.5" textAnchor="middle" fill={COL.a} fontWeight="700">계기</text>
        <text x="298" y="66" fontSize="10" textAnchor="middle" fill={COL.muted}>단자 {tTerm} °C</text>
        <text x="298" y="80" fontSize="10" textAnchor="middle" fill={COL.muted}>{cjc ? `보상 ${tCjc} °C` : '보상 없음'}</text>
        <text x="298" y="104" fontSize="14" textAnchor="middle" fill={COL.ink} fontWeight="800">{Number.isFinite(shown) ? shown.toFixed(1) : '—'}</text>
        <text x="298" y="114" fontSize="9" textAnchor="middle" fill={COL.muted}>°C 지시</text>
        <text x="6" y="140" fontSize="10" fill={COL.muted}>점선 = 열전대와 같은 특성의 보상 도선 · 실선 = 구리선</text>
      </svg>
    </figure>
  );
}
