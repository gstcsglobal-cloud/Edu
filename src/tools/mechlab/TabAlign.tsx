// 축 정렬 (MD16 · MN08) — 림–페이스·역 다이얼 값 → 발마다 심·옆 밀기, 두 축을 부풀려 그린 그림, 소프트 풋, 열 성장. 계산은 align.ts.
import { useState } from 'react';
import { FEET, reverseDial, rimFace, sg, softFoot, thermalGrowth, type AlignOut, type Plane } from './align';
import { n } from './fmt';
import { COL, Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, Verdict, useDraft } from './ui';

type Method = 'rf' | 'rev';

export function TabAlign() {
  const [method, setMethod] = useState<Method>('rf');
  const [plane, setPlane] = useState<Plane>('v');
  const [rimSign, setRimSign] = useState<1 | -1>(-1);
  const [faceSign, setFaceSign] = useState<1 | -1>(1);
  const [signA, setSignA] = useState<1 | -1>(-1);
  const [signB, setSignB] = useState<1 | -1>(-1);
  const [after, setAfter] = useState(false);
  const x = useDraft({ tir: 0.4, gap: 0.1, dia: 200, front: 200, back: 500, tirA: 0.4, tirB: 0.3, D: 100, c: 0, rfront: 200, rback: 500 });
  const r = method === 'rf'
    ? rimFace({ plane, tir: x.v.tir, rimSign, gap: x.v.gap, dia: x.v.dia, faceSign, front: x.v.front, back: x.v.back })
    : reverseDial({ plane, tirA: x.v.tirA, signA, tirB: x.v.tirB, signB, D: x.v.D, c: x.v.c, front: x.v.rfront, back: x.v.rback });

  const sf = useDraft({ a: 0.02, b: 0.08, c: 0.03, d: 0.05, lim: 0.05 });
  const sfr = softFoot([sf.v.a, sf.v.b, sf.v.c, sf.v.d], sf.v.lim);
  const th = useDraft({ alpha: 12, H: 250, dTp: 40, dTm: 20 });
  const thr = thermalGrowth(th.v.alpha * 1e-6, th.v.H, th.v.dTp, th.v.dTm);

  const v = plane === 'v';
  const hiLo = v ? [{ v: 1 as const, label: '모터가 높다' }, { v: -1 as const, label: '모터가 낮다' }] : [{ v: 1 as const, label: '모터가 오른쪽' }, { v: -1 as const, label: '모터가 왼쪽' }];

  return (
    <>
      <p className="warn small ml-p" role="note"><b>먼저 안전.</b> 커플링·발 볼트 작업은 LOTO(잠금·표지) 뒤에 해요. 숫자 계산은 연습·확인용이고, <b>사이트 절차·제조사 매뉴얼(정렬 장비·커플링 허용표)이 우선</b>이에요.</p>

      <Sec id="ml-al-h" title="축 정렬 — 다이얼 값에서 발 심까지">
        <Presets items={[
          { label: '림 0.40 낮음 · 페이스 0.10/200', sub: 'MD16 풀이 ② → 앞발 +0.10 · 뒷발 −0.05 mm', on: () => { setMethod('rf'); setPlane('v'); setRimSign(-1); setFaceSign(1); x.load({ tir: 0.4, gap: 0.1, dia: 200, front: 200, back: 500 }); } },
          { label: '−0.10 · 0.04 mm/100 · 150/450', sub: 'MD16 q6 → 뒷발 심 0.08 mm 빼기', on: () => { setMethod('rf'); setPlane('v'); setRimSign(-1); setFaceSign(1); x.load({ tir: 0.2, gap: 0.08, dia: 200, front: 150, back: 450 }); } },
          { label: '림 TIR 0.30', sub: 'MD16 q5 → 평행 0.15 mm', on: () => { setMethod('rf'); setRimSign(-1); x.load({ tir: 0.3, gap: 0 }); } },
          { label: '역 다이얼 0.40 · 0.30 낮음', sub: '풀이 ②와 같은 축 → 같은 발 값', on: () => { setMethod('rev'); setPlane('v'); setSignA(-1); setSignB(-1); x.load({ tirA: 0.4, tirB: 0.3, D: 100, c: 0, rfront: 200, rback: 500 }); } },
        ]} />
        <Seg label="측정 방법" value={method} onChange={setMethod} options={[{ v: 'rf', label: '림–페이스' }, { v: 'rev', label: '역 다이얼' }]} />
        <Seg label="방향" value={plane} onChange={setPlane} options={[{ v: 'v', label: '수직(위·아래) — 심' }, { v: 'h', label: '수평(옆) — 밀기' }]} />
        {method === 'rf' ? (
          <fieldset className="conv-box">
            <legend>림–페이스 (다이얼은 펌프 축에, 펌프 = 고정)</legend>
            <NumField id="ml-al-tir" label="림 전체 흔들림 TIR" unit="mm" value={x.d.tir} onChange={x.set('tir')} />
            <Seg label="림: 커플링 자리에서" value={rimSign} onChange={setRimSign} options={hiLo} />
            <div className="conv-row2">
              <NumField id="ml-al-gap" label="페이스 틈 차이" unit="mm" value={x.d.gap} onChange={x.set('gap')} />
              <NumField id="ml-al-dia" label="페이스를 잰 원 지름" unit="mm" value={x.d.dia} onChange={x.set('dia')} />
            </div>
            <Seg label="페이스: 모터 축이 뒤로 갈수록" value={faceSign} onChange={setFaceSign}
              options={v ? [{ v: 1, label: '올라간다' }, { v: -1, label: '내려간다' }] : [{ v: 1, label: '오른쪽으로' }, { v: -1, label: '왼쪽으로' }]} />
            <div className="conv-row2">
              <NumField id="ml-al-f" label="커플링 → 앞발" unit="mm" value={x.d.front} onChange={x.set('front')} />
              <NumField id="ml-al-b" label="커플링 → 뒷발" unit="mm" value={x.d.back} onChange={x.set('back')} />
            </div>
          </fieldset>
        ) : (
          <fieldset className="conv-box">
            <legend>역 다이얼 (두 축에 다이얼 하나씩, 펌프 = 고정)</legend>
            <NumField id="ml-al-ta" label="면 A: 펌프에 단 다이얼이 읽은 모터 림 TIR" unit="mm" value={x.d.tirA} onChange={x.set('tirA')} />
            <Seg label="면 A 자리에서" value={signA} onChange={setSignA} options={hiLo} />
            <NumField id="ml-al-tb" label="면 B: 모터에 단 다이얼이 읽은 펌프 림 TIR" unit="mm" value={x.d.tirB} onChange={x.set('tirB')} />
            <Seg label="면 B 자리에서" value={signB} onChange={setSignB} options={hiLo} />
            <div className="conv-row2">
              <NumField id="ml-al-D" label="면 A → 면 B 거리 D" unit="mm" value={x.d.D} onChange={x.set('D')} />
              <NumField id="ml-al-c" label="면 A → 커플링 가운데" unit="mm" value={x.d.c} onChange={x.set('c')} />
              <NumField id="ml-al-rf" label="면 A → 앞발" unit="mm" value={x.d.rfront} onChange={x.set('rfront')} />
              <NumField id="ml-al-rb" label="면 A → 뒷발" unit="mm" value={x.d.rback} onChange={x.set('rback')} />
            </div>
            <p className="muted small ml-p">다이얼 바늘의 +·− 읽는 법은 장비·절차마다 달라요. 여기서는 «그 자리에서 모터 축이 높다/낮다»로 바로 골라요(림 값 ÷ 2 가 그 자리 어긋남).</p>
          </fieldset>
        )}
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label={v ? '발 심 조정(수직) — 앞발 / 뒷발' : '발 옆 밀기(수평, + = 오른쪽) — 앞발 / 뒷발'} value={`${sg(-r.yFront)} / ${sg(-r.yBack)}`} unit="mm" testId="ml-al-fix"
              sub={`${r.fixFront} · ${r.fixBack}`} />
            <label className="conv-toggle"><input type="checkbox" checked={after} onChange={(e) => setAfter(e.target.checked)} /> 고친 뒤 모습 보기</label>
            <ShaftFig r={r} after={after} method={method} D={x.v.D} />
            <Out items={[
              { k: '커플링 자리 평행 어긋남', v: sg(r.offset), u: 'mm', id: 'ml-al-off' },
              { k: '각도 어긋남', v: sg(r.angle), u: 'mm/100 mm', id: 'ml-al-ang' },
              { k: '앞발 자리 모터 축', v: sg(r.yFront), u: 'mm' },
              { k: '뒷발 자리 모터 축', v: sg(r.yBack), u: 'mm' },
            ]} />
            <Steps steps={r.steps} formula="평행 = 림 TIR ÷ 2 · 각도 = 페이스 틈 차이 ÷ 지름 · 발 자리 y = (커플링 어긋남) + (기울기) × (거리) · 고칠 양 = −y" />
            <p className="muted small ml-p">순서: 소프트 풋 먼저 → 수직(심) → 수평(밀기) → 발 볼트를 정해진 순서·토크로 조이고 <b>다시 측정</b>(MD16). 허용값은 회전수·커플링별 표와 사이트 기준으로 판정해요.</p>
          </>
        )}
      </Sec>

      <Sec id="ml-sf-h" title="소프트 풋 — 정렬보다 먼저">
        <p className="muted small ml-p">발 볼트를 하나씩 풀며 그 발이 뜨는 양을 다이얼로 재요(다른 세 발은 조인 채로).</p>
        <fieldset className="conv-box">
          <legend>발마다 뜬 양</legend>
          <div className="conv-row2">
            <NumField id="ml-sf-a" label={FEET[0]} unit="mm" value={sf.d.a} onChange={sf.set('a')} />
            <NumField id="ml-sf-b" label={FEET[1]} unit="mm" value={sf.d.b} onChange={sf.set('b')} />
            <NumField id="ml-sf-c" label={FEET[2]} unit="mm" value={sf.d.c} onChange={sf.set('c')} />
            <NumField id="ml-sf-d" label={FEET[3]} unit="mm" value={sf.d.d} onChange={sf.set('d')} />
            <NumField id="ml-sf-l" label="기준(흔히 0.05 이하)" unit="mm" value={sf.d.lim} onChange={sf.set('lim')} />
          </div>
        </fieldset>
        {!sfr.ok ? <Errors errors={sfr.errors} /> : (
          <>
            <Verdict ok={sfr.bad.length === 0}>{sfr.bad.length === 0 ? '네 발 모두 기준 안이에요 — 정렬을 재도 돼요.' : `${sfr.bad.map((i) => FEET[i]).join('·')} — 심으로 고친 뒤 다시 재요.`}</Verdict>
            <Steps steps={sfr.steps} />
          </>
        )}
      </Sec>

      <Sec id="ml-tg-h" title="(전문) 열 성장 — 냉간 오프셋 어림">
        <Presets items={[
          { label: '250 mm · 펌프 40 K · 모터 20 K', sub: 'MD16 전문 → 0.12 · 0.06 · 차이 0.06 mm', on: () => th.load({ alpha: 12, H: 250, dTp: 40, dTm: 20 }) },
          { label: '300 mm · 50 K', sub: 'MD16 q7 → 0.18 mm', on: () => th.load({ alpha: 12, H: 300, dTp: 50, dTm: 0 }) },
        ]} />
        <div className="conv-row2">
          <NumField id="ml-tg-a" label="α (× 10⁻⁶)" unit="/K" value={th.d.alpha} onChange={th.set('alpha')} />
          <NumField id="ml-tg-h2" label="받침면 → 축 중심 H" unit="mm" value={th.d.H} onChange={th.set('H')} />
          <NumField id="ml-tg-p" label="펌프 온도 상승" unit="K" value={th.d.dTp} onChange={th.set('dTp')} />
          <NumField id="ml-tg-m" label="모터 온도 상승" unit="K" value={th.d.dTm} onChange={th.set('dTm')} />
        </div>
        {!thr.ok ? <Errors errors={thr.errors} /> : (
          <>
            <Out items={[{ k: '펌프 축 올라감', v: n(thr.gp, 2), u: 'mm', id: 'ml-tg-gp' }, { k: '모터 축 올라감', v: n(thr.gm, 2), u: 'mm' }, { k: '차이', v: n(Math.abs(thr.diff), 2), u: 'mm' }]} />
            <Steps steps={thr.steps} formula="Δh = α × H × ΔT" />
          </>
        )}
      </Sec>
    </>
  );
}

