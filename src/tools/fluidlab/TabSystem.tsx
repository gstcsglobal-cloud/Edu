// 탭 — 부차 손실·시스템 곡선(FL09): 부품을 더하면 H = H_s + kQ² 곡선이 갱신된다. 펌프 곡선(단순식)을 겹치면 운전점.
import { useState } from 'react';
import { fx, FITTINGS, operatingPoint, systemCurve, type Part } from './fluid';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, useDraft } from './ui';

interface Row extends Part { key: number }
let seq = 1;
const row = (id: string, n = 1): Row => { const ft = FITTINGS.find((x) => x.id === id)!; return { key: seq++, label: ft.label, K: ft.K, n }; };
const EX1 = () => [row('entry'), row('elbow', 4), row('gate'), row('check'), row('exit')];

export default function TabSystem() {
  const [mode, setMode] = useState<'parts' | 'direct'>('parts');
  const [rows, setRows] = useState<Row[]>(EX1);
  const [add, setAdd] = useState('globe');
  const [pump, setPump] = useState(false);
  const [ghost, setGhost] = useState<{ hs: number; k: number } | null>(null);
  const s = useDraft({ hs: 8, d: 50, L: 30, f: 0.02, q: 3, k: 0.25, h0: 20, b: 0.5 });

  const sys = mode === 'parts' ? systemCurve({ hs: s.n.hs, dMm: s.n.d, L: s.n.L, f: s.n.f, parts: rows, qLs: s.n.q }) : null;
  const k = mode === 'parts' ? (sys && sys.ok ? sys.k : NaN) : s.n.k;
  const directErr = mode === 'direct' && (!Number.isFinite(s.n.hs) || !Number.isFinite(s.n.k) || s.n.k < 0) ? ['정적 높이와 k(0 이상)를 넣어 주세요.'] : null;
  const op = pump && Number.isFinite(k) ? operatingPoint(s.n.hs, k, s.n.h0, s.n.b) : null;

  const setN = (key: number, n: number) => setRows((p) => p.map((r) => (r.key === key ? { ...r, n: Math.max(0, n) } : r)));
  const setK = (key: number, K: number) => setRows((p) => p.map((r) => (r.key === key ? { ...r, K } : r)));
  const del = (key: number) => setRows((p) => p.filter((r) => r.key !== key));
  const doAdd = () => setRows((p) => {
    if (add === 'custom') return [...p, { key: seq++, label: '직접 넣은 부품', K: 1, n: 1 }];
    const hit = p.find((r) => r.label === FITTINGS.find((x) => x.id === add)!.label);
    return hit ? p.map((r) => (r === hit ? { ...r, n: r.n + 1 } : r)) : [...p, row(add)];
  });

  return (
    <Sec id="fl-sy-h" title="시스템 곡선 — 부품을 더해 보세요">
      <Presets items={[
        { label: '탱크→탱크 8 m, 3 L/s', sub: 'FL09 풀이 ① → 10.01 m', on: () => { setMode('parts'); setRows(EX1()); setPump(false); setGhost(null); s.load({ hs: 8, d: 50, L: 30, f: 0.02, q: 3 }); } },
        { label: '운전점 8 + 0.25Q²', sub: 'FL09 풀이 ② → 4 L/s·12 m', on: () => { setMode('direct'); setPump(true); setGhost(null); s.load({ hs: 8, k: 0.25, h0: 20, b: 0.5, q: 4 }); } },
        { label: '노즐 막힘 k 2배', sub: 'FL09 풀이 ② → 3.46 L/s·14 m', on: () => { setMode('direct'); setPump(true); setGhost({ hs: 8, k: 0.25 }); s.load({ hs: 8, k: 0.5, h0: 20, b: 0.5, q: 4 }); } },
      ]} />
      <fieldset className="conv-box">
        <legend>시스템</legend>
        <Seg label="시스템을 무엇으로" value={mode} onChange={setMode} options={[{ v: 'parts', label: '관 + 부품으로 계산' }, { v: 'direct', label: '식 H_s + kQ² 직접' }]} />
        <NumField id="fl-sy-hs" label="정적 높이 차 H_s (위 액면 − 아래 액면)" unit="m" value={s.d.hs} onChange={s.set('hs')} />
        {mode === 'direct'
          ? <NumField id="fl-sy-k" label="k" unit="m/(L/s)²" value={s.d.k} onChange={s.set('k')} />
          : (
            <>
              <div className="conv-row2">
                <NumField id="fl-sy-d" label="안지름" unit="mm" value={s.d.d} onChange={s.set('d')} />
                <NumField id="fl-sy-l" label="관 길이" unit="m" value={s.d.L} onChange={s.set('L')} />
              </div>
              <div className="conv-row2">
                <NumField id="fl-sy-f" label="마찰 계수 f" unit="" value={s.d.f} onChange={s.set('f')} />
                <NumField id="fl-sy-q" label="설계 유량" unit="L/s" value={s.d.q} onChange={s.set('q')} />
              </div>
              <p className="muted small conv-hint">f 는 «관 손실» 탭에서 콜브룩으로 구해 넣을 수 있어요.</p>
            </>
          )}
      </fieldset>
      {mode === 'parts' && (
        <fieldset className="conv-box">
          <legend>부품 (K 는 FL09 대표값)</legend>
          <ul className="fl-parts">
            {rows.map((r) => (
              <li key={r.key} className="fl-part">
                <span className="fl-part-name">{r.label}</span>
                <label className="fl-part-k">
                  <span className="sr-only">{r.label} K</span>
                  <span aria-hidden="true">K</span>
                  <input className="sim-input" inputMode="decimal" type="text" value={String(r.K)} onChange={(e) => { const v = Number(e.target.value.replace(',', '.')); if (Number.isFinite(v)) setK(r.key, v); }} />
                </label>
                <span className="fl-step" role="group" aria-label={`${r.label} 개수`}>
                  <button type="button" className="btn" aria-label={`${r.label} 하나 빼기`} onClick={() => setN(r.key, r.n - 1)}>−</button>
                  <b className="num" aria-live="polite">{r.n}</b>
                  <button type="button" className="btn" aria-label={`${r.label} 하나 더하기`} onClick={() => setN(r.key, r.n + 1)}>+</button>
                </span>
                <button type="button" className="btn fl-del" aria-label={`${r.label} 지우기`} onClick={() => del(r.key)}>지우기</button>
              </li>
            ))}
          </ul>
          <div className="fl-add">
            <label className="conv-field" htmlFor="fl-sy-add">
              <span className="calc-label">부품 더하기</span>
              <select id="fl-sy-add" className="conv-select" value={add} onChange={(e) => setAdd(e.target.value)}>
                {FITTINGS.map((x) => <option key={x.id} value={x.id}>{x.label} (K {x.K})</option>)}
                <option value="custom">직접 넣기 (K 를 고쳐 써요)</option>
              </select>
            </label>
            <button type="button" className="btn" onClick={doAdd}>더하기</button>
          </div>
        </fieldset>
      )}
      <fieldset className="conv-box">
        <legend>펌프 곡선 겹치기 (선택)</legend>
        <label className="conv-toggle">
          <input type="checkbox" checked={pump} onChange={(e) => setPump(e.target.checked)} />
          <span>펌프 H = H₀ − bQ² 로 운전점 찾기</span>
        </label>
        {pump && (
          <div className="conv-row2">
            <NumField id="fl-sy-h0" label="체절 양정 H₀" unit="m" value={s.d.h0} onChange={s.set('h0')} />
            <NumField id="fl-sy-b" label="b" unit="m/(L/s)²" value={s.d.b} onChange={s.set('b')} />
          </div>
        )}
      </fieldset>

      {sys && !sys.ok ? <Errors errors={sys.errors} /> : directErr ? <Errors errors={directErr} /> : (
        <>
          {sys && sys.ok && (
            <>
              <Hero label={`설계 유량 ${fx(s.n.q, 2)} L/s 에 필요한 양정`} value={fx(sys.H, 2)} unit="m" testId="fl-sy-H"
                sub={`H = ${fx(s.n.hs, 2)} + ${fx(sys.k, 4)}Q² · 부품 몫 ${fx(sys.partShare * 100, 0)} %`} />
              <Out items={[
                { k: '유속 v', v: fx(sys.v, 3), u: 'm/s' },
                { k: '직관 f L/D', v: fx(sys.fLD, 2) },
                { k: '부품 ΣK', v: fx(sys.sumK, 2), id: 'fl-sy-sk' },
                { k: '손실 합', v: fx(sys.loss, 2), u: 'm' },
              ]} />
            </>
          )}
          <Curve hs={s.n.hs} k={k} qd={mode === 'parts' ? s.n.q : NaN} pump={pump ? { h0: s.n.h0, b: s.n.b } : null}
            op={op && op.ok ? op : null} ghost={ghost} />
          <div className="fl-btnrow">
            <button type="button" className="btn" onClick={() => setGhost({ hs: s.n.hs, k })}>지금 곡선 남겨 두기 (비교용)</button>
            {ghost && <button type="button" className="btn" onClick={() => setGhost(null)}>남긴 곡선 지우기</button>}
          </div>
          {op && !op.ok && <Errors errors={op.errors} />}
          {op && op.ok && (
            <Hero label="운전점 (두 곡선의 교점)" value={fx(op.q, 2)} unit="L/s" testId="fl-sy-op" sub={`양정 ${fx(op.h, 2)} m${ghost ? ` · 남긴 곡선과의 차 ${fx(op.q - Math.sqrt((s.n.h0 - ghost.hs) / (s.n.b + ghost.k)), 2)} L/s` : ''}`} />
          )}
          <Steps steps={[...(sys && sys.ok ? sys.steps : []), ...(op && op.ok ? op.steps : [])]} formula="h = K v²/2g · H = H_s + (f L/D + ΣK) v²/2g = H_s + kQ²" />
        </>
      )}
    </Sec>
  );
}

