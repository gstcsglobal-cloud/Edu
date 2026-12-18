// 탭 — 열저항 회로(TH15·TH22)·대류 h(TH16)·복사 T⁴(TH17)
import { useState } from 'react';
import { MATS, H_RANGES, inRanges, resist, newton, dittusBoelter, radiate, tcError, plates, type ResistOk } from './heat';
import { f, g } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Slider, Steps, parse, show, useDraft } from './ui';

/* ───────────── 열저항 회로 ───────────── */
type LDraft = { mat: string; name: string; k: string; t: string };
const ld = (mat: string, tmm: number, k?: number): LDraft => {
  const m = MATS.find((x) => x.id === mat);
  return { mat, name: m?.label ?? '층', k: show(k ?? m?.k ?? 1), t: show(tmm) };
};

export function TabResist() {
  const [geom, setGeom] = useState<'plane' | 'cyl'>('plane');
  const [layers, setLayers] = useState<LDraft[]>([ld('sus', 3), ld('ins', 50)]);
  const o = useDraft({ A: 1, L: 1, r0: 20, hIn: 0, hOut: 10, Tin: 300, Tout: 25 });
  const setL = (i: number, k: keyof LDraft) => (v: string) => setLayers((s) => s.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const pickMat = (i: number, id: string) => setLayers((s) => s.map((x, j) => {
    if (j !== i) return x;
    const m = MATS.find((y) => y.id === id);
    return m ? { ...x, mat: id, name: m.label, k: show(m.k) } : { ...x, mat: id };
  }));
  const r = resist({
    geom, A: o.n.A, L: o.n.L, r0: o.n.r0 / 1000, hIn: o.n.hIn, hOut: o.n.hOut, Tin: o.n.Tin, Tout: o.n.Tout,
    layers: layers.map((l) => ({ name: l.name, k: parse(l.k), t: parse(l.t) / 1000 })),
  });
  const pre = (gm: 'plane' | 'cyl', ls: LDraft[], v: Partial<Record<'A' | 'L' | 'r0' | 'hIn' | 'hOut' | 'Tin' | 'Tout', number>>) => {
    setGeom(gm); setLayers(ls); o.load({ A: 1, L: 1, r0: 20, hIn: 0, hOut: 0, ...v });
  };
  return (
    <Sec id="hl-rs" title="열저항 회로 — 층을 쌓으면 온도 분포">
      <Presets items={[
        { label: '외벽 SUS 3 mm + 보온 50 mm', sub: 'TH15 풀이 ① → 203.7 W · 45.4 °C', on: () => pre('plane', [ld('sus', 3), ld('ins', 50)], { hOut: 10, Tin: 300, Tout: 25 }) },
        { label: '배관 보온 r 30→60 mm', sub: 'TH15 풀이 ② → 39.9 W', on: () => pre('cyl', [ld('ins', 30)], { r0: 30, Tin: 150, Tout: 40 }) },
        { label: '히팅 배관 r 20 mm + 보온 30 mm', sub: 'TH22 풀이 ① → 31.5 W/m · 35.0 °C', on: () => pre('cyl', [ld('ins', 30)], { r0: 20, hOut: 10, Tin: 150, Tout: 25 }) },
        { label: '찬 배관 15 °C + 보온 10 mm', sub: 'TH22 풀이 ② → 겉 22.5 °C', on: () => pre('cyl', [ld('ins', 10)], { r0: 20, hOut: 10, Tin: 15, Tout: 25 }) },
        { label: '가는 선 r 2 mm + 보온 2 mm', sub: 'TH15 임계 반경 → 손실 18 % ↑', on: () => pre('cyl', [ld('ins', 2)], { r0: 2, hOut: 10, Tin: 60, Tout: 25 }) },
        { label: 'SUS 판 + 스케일 0.5 mm', sub: 'TH15 → 스케일이 판의 15배', on: () => pre('plane', [ld('sus', 0.5), ld('scale', 0.5)], { Tin: 40, Tout: 30 }) },
      ]} />
      <fieldset className="conv-box">
        <legend>모양</legend>
        <Seg label="모양" value={geom} options={[{ v: 'plane', label: '평판(벽)' }, { v: 'cyl', label: '원통(배관)' }]} onChange={setGeom} />
        {geom === 'plane'
          ? <NumField id="hl-rs-a" label="넓이 A" unit="m²" value={o.d.A} onChange={o.set('A')} />
          : <div className="conv-row2">
              <NumField id="hl-rs-r0" label="가장 안쪽 반지름" unit="mm" value={o.d.r0} onChange={o.set('r0')} />
              <NumField id="hl-rs-l" label="길이" unit="m" value={o.d.L} onChange={o.set('L')} />
            </div>}
      </fieldset>
      {layers.map((l, i) => (
        <fieldset key={i} className="conv-box hl-card">
          <legend>층 {i + 1} (안 → 밖)</legend>
          <div className="hl-card-head">
            <label className="conv-field" htmlFor={`hl-rs-m${i}`} style={{ flex: 1, minWidth: 0 }}>
              <span className="calc-label">재료</span>
              <select id={`hl-rs-m${i}`} className="conv-select" value={l.mat} onChange={(e) => pickMat(i, e.target.value)}>
                {MATS.map((m) => <option key={m.id} value={m.id}>{m.label} (k {m.k})</option>)}
                <option value="custom">직접 넣기</option>
              </select>
            </label>
            <button type="button" className="btn hl-del" onClick={() => setLayers((s) => s.filter((_, j) => j !== i))}>빼기</button>
          </div>
          <div className="conv-row2">
            <NumField id={`hl-rs-k${i}`} label="열전도율 k" unit="W/m·K" value={l.k} onChange={setL(i, 'k')} />
            <NumField id={`hl-rs-t${i}`} label="두께" unit="mm" value={l.t} onChange={setL(i, 't')} />
          </div>
        </fieldset>
      ))}
      <button type="button" className="btn hl-add" onClick={() => setLayers((s) => [...s, ld('ins', 25)])}>+ 층 더하기</button>
      <fieldset className="conv-box">
        <legend>양쪽 유체</legend>
        <div className="conv-row2">
          <NumField id="hl-rs-ti" label="안쪽 온도" unit="°C" value={o.d.Tin} onChange={o.set('Tin')} />
          <NumField id="hl-rs-to" label="바깥 온도" unit="°C" value={o.d.Tout} onChange={o.set('Tout')} />
        </div>
        <div className="conv-row2">
          <NumField id="hl-rs-hi" label="안쪽 h (0 = 없음)" unit="W/m²·K" value={o.d.hIn} onChange={o.set('hIn')} />
          <NumField id="hl-rs-ho" label="바깥 h (0 = 없음)" unit="W/m²·K" value={o.d.hOut} onChange={o.set('hOut')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label={geom === 'cyl' ? '열 흐름' : '열 흐름'} value={g(r.q, 4)} unit="W" sub={`전체 R ≈ ${g(r.R, 5)} K/W · 겉면 ${f(r.surf[r.surf.length - 1].T, 1)} °C`} testId="hl-rs-q" />
          <ProfileFig r={r} geom={geom} Tin={o.n.Tin} Tout={o.n.Tout} hIn={o.n.hIn > 0} hOut={o.n.hOut > 0} />
          <table className="hl-table">
            <caption className="muted">저항마다 몫 — 큰 저항에서 온도가 많이 떨어져요</caption>
            <thead><tr><th scope="col">저항</th><th scope="col">R [K/W]</th><th scope="col">몫</th><th scope="col">ΔT [K]</th></tr></thead>
            <tbody>{r.parts.map((p, i) => <tr key={i}><td>{p.name}</td><td>{g(p.R, 4)}</td><td>{f((p.R / r.R) * 100, 2)} %</td><td>{f(r.q * p.R, 2)}</td></tr>)}</tbody>
          </table>
          {r.rcr !== undefined && (
            <p className="muted small">임계 단열 반경 r_cr = k/h = {g(r.rcr * 1000, 3)} mm — 바깥 반지름이 이보다 작으면 보온을 감을수록 오히려 더 샐 수 있어요(TH15).</p>
          )}
          <Steps steps={r.steps} formula={geom === 'cyl' ? 'R_층 = ln(r₂/r₁)/(2πkL),  R_대류 = 1/(h·2πrL),  q = ΔT/ΣR' : 'R_층 = t/(kA),  R_대류 = 1/(hA),  q = ΔT/ΣR'} />
        </>
      )}
    </Sec>
  );
}

