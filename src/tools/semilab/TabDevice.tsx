// 탭 — 방식 선택 도우미(SE07) · 인터랙티브 스크러버 단면도(SE08) · 압력 추세 → 정비 예측(SE10).
import { useState } from 'react';
import { autoChem } from '../../components/Formula';
import {
  CONDS, KW_PER_LPM_CH4, METHODS, chooseMethods, f, g, oxidizer, pressureMap, residence, series, trend, type Cond, type Verdict,
} from './calc';
import { PARTS, PATHS, type Path } from './data';
import { Axes, C, Legend, scales, type Frame } from './plot';
import { LessonLinks } from './TabGas';
import { Errors, Hero, NumField, Out, Presets, Sec, SeeAlso, Steps, useDraft } from './ui';

const VLABEL: Record<Verdict | 'none', string> = { good: '맞음', care: '주의', bad: '안 맞음', none: '판단 근거 없음' };
const VMARK: Record<Verdict | 'none', string> = { good: '○', care: '△', bad: '✕', none: '—' };

export function TabSelect() {
  const [on, setOn] = useState<Set<Cond>>(() => new Set<Cond>(['pfc', 'acid']));
  const conds = CONDS.filter((c) => on.has(c.id)).map((c) => c.id);
  const res = chooseMethods(conds);
  const toggle = (c: Cond) => setOn((s) => { const n = new Set(s); if (n.has(c)) n.delete(c); else n.add(c); return n; });
  const s = useDraft({ e1: 95, e2: 90, cin: 2000, lpm: 30, kw: 10 });
  const sr = series(s.n.e1, s.n.e2, s.n.cin);
  const burnKw = s.n.lpm * KW_PER_LPM_CH4;
  return (
    <>
      <Sec id="sl-sel" title="방식 선택 도우미 — 조건을 고르면 방식별 판정과 이유">
        <p className="small muted">«좋은 방식»이 아니라 «이 조건에 맞는 방식»을 골라요. 참고용 — 결정은 제조사 사양·우리 조건의 측정·사이트 검토로(SE07).</p>
        <fieldset className="conv-box">
          <legend>우리 라인의 조건</legend>
          <div className="sl-checks">
            {CONDS.map((c) => (
              <label key={c.id} className="sl-check"><input type="checkbox" checked={on.has(c.id)} onChange={() => toggle(c.id)} /> {autoChem(c.label)}</label>
            ))}
          </div>
        </fieldset>
        <ol className="sl-methods" aria-live="polite">
          {res.map((m) => {
            const meta = METHODS.find((x) => x.id === m.id)!;
            return (
              <li key={m.id} className={`sl-method v-${m.verdict}`} data-testid={`sl-sel-${m.id}`}>
                <div className="sl-method-head"><b>{meta.label}</b><span className="sl-verdict">{VMARK[m.verdict]} {VLABEL[m.verdict]}</span></div>
                {m.reasons.length > 0 && <ul className="small">{m.reasons.map((r) => <li key={r.cond}>{VMARK[r.v]} {autoChem(r.why)}</li>)}</ul>}
                <p className="muted small">쓰는 것: {autoChem(meta.uses)} · 남기는 것: {autoChem(meta.leaves)}</p>
              </li>
            );
          })}
        </ol>
        {on.has('pfc') && on.has('acid') && <p className="small sl-ok">조합: 분해(연소·플라스마) 뒤에 습식 — «녹는 가스는 물로, 안 녹고 안 깨지는 가스는 불·플라스마로 깬 뒤 물로»(Burn-Wet).</p>}
      </Sec>
      <Sec id="sl-ser" title="두 단을 이으면 — 남는 몫이 곱해진다">
        <Presets items={[{ label: '습식 2단 95 % + 90 %', sub: 'SE07 풀이 ① → 99.5 %, 10 ppm', on: () => s.load({ e1: 95, e2: 90, cin: 2000 }) }]} />
        <div className="sl-row3">
          <NumField id="sl-ser-1" label="1단 효율" unit="%" value={s.d.e1} onChange={s.set('e1')} />
          <NumField id="sl-ser-2" label="2단 효율" unit="%" value={s.d.e2} onChange={s.set('e2')} />
          <NumField id="sl-ser-c" label="입구 농도" unit="ppm" value={s.d.cin} onChange={s.set('cin')} />
        </div>
        <Out items={[
          { k: '전체 효율', v: f(sr.eta, 3), u: '%', id: 'sl-ser-eta' },
          { k: '출구 농도', v: g(sr.outPpm, 4), u: 'ppm' },
          { k: '(함정) η₁ × η₂', v: f(sr.wrong, 2), u: '% — 틀린 곱' },
        ]} />
        <p className="small sl-formula">η = 1 − (1 − η₁)(1 − η₂) · 남는 몫 = {f(1 - s.n.e1 / 100, 4)} × {f(1 - s.n.e2 / 100, 4)} = {g(sr.pass, 4)}</p>
        <h3 className="sl-h3">연료와 전기를 같은 저울에(kWh)</h3>
        <div className="sl-row3">
          <NumField id="sl-ser-l" label="버너 메탄" unit="LPM" value={s.d.lpm} onChange={s.set('lpm')} />
          <NumField id="sl-ser-k" label="전기 히터" unit="kW" value={s.d.kw} onChange={s.set('kw')} />
        </div>
        <Out items={[
          { k: '버너 화력', v: g(burnKw, 3), u: `kW (× ${KW_PER_LPM_CH4} kW/LPM)` },
          { k: '버너 하루 열', v: g(burnKw * 24, 4), u: 'kWh' },
          { k: '히터 하루 전기', v: g(s.n.kw * 24, 4), u: 'kWh' },
        ]} />
        <p className="muted small">둘의 «값»은 LNG 단가·전기 단가·효율이 정해요 — 비교는 총 소유 비용으로(SE07).</p>
      </Sec>
    </>
  );
}