function Curve({ hs, k, qd, pump, op, ghost }: {
  hs: number; k: number; qd: number; pump: { h0: number; b: number } | null; op: { q: number; h: number } | null; ghost: { hs: number; k: number } | null;
}) {
  if (!Number.isFinite(hs) || !Number.isFinite(k)) return null;
  const W = 340, H = 200, L = 36, R = 10, T = 12, B = 28;
  const qMax = Math.max(1, (Number.isFinite(qd) ? qd * 2 : 0), op ? op.q * 1.5 : 0, pump && pump.b > 0 ? Math.sqrt(Math.max(0, pump.h0) / pump.b) * 1.05 : 0, 5);
  const sysH = (q: number, a = hs, kk = k) => a + kk * q * q;
  const hMax = Math.max(sysH(qMax), pump ? pump.h0 : 0, ghost ? sysH(qMax, ghost.hs, ghost.k) : 0, 1) * 1.08;
  const hMin = Math.min(0, hs);
  const x = (q: number) => L + (q / qMax) * (W - L - R);
  const y = (h: number) => T + (1 - (h - hMin) / (hMax - hMin)) * (H - T - B);
  const line = (fn: (q: number) => number) => Array.from({ length: 41 }, (_, i) => (i / 40) * qMax).map((q) => `${x(q).toFixed(1)},${y(Math.min(hMax, Math.max(hMin, fn(q)))).toFixed(1)}`).join(' ');
  const ticks = (max: number) => { const st = max > 40 ? 10 : max > 16 ? 5 : max > 6 ? 2 : 1; return Array.from({ length: Math.floor(max / st) + 1 }, (_, i) => i * st); };
  return (
    <figure className="fl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`시스템 곡선 H = ${fx(hs, 2)} + ${fx(k, 4)}Q²${op ? `, 운전점 ${fx(op.q, 2)} L/s ${fx(op.h, 2)} m` : ''}`}>
        {ticks(hMax).map((h) => <g key={h}><line x1={L} x2={W - R} y1={y(h)} y2={y(h)} stroke="#e3e7ec" /><text x={L - 4} y={y(h) + 4} textAnchor="end" fontSize="10" fill="#5b6472">{h}</text></g>)}
        {ticks(qMax).map((q) => <text key={q} x={x(q)} y={H - 12} textAnchor="middle" fontSize="10" fill="#5b6472">{q}</text>)}
        <text x={W - R} y={H - 1} textAnchor="end" fontSize="10" fill="#5b6472">Q (L/s)</text>
        <text x="2" y={T + 4} fontSize="10" fill="#5b6472">H (m)</text>
        <line x1={L} x2={W - R} y1={y(hs)} y2={y(hs)} stroke="#94a3b8" strokeDasharray="3 3" />
        <text x={L + 4} y={y(hs) - 4} fontSize="10" fill="#5b6472">정적 높이 {fx(hs, 1)} m</text>
        {ghost && <polyline points={line((q) => sysH(q, ghost.hs, ghost.k))} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 4" />}
        <polyline points={line((q) => sysH(q))} fill="none" stroke="#2563eb" strokeWidth="2.8" />
        {pump && <polyline points={line((q) => pump.h0 - pump.b * q * q)} fill="none" stroke="#c2410c" strokeWidth="2.5" />}
        {Number.isFinite(qd) && <circle cx={x(qd)} cy={y(sysH(qd))} r="4.5" fill="#2563eb" />}
        {op && <><circle cx={x(op.q)} cy={y(op.h)} r="6" fill="#1f2937" stroke="#fff" strokeWidth="2" /><text x={x(op.q) + 8} y={y(op.h) - 8} fontSize="11" fontWeight="700" fill="#1f2937">운전점</text></>}
      </svg>
      <figcaption className="muted small">파랑 실선 = 시스템 곡선{pump ? ' · 주황 = 펌프 곡선' : ''}{ghost ? ' · 회색 점선 = 남겨 둔 곡선' : ''}. 부품을 더하면 곡선이 가팔라지고 운전점이 왼쪽(유량 ↓)으로 가요.</figcaption>
    </figure>
  );
}