const COLORS = ['#fde68a', '#bfdbfe', '#fecaca', '#bbf7d0', '#ddd6fe', '#fed7aa'];
function ProfileFig({ r, geom, Tin, Tout, hIn, hOut }: { r: ResistOk; geom: 'plane' | 'cyl'; Tin: number; Tout: number; hIn: boolean; hOut: boolean }) {
  const W = 340, H = 200, M = 8, top = 16, bot = 30, FL = 34;
  const conds = r.parts.filter((p) => p.kind === 'cond');
  const n = conds.length;
  const inner = W - 2 * M - (hIn ? FL : 0) - (hOut ? FL : 0);
  // 층 폭: 실제 두께 비례, 단 최소 18 px(얇은 철판도 보이게)
  const ths = conds.map((p, i) => p.pos - (i === 0 ? r.surf[0].pos : conds[i - 1].pos));
  const tot = ths.reduce((a, b) => a + b, 0) || 1;
  const minW = 18;
  let ws = ths.map((t) => Math.max(minW, (t / tot) * inner));
  const sum = ws.reduce((a, b) => a + b, 0);
  if (n) ws = ws.map((w) => (w * inner) / sum);
  const Ts = [Tin, Tout, ...r.surf.map((s) => s.T)];
  const tmin = Math.min(...Ts), tmax = Math.max(...Ts);
  const pad = (tmax - tmin) * 0.08 || 1;
  const Y = (T: number) => top + (1 - (T - (tmin - pad)) / (tmax - tmin + 2 * pad)) * (H - top - bot);
  let x0 = M + (hIn ? FL : 0);
  const bands = conds.map((p, i) => { const b = { x: x0, w: ws[i], p, i }; x0 += ws[i]; return b; });
  const xEnd = x0;
  // 곡선: 층 안은 평판이면 직선, 원통이면 로그
  const path: string[] = [];
  if (hIn) path.push(`M${M},${Y(Tin)} L${M + FL},${Y(r.surf[0].T)}`);
  else path.push(`M${M + (hIn ? FL : 0)},${Y(r.surf[0].T)}`);
  bands.forEach((b, i) => {
    const T1 = r.surf[i].T, T2 = r.surf[i + 1].T;
    const r1 = r.surf[i].pos, r2 = r.surf[i + 1].pos;
    for (let k = 0; k <= 12; k++) {
      const s = k / 12;
      const fr = geom === 'cyl' && r1 > 0 ? Math.log(1 + s * (r2 / r1 - 1)) / Math.log(r2 / r1) : s;
      path.push(`L${(b.x + s * b.w).toFixed(1)},${Y(T1 + (T2 - T1) * fr).toFixed(1)}`);
    }
  });
  if (hOut) path.push(`L${W - M},${Y(Tout)}`);
  const label = (T: number) => `${f(T, 1)}`;
  return (
    <figure className="hl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`온도 분포: ${[hIn ? `안쪽 유체 ${f(Tin, 1)} °C` : '', ...r.surf.map((s, i) => `${i === 0 ? '안쪽 면' : `${conds[i - 1].name} 바깥`} ${f(s.T, 1)} °C`), hOut ? `바깥 유체 ${f(Tout, 1)} °C` : ''].filter(Boolean).join(', ')}`}>
        {hIn && <rect x={M} y={top} width={FL} height={H - top - bot} fill="#f2f4f7" />}
        {hOut && <rect x={xEnd} y={top} width={FL} height={H - top - bot} fill="#f2f4f7" />}
        {bands.map((b) => (
          <g key={b.i}>
            <rect x={b.x} y={top} width={b.w} height={H - top - bot} fill={COLORS[b.i % COLORS.length]} stroke="#5b6472" strokeWidth="0.6" />
            <text x={b.x + b.w / 2} y={H - bot + 12} fontSize="9" textAnchor="middle" fill="#1f2937">{b.p.name.length > 5 && b.w < 50 ? b.p.name.slice(0, 3) : b.p.name}</text>
            <text x={b.x + b.w / 2} y={H - bot + 23} fontSize="8.5" textAnchor="middle" fill="#5b6472">{f((ths[b.i]) * 1000, 1)} mm</text>
          </g>
        ))}
        {hIn && <text x={M + FL / 2} y={H - bot + 12} fontSize="9" textAnchor="middle" fill="#5b6472">안 유체</text>}
        {hOut && <text x={xEnd + FL / 2} y={H - bot + 12} fontSize="9" textAnchor="middle" fill="#5b6472">바깥</text>}
        <path d={path.join(' ')} fill="none" stroke="#b91c1c" strokeWidth="2.5" strokeLinejoin="round" />
        {(() => {
          // 가까운 두 면의 글자가 겹치면 뒤의 글자는 뺀다(점은 남긴다)
          let last: [number, number] | undefined;
          return r.surf.map((s, i) => {
            const x = i === 0 ? M + (hIn ? FL : 0) : bands[i - 1].x + bands[i - 1].w;
            const up = i % 2 === 0;
            const ty = Y(s.T) + (up ? -6 : 13);
            const tx = Math.min(Math.max(x, 22), W - 22);
            const clash = last && Math.abs(last[0] - tx) < 34 && Math.abs(last[1] - Y(s.T)) < 14;
            if (!clash) last = [tx, Y(s.T)];
            return (
              <g key={i}>
                <circle cx={x} cy={Y(s.T)} r="3" fill="#b91c1c" />
                {!clash && <text x={tx} y={ty} fontSize="10" textAnchor="middle" fill="#1f2937" fontWeight="700">{label(s.T)}</text>}
              </g>
            );
          });
        })()}
        {hIn && <text x={M + 2} y={Y(Tin) - 5} fontSize="10" fill="#1f2937">{label(Tin)}</text>}
        {hOut && <text x={W - M - 2} y={Y(Tout) - 5} fontSize="10" textAnchor="end" fill="#1f2937">{label(Tout)}</text>}
      </svg>
      <figcaption>빨간 선 = 온도 [°C]. 층 폭은 두께에 비례하되 아주 얇은 층(철판)도 보이게 넓혔어요{geom === 'cyl' ? ' · 원통 층 안은 로그 곡선' : ''}.</figcaption>
    </figure>
  );
}

