// 단면 자르기(DR02) — 평면도 위 절단선 A–A 를 앞뒤로 옮기면 단면도의 해칭(잘린 살)이 바뀐다.
import { useId, useMemo, useState } from 'react';
import { PARTS, foreshorten, outline, sectionAt, wallsAt, type Part, type Solid } from './section';
import { Seg, Steps } from './ui';

const n1 = (v: number) => String(Number(v.toFixed(2)));

export default function TabSection() {
  const [pid, setPid] = useState(PARTS[0].id);
  const part = PARTS.find((p) => p.id === pid)!;
  const [c, setC] = useState(part.c0);
  const sec = useMemo(() => sectionAt(part, c), [part, c]);
  const probeZ = part.id === 'pipe' ? 20 : 6;
  const walls = wallsAt(sec, probeZ);
  const sliderId = useId();

  const pickPart = (id: string) => { setPid(id); setC(PARTS.find((p) => p.id === id)!.c0); };

  return (
    <section className="dl-sec" aria-labelledby="dl-sec-h">
      <h2 id="dl-sec-h" className="dl-h">절단선을 옮겨 단면 보기</h2>
      <Seg label="부품 고르기" value={pid} onChange={pickPart} options={PARTS.map((p) => ({ v: p.id, label: p.name }))} cols={2} />

      <figure className="dl-fig">
        <TopView part={part} c={c} />
        <figcaption className="small muted">평면도 — 굵은 끝·화살표가 붙은 1점 쇄선이 절단선 A–A(화살표 = 보는 방향).</figcaption>
      </figure>

      <label className="dl-slider" htmlFor={sliderId}>
        <span className="calc-label">절단 위치(앞에서부터) <b>{n1(c)} mm</b> / {part.D} mm</span>
        <input id={sliderId} type="range" min={1} max={part.D - 1} step={0.5} value={c} onChange={(e) => setC(+e.target.value)} />
      </label>
      <div className="dl-btnrow">
        <button type="button" className="btn" onClick={() => setC(part.c0)}>중심으로 ({part.c0} mm)</button>
      </div>

      <figure className="dl-fig">
        <SectionView part={part} sec={sec} />
        <figcaption className="small muted">단면 A–A — 해칭 = 잘린 살, 흰 칸 = 빈 곳(구멍·통로). 잘린 면 뒤로 보이는 모서리는 생략했어요.</figcaption>
      </figure>

      <dl className="calc-out">
        <div><dt>높이 {probeZ} mm 에서 해칭 띠 폭</dt><dd>{walls.length ? walls.map(n1).join(' · ') : '없음'}<small> mm</small></dd></div>
        <div><dt>절단 위치(앞에서)</dt><dd>{n1(c)}<small> mm</small></dd></div>
      </dl>
      {part.id === 'pipe' && (
        <p className="small dl-note">
          {Math.abs(c - 30) < 0.01
            ? '중심을 자르면 해칭 띠 하나 = 관 벽 두께 (60 − 50) ÷ 2 = 5 mm 그대로예요.'
            : `중심을 벗어나 자르면 벽이 ${walls[0] ? n1(walls[0]) : '?'} mm 로 두껍게 보여요 — 참 두께는 중심 단면에서 읽어요.`}
        </p>
      )}
      {part.id === 'boss' && sec.noCut.length > 0 && (
        <p className="small dl-note">볼트는 길이 방향으로 잘려도 <b>해칭하지 않고</b> 겉모양 그대로 그려요(축·핀·볼트·키·리브 — KS 기계 제도). 볼트와 구멍 사이 흰 틈 = 구멍이 볼트보다 커요.</p>
      )}

      <Foreshorten />
    </section>
  );
}

/** 평면도(위에서) — 그림 아래 = 앞(제3각법) */
function TopView({ part, c }: { part: Part; c: number }) {
  const s = 300 / part.W;
  const pad = 22;
  const W = part.W * s + pad * 2, H = part.D * s + pad * 2;
  const Y = (y: number) => pad + (part.D - y) * s;
  const X = (x: number) => pad + x * s;
  const outline = (so: Solid, i: number) => so.kind === 'box'
    ? <rect key={i} x={X(so.x0)} y={Y(so.y1)} width={(so.x1 - so.x0) * s} height={(so.y1 - so.y0) * s} fill="#fff" stroke="#111827" strokeWidth="2" />
    : <circle key={i} cx={X(so.cx)} cy={Y(so.cy)} r={so.r * s} fill="#fff" stroke="#111827" strokeWidth="2" />;
  // 위에서 보면 구멍은 모두 열려 보이고(자리파기 안의 관통 구멍 포함), 볼트는 머리(가장 큰 원)가 덮는다
  const head = [...(part.noCut ?? [])].sort((a, b) => b.r - a.r)[0];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="dl-wide" role="img" aria-label={`평면도, 절단선 앞에서 ${n1(c)} mm`}>
      {part.solids.map(outline)}
      {[...part.holes].sort((a, b) => b.r - a.r).map((h, i) => <circle key={i} cx={X(h.cx)} cy={Y(h.cy)} r={h.r * s} fill="#fff" stroke="#111827" strokeWidth="1.8" />)}
      {head && <circle cx={X(head.cx)} cy={Y(head.cy)} r={head.r * s} fill="#f1f5f9" stroke="#111827" strokeWidth="1.6" />}
      {/* 절단선 */}
      <line x1={pad - 12} y1={Y(c)} x2={W - pad + 12} y2={Y(c)} stroke="#c2410c" strokeWidth="1.3" strokeDasharray="14 3 2 3" />
      <line x1={pad - 12} y1={Y(c)} x2={pad + 2} y2={Y(c)} stroke="#c2410c" strokeWidth="3.5" />
      <line x1={W - pad - 2} y1={Y(c)} x2={W - pad + 12} y2={Y(c)} stroke="#c2410c" strokeWidth="3.5" />
      {/* 화살표 = 보는 방향(뒤쪽, 그림 위로) — 앞에서 본 단면 */}
      {[pad - 6, W - pad + 6].map((x, i) => (
        <g key={i}>
          <line x1={x} y1={Y(c)} x2={x} y2={Y(c) - 14} stroke="#c2410c" strokeWidth="2" />
          <path d={`M${x - 4},${Y(c) - 10} L${x},${Y(c) - 17} L${x + 4},${Y(c) - 10} z`} fill="#c2410c" />
          <text x={x + (i ? -8 : 8)} y={Y(c) + 14} fontSize="12" fontWeight="700" fill="#c2410c" textAnchor="middle">A</text>
        </g>
      ))}
      <text x={W / 2} y={H - 4} fontSize="11" fill="#5b6472" textAnchor="middle">앞</text>
    </svg>
  );
}