/** 두 축을 부풀려 그린 옆(수직) 또는 위(수평)에서 본 그림. 펌프 축 = 기준선. */
function ShaftFig({ r, after, method, D }: { r: AlignOut; after: boolean; method: Method; D: number }) {
  const W = 360, H = 190, mid = 92;
  const xMax = r.back * 1.12;
  const X0 = 150; // 커플링(측정 면 A) 그림 자리
  const sx = (W - 14 - X0) / xMax;
  const gx = (x: number) => X0 + x * sx;
  const yMaxAbs = Math.max(Math.abs(r.line.at(0)), Math.abs(r.yFront), Math.abs(r.yBack), 0.02);
  const k = 46 / yMaxAbs; // 부풀림(px/mm)
  const y = (mm: number) => mid - (after ? 0 : mm) * k;
  const v = r.plane === 'v';
  const ya = y(r.line.at(0)), yb = y(r.line.at(xMax));
  const feet = [{ x: r.front, val: r.yFront, name: '앞발' }, { x: r.back, val: r.yBack, name: '뒷발' }];
  return (
    <figure className="ml-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={after ? '고친 뒤: 두 축이 한 줄' : `${v ? '옆에서' : '위에서'} 본 두 축(부풀림 약 ${n(k / sx, 0)}배). ${r.fixFront}, ${r.fixBack}`}>
        <text x={8} y={14} fontSize="9" fill={COL.text}>{v ? '옆에서 본 모습 (위 = 높다)' : '위에서 본 모습 (위 = 오른쪽)'} · 어긋남 ×{n(k / sx, 0)} 부풀림</text>
        {/* 펌프(고정) */}
        <rect x={12} y={mid - 30} width={X0 - 40} height={60} rx={6} fill="#e2e8f0" stroke={COL.axis} />
        <text x={12 + (X0 - 40) / 2} y={mid + 46} fontSize="10" textAnchor="middle" fill={COL.ink}>펌프(고정)</text>
        <line x1={12} x2={X0} y1={mid} y2={mid} stroke={COL.ink} strokeWidth={6} strokeLinecap="round" />
        <line x1={X0} x2={W - 10} y1={mid} y2={mid} stroke={COL.axis} strokeDasharray="4 4" />
        {/* 커플링 */}
        <rect x={X0 - 8} y={mid - 16} width={8} height={32} fill="#cbd5e1" stroke={COL.ink} strokeWidth={0.8} />
        {method === 'rev' && <line x1={gx(D)} x2={gx(D)} y1={mid - 40} y2={mid + 40} stroke={COL.d} strokeDasharray="2 3" />}
        {method === 'rev' && <text x={gx(D)} y={mid - 43} fontSize="8" textAnchor="middle" fill={COL.d}>면 B</text>}
        {/* 모터 축과 몸통 */}
        <line x1={X0} x2={W - 10} y1={ya} y2={yb} stroke={COL.a} strokeWidth={6} strokeLinecap="round" />
        <text x={(gx(r.front) + gx(r.back)) / 2} y={Math.min(ya, yb) - 26} fontSize="10" textAnchor="middle" fill={COL.a} fontWeight={700}>모터 축</text>
        {feet.map((f) => {
          const fx = gx(f.x), fy = y(f.val);
          const mv = after ? 0 : -f.val; // 고칠 양
          const arrow = Math.abs(mv) < 0.005 ? null : mv > 0 ? '↑' : '↓';
          return (
            <g key={f.name}>
              <line x1={fx} x2={fx} y1={fy} y2={mid + 52} stroke={COL.ink} strokeWidth={1} />
              <rect x={fx - 14} y={mid + 52} width={28} height={6} fill={COL.ink} />
              <circle cx={fx} cy={fy} r={3.5} fill="#fff" stroke={COL.a} strokeWidth={1.5} />
              <text x={fx} y={mid + 70} fontSize="9.5" textAnchor="middle" fill={COL.ink} fontWeight={700}>{f.name}</text>
              <text x={fx} y={mid + 82} fontSize="9" textAnchor="middle" fill={after ? COL.c : COL.b}>
                {after ? '맞음' : `${arrow ?? ''} ${v ? (mv > 0 ? '심 +' : mv < 0 ? '심 −' : '') : mv > 0 ? '오른쪽 ' : mv < 0 ? '왼쪽 ' : ''}${n(Math.abs(mv), 2)}`}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="muted small">굵은 회색 = 펌프 축(기준), 회색 점선 = 그 연장선(모터 축이 놓일 자리), 파랑 = 모터 축. 발 아래 글자가 고칠 양(mm)이에요. 어긋남만 크게 부풀렸고 길이는 실제 비율이에요.</figcaption>
    </figure>
  );
}