/* ───────────── 대류 h ───────────── */
export function TabConv() {
  const hd = useDraft({ h: 10 });
  const hv = hd.n.h;
  const setHv = (v: number) => hd.load({ h: v });
  const [solve, setSolve] = useState<'q' | 'A' | 'dT'>('q');
  const o = useDraft({ q: 100, A: 0.5, dT: 40 });
  const rn = newton(hv, solve, o.n.q, o.n.A, o.n.dT);
  const d = useDraft({ Re: 50000, Pr: 5.83, k: 0.613, D: 25 });
  const [nexp, setN] = useState<0.4 | 0.3>(0.4);
  const rd = dittusBoelter(d.n.Re, d.n.Pr, nexp, d.n.k, d.n.D / 1000);
  const s = useDraft({ ratio: 2 });
  const W = 340, H = 190, L = 112, R = 10, lo = Math.log10(1), hi = Math.log10(200000);
  const X = (h: number) => L + ((Math.log10(h) - lo) / (hi - lo)) * (W - L - R);
  const hit = inRanges(hv);
  return (
    <>
      <Sec id="hl-hb" title="h 는 얼마쯤 — 대표 범위 막대(로그 눈금)">
        <figure className="hl-fig">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`h 범위 막대. 지금 h ${g(hv, 4)} W/(m²·K)${hit.length ? ` — ${hit.join(', ')} 범위 안` : ' — 어느 대표 범위에도 없음'}`}>
            {[1, 10, 100, 1000, 10000, 100000].map((v) => (
              <g key={v}><line x1={X(v)} y1={8} x2={X(v)} y2={H - 26} stroke="#e3e7ec" />
                <text x={X(v)} y={H - 12} fontSize="9" textAnchor="middle" fill="#5b6472">{v >= 1000 ? `${v / 1000}k` : v}</text></g>
            ))}
            {H_RANGES.map((rg, i) => {
              const y = 12 + i * 29, on = hv >= rg.lo && hv <= rg.hi;
              return (
                <g key={rg.id}>
                  <text x={L - 6} y={y + 13} fontSize="10" textAnchor="end" fill="#1f2937" fontWeight={on ? 700 : 400}>{rg.label}</text>
                  <rect x={X(rg.lo)} y={y} width={X(rg.hi) - X(rg.lo)} height={18} rx="4" fill={on ? '#2563eb' : '#bfdbfe'} />
                  <text x={X(rg.hi) + 3} y={y + 13} fontSize="8.5" fill="#5b6472">{rg.hi >= 1000 ? `${rg.hi / 1000}k` : rg.hi}</text>
                </g>
              );
            })}
            <line x1={X(Math.min(Math.max(hv, 1), 200000))} y1={6} x2={X(Math.min(Math.max(hv, 1), 200000))} y2={H - 26} stroke="#b91c1c" strokeWidth="2" />
            <text x={W - R} y={H - 2} fontSize="9" textAnchor="end" fill="#5b6472">h [W/(m²·K)]</text>
          </svg>
          <figcaption>TH16 이 옮긴 교과서 표의 대표 범위. 빨간 선 = 지금 h.</figcaption>
        </figure>
        <Slider id="hl-hb-h" label="h (로그 눈금으로 옮기기)" unit="W/(m²·K)" display={g(hv, 3)} min={0} max={5} step={0.01} value={Math.log10(Math.max(hv, 1))} onChange={(v) => setHv(Number((10 ** v).toPrecision(3)))} />
        <NumField id="hl-hb-hn" label="h 직접" unit="W/m²·K" value={hd.d.h} onChange={hd.set('h')} />
        <p className="small" role="status">{hit.length ? `이 h 는 ${hit.join(' · ')} 범위 안이에요.` : '이 h 는 표의 대표 범위 밖이에요 — 값을 다시 봐요.'}</p>
      </Sec>
      <Sec id="hl-nw" title="뉴턴 냉각 q = hAΔT — 셋 중 하나 구하기">
        <Presets items={[
          { label: 'h 10, 0.5 m², 40 K', sub: 'TH16 → 200 W', on: () => { setHv(10); setSolve('q'); o.load({ A: 0.5, dT: 40 }); } },
          { label: '100 W 를 20 K 로, 공기 h 10', sub: 'TH16 → 0.5 m²', on: () => { setHv(10); setSolve('A'); o.load({ q: 100, dT: 20 }); } },
          { label: '같은 일을 물 h 5,000', sub: 'TH16 → 0.001 m²', on: () => { setHv(5000); setSolve('A'); o.load({ q: 100, dT: 20 }); } },
          { label: '방열판 팬 정지 h 50 → 10', sub: 'TH16 → 100 K → 500 K', on: () => { setHv(10); setSolve('dT'); o.load({ q: 100, A: 0.02 }); } },
        ]} />
        <fieldset className="conv-box">
          <legend>위의 h 로</legend>
          <Seg label="구할 값" value={solve} options={[{ v: 'q', label: '열 q' }, { v: 'A', label: '넓이 A' }, { v: 'dT', label: '온도 차 ΔT' }]} onChange={setSolve} />
          <div className="conv-row2">
            {solve !== 'q' && <NumField id="hl-nw-q" label="열 q" unit="W" value={o.d.q} onChange={o.set('q')} />}
            {solve !== 'A' && <NumField id="hl-nw-a" label="넓이 A" unit="m²" value={o.d.A} onChange={o.set('A')} />}
            {solve !== 'dT' && <NumField id="hl-nw-dt" label="온도 차 ΔT" unit="K" value={o.d.dT} onChange={o.set('dT')} />}
          </div>
        </fieldset>
        {!rn.ok ? <Errors errors={rn.errors} /> : <Steps steps={rn.steps} formula="q = h × A × ΔT" />}
      </Sec>
      <Sec id="hl-db" title="관 속 강제 대류 — 디투스–뵐터로 h 어림">
        <Presets items={[
          { label: '물 Re 50,000 · D 25 mm', sub: 'TH16 풀이 ① → 6,557', on: () => { setN(0.4); d.load({ Re: 50000, Pr: 5.83, k: 0.613, D: 25 }); } },
          { label: '공기 Re 20,000 · D 100 mm', sub: 'TH16 풀이 ① → 15.0', on: () => { setN(0.3); d.load({ Re: 20000, Pr: 0.707, k: 0.0263, D: 100 }); } },
        ]} />
        <fieldset className="conv-box">
          <legend>유체·관</legend>
          <div className="conv-row2">
            <NumField id="hl-db-re" label="레이놀즈 수 Re" unit="" value={d.d.Re} onChange={d.set('Re')} />
            <NumField id="hl-db-pr" label="프란틀 수 Pr" unit="" value={d.d.Pr} onChange={d.set('Pr')} />
          </div>
          <div className="conv-row2">
            <NumField id="hl-db-k" label="유체 k" unit="W/m·K" value={d.d.k} onChange={d.set('k')} />
            <NumField id="hl-db-d" label="관 지름 D" unit="mm" value={d.d.D} onChange={d.set('D')} />
          </div>
          <Seg label="유체를" value={nexp} options={[{ v: 0.4, label: '데움 (n 0.4)' }, { v: 0.3, label: '식힘 (n 0.3)' }]} onChange={setN} />
        </fieldset>
        {!rd.ok ? <Errors errors={rd.errors} /> : (
          <>
            <Out items={[{ k: 'Nu', v: g(rd.Nu, 4) }, { k: 'h', v: g(rd.h, 4), u: 'W/(m²·K)', id: 'hl-db-h' }]} />
            <p className="small">{inRanges(rd.h).length ? `대표 범위: ${inRanges(rd.h).join(' · ')}` : '대표 범위 밖이에요.'}</p>
            <Steps steps={rd.steps} formula="Nu = 0.023 Re^0.8 Pr^n,   h = Nu·k/D" />
          </>
        )}
        <fieldset className="conv-box">
          <legend>유속을 바꾸면 — h ∝ v^0.8</legend>
          <NumField id="hl-db-r" label="유속(유량) 배수" unit="배" value={s.d.ratio} onChange={s.set('ratio')} />
          {Number.isFinite(s.n.ratio) && s.n.ratio > 0 && <p className="small" role="status">h 는 {f(s.n.ratio, 3)}^0.8 ≈ <b>{f(s.n.ratio ** 0.8, 3)}배</b> (TH16: 2배 → 1.74배, 절반 → 0.574배)</p>}
        </fieldset>
      </Sec>
    </>
  );
}

