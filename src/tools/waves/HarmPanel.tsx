// 탭 4 — 고조파 합성·THD · 네모파 푸리에 · 샘플링(에일리어싱) · 맥놀이와 FFT 눈금 (EL14·MA21·MN05·IN20)
import { useState } from 'react';
import {
  aliasFreq, beat, fftResolution, fmt, harmonicReport, nyquistOk, squareCoeffs, squareOvershoot, squarePartial, synth, type Harm,
} from './waves';
import { COL, Lessons, Out, pathOf, Premise, Presets, Seg, Slider, Steps } from './ui';

type Sub = 'mix' | 'square' | 'alias' | 'beat';
const SUBS: readonly { v: Sub; label: string }[] = [
  { v: 'mix', label: '고조파·THD' }, { v: 'square', label: '네모파 푸리에' }, { v: 'alias', label: '샘플링' }, { v: 'beat', label: '맥놀이' },
];

const ORDERS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;
type HMap = Record<number, { amp: number; ph: number }>;

const MIX_PRESETS = [
  { id: 'clean', label: '깨끗한 사인' },
  { id: 'el14', label: 'EL14 예 — 5차 5 %, 7차 3 %' },
  { id: 'el14b', label: 'EL14 풀이 ② — 40 A + 12·8·4 A' },
  { id: '6p', label: '6펄스 정류기 꼴 (≈ 1/h)' },
  { id: 'sq', label: '네모파 꼴 (홀수 1/h)' },
] as const;

