// 탭 — Fe–C 상태도(강 쪽) 위 점 끌기 → 영역 이름·지렛대 비율·조직 그림(MT03)
import { useRef, useState, type PointerEvent as RPE } from 'react';
import { A3, ACM, FC, micro, RANGE, region, REGION_NAME, type Micro } from './fec';
import { f, rng, shuffle } from './fmt';
import { Axes, C, scales, type Frame } from './plot';
import { Out, Presets, Sec, Slider, Steps } from './ui';

const FR: Frame = { W: 340, H: 270, ML: 40, MR: 10, MT: 18, MB: 30, x0: RANGE.c0, x1: RANGE.c1, y0: RANGE.t0, y1: RANGE.t1 };

export default function TabFec() {
  const [c, setC] = useState(0.4);
  const [t, setT] = useState(700);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const { sx, sy, ix, iy, path } = scales(FR);
  const r = region(c, t);
  const m = micro(c, t);

  const move = (e: RPE<SVGSVGElement>) => {
    const el = svg.current;
    if (!el) return;
    const b = el.getBoundingClientRect();
    const px = ((e.clientX - b.left) / b.width) * FR.W, py = ((e.clientY - b.top) / b.height) * FR.H;
    setC(Math.round(Math.min(RANGE.c1, Math.max(0, ix(px))) * 100) / 100);
    setT(Math.round(Math.min(RANGE.t1, Math.max(RANGE.t0, iy(py)))));
  };
  const N = 40;
  const a3 = Array.from({ length: N + 1 }, (_, i) => [(FC.E * i) / N, A3((FC.E * i) / N)] as const);
  const acm = Array.from({ length: N + 1 }, (_, i) => { const x = FC.E + ((FC.CG - FC.E) * i) / N; return [x, ACM(x)] as const; });
  const lbl = (x: number, y: number, s: string, col: string = C.grey) => <text x={sx(x)} y={sy(y)} fontSize="10" fill={col} textAnchor="middle" fontWeight="700">{s}</text>;

  return (
    <>
      <Sec id="mt-fc" title="Fe–C 상태도 위에 점을 끌어 보세요">
        <Presets items={[
          { label: '0.40 %C · 700 °C', sub: '풀이 ① 펄라이트 약 51 %', on: () => { setC(0.4); setT(700); } },
          { label: '0.20 %C · 700 °C', sub: 'q4 펄라이트 약 24 %', on: () => { setC(0.2); setT(700); } },
          { label: '1.0 %C · 700 °C', sub: 'q5 초석 시멘타이트 3.9 %', on: () => { setC(1.0); setT(700); } },
          { label: '0.40 %C · 900 °C', sub: '담금질 전 오스테나이트', on: () => { setC(0.4); setT(900); } },
        ]} />
        <figure className="mt-fig">
          <svg ref={svg} viewBox={`0 0 ${FR.W} ${FR.H}`} className="mt-drag" role="img"
            aria-label={`철–탄소 상태도. 지금 점: 탄소 ${f(c, 2)} %, ${t} °C — ${REGION_NAME[r]}`}
            onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
            onPointerMove={(e) => { if (drag.current) move(e); }}
            onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
            <Axes fr={FR} xLabel="탄소 (질량 %)" yLabel="온도 (°C)" yt={[600, 727, 800, 912, 1000, 1147]} xt={[0, 0.5, 0.77, 1, 1.5, 2.1]}>
              <path d={`${path(a3)} L${sx(FC.CG).toFixed(1)},${sy(ACM(FC.CG)).toFixed(1)} L${sx(FC.CG)},${sy(RANGE.t1)} L${sx(0)},${sy(RANGE.t1)} Z`} fill="#fdf2e9" />
              <path d={`M${sx(0)},${sy(FC.T3)} L${sx(FC.A)},${sy(FC.T1)} L${sx(0)},${sy(FC.T1)} Z`} fill="#eef4ff" />
              <path d={path(a3)} stroke={C.orange} strokeWidth="2" fill="none" />
              <path d={path(acm)} stroke={C.purple} strokeWidth="2" fill="none" />
              <path d={path([[0, FC.T3], [FC.A, FC.T1]])} stroke={C.blue} strokeWidth="1.5" fill="none" />
              <line x1={sx(FC.A)} y1={sy(FC.T1)} x2={sx(FC.CG)} y2={sy(FC.T1)} stroke={C.ink} strokeWidth="2" />
              <line x1={sx(FC.A)} y1={sy(FC.T1)} x2={sx(FC.A)} y2={sy(RANGE.t0)} stroke={C.blue} strokeWidth="1" strokeDasharray="3 3" />
              <line x1={sx(FC.E)} y1={sy(FC.T1)} x2={sx(FC.E)} y2={sy(RANGE.t0)} stroke={C.grey} strokeWidth="1" strokeDasharray="3 3" />
              {lbl(0.9, 1030, 'γ 오스테나이트')}
              {lbl(0.3, 770, 'α + γ')}
              {lbl(1.65, 900, 'γ + Fe3C')}
              {lbl(0.38, 640, '페라이트 + 펄라이트')}
              {lbl(1.45, 640, '펄라이트 + Fe3C')}
              {lbl(1.25, 990, 'Acm', C.purple)}
              {lbl(0.62, 840, 'A3', C.orange)}
              {lbl(1.5, 735, '727 °C 공석선', C.ink)}
            </Axes>
            <line x1={sx(c)} y1={FR.MT} x2={sx(c)} y2={FR.H - FR.MB} stroke={C.red} strokeWidth="1" strokeDasharray="2 3" />
            <circle cx={sx(c)} cy={sy(t)} r="8" fill={C.red} fillOpacity="0.25" stroke={C.red} strokeWidth="2" />
            <circle cx={sx(c)} cy={sy(t)} r="2.5" fill={C.red} />
          </svg>
          <figcaption>단순화한 그림 — 레슨의 점들을 직선으로 이었어요(실제 A3·Acm 은 곡선). 912 °C 는 순철, 0.77 %C·727 °C 는 공석점.</figcaption>
        </figure>
        <Slider id="mt-fc-c" label="탄소" unit="%" min={0} max={2.1} step={0.01} value={c} onChange={setC} />
        <Slider id="mt-fc-t" label="온도" unit="°C" min={600} max={1150} step={1} value={t} onChange={setT} />
        <div className="mt-res" aria-live="polite">
          <div className="mt-res-head"><b data-testid="mt-fc-region">{REGION_NAME[r]}</b><span className="muted small">{f(c, 2)} %C · {t} °C</span></div>
          <Micrograph m={m} c={c} />
          {t < FC.T1 && (
            <Out items={[
              ...(m.ferrite > 0 && m.ferrite < 1 ? [{ k: '초석 페라이트', v: f(m.ferrite * 100, 1), u: '%' }] : []),
              ...(m.pearlite > 0 ? [{ k: '펄라이트', v: f(m.pearlite * 100, 1), u: '%', id: 'mt-fc-p' }] : []),
              ...(m.cementite > 0 ? [{ k: '초석 시멘타이트', v: f(m.cementite * 100, 1), u: '%' }] : []),
              ...(m.alpha !== undefined && m.fe3c ? [{ k: '상: α / Fe3C', v: `${f(m.alpha * 100, 1)} / ${f(m.fe3c * 100, 1)}`, u: '%' }] : []),
            ]} />
          )}
        </div>
        <Steps steps={m.steps} formula="상 A 의 분율 = (반대쪽 끝 − 내 성분) ÷ (반대쪽 끝 − A 쪽 끝)" />
        <p className="muted small">빨리 식히면(담금질·용접 열영향부) 탄소가 빠져나갈 시간이 없어 이 지도에 없는 마르텐사이트가 생겨요 — 단단하지만 잘 깨져서 뜨임으로 인성을 되돌려요(MT03·MT04).</p>
      </Sec>
    </>
  );
}

