// 탭 — 배관 온도 프로파일·히터 출력·결로(TH22): 히터 구간을 끄면 차가운 점이 어디에 생기나
import { useState } from 'react';
import { condense, pipeLoss, pipeR, profile, type ProfileOk } from './pipe';
import { f, g } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, SeeAlso, Steps, useDraft } from './ui';

const NSEG = 6;

export default function TabPipe() {
  const [on, setOn] = useState<boolean[]>([true, true, false, true, true, true]);
  const o = useDraft({ seg: 0.5, Tset: 150, Ta: 25, r: 20, tw: 2, kw: 14.9, ti: 30, ki: 0.04, h: 10, Tdep: 120 });
  const R = pipeR(o.n.r / 1000, o.n.ti / 1000, o.n.ki, o.n.h).R;
  const rp = profile({ on, seg: o.n.seg, Tset: o.n.Tset, Ta: o.n.Ta, R, kw: o.n.kw, ro: o.n.r / 1000, tw: o.n.tw / 1000, n: 40 });
  const loss = pipeLoss(o.n.r / 1000, o.n.ti / 1000, o.n.ki, o.n.h, o.n.Tset, o.n.Ta, o.n.seg * on.filter(Boolean).length);
  const c = useDraft({ Tr: 25, RH: 60, Tw: 15, r: 20, ti: 10, ki: 0.04, h: 10 });
  const rc = condense(c.n.Tr, c.n.RH, c.n.Tw, c.n.r / 1000, c.n.ti / 1000, c.n.ki, c.n.h);
  const below = rp.ok && Number.isFinite(o.n.Tdep) ? rp.cold.filter((cs) => cs.T < o.n.Tdep) : [];
  return (
    <>
      <Sec id="hl-pp" title="배관 온도 프로파일 — 히터 구간을 끄면">
        <Presets items={[
          { label: '가운데 한 구간 고장', sub: 'TH22 현장 — 그 자리만 막힘', on: () => { setOn([true, true, false, true, true, true]); o.load({ seg: 0.5 }); } },
          { label: '짧은 틈 5 cm(재킷 사이)', sub: '틈이 짧으면 덜 식어요', on: () => { setOn([true, true, false, true, true, true]); o.load({ seg: 0.05 }); } },
          { label: '끝 구간 꺼짐', sub: '끝은 이웃이 한쪽뿐', on: () => { setOn([true, true, true, true, true, false]); o.load({ seg: 0.5 }); } },
          { label: '모두 켬', sub: '보온 30 mm → 31.5 W/m', on: () => { setOn(Array(NSEG).fill(true)); o.load({ seg: 0.5 }); } },
        ]} />
        <div className="hl-segs" role="group" aria-label="히터 구간 켜고 끄기">
          {on.map((v, i) => (
            <button key={i} type="button" aria-pressed={v} className={`hl-segbtn ${v ? 'on' : 'off'}`}
              onClick={() => setOn((s) => s.map((x, j) => (j === i ? !x : x)))}>
              {i + 1}구간<br />{v ? '켜짐' : '꺼짐'}
            </button>
          ))}
        </div>
        {rp.ok && <PipeFig p={rp} on={on} seg={o.n.seg} Tset={o.n.Tset} Ta={o.n.Ta} Tdep={o.n.Tdep} />}
        {!rp.ok ? <Errors errors={rp.errors} /> : (
          <>
            {rp.cold.length === 0
              ? <p className="small hl-ok" role="status">모든 구간이 켜져 있어요 — 배관 전체가 설정 {f(o.n.Tset, 0)} °C.</p>
              : below.length
                ? <p className="warn small" role="status">⚠ 차가운 점 {below.length}곳이 맺힘 온도 {f(o.n.Tdep, 0)} °C 보다 낮아요: {below.map((cs) => `${cs.seg + 1}구간 ${f(cs.x, 2)} m 에서 ${f(cs.T, 1)} °C`).join(' · ')}. 여기에 가루·응축물이 쌓여요.</p>
                : <p className="small hl-ok" role="status">꺼진 구간도 가장 차가운 점이 {f(Math.min(...rp.cold.map((x) => x.T)), 1)} °C — 맺힘 온도 {f(o.n.Tdep, 0)} °C 보다 높아요(지금은).</p>}
            <Steps steps={rp.steps} formula="꺼진 구간: k_w A_w d²T/dx² = (T − T_주위)/R′  (핀 식),  켜진 구간: T = 설정" />
          </>
        )}
        <fieldset className="conv-box">
          <legend>배관·보온·운전</legend>
          <div className="hl-row3">
            <NumField id="hl-pp-seg" label="구간 길이" unit="m" value={o.d.seg} onChange={o.set('seg')} />
            <NumField id="hl-pp-ts" label="설정 온도" unit="°C" value={o.d.Tset} onChange={o.set('Tset')} />
            <NumField id="hl-pp-ta" label="주위 온도" unit="°C" value={o.d.Ta} onChange={o.set('Ta')} />
          </div>
          <div className="hl-row3">
            <NumField id="hl-pp-r" label="배관 바깥 반지름" unit="mm" value={o.d.r} onChange={o.set('r')} />
            <NumField id="hl-pp-tw" label="벽 두께" unit="mm" value={o.d.tw} onChange={o.set('tw')} />
            <NumField id="hl-pp-kw" label="벽 k" unit="W/m·K" value={o.d.kw} onChange={o.set('kw')} />
          </div>
          <div className="hl-row3">
            <NumField id="hl-pp-ti" label="보온 두께" unit="mm" value={o.d.ti} onChange={o.set('ti')} />
            <NumField id="hl-pp-ki" label="보온 k" unit="W/m·K" value={o.d.ki} onChange={o.set('ki')} />
            <NumField id="hl-pp-h" label="겉면 h" unit="W/m²K" value={o.d.h} onChange={o.set('h')} />
          </div>
          <NumField id="hl-pp-dep" label="맺힘 온도(이보다 차가우면 쌓임)" unit="°C" value={o.d.Tdep} onChange={o.set('Tdep')} />
          <p className="muted small conv-hint">맺힘 온도는 예시 값이에요. 물질·분압(레시피)마다 달라서(TH22 NH4Cl 카드) 공정 자료로 바꿔 넣어요.</p>
        </fieldset>
      </Sec>
      <Sec id="hl-pw" title="히터가 채울 몫 = 배관이 새는 열">
        {!loss.ok ? <Errors errors={loss.errors} /> : (
          <>
            <Out items={[
              { k: '1 m 당 손실', v: g(loss.q, 4), u: 'W/m', id: 'hl-pw-q' }, { k: '보온 겉면', v: f(loss.Ts, 1), u: '°C' },
              { k: `켜진 ${on.filter(Boolean).length}구간(${g(o.n.seg * on.filter(Boolean).length, 3)} m)`, v: g(loss.P, 4), u: 'W' },
            ]} />
            <Steps steps={loss.steps} formula="q′ = (T_관 − T_주위) ÷ (R′_보온 + R′_겉)" />
          </>
        )}
        <p className="muted small">층을 더 쌓거나 평판으로 보려면 <a href="#/tool/heatlab/resist">열저항 탭</a>.</p>
      </Sec>
      <Sec id="hl-cd" title="차가운 배관의 결로 — 보온 겉면 vs 이슬점">
        <Presets items={[
          { label: '15 °C 냉각수, 방 25 °C·60 %, 보온 10 mm', sub: 'TH22 풀이 ② → 이슬점 16.7 · 겉 22.5 °C', on: () => c.load({ Tr: 25, RH: 60, Tw: 15, r: 20, ti: 10, ki: 0.04, h: 10 }) },
          { label: '같은 배관, 맨 관', sub: '겉면 ≈ 15 °C → 결로', on: () => c.load({ Tr: 25, RH: 60, Tw: 15, r: 20, ti: 0, ki: 0.04, h: 10 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>방 공기·배관</legend>
          <div className="hl-row3">
            <NumField id="hl-cd-tr" label="방 온도" unit="°C" value={c.d.Tr} onChange={c.set('Tr')} />
            <NumField id="hl-cd-rh" label="상대 습도" unit="%" value={c.d.RH} onChange={c.set('RH')} />
            <NumField id="hl-cd-tw" label="물 온도" unit="°C" value={c.d.Tw} onChange={c.set('Tw')} />
          </div>
          <div className="hl-row3">
            <NumField id="hl-cd-r" label="배관 반지름" unit="mm" value={c.d.r} onChange={c.set('r')} />
            <NumField id="hl-cd-ti" label="보온 두께" unit="mm" value={c.d.ti} onChange={c.set('ti')} />
            <NumField id="hl-cd-h" label="겉면 h" unit="W/m²K" value={c.d.h} onChange={c.set('h')} />
          </div>
        </fieldset>
        {!rc.ok ? <Errors errors={rc.errors} /> : (
          <>
            <Hero label="보온 겉면" value={f(rc.Ts, 1)} unit="°C" sub={`이슬점 ${f(rc.td, 1)} °C → ${rc.wet ? '겉면 결로 생김' : '겉면 결로 없음'}`} tone={rc.wet ? 'bad' : 'ok'} testId="hl-cd-ts" />
            <Steps steps={rc.steps} formula="이슬점: p_s(T_d) = φ p_s(T_방)  ·  겉면 = T_방 − (T_방 − T_물) R′_겉/R′" />
          </>
        )}
      </Sec>
      <SeeAlso items={[{ href: '#/tool/heatlab/psychro', label: '습공기 선도', sub: '이슬점을 선도에서 보기' }]} />
    </>
  );
}

function PipeFig({ p, on, seg, Tset, Ta, Tdep }: { p: ProfileOk; on: boolean[]; seg: number; Tset: number; Ta: number; Tdep: number }) {
  const W = 340, H = 220, L = 40, R = 10, top = 54, bot = 30;
  const len = seg * on.length;
  const X = (x: number) => L + (x / len) * (W - L - R);
  const lo = Math.min(Ta, Number.isFinite(Tdep) ? Tdep : Ta), hi = Math.max(Tset, Number.isFinite(Tdep) ? Tdep : Tset);
  const pad = (hi - lo) * 0.08 || 1;
  const Y = (t: number) => top + (1 - (t - lo + pad) / (hi - lo + 2 * pad)) * (H - top - bot);
  const line = p.x.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(p.T[i]).toFixed(1)}`).join(' ');
  // 배관 띠: 온도에 따라 주황(뜨거움) → 회청(차가움)
  const col = (t: number) => {
    const s = Math.max(0, Math.min(1, (t - Ta) / (Tset - Ta || 1)));
    const a = [100, 116, 139], b = [234, 88, 12];
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * s)).join(',')})`;
  };
  const step = Math.max(1, Math.floor(p.x.length / 120));
  const strips = [];
  for (let i = 0; i < p.x.length - 1; i += step) {
    const j = Math.min(i + step, p.x.length - 1);
    strips.push(<rect key={i} x={X(p.x[i])} y={14} width={X(p.x[j]) - X(p.x[i]) + 0.6} height={16} fill={col(p.T[i])} />);
  }
  const ticks = Array.from({ length: on.length + 1 }, (_, i) => i * seg);
  return (
    <figure className="hl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`배관 온도 프로파일. ${p.cold.length ? p.cold.map((c) => `${c.seg + 1}구간 꺼짐, 가장 차가운 점 ${f(c.x, 2)} m 에서 ${f(c.T, 1)} °C`).join('. ') : '모든 구간 켜짐'}`}>
        {strips}
        <rect x={X(0)} y={14} width={X(len) - X(0)} height={16} fill="none" stroke="#1f2937" strokeWidth="1" />
        {on.map((v, i) => (
          <g key={i}>
            <line x1={X(i * seg)} y1={10} x2={X(i * seg)} y2={34} stroke="#1f2937" strokeWidth="0.8" />
            <text x={X((i + 0.5) * seg)} y={46} fontSize="9.5" textAnchor="middle" fill={v ? '#9a3412' : '#5b6472'} fontWeight="700">{i + 1} {v ? '켬' : '끔'}</text>
          </g>
        ))}
        <line x1={L} y1={H - bot} x2={W - R} y2={H - bot} stroke="#5b6472" />
        <line x1={L} y1={top} x2={L} y2={H - bot} stroke="#5b6472" />
        {ticks.map((t) => <text key={t} x={X(t)} y={H - bot + 12} fontSize="9" textAnchor="middle" fill="#5b6472">{f(t, 2)}</text>)}
        <text x={W - R} y={H - 3} fontSize="9.5" textAnchor="end" fill="#5b6472">길이 [m]</text>
        <text x={L - 3} y={Y(Tset) + 4} fontSize="9.5" textAnchor="end" fill="#1f2937">{f(Tset, 0)}</text>
        <text x={L - 3} y={Y(Ta) + 4} fontSize="9.5" textAnchor="end" fill="#1f2937">{f(Ta, 0)}</text>
        {Number.isFinite(Tdep) && <>
          <line x1={L} y1={Y(Tdep)} x2={W - R} y2={Y(Tdep)} stroke="#7c3aed" strokeDasharray="5 3" />
          <text x={W - R} y={Y(Tdep) - 4} fontSize="9.5" textAnchor="end" fill="#7c3aed">맺힘 {f(Tdep, 0)} °C</text>
        </>}
        <path d={line} fill="none" stroke="#b91c1c" strokeWidth="2.5" />
        {p.cold.map((c) => {
          const bad = Number.isFinite(Tdep) && c.T < Tdep;
          return (
            <g key={c.seg}>
              <circle cx={X(c.x)} cy={Y(c.T)} r="5" fill={bad ? '#7c3aed' : '#fff'} stroke="#7c3aed" strokeWidth="2" />
              <text x={Math.min(Math.max(X(c.x), 46), W - 46)} y={Y(c.T) - 9} fontSize="10" textAnchor="middle" fill="#1f2937" fontWeight="700">{bad ? '⚠ ' : ''}{f(c.T, 0)} °C</text>
            </g>
          );
        })}
      </svg>
      <figcaption>위 띠 = 배관(주황 뜨거움 → 회색 차가움), 빨간 선 = 벽 온도 [°C], 보라 점 = 꺼진 구간의 가장 차가운 점(⚠ = 맺힘 온도 아래).</figcaption>
    </figure>
  );
}