function Mix() {
  const [v1, setV1] = useState(220);
  const [unit, setUnit] = useState<'V' | 'A'>('V');
  const [base, setBase] = useState(60);
  const [hm, setHm] = useState<HMap>({ 5: { amp: 5, ph: 0 }, 7: { amp: 3, ph: 0 } });
  const harms: Harm[] = Object.entries(hm).map(([h, x]) => ({ h: Number(h), amp: x.amp / 100, phaseDeg: x.ph }));
  const rep = harmonicReport(v1, harms, base, unit);
  const toggleH = (h: number) => setHm((m) => {
    const n = { ...m };
    if (n[h]) delete n[h]; else n[h] = { amp: 10, ph: 0 };
    return n;
  });
  const setH = (h: number, k: 'amp' | 'ph') => (v: number) => setHm((m) => ({ ...m, [h]: { ...m[h], [k]: v } }));
  const pick = (id: string) => {
    if (id === 'clean') { setUnit('V'); setV1(220); setHm({}); }
    if (id === 'el14') { setUnit('V'); setV1(220); setHm({ 5: { amp: 5, ph: 0 }, 7: { amp: 3, ph: 0 } }); }
    if (id === 'el14b') { setUnit('A'); setV1(40); setHm({ 5: { amp: 30, ph: 0 }, 7: { amp: 20, ph: 0 }, 11: { amp: 10, ph: 0 } }); }
    if (id === '6p') { setUnit('A'); setV1(40); setHm({ 5: { amp: 20, ph: 180 }, 7: { amp: 14.3, ph: 180 }, 11: { amp: 9.1, ph: 0 }, 13: { amp: 7.7, ph: 0 } }); }
    if (id === 'sq') { setUnit('V'); setV1(100); setHm({ 3: { amp: 33.3, ph: 0 }, 5: { amp: 20, ph: 0 }, 7: { amp: 14.3, ph: 0 }, 9: { amp: 11.1, ph: 0 }, 11: { amp: 9.1, ph: 0 }, 13: { amp: 7.7, ph: 0 } }); }
  };
  const box = { left: 8, top: 10, w: 324, h: 120 };
  const peakSum = Math.max(1.05, ...Array.from({ length: 200 }, (_, i) => Math.abs(synth((i / 200) * 2 * Math.PI, harms))));
  const ymax = peakSum * 1.08;
  // 스펙트럼 막대(기본파 100 %)
  const bars = [{ h: 1, pct: 100 }, ...ORDERS.map((h) => ({ h, pct: hm[h]?.amp ?? 0 }))];
  const bw = 320 / bars.length;
  const barTop = 6, barH = 96;
  return (
    <>
      <fieldset className="conv-box">
        <legend>기본파 + 고조파 더하기</legend>
        <Presets items={MIX_PRESETS} onPick={pick} />
        <div className="wv-two">
          <div><span className="calc-label">기본파 주파수</span>
            <Seg label="기본파 주파수" value={base} options={[{ v: 50, label: '50 Hz' }, { v: 60, label: '60 Hz' }]} onChange={setBase} /></div>
          <div><span className="calc-label">단위</span>
            <Seg label="전압 또는 전류" value={unit} options={[{ v: 'V' as const, label: '전압 V' }, { v: 'A' as const, label: '전류 A' }]} onChange={setUnit} /></div>
        </div>
        <Slider label={`기본파 V₁ (실효값)`} unit={unit} value={v1} min={1} max={400} step={1} onChange={setV1} />
        <div>
          <span className="calc-label">넣을 차수 고르기</span>
          <div className="wv-orders" role="group" aria-label="고조파 차수">
            {ORDERS.map((h) => (
              <button key={h} type="button" aria-pressed={!!hm[h]} className={`wv-order${hm[h] ? ' on' : ''}`} onClick={() => toggleH(h)}>
                {h}차{hm[h] ? ' ✓' : ''}
              </button>
            ))}
          </div>
        </div>
        {Object.keys(hm).map(Number).sort((a, b) => a - b).map((h) => (
          <div key={h} className="wv-hrow">
            <Slider label={`${h}차 (${h * base} Hz) 크기`} unit="%" value={hm[h].amp} min={0} max={60} step={0.1} onChange={setH(h, 'amp')} digits={1} />
            <Slider label={`${h}차 위상`} unit="°" value={hm[h].ph} min={-180} max={180} step={15} onChange={setH(h, 'ph')} />
          </div>
        ))}
      </fieldset>

      <figure className="wv-fig">
        <svg viewBox="0 0 340 140" className="wv-svg" role="img" aria-label={`합친 파형 한 주기. THD ${fmt(rep.thdPct, 2)} %`}>
          <line x1={box.left} y1={box.top + box.h / 2} x2={box.left + box.w} y2={box.top + box.h / 2} stroke={COL.grid} />
          <path d={pathOf((x) => Math.sin(x), 0, 2 * Math.PI, box, ymax)} fill="none" stroke={COL.axis} strokeWidth={1.5} strokeDasharray="5 4" />
          <path d={pathOf((x) => synth(x, harms), 0, 2 * Math.PI, box, ymax, 400)} fill="none" stroke={COL.a} strokeWidth={2.4} />
        </svg>
        <figcaption className="muted small wv-cap"><span>실선 = 합친 파형 · 회색 점선 = 기본파만 (한 주기)</span></figcaption>
      </figure>

      <figure className="wv-fig">
        <svg viewBox="0 0 340 128" className="wv-svg" role="img"
          aria-label={`스펙트럼 막대: ${bars.filter((b) => b.pct > 0).map((b) => `${b.h}차 ${fmt(b.pct, 1)} %`).join(', ')}`}>
          {bars.map((b, i) => {
            const hgt = (Math.min(b.pct, 100) / 100) * barH;
            return (
              <g key={b.h}>
                <rect x={10 + i * bw + bw * 0.18} y={barTop + barH - hgt} width={bw * 0.64} height={Math.max(hgt, b.pct > 0 ? 1 : 0)} fill={b.h === 1 ? COL.axis : COL.b} />
                <text x={10 + i * bw + bw / 2} y={barTop + barH + 14} fontSize={10} textAnchor="middle" fill={COL.text}>{b.h}</text>
                {b.pct > 0 && b.h > 1 && <text x={10 + i * bw + bw / 2} y={barTop + barH - hgt - 3} fontSize={9} textAnchor="middle" fill={COL.text}>{fmt(b.pct, 0)}</text>}
              </g>
            );
          })}
          <line x1={10} y1={barTop + barH} x2={330} y2={barTop + barH} stroke={COL.axis} />
        </svg>
        <figcaption className="muted small wv-cap"><span>스펙트럼 — 가로는 차수(1 = 기본파 100 %), 막대 위 숫자는 기본파 대비 %</span></figcaption>
      </figure>

      <div className="wv-verdict wv-in" role="status">THD = <b>{fmt(rep.thdPct, 2)} %</b> <span className="wv-sub">· 실효값 {fmt(rep.rms, 2)} {unit} (기본파만이면 {fmt(v1, 1)} {unit})</span></div>
      <Out items={[
        { k: 'THD', v: `${fmt(rep.thdPct, 2)} %`, sub: '√(제곱합) ÷ V₁' },
        { k: '(함정) 그냥 더하기', v: `${fmt(rep.naivePct, 1)} %` },
        { k: '실효값', v: `${fmt(rep.rms, 2)} ${unit}` },
        { k: '열 (실효값²) 배수', v: `${fmt((rep.rms / v1) ** 2, 3)} 배`, sub: '기본파만일 때 대비' },
      ]} />
      <Steps lines={rep.steps} />
      <p className="muted small wv-p">위상을 바꾸면 파형 모양(꼭대기 높이)은 달라져도 THD·실효값은 그대로예요 — 둘은 «크기»만 보거든요.</p>
    </>
  );
}

