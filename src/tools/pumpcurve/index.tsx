// 펌프·팬 곡선 시뮬레이터 — 운전점, 밸브 교축 vs 회전수 제어, 상사 법칙, NPSH 확인. 계산은 pump.ts 한 곳.
import { useState } from 'react';
import type { ToolMeta } from '../registry';
import {
  affinity, compareAtFlow, fanEstimate, FL14, minSpeed, npsh, operatingPoint, pumpH, sysH,
  type Curves,
} from './pump';
import './pumpcurve.css';

export const meta: ToolMeta = { title: '펌프·팬 곡선 시뮬레이터', back: '#/s/fluid', kicker: '유체역학' };

const parse = (s: string) => {
  const t = s.trim().replace(/,/g, '.');
  return t === '' ? NaN : Number(t);
};
const f = (v: number, d: number) => (Number.isFinite(v) ? v.toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—');
const kW = (w: number) => f(w / 1000, 2);

function Num({ id, label, unit, value, onChange }: { id: string; label: string; unit: string; value: string; onChange: (s: string) => void }) {
  return (
    <label className="conv-field" htmlFor={id}>
      <span className="calc-label">{label}</span>
      <span className="conv-input-wrap">
        <input id={id} className="sim-input conv-input" inputMode="decimal" type="text" value={value} onChange={(e) => onChange(e.target.value)} />
        <span className="conv-unit">{unit}</span>
      </span>
    </label>
  );
}

function Slider({ id, label, value, min, max, step, unit, onChange, hint }: {
  id: string; label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void; hint?: string;
}) {
  return (
    <label className="sim-slider" htmlFor={id}>
      <span>{label} <b className="num">{f(value, step < 1 ? 1 : 0)}</b> {unit}{hint && <span className="muted small"> · {hint}</span>}</span>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export default function PumpCurveTool() {
  // 곡선 계수(문자로 들고 있다가 숫자로 읽는다)
  const [draft, setDraft] = useState({ H0: '32', k: '0.02', c: '0.03', eta: '65' });
  const [Hs, setHs] = useState(FL14.Hs);
  const [valve, setValve] = useState(100); // %
  const [speed, setSpeed] = useState(100); // %
  const [openCurves, setOpenCurves] = useState(false);

  const cvRaw = { H0: parse(draft.H0), k: parse(draft.k), c: parse(draft.c), eta: parse(draft.eta) / 100 };
  const cvOk = cvRaw.H0 > 0 && cvRaw.k > 0 && cvRaw.c > 0 && cvRaw.eta > 0 && cvRaw.eta <= 1;
  const cv: Curves = cvOk ? { ...cvRaw, Hs } : { ...FL14, Hs };
  const r = speed / 100, x = valve / 100;
  const op = operatingPoint(cv, r, x);
  const rMin = minSpeed(cv);
  const setD = (k: keyof typeof draft) => (s: string) => setDraft((d) => ({ ...d, [k]: s }));

  return (
    <div className="pc" data-noswipe>
      <p className="muted small" style={{ margin: 0 }}>펌프 곡선과 배관(시스템) 곡선이 만나는 곳이 운전점이에요. 밸브·실양정·회전수를 움직여 보세요.</p>

      <Chart cv={cv} r={r} x={x} op={op} />
      <p className="pc-legend" aria-hidden="true">
        <span><svg width="22" height="8"><line x1="0" y1="4" x2="22" y2="4" stroke="#2563eb" strokeWidth="3" /></svg>펌프(지금 속도)</span>
        <span><svg width="22" height="8"><line x1="0" y1="4" x2="22" y2="4" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 3" /></svg>펌프 100 %</span>
        <span><svg width="22" height="8"><line x1="0" y1="4" x2="22" y2="4" stroke="#c2410c" strokeWidth="3" /></svg>시스템(지금 밸브)</span>
        <span><svg width="22" height="8"><line x1="0" y1="4" x2="22" y2="4" stroke="#fb923c" strokeWidth="2" strokeDasharray="2 3" /></svg>시스템(밸브 활짝)</span>
        <span>● 운전점</span>
      </p>

      <div className="conv-box">
        <Slider id="pc-speed" label="회전수" value={speed} min={40} max={100} step={1} unit="%" onChange={setSpeed}
          hint={`${f(60 * r, 1)} Hz (60 Hz 기준)`} />
        <Slider id="pc-valve" label="밸브 열림" value={valve} min={20} max={100} step={1} unit="%" onChange={setValve} />
        <Slider id="pc-hs" label="실양정 (높이 차·끝 압력)" value={Hs} min={0} max={30} step={0.5} unit="m" onChange={setHs} />
        <button type="button" className="chip-btn" onClick={() => { setSpeed(100); setValve(100); setHs(FL14.Hs); setDraft({ H0: '32', k: '0.02', c: '0.03', eta: '65' }); }}>
          FL14 풀이 ① 값으로 되돌리기
        </button>
      </div>

      <dl className="sim-read" aria-live="polite">
        <div><dt>유량 Q</dt><dd data-testid="opQ">{f(op.Q, 1)} <small>m³/h</small></dd></div>
        <div><dt>양정 H</dt><dd data-testid="opH">{f(op.H, 1)} <small>m</small></dd></div>
        <div><dt>수동력 ρgQH</dt><dd>{kW(op.Phyd)} <small>kW</small></dd></div>
        <div className="sim-hot"><dt>축동력 (÷ 효율 {f(cv.eta * 100, 0)} %)</dt><dd data-testid="opP">{kW(op.Pshaft)} <small>kW</small></dd></div>
        <div><dt>밸브가 버리는 양정</dt><dd>{f(op.valveLoss, 1)} <small>m</small></dd></div>
        <div><dt>체절 속도</dt><dd>{f(rMin * 100, 0)} <small>%</small></dd></div>
      </dl>
      {op.shutoff && <p className="warn small" role="status">체절이에요 — 이 속도의 체절 양정({f(op.H, 1)} m)이 실양정({f(Hs, 1)} m)을 못 넘어 유량이 0 이에요. 들어간 동력은 거의 다 열이 돼요(FL14).</p>}

      <fieldset className="conv-box">
        <legend>
          <label className="conv-toggle">
            <input type="checkbox" checked={openCurves} onChange={(e) => setOpenCurves(e.target.checked)} />
            <span>곡선 식 바꾸기</span>
          </label>
        </legend>
        <p className="small muted conv-hint">펌프 H = {f(cv.H0, 1)}·r² − {cv.k}·Q² · 시스템 H = {f(Hs, 1)} + {cv.c}·Q² ÷ (밸브 열림)² · Q 는 m³/h</p>
        {openCurves && (
          <>
            <div className="pc-row2">
              <Num id="pc-h0" label="체절 양정 H0" unit="m" value={draft.H0} onChange={setD('H0')} />
              <Num id="pc-k" label="펌프 계수 k" unit="m/(m³/h)²" value={draft.k} onChange={setD('k')} />
            </div>
            <div className="pc-row2">
              <Num id="pc-c" label="배관 계수 c" unit="m/(m³/h)²" value={draft.c} onChange={setD('c')} />
              <Num id="pc-eta" label="펌프 효율" unit="%" value={draft.eta} onChange={setD('eta')} />
            </div>
            {!cvOk && <p className="warn small" role="alert">계수는 0 보다 크고, 효율은 0~100 % 로 넣어 주세요. 지금은 FL14 값으로 그려요.</p>}
          </>
        )}
      </fieldset>

      <h2 className="pc-sec-title">같은 유량, 밸브 vs 회전수</h2>
      <ComparePanel cv={cv} />

      <h2 className="pc-sec-title">상사 법칙 어림 — 블로워·펌프</h2>
      <FanPanel />

      <h2 className="pc-sec-title">NPSH 확인 — 캐비테이션 여유</h2>
      <NpshPanel />

      <p className="calc-note small muted"><b>이 값의 전제</b> — 곡선은 포물선 두 개로 단순화했어요. 펌프 효율은 유량·속도가 바뀌어도 일정하다고 보고, 모터·인버터 효율(저속에서 떨어짐)은 넣지 않았어요. 밸브는 «열림 x 이면 배관 저항이 c ÷ x² 로 커진다»고 단순화했어요(실제 밸브는 제조사 Cv 곡선). 물 ρ = 1,000 kg/m³, g = 9.81 m/s². 실제 절감은 전력 실측 전후 비교로 확정해요.</p>

      <section className="tools" aria-label="관련 레슨">
        <p className="tools-head">관련 레슨</p>
        <div className="tool-grid">
          <a className="tool-tile" href="#/lesson/FL13"><span className="tool-ico" aria-hidden="true">FL</span><span className="tool-name">FL13 펌프의 종류</span></a>
          <a className="tool-tile" href="#/lesson/FL14"><span className="tool-ico" aria-hidden="true">FL</span><span className="tool-name">FL14 성능 곡선과 운전점</span></a>
          <a className="tool-tile" href="#/lesson/FL15"><span className="tool-ico" aria-hidden="true">FL</span><span className="tool-name">FL15 상사 법칙과 절감</span></a>
          <a className="tool-tile" href="#/lesson/FL16"><span className="tool-ico" aria-hidden="true">FL</span><span className="tool-name">FL16 NPSH와 캐비테이션</span></a>
          <a className="tool-tile" href="#/lesson/EL17"><span className="tool-ico" aria-hidden="true">EL</span><span className="tool-name">EL17 인버터(VFD)</span></a>
        </div>
      </section>
    </div>
  );
}

function Chart({ cv, r, x, op }: { cv: Curves; r: number; x: number; op: ReturnType<typeof operatingPoint> }) {
  const W = 340, H = 230, L = 36, R = 10, T = 12, B = 30;
  const Qmax = Math.max(5, Math.ceil(Math.sqrt(cv.H0 / cv.k) / 5) * 5);
  const Hmax = Math.max(5, Math.ceil(Math.max(cv.H0, cv.Hs) * 1.15 / 5) * 5);
  const sx = (q: number) => L + (q / Qmax) * (W - L - R);
  const sy = (h: number) => T + (1 - h / Hmax) * (H - T - B);
  const path = (fn: (q: number) => number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const q = (Qmax * i) / 60, h = fn(q);
      if (h < 0 || h > Hmax * 1.02) { if (h < 0) break; else continue; }
      pts.push(`${pts.length ? 'L' : 'M'}${sx(q).toFixed(1)},${sy(h).toFixed(1)}`);
    }
    return pts.join(' ');
  };
  const qTicks = Array.from({ length: Qmax / 5 + 1 }, (_, i) => i * 5).filter((q) => Qmax <= 40 || q % 10 === 0);
  const hStep = Hmax > 40 ? 10 : 5;
  const hTicks = Array.from({ length: Math.floor(Hmax / hStep) + 1 }, (_, i) => i * hStep);
  return (
    <svg className="pc-svg" viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label={`펌프 곡선과 시스템 곡선. 운전점 유량 ${f(op.Q, 1)} m³/h, 양정 ${f(op.H, 1)} m`}>
      {hTicks.map((h) => <g key={`h${h}`}><line x1={L} x2={W - R} y1={sy(h)} y2={sy(h)} stroke="#e3e7ec" /><text x={L - 4} y={sy(h) + 4} fontSize="10" textAnchor="end" fill="#5b6472">{h}</text></g>)}
      {qTicks.map((q) => <text key={`q${q}`} x={sx(q)} y={H - B + 13} fontSize="10" textAnchor="middle" fill="#5b6472">{q}</text>)}
      <line x1={L} x2={L} y1={T} y2={H - B} stroke="#1f2937" />
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#1f2937" />
      <text x={W - R} y={H - 3} fontSize="10" textAnchor="end" fill="#5b6472">유량 Q (m³/h)</text>
      <text x={L + 4} y={T + 9} fontSize="10" fill="#5b6472">양정 H (m)</text>
      {r < 1 && <path d={path((q) => pumpH(cv, q, 1))} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 3" />}
      {x < 1 && <path d={path((q) => sysH(cv, q, 1))} fill="none" stroke="#fb923c" strokeWidth="2" strokeDasharray="2 3" />}
      <path d={path((q) => pumpH(cv, q, r))} fill="none" stroke="#2563eb" strokeWidth="3" />
      <path d={path((q) => sysH(cv, q, x))} fill="none" stroke="#c2410c" strokeWidth="3" />
      {op.H <= Hmax && (
        <g>
          <line x1={sx(op.Q)} x2={sx(op.Q)} y1={sy(op.H)} y2={H - B} stroke="#1f2937" strokeDasharray="2 3" />
          <circle cx={sx(op.Q)} cy={sy(op.H)} r="6" fill="#1f2937" stroke="#fff" strokeWidth="2" />
          <text x={Math.min(sx(op.Q) + 8, W - 90)} y={sy(op.H) - 8} fontSize="11" fontWeight="700" fill="#1f2937">
            운전점 {f(op.Q, 1)} · {f(op.H, 1)} m
          </text>
        </g>
      )}
    </svg>
  );
}

function ComparePanel({ cv }: { cv: Curves }) {
  const [qText, setQText] = useState('15');
  const [open, setOpen] = useState(false);
  const c = compareAtFlow(cv, parse(qText));
  return (
    <>
      <div className="conv-box">
        <Num id="pc-qt" label="줄이고 싶은 유량 (목표)" unit="m³/h" value={qText} onChange={setQText} />
        <p className="small muted conv-hint">전속·밸브 활짝일 때 유량 {f(c.full.Q, 1)} m³/h 에서 목표까지 줄이는 두 방법이에요. 위 그래프의 밸브·회전수와는 따로 계산해요.</p>
      </div>
      {!c.ok ? <div className="warn small" role="alert">{c.error}</div> : (
        <>
          <div className="pc-cmp">
            <div>
              <h3>(가) 밸브로 조이기</h3>
              <span className="small muted">전속 100 % · 밸브 약 {f(c.throttle.xEq * 100, 0)} %</span>
              <span className="small">펌프 양정 {f(c.throttle.Hpump, 2)} m, 밸브가 {f(c.throttle.loss, 2)} m 버림</span>
              <span className="big" data-testid="cmp-throttle">{f(c.throttle.Phyd, 0)} <small>W 수동력</small></span>
              <span className="small">축동력 {f(c.throttle.Pshaft, 0)} W</span>
            </div>
            <div>
              <h3>(나) 천천히 돌리기</h3>
              <span className="small muted">회전수 {f(c.speed.r * 100, 1)} % · 밸브 활짝</span>
              <span className="small">펌프 양정 {f(c.speed.H, 2)} m, 버리는 몫 없음</span>
              <span className="big" data-testid="cmp-speed">{f(c.speed.Phyd, 0)} <small>W 수동력</small></span>
              <span className="small">축동력 {f(c.speed.Pshaft, 0)} W</span>
            </div>
          </div>
          <div className="pc-save" aria-live="polite">
            회전수 제어가 <b data-testid="cmp-save">{f(c.savingPct, 1)} %</b> 덜 써요 (축동력 {f(c.savingW, 0)} W)
          </div>
          <p className="small muted" style={{ margin: 0 }}>«유량 비의 세제곱»으로 어림하면 {f(c.naive.Phyd, 0)} W 라서 절감을 약 {f(c.naive.overPct, 0)} % 부풀려요 — 실양정은 유량과 함께 줄지 않거든요.</p>
          <div className="calc-steps">
            <button type="button" className="btn btn-wide" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? '계산 과정 접기' : '계산 과정 보기 (FL15 풀이 ② 순서)'}</button>
            {open && <ol className="step-lines">{c.steps.map((l, i) => <li key={i} style={{ whiteSpace: 'pre-wrap' }}>{l}</li>)}</ol>}
          </div>
        </>
      )}
    </>
  );
}

function FanPanel() {
  const [p, setP] = useState('15');
  const [sp, setSp] = useState(80);
  const [h, setH] = useState('8000');
  const r = sp / 100;
  const a = affinity(r);
  const e = fanEstimate(parse(p), r, parse(h));
  const ok = Number.isFinite(e.P2) && Number.isFinite(e.kWh) && parse(p) > 0 && parse(h) >= 0;
  return (
    <div className="conv-box">
      <Slider id="pc-fan-sp" label="회전수" value={sp} min={40} max={100} step={1} unit="%" onChange={setSp} hint={`${f(60 * r, 1)} Hz`} />
      <dl className="calc-out">
        <div><dt>유량 ∝ N</dt><dd>{f(a.Q * 100, 1)} <small>%</small></dd></div>
        <div><dt>양정·압력 ∝ N²</dt><dd>{f(a.H * 100, 1)} <small>%</small></dd></div>
        <div><dt>동력 ∝ N³</dt><dd data-testid="aff-P">{f(a.P * 100, 1)} <small>%</small></dd></div>
      </dl>
      <div className="pc-row2">
        <Num id="pc-fan-p" label="전속 축동력" unit="kW" value={p} onChange={setP} />
        <Num id="pc-fan-h" label="1년 운전" unit="h" value={h} onChange={setH} />
      </div>
      {ok ? (
        <dl className="calc-out">
          <div><dt>감속 뒤 동력</dt><dd data-testid="fan-P2">{f(e.P2, 2)} <small>kW</small></dd></div>
          <div><dt>줄어든 동력</dt><dd>{f(e.save, 2)} <small>kW</small></dd></div>
          <div><dt>1년 절감(상한)</dt><dd data-testid="fan-kWh">{f(e.kWh, 0)} <small>kWh</small></dd></div>
        </dl>
      ) : <p className="warn small" role="alert">동력은 0 보다 크게, 시간은 0 이상으로 넣어 주세요.</p>}
      <p className="small muted conv-hint">실양정 0(원점을 지나는 시스템 곡선)일 때의 <b>이상적 상한</b>이에요. 부압·압력을 일정하게 지키는 제어, 모터·인버터 효율 때문에 실제 절감은 이보다 작아요(FL15·EL17).</p>
    </div>
  );
}

const NPSH_PRESETS = [
  { label: 'FL16 풀이 ① 20 °C', v: { Ps: '101.325', T: '20', zs: '-4', hf: '1.5', npshr: '3.5' } },
  { label: 'FL16 풀이 ① 60 °C', v: { Ps: '101.325', T: '60', zs: '-4', hf: '1.5', npshr: '3.5' } },
  { label: '현장 카드 평소 30 °C', v: { Ps: '101.325', T: '30', zs: '1.2', hf: '0.4', npshr: '3' } },
  { label: '현장 카드 이상 시 60 °C', v: { Ps: '101.325', T: '60', zs: '0.3', hf: '2.0', npshr: '3' } },
];

function NpshPanel() {
  const [d, setD] = useState(NPSH_PRESETS[0].v);
  const [open, setOpen] = useState(false);
  const o = npsh({ Ps: parse(d.Ps), T: parse(d.T), zs: parse(d.zs), hf: parse(d.hf), npshr: parse(d.npshr) });
  const set = (k: keyof typeof d) => (s: string) => setD((p) => ({ ...p, [k]: s }));
  const verdictText = o.verdict === 'short' ? '부족 — NPSHa < NPSHr, 캐비테이션' : o.verdict === 'thin' ? '빠듯함 — 여유 0.5 m 미만' : '여유 있음';
  return (
    <>
      <div className="pc-presets">
        {NPSH_PRESETS.map((p) => <button key={p.label} type="button" className="chip-btn" onClick={() => setD(p.v)}>{p.label}</button>)}
      </div>
      <div className="conv-box">
        <div className="pc-row2">
          <Num id="pc-ps" label="탱크 수면 압력 (절대)" unit="kPa" value={d.Ps} onChange={set('Ps')} />
          <Num id="pc-t" label="물 온도" unit="°C" value={d.T} onChange={set('T')} />
        </div>
        <div className="pc-row2">
          <Num id="pc-zs" label="수면 높이 z_s (펌프 위 +, 아래 −)" unit="m" value={d.zs} onChange={set('zs')} />
          <Num id="pc-hf" label="흡입 손실 h_f" unit="m" value={d.hf} onChange={set('hf')} />
        </div>
        <Num id="pc-npshr" label="펌프 NPSHr (제조사 곡선)" unit="m" value={d.npshr} onChange={set('npshr')} />
      </div>
      {!o.ok ? <div className="warn small" role="alert">{o.error}</div> : (
        <>
          <div className={`calc-hero pc-verdict-${o.verdict}`} aria-live="polite">
            <span className="hero-label">NPSHa = (P_s − P_v) ÷ ρg + z_s − h_f</span>
            <span className="hero-num" data-testid="npsha">{f(o.npsha, 2)}<small> m</small></span>
            <span className="hero-sub">여유 {f(o.margin, 2)} m · {verdictText}</span>
          </div>
          <div className="calc-steps">
            <button type="button" className="btn btn-wide" aria-expanded={open} onClick={() => setOpen((x) => !x)}>{open ? '계산 과정 접기' : '계산 과정 보기'}</button>
            {open && <ol className="step-lines">{o.steps.map((l, i) => <li key={i}>{l}</li>)}</ol>}
          </div>
          <p className="small muted" style={{ margin: 0 }}>NPSHr 은 «양정이 3 % 떨어지는 점»이라 NPSHa = NPSHr 이면 이미 캐비테이션이에요. 0.5 m 는 화면 표시용 기준일 뿐 — 얼마나 여유를 둘지는 제조사·HI 9.6.1 같은 문서를 따라요. 물 밀도 1,000 kg/m³ 로 고정(60 °C 실제 983.2).</p>
        </>
      )}
    </>
  );
}