/* ───────────── 복사 T⁴ ───────────── */
export function TabRad() {
  const o = useDraft({ eps: 0.9, A: 1, Ts: 60, Tu: 25, hc: 5 });
  const r = radiate(o.n.eps, o.n.A, o.n.Ts, o.n.Tu);
  const t = useDraft({ Ttc: 800, Tw: 700, e: 0.8, h: 100 });
  const rt = tcError(t.n.Ttc, t.n.Tw, t.n.e, t.n.h);
  const p = useDraft({ T1: 726.85, T2: 26.85, e1: 0.8, e2: 0.8, es: 0.1 });
  const rp = plates(p.n.T1, p.n.T2, p.n.e1, p.n.e2, p.n.es);
  return (
    <>
      <Sec id="hl-rd" title="복사 T⁴ — 온도가 조금만 올라도 크게">
        <Presets items={[
          { label: '외벽 덮개 60 °C, ε 0.9', sub: 'TH17 → 225 W · h_r 6.44', on: () => o.load({ eps: 0.9, A: 1, Ts: 60, Tu: 25, hc: 5 }) },
          { label: '반짝이는 덮개 ε 0.1', sub: 'TH17 → 25 W', on: () => o.load({ eps: 0.1, A: 1, Ts: 60, Tu: 25, hc: 5 }) },
          { label: '800 K 판 0.5 m², ε 0.8', sub: 'TH17 q4 → 약 9.11 kW', on: () => o.load({ eps: 0.8, A: 0.5, Ts: 526.85, Tu: 26.85, hc: 0 }) },
          { label: '800 °C 겉면', sub: 'TH17 → h_r 86.8', on: () => o.load({ eps: 0.9, A: 1, Ts: 800, Tu: 25, hc: 0 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>겉면과 둘레</legend>
          <Slider id="hl-rd-ts" label="겉면 온도" unit="°C" min={0} max={1200} step={1} value={o.n.Ts} onChange={(v) => o.load({ Ts: v })} />
          <div className="conv-row2">
            <NumField id="hl-rd-tsn" label="겉면 온도" unit="°C" value={o.d.Ts} onChange={o.set('Ts')} />
            <NumField id="hl-rd-tu" label="둘레(벽·하늘) 온도" unit="°C" value={o.d.Tu} onChange={o.set('Tu')} />
          </div>
          <div className="hl-row3">
            <NumField id="hl-rd-e" label="방사율 ε" unit="" value={o.d.eps} onChange={o.set('eps')} />
            <NumField id="hl-rd-a" label="넓이" unit="m²" value={o.d.A} onChange={o.set('A')} />
            <NumField id="hl-rd-hc" label="대류 h 비교" unit="W/m²K" value={o.d.hc} onChange={o.set('hc')} />
          </div>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="순 복사 열" value={g(r.q, 4)} unit="W" sub={`h_r ≈ ${g(r.hr, 3)} W/(m²·K)`} testId="hl-rd-q" />
            <Out items={[
              { k: '흑체라면', v: g(r.bb, 4), u: 'W' },
              { k: '같은 ΔT 의 대류', v: g(o.n.hc * o.n.A * (o.n.Ts - o.n.Tu), 4), u: 'W' },
              { k: '°C 로 넣은 오답', v: g(r.wrongC, 4), u: 'W' },
              { k: '온도비⁴ (K)', v: f(((o.n.Ts + 273.15) / (o.n.Tu + 273.15)) ** 4, 2), u: '배' },
            ]} />
            <Steps steps={r.steps} formula="q = εσA(T_s⁴ − T_둘레⁴),  σ = 5.670×10⁻⁸ W/(m²·K⁴),  T 는 K" />
          </>
        )}
      </Sec>
      <Sec id="hl-tc" title="맨 열전대는 벽을 본다 — 복사 오차">
        <Presets items={[{ label: '읽음 800 °C, 벽 700 °C', sub: 'TH17 풀이 ① → 가스 약 995 °C', on: () => t.load({ Ttc: 800, Tw: 700, e: 0.8, h: 100 }) }]} />
        <fieldset className="conv-box">
          <legend>열전대</legend>
          <div className="conv-row2">
            <NumField id="hl-tc-t" label="열전대 읽음" unit="°C" value={t.d.Ttc} onChange={t.set('Ttc')} />
            <NumField id="hl-tc-w" label="벽 온도" unit="°C" value={t.d.Tw} onChange={t.set('Tw')} />
          </div>
          <div className="conv-row2">
            <NumField id="hl-tc-e" label="열전대 ε" unit="" value={t.d.e} onChange={t.set('e')} />
            <NumField id="hl-tc-h" label="가스 쪽 h" unit="W/m²K" value={t.d.h} onChange={t.set('h')} />
          </div>
        </fieldset>
        {!rt.ok ? <Errors errors={rt.errors} /> : <><Out items={[{ k: '오차', v: f(rt.err, 1), u: 'K' }, { k: '실제 가스', v: f(rt.Tg, 0), u: '°C', id: 'hl-tc-g' }]} /><Steps steps={rt.steps} formula="h(T_g − T_tc) = εσ(T_tc⁴ − T_w⁴)" /></>}
      </Sec>
      <Sec id="hl-pl" title="평행판 사이에 차폐판 하나">
        <Presets items={[{ label: '1,000 K ↔ 300 K, ε 0.8, 차폐 0.1', sub: 'TH17 풀이 ② → 37,494 → 2,743 W/m²', on: () => p.load({ T1: 726.85, T2: 26.85, e1: 0.8, e2: 0.8, es: 0.1 }) }]} />
        <fieldset className="conv-box">
          <legend>두 판</legend>
          <div className="conv-row2">
            <NumField id="hl-pl-t1" label="뜨거운 판" unit="°C" value={p.d.T1} onChange={p.set('T1')} />
            <NumField id="hl-pl-t2" label="찬 판" unit="°C" value={p.d.T2} onChange={p.set('T2')} />
          </div>
          <div className="hl-row3">
            <NumField id="hl-pl-e1" label="ε₁" unit="" value={p.d.e1} onChange={p.set('e1')} />
            <NumField id="hl-pl-e2" label="ε₂" unit="" value={p.d.e2} onChange={p.set('e2')} />
            <NumField id="hl-pl-es" label="차폐 ε" unit="" value={p.d.es} onChange={p.set('es')} />
          </div>
        </fieldset>
        {!rp.ok ? <Errors errors={rp.errors} /> : <><Out items={[{ k: '판 둘', v: g(rp.q0, 5), u: 'W/m²' }, { k: '차폐 하나', v: g(rp.qs, 5), u: 'W/m²', id: 'hl-pl-qs' }]} /><Steps steps={rp.steps} /></>}
      </Sec>
    </>
  );
}