function Square() {
  const [terms, setTerms] = useState(3);
  const co = squareCoeffs(Math.max(terms, 4));
  const box = { left: 8, top: 12, w: 324, h: 120 };
  const ov = squareOvershoot(terms);
  return (
    <>
      <fieldset className="conv-box">
        <legend>네모파 = 홀수배 사인파의 합</legend>
        <p className="muted small wv-p">높이 ±1 네모파 = (4 ÷ π) × (sin ωt + sin 3ωt ÷ 3 + sin 5ωt ÷ 5 + …)</p>
        <Slider label="더한 항의 수 (홀수 차수)" unit="개" value={terms} min={1} max={30} step={1} onChange={setTerms} hint={`마지막 항 = ${2 * terms - 1}차`} />
      </fieldset>
      <figure className="wv-fig">
        <svg viewBox="0 0 340 144" className="wv-svg" role="img" aria-label={`네모파 부분합, 항 ${terms}개. 모서리 튀어나옴 ${fmt((ov - 1) * 100, 1)} %`}>
          <line x1={box.left} y1={box.top + box.h / 2} x2={box.left + box.w} y2={box.top + box.h / 2} stroke={COL.grid} />
          <path d={pathOf((x) => (Math.sin(x) >= 0 ? 1 : -1), 0, 4 * Math.PI, box, 1.3, 600)} fill="none" stroke={COL.axis} strokeWidth={1.5} strokeDasharray="5 4" />
          <path d={pathOf((x) => squarePartial(x, terms), 0, 4 * Math.PI, box, 1.3, 600)} fill="none" stroke={COL.a} strokeWidth={2.2} />
        </svg>
        <figcaption className="muted small wv-cap"><span>실선 = 항 {terms}개의 합 · 회색 점선 = 진짜 네모파 (두 주기)</span></figcaption>
      </figure>
      <table className="wv-table">
        <caption className="muted small">성분 크기 4 ÷ (πn)</caption>
        <thead><tr><th scope="col">차수 n</th>{co.slice(0, 6).map((c) => <th key={c.n} scope="col">{c.n}</th>)}</tr></thead>
        <tbody><tr><th scope="row">크기</th>{co.slice(0, 6).map((c) => <td key={c.n}>{fmt(c.c, 2)}</td>)}</tr></tbody>
      </table>
      <Out items={[
        { k: '가장 높은 곳', v: fmt(ov, 3), sub: '네모파 높이 1' },
        { k: '튀어나옴 ÷ 점프(2)', v: `${fmt(((ov - 1) / 2) * 100, 1)} %`, sub: '항을 늘려도 약 9 % (깁스)' },
      ]} />
      <p className="muted small wv-p">짝수 차수는 0 이에요(위아래 대칭이라). 뚝 꺾이는 모서리를 만들려면 높은 차수가 많이 필요해요 — 그래서 뾰족한 전류에 고조파가 많아요(EL14).</p>
    </>
  );
}

