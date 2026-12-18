// 탭 — 덕트 압력 사다리(FL19): 메인 덕트 압력에서 구간 손실을 거슬러 더해 각 지점(인렛까지)의 압력. 아래에 원형 덕트 구간 손실 계산.
import { useState } from 'react';
import { ductLadder, ductLoss, fx, G, type LadderPt } from './fluid';
import { Errors, Hero, NumField, Out, Presets, Sec, Steps, useDraft } from './ui';

interface SegRow { key: number; name: string; loss: string }
let seq = 1;
const mk = (name: string, loss: number): SegRow => ({ key: seq++, name, loss: String(loss) });
const num = (s: string) => { const t = s.trim().replace(/,/g, '').replace(/[−–]/g, '-'); return t === '' ? NaN : Number(t); };

export default function TabDuct() {
  const [segs, setSegs] = useState<SegRow[]>(() => [mk('스크러버 내부', 400), mk('출구 덕트', 150)]);
  const m = useDraft({ main: -800 });
  const r = ductLadder(m.n.main, segs.map((s) => ({ name: s.name || '구간', loss: num(s.loss) })));
  const preset = (main: number, inner: number, out: number) => { m.load({ main }); setSegs([mk('스크러버 내부', inner), mk('출구 덕트', out)]); };
  const upd = (key: number, k: 'name' | 'loss', v: string) => setSegs((p) => p.map((s) => (s.key === key ? { ...s, [k]: v } : s)));
  const move = (i: number, d: -1 | 1) => setSegs((p) => { const n = [...p]; const j = i + d; if (j < 0 || j >= n.length) return p; [n[i], n[j]] = [n[j], n[i]]; return n; });

  return (
    <>
      <Sec id="fl-dl-h" title="덕트 압력 사다리 — 메인에서 거슬러 올라가며">
        <Presets items={[
          { label: '평소', sub: 'FL19 → 출구 −650, 인렛 −250 Pa', on: () => preset(-800, 400, 150) },
          { label: '(가) 데미스터 막힘 +300', sub: 'FL19 풀이 ② → 인렛 +50 Pa', on: () => preset(-800, 700, 150) },
          { label: '(나) 메인이 −450 으로', sub: 'FL19 풀이 ② → 인렛 +100 Pa', on: () => preset(-450, 400, 150) },
        ]} />
        <fieldset className="conv-box">
          <legend>메인 덕트와 구간 (흐름 순서: 인렛 → 메인)</legend>
          <NumField id="fl-dl-main" label="메인 덕트 연결점 압력" unit="Pa" value={m.d.main} onChange={m.set('main')} />
          <ol className="fl-segs">
            {segs.map((s, i) => (
              <li key={s.key} className="fl-seg-row">
                <label className="conv-field" htmlFor={`fl-dl-n${s.key}`}>
                  <span className="calc-label">구간 {i + 1} 이름</span>
                  <input id={`fl-dl-n${s.key}`} className="sim-input" type="text" value={s.name} onChange={(e) => upd(s.key, 'name', e.target.value)} />
                </label>
                <label className="conv-field" htmlFor={`fl-dl-l${s.key}`}>
                  <span className="calc-label">손실</span>
                  <span className="conv-input-wrap">
                    <input id={`fl-dl-l${s.key}`} className="sim-input conv-input" inputMode="decimal" type="text" value={s.loss} onChange={(e) => upd(s.key, 'loss', e.target.value)} />
                    <span className="conv-unit">Pa</span>
                  </span>
                </label>
                <span className="fl-seg-btns">
                  <button type="button" className="btn" aria-label={`${s.name} 위로`} onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                  <button type="button" className="btn" aria-label={`${s.name} 아래로`} onClick={() => move(i, 1)} disabled={i === segs.length - 1}>↓</button>
                  <button type="button" className="btn" aria-label={`${s.name} 지우기`} onClick={() => setSegs((p) => p.filter((x) => x.key !== s.key))}>지우기</button>
                </span>
              </li>
            ))}
          </ol>
          <button type="button" className="btn" onClick={() => setSegs((p) => [...p, mk(`구간 ${p.length + 1}`, 100)])}>구간 더하기</button>
          <p className="muted small conv-hint">위가 인렛 쪽, 아래가 메인 덕트 쪽이에요. 손실은 양수(Pa)로 — 부압은 메인 압력에만 − 를 붙여요.</p>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="인렛 압력" value={fx(r.inlet, 0)} unit="Pa" testId="fl-dl-inlet" tone={r.positive ? 'bad' : 'ok'}
              sub={`${fx(r.inlet / G, 1)} mmH2O · ${r.positive ? '양압 — 공정 장비 쪽으로 역류 위험' : '부압 유지'}`} />
            <Ladder pts={r.points} />
            <table className="fl-table">
              <caption className="muted small">지점별 압력 (인렛 → 메인)</caption>
              <thead><tr><th scope="col">지점</th><th scope="col">Pa</th><th scope="col">mmH2O</th></tr></thead>
              <tbody>{r.points.map((p, i) => <tr key={i}><th scope="row">{p.name}</th><td>{fx(p.p, 0)}</td><td>{fx(p.p / G, 1)}</td></tr>)}</tbody>
            </table>
            {r.positive && <p className="warn small" role="status">인렛이 양압이에요 — 독성 가스가 공정 장비 쪽으로 샐 수 있어요. 사다리 전체가 0 쪽으로 올라갔으면 메인 배기, 막힌 칸 위쪽만 올라갔으면 스크러버 내부를 먼저 봐요(FL19).</p>}
            <Steps steps={r.steps} formula="인렛 압력 = 메인 덕트 압력 + 사이 손실의 합 · −1 mmH2O ≈ −9.8 Pa" />
          </>
        )}
      </Sec>
      <DuctLoss onAdd={(loss) => setSegs((p) => [...p, mk('계산한 덕트 구간', Math.round(loss * 10) / 10)])} />
    </>
  );
}