// 조직 그림: 흐트린 격자 칸 = 결정립. 칸 종류의 개수만 분율을 따른다(가상 그림)
const G = 7;
const PTS = (() => {
  const r = rng(11);
  return Array.from({ length: G + 1 }, (_, j) => Array.from({ length: G + 1 }, (_, i) => {
    const edge = i === 0 || j === 0 || i === G || j === G;
    return [i * (180 / G) + (edge ? 0 : (r() - 0.5) * 14), j * (180 / G) + (edge ? 0 : (r() - 0.5) * 14)] as const;
  }));
})();
const ORDER = shuffle(Array.from({ length: G * G }, (_, i) => i), rng(5));

function Micrograph({ m, c }: { m: Micro; c: number }) {
  const cells = Array.from({ length: G * G }, (_, k) => {
    const i = k % G, j = Math.floor(k / G);
    const p = [PTS[j][i], PTS[j][i + 1], PTS[j + 1][i + 1], PTS[j + 1][i]];
    return p.map(([x, y]) => `${(x + 10).toFixed(1)},${(y + 10).toFixed(1)}`).join(' ');
  });
  const nP = Math.round(m.pearlite * G * G);
  const kind = (k: number): 'g' | 'a' | 'p' => (m.austenite === 1 ? 'g' : ORDER.indexOf(k) < nP ? 'p' : 'a');
  const net = m.cementite > 0;
  const desc = m.austenite === 1 ? '오스테나이트 결정립(한 상)' : `${m.pearlite > 0 ? `줄무늬 펄라이트 칸 ${f(m.pearlite * 100, 0)} %` : ''}${m.ferrite > 0 ? `, 흰 페라이트 칸 ${f(m.ferrite * 100, 0)} %` : ''}${net ? ', 결정립 경계를 따라 굵은 시멘타이트 그물' : ''}`;
  return (
    <figure className="mt-fig" style={{ maxWidth: 220, justifySelf: 'center', width: '100%' }}>
      <svg viewBox="0 0 200 200" role="img" aria-label={`조직 그림(가상): ${desc}`}>
        <defs>
          <pattern id="mt-pearl" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <rect width="5" height="5" fill="#e8e1d6" /><rect width="1.6" height="5" fill="#6b5b45" />
          </pattern>
          <clipPath id="mt-circ"><circle cx="100" cy="100" r="92" /></clipPath>
        </defs>
        <g clipPath="url(#mt-circ)">
          {cells.map((pts, k) => {
            const t = kind(k);
            return <polygon key={k} points={pts} fill={t === 'p' ? 'url(#mt-pearl)' : t === 'g' ? '#fbe9dc' : '#fbfbf8'} stroke={net ? '#2b2b2b' : '#8a8a8a'} strokeWidth={net ? Math.min(4, 1 + (c - FC.E) * 4) : 0.9} />;
          })}
          {m.austenite === 1 && cells.slice(0, 12).map((_, k) => { const [x, y] = PTS[(k * 3) % G][(k * 5) % G]; return <line key={`tw${k}`} x1={x + 16} y1={y + 18} x2={x + 30} y2={y + 26} stroke="#c9a68a" strokeWidth="1" />; })}
        </g>
        <circle cx="100" cy="100" r="92" fill="none" stroke="#5b6472" strokeWidth="2" />
      </svg>
      <figcaption>조직 그림(가상): {desc}</figcaption>
    </figure>
  );
}
