// 연소 범위 삼각 선도 — 연료·O2·N2(합 100 %) 위에 «불이 번지는 섬»을 그리고, 점·퍼지 길이 섬을 지나는지 본다. 계산은 flam.ts.
import { useRef, useState, type PointerEvent } from 'react';
import { AIR_O2, island, pathCrosses, pathPresets, pctLel, purgeTargets, stoichInAir, locEstimate, verdict, type Pt } from './flam';
import type { Combustible } from '../../engine';
import { Sec, Seg, SiteFirst, SeeAlso } from './ui';

const FUELS: { v: Combustible; label: string }[] = [
  { v: 'CH4', label: '메탄' }, { v: 'C2H6', label: '에탄' }, { v: 'C3H8', label: '프로판' }, { v: 'C4H10', label: '부탄' },
];
type PathKey = 'outDirect' | 'outPurge' | 'inDirect' | 'inPurge';
const W = 360, H = 300, X0 = 40, X1 = 344, Y0 = 268, Y1 = 14;

export default function TabFlam() {
  const [fuel, setFuel] = useState<Combustible>('CH4');
  const [tbl, setTbl] = useState<'zab' | 'iec'>('zab');
  const [zoom, setZoom] = useState<'all' | 'zoom'>('zoom');
  const [pt, setPt] = useState<Pt>({ f: 8, o: 19.3 });
  const [path, setPath] = useState<PathKey | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const isl = island(fuel, tbl);
  const P = pathPresets(isl);
  const { osfc, isoc } = purgeTargets(isl);
  const max = zoom === 'all' ? 100 : 25;
  const sx = (f: number) => X0 + (f / max) * (X1 - X0);
  const sy = (o: number) => Y0 - (o / max) * (Y0 - Y1);
  const clip = (p: Pt): Pt => ({ f: Math.min(p.f, max), o: Math.min(p.o, max) });
  const v = verdict(isl, pt);
  const n2 = 100 - pt.f - pt.o;

  const place = (e: PointerEvent<SVGSVGElement>) => {
    const s = svg.current; if (!s) return;
    const m = s.getScreenCTM(); if (!m) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const f = ((q.x - X0) / (X1 - X0)) * max, o = ((Y0 - q.y) / (Y0 - Y1)) * max;
    if (f < 0 || o < 0 || f > max || o > max) return;
    setPt({ f: Math.round(f * 10) / 10, o: Math.round(o * 10) / 10 });
  };

  const tri = [isl.a, isl.b, isl.nose].map((p) => `${sx(p.f)},${sy(p.o)}`).join(' ');
  const ticks = zoom === 'all' ? [0, 20, 40, 60, 80, 100] : [0, 5, 10, 15, 20, 25];
  const legs = path ? P[path].pts.slice(1).map((q, k) => ({ a: P[path].pts[k], b: q, hit: pathCrosses(isl, P[path].pts[k], q) })) : [];
  // 부화 쪽(공기선 위) 다각형 — 보이는 창 안에서
  const enr = [`${sx(0)},${sy(Math.min(AIR_O2, max))}`, `${sx(0)},${sy(max)}`, `${sx(Math.min(100 - max, max))},${sy(max)}`];
  const fEnd = Math.min(max, 100);
  if (zoom === 'all') enr.push(`${sx(100)},${sy(0)}`); else enr.push(`${sx(fEnd)},${sy(AIR_O2 * (100 - fEnd) / 100)}`);

  return (
    <>
      <Sec id="fl-set" title="연료와 표">
        <Seg label="연료" value={fuel} options={FUELS} onChange={(x) => { setFuel(x); setPath(null); }} />
        <Seg label="연소 한계 표" value={tbl} options={[{ v: 'zab', label: '교과서·NFPA 값' }, { v: 'iec', label: 'IEC 값' }]} onChange={setTbl} />
        <Seg label="보기" value={zoom} options={[{ v: 'zoom', label: '확대(0–25 %)' }, { v: 'all', label: '전체 삼각' }]} onChange={setZoom} />
      </Sec>

      <figure className="sl-fig">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="sl-drag" role="img" onPointerDown={place}
          aria-label={`가로 연료 vol%, 세로 O2 vol%, 나머지 N2. 섬(불이 번지는 곳)은 공기선 위 ${isl.lfl}~${isl.ufl} % 와 O2 ${isl.loc} % 꼭짓점 사이. 지금 점 연료 ${pt.f} %, O2 ${pt.o} %.`}>
          <polygon points={enr.join(' ')} fill="#f3f4f6" />
          {zoom === 'all' && <line x1={sx(0)} y1={sy(100)} x2={sx(100)} y2={sy(0)} stroke="#111827" strokeWidth="1.5" />}
          <line x1={X0} y1={Y0} x2={X1} y2={Y0} stroke="#111827" />
          <line x1={X0} y1={Y0} x2={X0} y2={Y1} stroke="#111827" />
          {ticks.map((t) => (
            <g key={t} fontSize="10" fill="#374151">
              <line x1={sx(t)} y1={Y0} x2={sx(t)} y2={Y0 + 4} stroke="#111827" /><text x={sx(t)} y={Y0 + 15} textAnchor="middle">{t}</text>
              <line x1={X0 - 4} y1={sy(t)} x2={X0} y2={sy(t)} stroke="#111827" /><text x={X0 - 6} y={sy(t) + 3} textAnchor="end">{t}</text>
            </g>
          ))}
          <text x={X1} y={Y0 + 28} textAnchor="end" fontSize="10.5" fontWeight="700" fill="#374151">연료 vol% →</text>
          <text x={6} y={Y1 + 2} fontSize="10.5" fontWeight="700" fill="#374151">O2 %</text>
          {/* 공기선·양론선·LOC선 */}
          <line x1={sx(0)} y1={sy(AIR_O2)} x2={sx(fEnd)} y2={sy(AIR_O2 * (100 - fEnd) / 100)} stroke="#2563eb" strokeWidth="2" />
          <text x={sx(0) + 4} y={sy(AIR_O2) - 4} fontSize="9.5" fill="#1d4ed8" fontWeight="700">공기선(위쪽 회색 = 산소 부화, 그리지 않음)</text>
          {(() => { const fs = 100 / (1 + isl.z); const t = Math.min(1, max / Math.max(fs, isl.z * fs)); return <line x1={sx(0)} y1={sy(0)} x2={sx(fs * t)} y2={sy(isl.z * fs * t)} stroke="#6b7280" strokeDasharray="4 3" />; })()}
          <line x1={X0} y1={sy(isl.loc)} x2={X1} y2={sy(isl.loc)} stroke="#b45309" strokeDasharray="6 3" />
          <text x={X1 - 2} y={sy(isl.loc) + 12} textAnchor="end" fontSize="9.5" fill="#92400e" fontWeight="700">LOC {isl.loc} %</text>
          <polygon points={tri} fill="#fed7aa" stroke="#c2410c" strokeWidth="2" />
          {zoom === 'zoom' && <text x={sx((isl.a.f + isl.b.f + isl.nose.f) / 3)} y={sy((isl.a.o + isl.b.o + isl.nose.o) / 3) + 4} textAnchor="middle" fontSize="10" fontWeight="800" fill="#9a3412">섬</text>}
          {/* 퍼지 길 */}
          {legs.map((l, k) => (
            <line key={k} x1={sx(clip(l.a).f)} y1={sy(clip(l.a).o)} x2={sx(clip(l.b).f)} y2={sy(clip(l.b).o)}
              stroke={l.hit ? '#b91c1c' : '#15803d'} strokeWidth="3" strokeDasharray={l.hit ? undefined : '7 4'} markerEnd="url(#sl-arr)" />
          ))}
          <defs><marker id="sl-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#111827" /></marker></defs>
          {pt.f <= max && pt.o <= max && <g>
            <circle cx={sx(pt.f)} cy={sy(pt.o)} r="7" fill={v === 'in' ? '#b91c1c' : '#fff'} stroke="#111827" strokeWidth="2" />
            <text x={sx(pt.f) + 10} y={sy(pt.o) - 8} fontSize="10" fontWeight="800" fill="#111827">{v === 'in' ? '탄다' : v === 'out' ? '안 탄다' : v === 'enriched' ? '범위 밖' : '?'}</text>
          </g>}
        </svg>
        <figcaption>그림을 눌러 점을 옮겨요. 주황 섬 = 불이 번지는 조성(직선 어림). 파란 선 = 공기에 연료만 섞을 때, 점선 = 양론선, 갈색 점선 = LOC.</figcaption>
      </figure>

      <Sec id="fl-pt" title="이 조성은?">
        <div className="hl-slider sl-slider">
          <label htmlFor="fl-f" className="calc-label">연료 <b>{pt.f}</b> vol%</label>
          <input id="fl-f" type="range" min={0} max={100} step={0.1} value={pt.f} onChange={(e) => setPt((p) => ({ f: Number(e.target.value), o: Math.min(p.o, 100 - Number(e.target.value)) }))} />
          <label htmlFor="fl-o" className="calc-label">O2 <b>{pt.o}</b> vol%</label>
          <input id="fl-o" type="range" min={0} max={100} step={0.1} value={pt.o} onChange={(e) => setPt((p) => ({ o: Number(e.target.value), f: Math.min(p.f, 100 - Number(e.target.value)) }))} />
        </div>
        <p className="sl-verdict" aria-live="polite">
          연료 {pt.f} · O2 {pt.o} · N2 {n2.toFixed(1)} % → <b>{v === 'in' ? '섬 안 — 불이 번질 수 있어요' : v === 'out' ? '섬 밖 — 이 조성에선 불이 번지지 않아요(어림)' : v === 'enriched' ? '공기보다 산소가 많은 쪽 — 이 그림이 다루지 않아요(범위가 더 넓어요)' : '합이 100 % 를 넘어요'}</b>
        </p>
        <p className="small">공기에 섞인 것으로 보면 %LEL = {pt.f} ÷ {isl.lfl} × 100 = <b>{pctLel(pt.f, isl.lfl).toFixed(1)} %LEL</b></p>
        <div className="calc-presets sl-presets">
          <button type="button" className="chip-btn" onClick={() => setPt({ f: 10, o: Math.round(AIR_O2 * 0.9 * 10) / 10 })}><span>공기 속 10 %</span><span className="chip-sub">LFL~UFL 사이</span></button>
          <button type="button" className="chip-btn" onClick={() => setPt({ f: 6, o: 11 })}><span>연료 6 · O2 11 %</span><span className="chip-sub">LOC 아래</span></button>
        </div>
      </Sec>

      <Sec id="fl-path" title="퍼지 길 — 섬을 지나나?">
        <div className="sl-stack">
          {(['outDirect', 'outPurge', 'inDirect', 'inPurge'] as PathKey[]).map((k) => (
            <button key={k} type="button" className={`sl-opt${path === k ? ' on' : ''}`} aria-pressed={path === k} onClick={() => setPath(path === k ? null : k)}>{P[k].label}</button>
          ))}
        </div>
        {path && (
          <p className="sl-verdict" aria-live="polite">
            {legs.some((l) => l.hit) ? <><b>섬을 지나요(빨간 실선).</b> 섞이는 동안 한 번은 «타는 조성»을 지나요.</> : <><b>섬을 지나지 않아요(초록 점선).</b> N2 로 먼저 묽혀 섬 아래로 돌아가요.</>}
          </p>
        )}
        <ol className="step-lines small">
          <li>공기 속 양론 농도 = 100 ÷ (1 + {isl.z} ÷ 0.21) = <b>{stoichInAir(isl.z).toFixed(2)} %</b></li>
          <li>LOC 어림 = {isl.z} × LFL {isl.lfl} = {locEstimate(isl.z, isl.lfl).toFixed(1)} % (표 값 {isl.loc} % — 어림이 대개 낮게, 보수적으로 나와요)</li>
          <li>사용 중지: 연료를 N2 로 <b>{osfc.toFixed(1)} %</b> 아래까지 묽힌 뒤 공기 (공기점 → 섬 꼭짓점 연장선)</li>
          <li>사용 개시: 공기를 N2 로 O2 <b>{isoc.toFixed(1)} %</b> 아래까지 낮춘 뒤 연료 (연료 꼭짓점 → 섬 꼭짓점 연장선)</li>
        </ol>
        <p className="small muted">버튼의 길은 위 경계에서 10 % 여유를 둔 점을 지나요. 실제 퍼지 목표는 감시 방법에 따라 더 큰 여유를 두고(NFPA 69 — LOC 보다 대개 2 vol% 이상 낮게), 사이트 절차가 정해요.</p>
        <SeeAlso items={[
          { href: '#/tool/mathlab/purge', label: '퍼지 시뮬레이터', sub: '몇 번 바꿔야 목표 농도까지 내려가나(MA11)' },
          { href: '#/tool/dilution', label: '희석·혼합 계산기', sub: '%LEL·희석 유량(SF06 풀이 ①)' },
        ]} />
      </Sec>
      <SiteFirst>화염·누설 시험을 불로 하지 않아요. 실제 퍼지 조건·시간은 제조사 자료와 사이트 절차가 정해요.</SiteFirst>
    </>
  );
}