// ── 단면도 ──────────────────────────────────────────────────────────
function Diagram({ sel, onSel, show }: { sel: string; onSel: (id: string) => void; show: Set<Path> }) {
  const col = (p: Path) => PATHS.find((x) => x.id === p)!;
  const line = (p: Path, d: string, key: string) => show.has(p) && (
    <path key={key} d={d} fill="none" stroke={col(p).color} strokeWidth={p === 'gas' ? 4 : 2.5} strokeDasharray={col(p).dash} markerEnd={`url(#sl-ar-${p})`} />
  );
  return (
    <figure className="sl-fig sl-diagram">
      <svg viewBox="0 0 340 330" role="group" aria-label="일반적인 Burn-Wet 스크러버 단면(가상의 그림) — 구간을 누르면 설명">
        <defs>
          {PATHS.map((p) => (
            <marker key={p.id} id={`sl-ar-${p.id}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={p.color} />
            </marker>
          ))}
        </defs>
        {line('gas', 'M66,46 L76,40', 'g1')}
        {line('gas', 'M108,48 L108,58', 'g0')}
        {line('gas', 'M108,170 L108,184 L160,184 L160,120 L176,120', 'g2')}
        {line('gas', 'M211,60 L211,56', 'g3')}
        {line('gas', 'M246,38 L262,34', 'g4')}
        {line('gas', 'M297,14 L297,4', 'g5')}
        {line('water', 'M94,210 L94,192 L124,172', 'w1')}
        {line('water', 'M94,250 L94,258 L316,258 L316,100 L248,100', 'w2')}
        {line('water', 'M211,170 L211,200', 'w3')}
        {line('water', 'M160,236 L134,236', 'w4')}
        {line('util', 'M30,268 L30,72', 'u1')}
        {line('util', 'M148,268 L148,30 L142,30', 'u2')}
        {line('util', 'M230,268 L230,252', 'u3')}
        {PARTS.map((p) => {
          const [x, y, w, h] = p.box;
          const on = sel === p.id;
          const dim = !show.has(p.path);
          return (
            <g key={p.id} role="button" tabIndex={0} aria-pressed={on} aria-label={`${p.label} — 설명 보기`}
              onClick={() => onSel(p.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSel(p.id); } }}
              className="sl-part" opacity={dim ? 0.35 : 1}>
              <rect x={x} y={y} width={w} height={h} rx="6" fill={on ? '#fff4ed' : '#fff'} stroke={on ? '#c2410c' : col(p.path).color} strokeWidth={on ? 3 : 1.5} strokeDasharray={p.path === 'gas' ? undefined : col(p.path).dash} />
              <text x={x + w / 2} y={p.id === "util" ? y + 20 : y + h / 2 + 4} fontSize="11" fontWeight="700" textAnchor="middle" fill="#1f2937">{p.label}</text>
            </g>
          );
        })}
        {show.has('util') && <text x="170" y="312" fontSize="9" textAnchor="middle" fill="#5b6472">LNG · O2/CDA · N2 · PCW · 전기 · 배기 덕트</text>}
      </svg>
      <figcaption>가상의 일반 그림이에요(특정 장비 아님). 실제 배관·계기 태그는 <a href="#/tool/pnid">장비 지도(P&ID)</a>에서.</figcaption>
    </figure>
  );
}

export function TabSection() {
  const [sel, setSel] = useState('burner');
  const [show, setShow] = useState<Set<Path>>(() => new Set<Path>(['gas', 'water', 'util']));
  const p = PARTS.find((x) => x.id === sel)!;
  const r = useDraft({ v: 20, q: 300, t: 1200, ch4: 20 });
  const rr = residence(r.n.v, r.n.q, r.n.t);
  const ox = oxidizer(r.n.ch4);
  const tog = (id: Path) => setShow((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  return (
    <>
      <Sec id="sl-sec" title="스크러버 단면도 — 가스 길 · 물 길 · 유틸리티 길">
        <div className="sl-chips" role="group" aria-label="보이는 길">
          {PATHS.map((x) => (
            <button key={x.id} type="button" aria-pressed={show.has(x.id)} className={`sl-chip${show.has(x.id) ? ' on' : ''}`} onClick={() => tog(x.id)}>
              <svg width="22" height="8" aria-hidden="true"><line x1="0" y1="4" x2="22" y2="4" stroke={x.color} strokeWidth="3" strokeDasharray={x.dash} /></svg> {x.label}
            </button>
          ))}
        </div>
        <Diagram sel={sel} onSel={setSel} show={show} />
        <div className="sl-chips" role="group" aria-label="구간 고르기(그림과 같은 목록)">
          {PARTS.map((x) => <button key={x.id} type="button" aria-pressed={sel === x.id} className={`sl-chip${sel === x.id ? ' on' : ''}`} onClick={() => setSel(x.id)}>{x.label}</button>)}
        </div>
        <article className="sl-card" aria-live="polite" data-testid="sl-part">
          <h3 className="sl-gas-h">{p.label} <span className="muted small">· {PATHS.find((x) => x.id === p.path)!.label}</span></h3>
          <dl className="sl-dl">
            <dt>하는 일</dt><dd>{autoChem(p.role)}</dd>
            <dt>보는 숫자</dt><dd>{autoChem(p.watch)}</dd>
            {p.ilk && <><dt>인터록(대표 예)</dt><dd>{autoChem(p.ilk)}</dd></>}
            <dt>대표 고장</dt><dd>{autoChem(p.fail)}</dd>
          </dl>
          <p className="muted small">인터록은 사람과 설비를 지키는 마지막 문 — 우회하지 않아요. 실제 목록은 제조사 매뉴얼, 작업은 사이트 절차(작업 허가·LOTO)로(SE08).</p>
          <LessonLinks ids={p.lessons} />
        </article>
      </Sec>
      <Sec id="sl-tau" title="반응실 체류 시간 — 실제 유량으로">
        <Presets items={[{ label: '20 L · 300 SLM · 1,200 °C', sub: 'SE08 풀이 ① → 약 0.74 s', on: () => r.load({ v: 20, q: 300, t: 1200 }) }]} />
        <div className="sl-row3">
          <NumField id="sl-tau-v" label="반응실 부피" unit="L" value={r.d.v} onChange={r.set('v')} />
          <NumField id="sl-tau-q" label="지나는 가스(0 °C 기준)" unit="SLM" value={r.d.q} onChange={r.set('q')} />
          <NumField id="sl-tau-t" label="반응실 평균 온도" unit="°C" value={r.d.t} onChange={r.set('t')} />
        </div>
        {!rr.ok ? <Errors errors={rr.errors} /> : (
          <>
            <Hero label="체류 시간 τ" value={g(rr.tau, 3)} unit="s" testId="sl-tau" sub={`온도를 안 고치면 ${g(rr.wrong, 3)} s 로 부풀려져요`} />
            <Steps steps={rr.steps} formula="τ = V ÷ Q(실제) · Q(실제) = Q(SLM) × T ÷ 273.15" />
          </>
        )}
        <h3 className="sl-h3">O2 대신 CDA — 가스 길에 N2 가 더해진다</h3>
        <NumField id="sl-ox-c" label="버너 메탄(이론 산소로)" unit="SLM" value={r.d.ch4} onChange={r.set('ch4')} />
        <Out items={[
          { k: '순수 O2', v: g(ox.o2, 4), u: 'SLM' },
          { k: 'CDA(O2 21 %)', v: g(ox.cda, 4), u: 'SLM', id: 'sl-ox-cda' },
          { k: '더해지는 N2', v: g(ox.n2, 4), u: 'SLM → 화염 온도 ↓·체류 시간 ↓' },
        ]} />
      </Sec>
      <SeeAlso items={[
        { href: '#/tool/pnid', label: '장비 지도(P&ID)', sub: '계기 태그·인터록·흐름 따라가기' },
        { href: '#/pfc', label: 'PFC 처리 계산기', sub: 'N2 유량별 필요 CH4·산화제(L28)' },
      ]} />
    </>
  );
}

// ── 압력 추세 ───────────────────────────────────────────────────────
function TrendFig({ d0, p0, d1, p1, alarm, alarmDay, dueDay }: { d0: number; p0: number; d1: number; p1: number; alarm: number; alarmDay: number; dueDay: number }) {
  const x1 = Math.max(alarmDay * 1.08, d1 + 1);
  const lo = Math.min(p0, p1, alarm), hi = Math.max(p0, p1, alarm);
  const pad = (hi - lo) * 0.12 || 10;
  const fr: Frame = { W: 340, H: 210, ML: 46, MR: 10, MT: 24, MB: 30, x0: Math.min(0, d0), x1, y0: lo - pad, y1: hi + pad };
  const { sx, sy, path } = scales(fr);
  return (
    <figure className="sl-fig">
      <svg viewBox={`0 0 ${fr.W} ${fr.H}`} role="img" aria-label={`인렛 압력 추세: 경보 ${f(alarmDay, 1)}일차 예상, 정비 ${f(dueDay, 1)}일차까지`}>
        <Axes fr={fr} xLabel="운전 일수 (일)" yLabel="인렛 압력 Pa">
          <line x1={sx(fr.x0)} x2={sx(x1)} y1={sy(alarm)} y2={sy(alarm)} stroke={C.red} strokeWidth="2" strokeDasharray="5 3" />
          <path d={path([[d1, p1], [alarmDay, alarm]])} stroke={C.orange} strokeWidth="2" strokeDasharray="4 3" fill="none" />
          <path d={path([[d0, p0], [d1, p1]])} stroke={C.blue} strokeWidth="2.5" fill="none" />
          <circle cx={sx(d0)} cy={sy(p0)} r="4" fill={C.blue} /><circle cx={sx(d1)} cy={sy(p1)} r="4" fill={C.blue} />
          {dueDay > fr.x0 && <line x1={sx(dueDay)} x2={sx(dueDay)} y1={fr.MT} y2={fr.H - fr.MB} stroke={C.green} strokeWidth="2" />}
        </Axes>
        <Legend x={fr.W - fr.MR - 96} y={fr.H - fr.MB - 70} items={[{ label: '잰 값', color: C.blue }, { label: '같은 속도로', color: C.orange, dash: '4 3' }, { label: '경보값', color: C.red, dash: '5 3' }, { label: '정비 기한', color: C.green }]} />
      </svg>
      <figcaption>부압이라 «오른다» = 0 쪽으로 간다(−320 → −260 Pa). 막힘은 끝으로 갈수록 빨라지는 일이 많아 직선은 낙관적이에요.</figcaption>
    </figure>
  );
}

export function TabTrend() {
  const t = useDraft({ d0: 0, p0: -320, d1: 10, p1: -260, alarm: -80, margin: 7 });
  const r = trend({ d0: t.n.d0, p0: t.n.p0, d1: t.n.d1, p1: t.n.p1, alarm: t.n.alarm, margin: t.n.margin });
  const m = useDraft({ b1: -400, b2: -600, b3: -900, b4: -1100, n1: -170, n2: -350, n3: -1000, n4: -1150 });
  const pm = pressureMap([m.n.b1, m.n.b2, m.n.b3, m.n.b4], [m.n.n1, m.n.n2, m.n.n3, m.n.n4]);
  const segName = ['P1→P2 인렛 ~ 반응실 출구', 'P2→P3 반응실 출구 ~ 타워 출구(퀜치·충전물)', 'P3→P4 타워 출구 ~ 팬 입구(데미스터·덕트)'];
  const n = useDraft({ s1: 6, w1: 2000, s2: 9, w2: 3000 });
  return (
    <>
      <Sec id="sl-tr" title="압력 추세 → 남은 운전 시간">
        <Presets items={[
          { label: '0일 −320 · 10일 −260 Pa', sub: 'SE10 풀이 ① → 30일 · 33일차 정비', on: () => t.load({ d0: 0, p0: -320, d1: 10, p1: -260, alarm: -80, margin: 7 }) },
          { label: '지금 −250, 하루 +10 Pa', sub: 'SE10 카드 → 경보 −50 까지 20일', on: () => t.load({ d0: 0, p0: -250, d1: 1, p1: -240, alarm: -50, margin: 0 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>두 점(같은 공정 조건)</legend>
          <div className="sl-row3">
            <NumField id="sl-tr-d0" label="첫 날(정비 직후)" unit="일차" value={t.d.d0} onChange={t.set('d0')} />
            <NumField id="sl-tr-p0" label="그날 인렛 압력" unit="Pa" value={t.d.p0} onChange={t.set('p0')} />
            <NumField id="sl-tr-d1" label="최근 날" unit="일차" value={t.d.d1} onChange={t.set('d1')} />
            <NumField id="sl-tr-p1" label="최근 인렛 압력" unit="Pa" value={t.d.p1} onChange={t.set('p1')} />
            <NumField id="sl-tr-a" label="경보 설정" unit="Pa" value={t.d.alarm} onChange={t.set('alarm')} />
            <NumField id="sl-tr-m" label="정비 여유" unit="일" value={t.d.margin} onChange={t.set('margin')} />
          </div>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="경보까지 남은 시간" value={g(r.days, 3)} unit="일" testId="sl-tr-days" sub={`경보 예상 ${g(r.alarmDay, 4)}일차 → 늦어도 ${g(r.dueDay, 4)}일차까지 정비`} />
            <TrendFig d0={t.n.d0} p0={t.n.p0} d1={t.n.d1} p1={t.n.p1} alarm={t.n.alarm} alarmDay={r.alarmDay} dueDay={r.dueDay} />
            <Steps steps={r.steps} formula="남은 시간 = (경보값 − 현재값) ÷ 하루 상승량" />
          </>
        )}
        <p className="muted small">기울기는 최근 구간으로 자주 다시 읽어요(좁아질수록 빨라져요 — 넓이 ½ → 차압 약 4배). 청소는 공정 가스 차단·퍼지·LOTO 등 사이트 절차와 제조사 매뉴얼을 따른 뒤(SE10).</p>
      </Sec>
      <Sec id="sl-pm" title="압력 지도 — 어느 구간이 막혔나">
        <Presets items={[{ label: '네 점 비교', sub: 'SE10 풀이 ② → P2→P3', on: () => m.load({ b1: -400, b2: -600, b3: -900, b4: -1100, n1: -170, n2: -350, n3: -1000, n4: -1150 }) }]} />
        <table className="sl-table sl-pmtable">
          <caption className="muted">단위 Pa(부압은 −). 정비 직후가 기준선.</caption>
          <thead><tr><th scope="col">지점</th><th scope="col">정비 직후</th><th scope="col">지금</th></tr></thead>
          <tbody>
            {(['1', '2', '3', '4'] as const).map((k) => (
              <tr key={k}>
                <th scope="row">P{k}</th>
                <td><input aria-label={`P${k} 정비 직후 Pa`} className="sim-input sl-cell" inputMode="decimal" value={m.d[`b${k}`]} onChange={(e) => m.set(`b${k}`)(e.target.value)} /></td>
                <td><input aria-label={`P${k} 지금 Pa`} className="sim-input sl-cell" inputMode="decimal" value={m.d[`n${k}`]} onChange={(e) => m.set(`n${k}`)(e.target.value)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!pm.ok ? <Errors errors={pm.errors} /> : (
          <>
            <ul className="small sl-seglist">
              {pm.seg.map((s) => (
                <li key={s.k} className={s.k === pm.worst.k ? 'sl-bad' : undefined}>{segName[s.k]}: {g(s.base, 4)} → {g(s.now, 4)} Pa ({Number.isFinite(s.ratio) ? `${g(s.ratio, 3)}배` : '—'}){s.k === pm.worst.k ? ' ← 가장 커짐' : ''}</li>
              ))}
            </ul>
            <p className="small">막힌 곳 앞쪽은 0 쪽으로, 뒤쪽은 더 음(−)으로 가요. 유난히 커진 구간이 막힌 곳이에요.</p>
          </>
        )}
      </Sec>
      <Sec id="sl-nm" title="레시피 탓일까 — 처리량으로 나눠 보기">
        <Presets items={[{ label: '+6 Pa(2,000장) → +9 Pa(3,000장)', sub: 'SE10 전문 → 둘 다 3.0', on: () => n.load({ s1: 6, w1: 2000, s2: 9, w2: 3000 }) }]} />
        <div className="sl-row3">
          <NumField id="sl-nm-s1" label="변경 전 하루 상승" unit="Pa/일" value={n.d.s1} onChange={n.set('s1')} />
          <NumField id="sl-nm-w1" label="변경 전 처리량" unit="장/일" value={n.d.w1} onChange={n.set('w1')} />
          <NumField id="sl-nm-s2" label="변경 후 하루 상승" unit="Pa/일" value={n.d.s2} onChange={n.set('s2')} />
          <NumField id="sl-nm-w2" label="변경 후 처리량" unit="장/일" value={n.d.w2} onChange={n.set('w2')} />
        </div>
        <Out items={[
          { k: '변경 전', v: g(n.n.s1 / (n.n.w1 / 1000), 3), u: 'Pa / 1,000장' },
          { k: '변경 후', v: g(n.n.s2 / (n.n.w2 / 1000), 3), u: 'Pa / 1,000장', id: 'sl-nm-after' },
        ]} />
        <p className="muted small">장당 기울기가 같으면 레시피가 아니라 처리량이 늘어난 거예요. 같이 움직였다고 원인이라 단정하지 않고, 바꿔 보고 다시 재서 확인해요.</p>
      </Sec>
      <SeeAlso items={[{ href: '#/tool/cases', label: '분기 사례', sub: '증상 → 가설 → 검증(SE20)' }]} />
    </>
  );
}