function Alias() {
  const [f, setF] = useState(40);
  const [fs, setFs] = useState(50);
  const [rec, setRec] = useState(2);
  const fa = aliasFreq(f, fs);
  const ok = nyquistOk(f, fs);
  const win = 0.25; // s
  const box = { left: 8, top: 10, w: 324, h: 120 };
  const n = Math.floor(win * fs);
  const pts = Array.from({ length: n + 1 }, (_, k) => k / fs);
  const sgnAlias = (() => { // 보이는 사인의 부호(위상 뒤집힘)
    const m = Math.round(f / fs);
    return f - fs * m >= 0 ? 1 : -1;
  })();
  const X = (tt: number) => box.left + (box.w * tt) / win;
  const Y = (v: number) => box.top + box.h / 2 - (v / 1.2) * (box.h / 2);
  return (
    <>
      <fieldset className="conv-box">
        <legend>찍는 빠르기와 보이는 박자</legend>
        <Slider label="신호 주파수 f" unit="Hz" value={f} min={1} max={100} step={1} onChange={setF} />
        <Slider label="샘플링 주파수 fs (1초에 몇 번 찍나)" unit="Hz" value={fs} min={5} max={250} step={1} onChange={setFs} />
        <Slider label="기록 시간 T" unit="s" value={rec} min={0.5} max={8} step={0.5} onChange={setRec} />
      </fieldset>
      <figure className="wv-fig">
        <svg viewBox="0 0 340 150" className="wv-svg" role="img"
          aria-label={`${fmt(f, 0)} Hz 신호를 ${fmt(fs, 0)} Hz 로 찍은 점과, 점을 이으면 보이는 ${fmt(fa, 1)} Hz 파형`}>
          <line x1={box.left} y1={box.top + box.h / 2} x2={box.left + box.w} y2={box.top + box.h / 2} stroke={COL.grid} />
          <path d={pathOf((tt) => Math.sin(2 * Math.PI * f * tt), 0, win, box, 1.2, 800)} fill="none" stroke={COL.axis} strokeWidth={1.2} />
          {!ok && <path d={pathOf((tt) => sgnAlias * Math.sin(2 * Math.PI * fa * tt), 0, win, box, 1.2, 300)} fill="none" stroke={COL.b} strokeWidth={2.2} strokeDasharray="7 4" />}
          {pts.map((tt) => <circle key={tt} cx={X(tt)} cy={Y(Math.sin(2 * Math.PI * f * tt))} r={3.2} fill={COL.a} />)}
          <text x={box.left} y={146} fontSize={11} fill={COL.text}>0 ~ {win} s · 점 = 찍은 값</text>
        </svg>
        <figcaption className="muted small wv-cap"><span>회색 = 진짜 신호 · 파란 점 = 찍은 값{!ok ? ' · 주황 점선 = 점만 보면 보이는 가짜 박자' : ''}</span></figcaption>
      </figure>
      <div className={`wv-verdict ${ok ? 'wv-in' : 'wv-lag'}`} role="status">
        {ok ? <>나이퀴스트 조건 <b>통과</b> — fs {fmt(fs, 0)} Hz &gt; 2 × {fmt(f, 0)} Hz</>
          : <><b>에일리어싱</b> — {fmt(f, 0)} Hz 가 <b>{fmt(fa, 1)} Hz</b> 처럼 보여요 (fs 가 {fmt(2 * f, 0)} Hz 보다 커야 해요)</>}
      </div>
      <Out items={[
        { k: '나이퀴스트 주파수 fs ÷ 2', v: `${fmt(fs / 2, 1)} Hz`, sub: '볼 수 있는 한계' },
        { k: '보이는 박자', v: `${fmt(fa, 1)} Hz` },
        { k: 'FFT 눈금 Δf = 1 ÷ T', v: `${fmt(fftResolution(rec), 3)} Hz` },
        { k: '찍는 점 수 = fs × T', v: `${fmt(fs * rec, 0)} 개` },
      ]} />
      <Steps lines={[
        `조건: fs > 2f → ${fmt(fs, 0)} ${fs > 2 * f ? '>' : '≤'} ${fmt(2 * f, 0)} Hz`,
        `보이는 박자 = |f − fs × 반올림(f ÷ fs)| = |${fmt(f, 0)} − ${fmt(fs, 0)} × ${Math.round(f / fs)}| = ${fmt(fa, 1)} Hz${ok ? ' (조건을 지키면 그대로)' : ''}`,
        `박자 눈금 Δf = 1 ÷ 기록 시간 = 1 ÷ ${fmt(rec, 1)} s = ${fmt(1 / rec, 3)} Hz — 이보다 가까운 두 박자는 한 막대로 뭉쳐요`,
      ]} />
    </>
  );
}

