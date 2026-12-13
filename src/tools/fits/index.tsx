// 끼워맞춤 계산기 — ISO 286 표로 구멍·축 한계, 틈새·죔새, 공차대 그림. 그리고 공차 누적(최악·RSS).
// 계산은 iso286.ts 한 곳. 여기서는 입력·그림·글만.
import { useState } from 'react';
import type { ToolMeta } from '../registry';
import {
  computeFit, FIT_LABEL, fmtDev, fmtMM, HOLES, QUICK_PAIRS, SHAFTS, stackUp, umToMM,
  type FitResult, type HoleClass, type ShaftClass,
} from './iso286';
import './fits.css';

export const meta: ToolMeta = { title: '끼워맞춤 계산기', back: '#/s/mech', kicker: '기계설계·재료역학' };

const parse = (s: string) => {
  const t = s.trim().replace(/,/g, '.');
  return t === '' ? NaN : Number(t);
};

type Tab = 'fit' | 'stack';

export default function FitsTool() {
  const [tab, setTab] = useState<Tab>('fit');
  return (
    <div className="fit" data-noswipe>
      <p className="muted small" style={{ margin: 0 }}>구멍과 축의 공차 기호를 고르면 한계 치수, 틈새·죔새, 끼워맞춤 종류를 보여줘요. 숫자는 ISO 286 표 값이에요.</p>
      <div className="seg" role="tablist" aria-label="계산 종류">
        <button type="button" role="tab" aria-selected={tab === 'fit'} className={`seg-btn${tab === 'fit' ? ' on' : ''}`} onClick={() => setTab('fit')}>끼워맞춤</button>
        <button type="button" role="tab" aria-selected={tab === 'stack'} className={`seg-btn${tab === 'stack' ? ' on' : ''}`} onClick={() => setTab('stack')}>공차 누적</button>
      </div>
      {tab === 'fit' ? <FitPanel /> : <StackPanel />}
      <section className="tools" aria-label="관련 레슨">
        <p className="tools-head">관련 레슨</p>
        <div className="tool-grid">
          <a className="tool-tile" href="#/lesson/DR04"><span className="tool-ico" aria-hidden="true">DR</span><span className="tool-name">DR04 공차·끼워맞춤 표기 읽기</span></a>
          <a className="tool-tile" href="#/lesson/MD23"><span className="tool-ico" aria-hidden="true">MD</span><span className="tool-name">MD23 공차와 끼워맞춤 고르기</span></a>
        </div>
      </section>
    </div>
  );
}