function SectionView({ part, sec }: { part: Part; sec: ReturnType<typeof sectionAt> }) {
  const s = 300 / part.W;
  const pad = 22;
  const zMin = Math.min(0, ...(part.noCut ?? []).map((b) => b.z0));
  const zMax = Math.max(part.H, ...(part.noCut ?? []).map((b) => b.z1));
  const W = part.W * s + pad * 2, H = (zMax - zMin) * s + pad * 2;
  const X = (x: number) => pad + x * s;
  const Z = (z: number) => pad + (zMax - z) * s;
  const hid = useId().replace(/:/g, '');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="dl-wide" role="img" aria-label={`단면 A–A, 해칭 덩어리 ${sec.cut.length}개`}>
      <defs>
        <pattern id={`h${hid}`} patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#111827" strokeWidth="1" />
        </pattern>
      </defs>
      {sec.cut.map((r, i) => (
        <rect key={i} x={X(r.x0)} y={Z(r.z1)} width={(r.x1 - r.x0) * s} height={(r.z1 - r.z0) * s} fill={`url(#h${hid})`} />
      ))}
      {outline(sec.cut).map((g, i) => <line key={`e${i}`} x1={X(g.x1)} y1={Z(g.z1)} x2={X(g.x2)} y2={Z(g.z2)} stroke="#111827" strokeWidth="2" strokeLinecap="square" />)}
      {sec.noCut.map((r, i) => (
        <rect key={`n${i}`} x={X(r.x0)} y={Z(r.z1)} width={(r.x1 - r.x0) * s} height={(r.z1 - r.z0) * s} fill="#fff" />
      ))}
      {outline(sec.noCut).map((g, i) => <line key={`ne${i}`} x1={X(g.x1)} y1={Z(g.z1)} x2={X(g.x2)} y2={Z(g.z2)} stroke="#111827" strokeWidth="2" strokeLinecap="square" />)}
      {sec.noCut.length > 0 && (() => {
        const b = [...sec.noCut].sort((p, q) => q.z1 - p.z1)[0];
        return <text x={X((b.x0 + b.x1) / 2)} y={Z(b.z1) - 5} fontSize="11" fontWeight="700" textAnchor="middle" fill="#111827">볼트</text>;
      })()}
      <text x={W / 2} y={H - 4} fontSize="12" fontWeight="700" textAnchor="middle" fill="#111827">A–A</text>
    </svg>
  );
}

/** 보조 투상 — 기울어진 면은 L × cos θ 로 줄어 보인다(DR02 풀이 ②) */
function Foreshorten() {
  const [L, setL] = useState('50');
  const [deg, setDeg] = useState('45');
  const l = Number(L), d = Number(deg);
  const ok = Number.isFinite(l) && Number.isFinite(d) && l > 0 && d >= 0 && d < 90;
  const v = ok ? foreshorten(l, d) : NaN;
  return (
    <div className="dl-sub">
      <h3 className="dl-h3">기울어진 면은 얼마나 줄어 보이나(보조 투상)</h3>
      <div className="dl-row2">
        <label className="conv-field">
          <span className="calc-label">경사면 실제 길이</span>
          <span className="conv-input-wrap"><input className="sim-input conv-input" inputMode="decimal" value={L} onChange={(e) => setL(e.target.value)} /><span className="conv-unit">mm</span></span>
        </label>
        <label className="conv-field">
          <span className="calc-label">수평에서 기운 각</span>
          <span className="conv-input-wrap"><input className="sim-input conv-input" inputMode="decimal" value={deg} onChange={(e) => setDeg(e.target.value)} /><span className="conv-unit">°</span></span>
        </label>
      </div>
      {ok ? (
        <Steps title="계산" steps={[
          `평면도는 위에서 수직으로 본 그림 → 길이 × cos ${d}°`,
          `cos ${d}° = ${Math.cos((d * Math.PI) / 180).toFixed(4)}`,
          `${l} mm × ${Math.cos((d * Math.PI) / 180).toFixed(4)} = ${v.toFixed(2)} mm 로 보여요`,
          '경사면 위 구멍은 타원으로 보여요 — 참 크기·위치는 그 면을 마주 보는 보조 투상도에서 읽어요.',
        ]} />
      ) : <p className="warn small" role="alert">길이는 0 보다 크게, 각은 0~90° 미만으로 넣어요.</p>}
    </div>
  );
}