function Beat() {
  const [r1, setR1] = useState(2400);
  const [r2, setR2] = useState(2370);
  const [a1, setA1] = useState(3);
  const [a2, setA2] = useState(2);
  const b = beat(r1, r2, a1, a2);
  const win = 4; // s
  const box = { left: 8, top: 10, w: 324, h: 120 };
  const ymax = (a1 + a2) * 1.1 || 1;
  const sum = (tt: number) => a1 * Math.sin(2 * Math.PI * b.f1 * tt) + a2 * Math.sin(2 * Math.PI * b.f2 * tt);
  const env = (tt: number) => Math.sqrt(a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(2 * Math.PI * (b.f1 - b.f2) * tt));
  return (
    <>
      <fieldset className="conv-box">
        <legend>두 블로워의 박자가 겹칠 때 (MA21 풀이 ②)</legend>
        <Slider label="블로워 1 회전수" unit="rpm" value={r1} min={1200} max={3600} step={10} onChange={setR1} hint={`1× = ${fmt(b.f1, 2)} Hz`} />
        <Slider label="블로워 2 회전수" unit="rpm" value={r2} min={1200} max={3600} step={10} onChange={setR2} hint={`1× = ${fmt(b.f2, 2)} Hz`} />
        <Slider label="블로워 1 진동 (최댓값)" unit="mm/s" value={a1} min={0} max={6} step={0.1} onChange={setA1} />
        <Slider label="블로워 2 진동 (최댓값)" unit="mm/s" value={a2} min={0} max={6} step={0.1} onChange={setA2} />
      </fieldset>
      <figure className="wv-fig">
        <svg viewBox="0 0 340 150" className="wv-svg" role="img" aria-label={`두 진동을 더한 4초 동안의 파형. ${fmt(b.Tb, 2)}초마다 커졌다 작아진다`}>
          <line x1={box.left} y1={box.top + box.h / 2} x2={box.left + box.w} y2={box.top + box.h / 2} stroke={COL.grid} />
          <path d={pathOf(sum, 0, win, box, ymax, 1600)} fill="none" stroke={COL.a} strokeWidth={0.8} />
          <path d={pathOf(env, 0, win, box, ymax, 300)} fill="none" stroke={COL.b} strokeWidth={2} strokeDasharray="6 4" />
          <path d={pathOf((tt) => -env(tt), 0, win, box, ymax, 300)} fill="none" stroke={COL.b} strokeWidth={2} strokeDasharray="6 4" />
          <text x={box.left} y={146} fontSize={11} fill={COL.text}>0 ~ 4 s · 점선 = 커졌다 작아지는 껍질</text>
        </svg>
      </figure>
      <Out items={[
        { k: '맥놀이 주파수', v: `${fmt(b.fb, 2)} Hz` },
        { k: '맥놀이 주기', v: Number.isFinite(b.Tb) ? `${fmt(b.Tb, 2)} s` : '—' },
        { k: '합친 최댓값 범위', v: `${fmt(b.min, 1)} ~ ${fmt(b.max, 1)} mm/s` },
        { k: '가르려면 기록 ≥', v: b.fb > 0 ? `${fmt(1 / b.fb, 2)} s` : '—', sub: 'Δf ≤ 두 박자 차이' },
      ]} />
      <Steps lines={b.steps} />
    </>
  );
}

export function HarmPanel() {
  const [sub, setSub] = useState<Sub>('mix');
  return (
    <div className="wv-panel">
      <div className="wv-subtabs" role="radiogroup" aria-label="실험 고르기">
        {SUBS.map((s) => (
          <button key={s.v} type="button" role="radio" aria-checked={sub === s.v}
            className={`wv-subtab${sub === s.v ? ' on' : ''}`} onClick={() => setSub(s.v)}>{s.label}</button>
        ))}
      </div>
      {sub === 'mix' && <Mix />}
      {sub === 'square' && <Square />}
      {sub === 'alias' && <Alias />}
      {sub === 'beat' && <Beat />}
      <Premise>
        {sub === 'mix' && <>고조파 크기는 기본파 대비 %(실효값 기준), 정수배 차수만, 사이 고조파·직류 성분 없음. THD 한도(예: IEEE 519 의 저압 공통 접속점 전압 THD 8 %·개별 5 %)는 어디서 쟀는지와 사이트·전력 회사 기준으로 판단해요.</>}
        {sub === 'square' && <>이상적인 ±1 네모파(순간에 뒤집힘). 실제 파형은 모서리가 둥글어 높은 차수가 더 작아요.</>}
        {sub === 'alias' && <>찍는 순간이 정확히 고르고, 앞단에 에일리어싱 방지 필터가 없는 경우예요. 실제 계측기는 필터로 fs ÷ 2 위를 먼저 깎아요(IN20).</>}
        {sub === 'beat' && <>두 진동이 같은 방향·사인파이고, 바닥 한 점에서 그냥 더해진다고 봤어요(선형). 진동 판정 숫자는 ISO·사이트 기준·제조사 매뉴얼 우선(MN05).</>}
      </Premise>
      <Lessons ids={sub === 'mix' ? ['EL14', 'EL12', 'MA21'] : sub === 'square' ? ['MA21', 'EL14', 'EL09'] : sub === 'alias' ? ['MA21', 'IN20', 'MN05'] : ['MA21', 'MN05']} />
    </div>
  );
}