function FitPanel() {
  const [sizeText, setSizeText] = useState('40');
  const [hole, setHole] = useState<HoleClass>('H7');
  const [shaft, setShaft] = useState<ShaftClass>('g6');
  const [openSteps, setOpenSteps] = useState(false);
  const size = parse(sizeText);
  const r = computeFit(size, hole, shaft);

  return (
    <>
      <fieldset className="conv-box">
        <legend>기준 치수와 공차 기호</legend>
        <label className="conv-field" htmlFor="fit-size">
          <span className="calc-label">기준 치수 (지름)</span>
          <span className="conv-input-wrap">
            <input id="fit-size" className="sim-input conv-input" inputMode="decimal" type="text" value={sizeText}
              onChange={(e) => setSizeText(e.target.value)} />
            <span className="conv-unit">mm (~500)</span>
          </span>
        </label>
        <div className="fit-row2">
          <label className="conv-field" htmlFor="fit-hole">
            <span className="calc-label">구멍 (대문자)</span>
            <select id="fit-hole" className="conv-select" value={hole} onChange={(e) => setHole(e.target.value as HoleClass)}>
              {HOLES.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </label>
          <label className="conv-field" htmlFor="fit-shaft">
            <span className="calc-label">축 (소문자)</span>
            <select id="fit-shaft" className="conv-select" value={shaft} onChange={(e) => setShaft(e.target.value as ShaftClass)}>
              {SHAFTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        </div>
        <div className="conv-sub">
          <span className="sim-q">자주 쓰는 짝</span>
          <div className="fit-quick">
            {QUICK_PAIRS.map((p) => {
              const on = p.hole === hole && p.shaft === shaft;
              return (
                <button key={`${p.hole}/${p.shaft}`} type="button" className={`chip-btn${on ? ' on' : ''}`} aria-pressed={on}
                  onClick={() => { setHole(p.hole); setShaft(p.shaft); }}>
                  <span>{p.hole}/{p.shaft}</span><small>{p.use}</small>
                </button>
              );
            })}
          </div>
        </div>
      </fieldset>

      {!r.ok ? (
        <div className="warn small" role="alert">{r.error}</div>
      ) : (
        <>
          <FitHero r={r} />
          <ZoneDiagram r={r} />
          <table className="fit-table">
            <caption className="sr-only">구멍과 축의 허용차와 한계 치수</caption>
            <thead><tr><th scope="col"> </th><th scope="col">위 허용차</th><th scope="col">아래 허용차</th><th scope="col">한계 (mm)</th></tr></thead>
            <tbody>
              <tr><th scope="row">구멍 {r.hole.cls}</th><td>{fmtDev(r.hole.upper)} µm</td><td>{fmtDev(r.hole.lower)} µm</td><td data-testid="hole-limits">{fmtMM(r.hole.min)} ~ {fmtMM(r.hole.max)}</td></tr>
              <tr><th scope="row">축 {r.shaft.cls}</th><td>{fmtDev(r.shaft.upper)} µm</td><td>{fmtDev(r.shaft.lower)} µm</td><td data-testid="shaft-limits">{fmtMM(r.shaft.min)} ~ {fmtMM(r.shaft.max)}</td></tr>
            </tbody>
          </table>
          <p className="muted small conv-hint">표 구간: {r.hole.rangeText} · IT{r.hole.grade} = {r.hole.it} µm, IT{r.shaft.grade} = {r.shaft.it} µm. 1 µm = 0.001 mm.</p>
          <div className="calc-steps">
            <button type="button" className="btn btn-wide" aria-expanded={openSteps} onClick={() => setOpenSteps((o) => !o)}>
              {openSteps ? '계산 과정 접기' : '계산 과정 보기 (표 → 허용차 → 한계 → 틈새)'}
            </button>
            {openSteps && <ol className="step-lines">{r.steps.map((l, i) => <li key={i}>{l}</li>)}</ol>}
          </div>
          <p className="calc-note small muted"><b>이 값의 전제</b> — 20 °C 에서의 치수(ISO 1), 구멍·축이 완전한 원통이라고 봐요. 진원도·원통도(DR05), 온도 차, 표면 거칠기로 실제 맞춤은 달라질 수 있어요. 검사·발주에는 도면과 규격 원문(ISO 286-2 / KS B 0401)을 확인하세요.</p>
        </>
      )}
    </>
  );
}

function FitHero({ r }: { r: FitResult }) {
  const tone = r.type === 'clearance' ? 'tone-clear' : r.type === 'interference' ? 'tone-int' : 'tone-trans';
  const lines: { k: string; v: string }[] = [];
  if (r.type === 'clearance') {
    lines.push({ k: '최대 틈새', v: umToMM(r.maxClearance) }, { k: '최소 틈새', v: umToMM(r.minClearance) });
  } else if (r.type === 'interference') {
    lines.push({ k: '최대 죔새', v: umToMM(-r.minClearance) }, { k: '최소 죔새', v: umToMM(-r.maxClearance) });
  } else {
    lines.push({ k: '최대 틈새', v: umToMM(r.maxClearance) }, { k: '최대 죔새', v: umToMM(-r.minClearance) });
  }
  return (
    <div className={`calc-hero fit-hero ${tone}`} aria-live="polite">
      <span className="hero-label">φ{r.size} {r.hole.cls}/{r.shaft.cls}</span>
      <span className="hero-num" data-testid="fit-type">{FIT_LABEL[r.type]}</span>
      <dl className="calc-out">
        {lines.map((l) => <div key={l.k}><dt>{l.k}</dt><dd data-testid={l.k}>{l.v} <small>mm</small></dd></div>)}
      </dl>
      <span className="small muted">
        {r.type === 'clearance' ? '언제나 틈이 있어요 — 돌거나 미끄러지는 자리.'
          : r.type === 'interference' ? '언제나 죄어 있어요 — 눌러 끼우거나 데워 끼워요.'
            : '짝에 따라 틈새도 죔새도 생겨요 — 가볍게 두드려 넣는 자리.'}
      </span>
    </div>
  );
}

/** 공차대 그림 — 가로선 = 기준 치수(0), 위아래 = 허용차(µm). 구멍은 파랑 빗금, 축은 주황 면 + 글자로 구분. */
function ZoneDiagram({ r }: { r: FitResult }) {
  const W = 340, H = 220, top = 22, bottom = 22;
  const vals = [0, r.hole.upper, r.hole.lower, r.shaft.upper, r.shaft.lower];
  let hi = Math.max(...vals), lo = Math.min(...vals);
  const pad = Math.max((hi - lo) * 0.12, 2);
  hi += pad; lo -= pad;
  const y = (v: number) => top + ((hi - v) / (hi - lo)) * (H - top - bottom);
  const y0 = y(0);
  const bar = (x: number, w: number, upper: number, lower: number) => ({ x, w, y1: y(upper), y2: y(lower) });
  const hb = bar(96, 78, r.hole.upper, r.hole.lower);
  const sb = bar(200, 78, r.shaft.upper, r.shaft.lower);
  const minH = (b: { y1: number; y2: number }) => Math.max(b.y2 - b.y1, 2);
  return (
    <svg className="fit-svg" viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label={`공차대 그림: 구멍 ${r.hole.cls} ${fmtDev(r.hole.lower)}~${fmtDev(r.hole.upper)} µm, 축 ${r.shaft.cls} ${fmtDev(r.shaft.lower)}~${fmtDev(r.shaft.upper)} µm`}>
      <defs>
        <pattern id="fit-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#dbe6fd" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="#2563eb" strokeWidth="1.6" />
        </pattern>
      </defs>
      <text x={8} y={14} fontSize="11" fill="#5b6472">µm (허용차)</text>
      <line x1={60} x2={W - 8} y1={y0} y2={y0} stroke="#1f2937" strokeWidth="1.5" />
      <text x={8} y={y0 - 4} fontSize="11" fill="#1f2937" fontWeight="700">기준선</text>
      <text x={8} y={y0 + 12} fontSize="11" fill="#5b6472">φ{r.size}</text>
      {/* 구멍 */}
      <rect x={hb.x} y={hb.y1} width={hb.w} height={minH(hb)} fill="url(#fit-hatch)" stroke="#2563eb" strokeWidth="1.5" />
      <text x={hb.x + hb.w / 2} y={H - 6} fontSize="12" textAnchor="middle" fill="#1d4ed8" fontWeight="800">구멍 {r.hole.cls}</text>
      <text x={hb.x - 4} y={hb.y1 + 4} fontSize="11" textAnchor="end" fill="#1f2937">{fmtDev(r.hole.upper)}</text>
      <text x={hb.x - 4} y={hb.y1 + minH(hb) + 4} fontSize="11" textAnchor="end" fill="#1f2937">{fmtDev(r.hole.lower)}</text>
      {/* 축 */}
      <rect x={sb.x} y={sb.y1} width={sb.w} height={minH(sb)} fill="#fed7aa" stroke="#c2410c" strokeWidth="1.5" />
      <text x={sb.x + sb.w / 2} y={H - 6} fontSize="12" textAnchor="middle" fill="#c2410c" fontWeight="800">축 {r.shaft.cls}</text>
      <text x={sb.x + sb.w + 4} y={sb.y1 + 4} fontSize="11" fill="#1f2937">{fmtDev(r.shaft.upper)}</text>
      <text x={sb.x + sb.w + 4} y={sb.y1 + minH(sb) + 4} fontSize="11" fill="#1f2937">{fmtDev(r.shaft.lower)}</text>
    </svg>
  );
}

interface Row { nominal: string; tol: string }
const MD23_EXAMPLE: Row[] = Array.from({ length: 4 }, () => ({ nominal: '10', tol: '0.05' }));

function StackPanel() {
  const [rows, setRows] = useState<Row[]>(MD23_EXAMPLE);
  const [openSteps, setOpenSteps] = useState(true);
  const items = rows.map((r) => ({ nominal: parse(r.nominal), tol: parse(r.tol) }));
  const res = stackUp(items);
  const set = (i: number, k: keyof Row, v: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const show = (v: number) => String(Number(v.toFixed(4)));

  return (
    <>
      <fieldset className="conv-box">
        <legend>한 줄로 쌓인 부품 (두께 ± 공차)</legend>
        {rows.map((r, i) => (
          <div className="fit-stack-row" key={i}>
            <span className="n" aria-hidden="true">{i + 1}</span>
            <label className="conv-field" htmlFor={`st-n-${i}`}>
              <span className="calc-label">{i + 1}번 치수 mm</span>
              <input id={`st-n-${i}`} className="sim-input" inputMode="decimal" type="text" value={r.nominal} onChange={(e) => set(i, 'nominal', e.target.value)} />
            </label>
            <label className="conv-field" htmlFor={`st-t-${i}`}>
              <span className="calc-label">± 공차 mm</span>
              <input id={`st-t-${i}`} className="sim-input" inputMode="decimal" type="text" value={r.tol} onChange={(e) => set(i, 'tol', e.target.value)} />
            </label>
            <button type="button" className="fit-x" aria-label={`${i + 1}번 줄 지우기`} disabled={rows.length <= 1}
              onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        <div className="fit-row2">
          <button type="button" className="btn" onClick={() => setRows((rs) => [...rs, { nominal: '5', tol: '0.1' }])}>줄 더하기</button>
          <button type="button" className="btn" onClick={() => setRows(MD23_EXAMPLE)}>MD23 예로</button>
        </div>
      </fieldset>
      {!res.ok ? (
        <div className="warn small" role="alert">{res.errors.join(' ')}</div>
      ) : (
        <>
          <dl className="calc-out">
            <div><dt>기준 합 ({res.n}개)</dt><dd data-testid="stack-nominal">{show(res.nominal)} <small>mm</small></dd></div>
            <div><dt>최악 조건 (산술 합)</dt><dd data-testid="stack-worst">± {show(res.worst)} <small>mm</small></dd></div>
            <div><dt>통계적 (RSS)</dt><dd data-testid="stack-rss">± {show(res.rss)} <small>mm</small></dd></div>
            <div><dt>RSS ÷ 최악</dt><dd>{res.worst > 0 ? `${Math.round((res.rss / res.worst) * 100)} %` : '—'}</dd></div>
          </dl>
          <div className="calc-steps">
            <button type="button" className="btn btn-wide" aria-expanded={openSteps} onClick={() => setOpenSteps((o) => !o)}>
              {openSteps ? '계산 과정 접기' : '계산 과정 보기'}
            </button>
            {openSteps && <ol className="step-lines">{res.steps.map((l, i) => <li key={i}>{l}</li>)}</ol>}
          </div>
          <p className="calc-note small muted"><b>이 값의 전제</b> — 치수가 한 방향으로 더해지는 직렬 쌓임이에요(빼는 치수는 따로 계산). RSS 는 각 치수가 서로 독립이고, 공차 가운데를 중심으로 정규 분포하며, ± 공차 = ± 3σ 라고 볼 때의 값이에요 — 그래도 약 0.27 % 는 범위 밖이에요. 안전·누설 자리는 최악 조건으로 보세요.</p>
        </>
      )}
    </>
  );
}