function Ladder({ pts }: { pts: LadderPt[] }) {
  const W = 340, H = 210, L = 46, R = 12, T = 14, B = 40;
  const ps = pts.map((p) => p.p);
  const hi = Math.max(0, ...ps), lo = Math.min(0, ...ps);
  const pad = (hi - lo || 100) * 0.12;
  const y = (p: number) => T + ((hi + pad - p) / (hi - lo + 2 * pad)) * (H - T - B);
  const step = (W - L - R) / pts.length;
  const x0 = (i: number) => L + i * step;
  let path = '';
  pts.forEach((p, i) => { path += `${i === 0 ? 'M' : 'L'}${x0(i).toFixed(1)},${y(p.p).toFixed(1)} H${(x0(i) + step).toFixed(1)} `; });
  return (
    <figure className="fl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`압력 사다리: ${pts.map((p) => `${p.name} ${fx(p.p, 0)} Pa`).join(', ')}`}>
        {hi > 0 && <rect x={L} y={y(hi + pad)} width={W - L - R} height={y(0) - y(hi + pad)} fill="#fee2e2" />}
        {hi > 0 && <text x={W - R - 2} y={y(hi + pad) + 12} textAnchor="end" fontSize="10" fill="#b91c1c">양압 — 역류 위험</text>}
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="#1f2937" />
        <text x={L - 4} y={y(0) + 4} textAnchor="end" fontSize="10" fill="#1f2937">0 Pa</text>
        <path d={path} fill="none" stroke="#2563eb" strokeWidth="3" />
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={x0(i) + step / 2} cy={y(p.p)} r="4.5" fill={p.p > 0 ? '#b91c1c' : '#2563eb'} />
            <text x={x0(i) + step / 2} y={y(p.p) - 8} textAnchor="middle" fontSize="11" fontWeight="700" fill={p.p > 0 ? '#b91c1c' : '#1f2937'}>{fx(p.p, 0)}</text>
            <text x={x0(i) + step / 2} y={H - 22} textAnchor="middle" fontSize="9.5" fill="#5b6472">{p.name.length > 9 ? `${p.name.slice(0, 8)}…` : p.name}</text>
          </g>
        ))}
        <text x={L} y={H - 6} fontSize="10" fill="#5b6472">흐름 → (인렛에서 메인 덕트로)</text>
      </svg>
      <figcaption className="muted small">흐름을 따라 손실만큼 계단처럼 내려가요 — 거꾸로 메인에서 보면 손실만큼 0 쪽으로 올라와요.</figcaption>
    </figure>
  );
}

function DuctLoss({ onAdd }: { onAdd: (loss: number) => void }) {
  const s = useDraft({ q: 6, d: 100, L: 10, f: 0.02, k: 0.9, rho: 1.2 });
  const r = ductLoss(s.n.q, s.n.d, s.n.L, s.n.f, s.n.k, s.n.rho);
  return (
    <Sec id="fl-dk-h" title="원형 덕트 한 구간의 손실">
      <Presets items={[
        { label: '100 mm·10 m·6 m³/min, 엘보 3', sub: 'FL19 풀이 ① → 282 Pa', on: () => s.load({ q: 6, d: 100, L: 10, f: 0.02, k: 0.9, rho: 1.2 }) },
        { label: '같은 덕트를 125 mm 로', sub: 'FL19 → 8.15 m/s', on: () => s.load({ q: 6, d: 125, L: 10, f: 0.02, k: 0.9, rho: 1.2 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>덕트</legend>
        <div className="conv-row2">
          <NumField id="fl-dk-q" label="풍량(실제)" unit="m³/min" value={s.d.q} onChange={s.set('q')} />
          <NumField id="fl-dk-d" label="안지름" unit="mm" value={s.d.d} onChange={s.set('d')} />
        </div>
        <div className="conv-row2">
          <NumField id="fl-dk-l" label="길이" unit="m" value={s.d.L} onChange={s.set('L')} />
          <NumField id="fl-dk-f" label="마찰 계수 f" unit="" value={s.d.f} onChange={s.set('f')} />
        </div>
        <div className="conv-row2">
          <NumField id="fl-dk-k" label="부품 ΣK (엘보 0.3 씩)" unit="" value={s.d.k} onChange={s.set('k')} />
          <NumField id="fl-dk-rho" label="공기 밀도" unit="kg/m³" value={s.d.rho} onChange={s.set('rho')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Out items={[
            { k: '손실', v: fx(r.loss, 1), u: 'Pa', id: 'fl-dk-loss' },
            { k: '물기둥으로', v: fx(r.mmAq, 1), u: 'mmH2O' },
            { k: '풍속', v: fx(r.v, 2), u: 'm/s' },
            { k: '동압', v: fx(r.pd, 2), u: 'Pa' },
          ]} />
          <button type="button" className="btn btn-wide" onClick={() => onAdd(r.loss)}>이 손실을 사다리 구간으로 더하기</button>
          <Steps steps={r.steps} formula="ΔP = (f L/D + ΣK) × ½ρv²" />
        </>
      )}
    </Sec>
  );
}
