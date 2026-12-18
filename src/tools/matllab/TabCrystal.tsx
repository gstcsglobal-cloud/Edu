// 탭 — 결정 구조 3D(MT01): BCC·FCC·HCP 한 칸을 끌어 돌리고, 몫 세기·이웃 수·채움 비율·입방정 밀도.
import { useRef, useState, type PointerEvent as RPE, type ReactElement } from 'react';
import { CRYSTALS, HCP_CA, coordination, countAtoms, cubicDensity, edges, packing, rotate, sites, type CrystalId, type Site, type Vec } from './crystal';
import { f, g } from './fmt';
import { Errors, NumField, Out, Presets, Sec, Seg, SeeAlso, Slider, Steps, useDraft } from './ui';

const W = 320, H = 290;
const ROLE: Record<Site['role'], { name: string; col: string; dark: string }> = {
  corner: { name: '꼭짓점', col: '#60a5fa', dark: '#1d4ed8' },
  face: { name: '면 가운데', col: '#4ade80', dark: '#15803d' },
  body: { name: '한가운데', col: '#fb923c', dark: '#c2410c' },
  inside: { name: '안쪽(가운데 판)', col: '#fb923c', dark: '#c2410c' },
};
const SHARE: Record<number, string> = { 1: '1', 0.5: '1/2', 0.125: '1/8' };
const shareTxt = (s: number) => SHARE[s] ?? (Math.abs(s - 1 / 6) < 1e-9 ? '1/6' : f(s, 3));
/** 반지름(칸 길이 a = 1) — 맞닿을 때 */
const R_TOUCH: Record<CrystalId, number> = { bcc: Math.sqrt(3) / 4, fcc: Math.SQRT2 / 4, hcp: 0.5 };

export default function TabCrystal() {
  const [id, setId] = useState<CrystalId>('bcc');
  const [yaw, setYaw] = useState(30);
  const [pitch, setPitch] = useState(20);
  const [big, setBig] = useState(false);
  const [only, setOnly] = useState<Site['role'] | 'all'>('all');
  const drag = useRef<{ x: number; y: number } | null>(null);
  const info = CRYSTALS[id];
  const cnt = countAtoms(id);
  const apf = packing(id);
  const cn = coordination(id);

  const ss = sites(id);
  const center: Vec = id === 'hcp' ? [0, 0, HCP_CA / 2] : [0.5, 0.5, 0.5];
  const scale = id === 'hcp' ? 62 : 92;
  const proj = (p: Vec) => {
    const q = rotate([p[0] - center[0], p[1] - center[1], p[2] - center[2]], yaw, pitch);
    return { x: W / 2 + q[0] * scale, y: H / 2 - q[1] * scale, z: q[2] };
  };
  const r = (big ? R_TOUCH[id] : R_TOUCH[id] * 0.38) * scale;
  type Item = { z: number; el: ReactElement };
  const items: Item[] = [];
  edges(id).forEach(([a, b], i) => {
    const A = proj(a), B = proj(b);
    items.push({ z: (A.z + B.z) / 2, el: <line key={`e${i}`} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="#334155" strokeWidth="1.5" strokeOpacity="0.75" /> });
  });
  ss.forEach((s, i) => {
    const P = proj(s.p);
    const dim = only !== 'all' && !(s.role === only || (only === 'body' && s.role === 'inside'));
    const c = ROLE[s.role];
    items.push({
      z: P.z, el: (
        <circle key={`a${i}`} cx={P.x} cy={P.y} r={r} fill={`url(#mt-cr-${s.role})`} stroke={c.dark} strokeWidth="1"
          opacity={dim ? 0.12 : big ? 0.92 : 1} />
      ),
    });
  });
  items.sort((a, b) => a.z - b.z);

  const onDown = (e: RPE<SVGSVGElement>) => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); };
  const onMove = (e: RPE<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    setYaw((y) => ((Math.round(y + (e.clientX - d.x) * 0.6) % 360) + 360) % 360);
    setPitch((p) => Math.max(-90, Math.min(90, Math.round(p + (e.clientY - d.y) * 0.6))));
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const end = () => { drag.current = null; };

  const roles = cnt.parts;
  const countLine = roles.map((p) => `${ROLE[p.role].name} ${p.k} × ${shareTxt(p.share)}`).join(' + ') + ` = ${f(cnt.n, 3)}개`;
  const geomSteps = id === 'bcc'
    ? ['원자 반지름 r 로: 몸통 대각선 √3·a = 4r → a = 4r ÷ √3', '칸 부피 = a³ = (4r ÷ √3)³ ≈ 12.32 r³', `공 부피 = 2 × (4/3)πr³ ≈ 8.378 r³`, `채움 비율 = 8.378 ÷ 12.32 ≈ ${f(apf, 3)} (= π√3 ÷ 8)`]
    : id === 'fcc'
      ? ['원자 반지름 r 로: 면 대각선 √2·a = 4r → a = 2√2·r', '칸 부피 = a³ = (2√2·r)³ ≈ 22.63 r³', `공 부피 = 4 × (4/3)πr³ ≈ 16.76 r³`, `채움 비율 = 16.76 ÷ 22.63 ≈ ${f(apf, 3)} (= π ÷ (3√2))`]
      : ['같은 판 이웃이 맞닿아 a = 2r, 판이 오목한 자리에 꼭 끼면 c = √(8/3)·a ≈ 1.633a', '육각기둥 부피 = (3√3 ÷ 2)·a²·c ≈ 33.94 r³', `공 부피 = 6 × (4/3)πr³ ≈ 25.13 r³`, `채움 비율 = 25.13 ÷ 33.94 ≈ ${f(apf, 3)} — FCC 와 같아요(쌓는 순서만 달라요)`];

  const [dk, setDk] = useState<'bcc' | 'fcc'>('bcc');
  const dz = useDraft({ a: 0.2866, M: 55.845 });
  const rd = cubicDensity(dk, dz.n.a, dz.n.M);

  return (
    <>
      <Sec id="mt-cr" title="결정 구조 — 한 칸을 돌려 보세요">
        <Seg label="결정 구조 고르기" value={id} onChange={(v) => { setId(v); setOnly('all'); }} options={[
          { v: 'bcc', label: 'BCC 체심입방' }, { v: 'fcc', label: 'FCC 면심입방' }, { v: 'hcp', label: 'HCP 조밀육방' },
        ]} />
        <figure className="mt-fig">
          <svg viewBox={`0 0 ${W} ${H}`} className="mt-drag" role="img" data-testid="mt-cr-svg"
            aria-label={`${info.abbr} ${info.name} 한 칸 그림 — ${info.shape}. 좌우 ${yaw}°, 위아래 ${pitch}° 돌린 모습`}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={end} onPointerCancel={end}>
            <defs>
              {(Object.keys(ROLE) as Site['role'][]).map((k) => (
                <radialGradient key={k} id={`mt-cr-${k}`} cx="35%" cy="32%" r="70%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="45%" stopColor={ROLE[k].col} />
                  <stop offset="100%" stopColor={ROLE[k].dark} />
                </radialGradient>
              ))}
            </defs>
            {items.map((it) => it.el)}
            <text x="8" y={H - 8} fontSize="11" fill="#64748b">끌어서 돌리기</text>
          </svg>
          <figcaption>{info.abbr} = {info.shape}. {big ? '공을 실제 크기로 — 맞닿는 방향이 보여요.' : '공을 작게 — 자리만 보여요.'}</figcaption>
        </figure>
        <Slider id="mt-cr-yaw" label="좌우 돌리기" unit="°" min={0} max={359} step={1} value={yaw} onChange={setYaw} />
        <Slider id="mt-cr-pitch" label="위아래 기울이기" unit="°" min={-90} max={90} step={1} value={pitch} onChange={setPitch} />
        <Seg label="공 크기" value={big ? 'big' : 'small'} onChange={(v) => setBig(v === 'big')} options={[
          { v: 'small', label: '작게(자리 보기)' }, { v: 'big', label: '실제 크기(맞닿음)' },
        ]} />
        <Seg label="한 종류만 진하게" value={only} onChange={setOnly} options={[
          { v: 'all', label: '전부' },
          ...roles.map((p) => ({ v: p.role === 'inside' ? 'body' as const : p.role, label: `${ROLE[p.role].name} ${p.k}` })),
        ]} />
        <ul className="mt-list small" aria-label="색 범례">
          {roles.map((p) => (
            <li key={p.role}><span aria-hidden="true" style={{ color: ROLE[p.role].dark }}>●</span> {ROLE[p.role].name} {p.k}개 — 한 칸이 갖는 몫 {shareTxt(p.share)}개씩
              {p.role === 'corner' && (id === 'hcp' ? ' (꼭짓점 하나를 육각기둥 6개가 나눠 가져요)' : ' (꼭짓점 하나를 정육면체 8개가 나눠 가져요)')}
              {p.role === 'face' && ' (면 하나를 칸 2개가 나눠 가져요)'}
            </li>
          ))}
        </ul>
        <Out items={[
          { k: '칸 속 원자 수', v: `${f(cnt.n, 3)}개`, id: 'mt-cr-n' },
          { k: '맞닿는 이웃 수', v: `${cn.n}개`, id: 'mt-cr-cn' },
          { k: '채움 비율', v: f(apf, 2), u: `(약 ${Math.round(apf * 100)} %)`, id: 'mt-cr-apf' },
        ]} />
        <Steps steps={[countLine, info.touch + ` — ${info.aOfR}`, ...geomSteps, `이웃 수: 격자를 넓게 깔고 한 원자에서 가장 가까운 거리(a 의 ${f(cn.d, 3)}배)에 있는 원자를 세면 ${cn.n}개`]}
          formula="채움 비율 = (칸 속 원자 수 × (4/3)πr³) ÷ 칸 부피" />
        {id === 'hcp' && <p className="muted small">HCP 의 «6개»는 그림의 육각기둥 한 개 기준이에요. 가장 작은 되풀이 단위(평행육면체 기본 칸)로 잡으면 2개 — 어느 칸을 «한 칸»으로 보느냐의 차이일 뿐 채움 비율은 같아요.</p>}
        <div className="mt-res">
          <div className="mt-res-head"><b>{info.abbr} 인 금속 (1기압)</b></div>
          <ul>{info.metals.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
        <p className="muted small">같은 철도 온도에 따라 옷을 갈아입어요(동소 변태): 상온 ~ 912 °C BCC → 912 ~ 1,394 °C FCC → 1,394 ~ 1,538 °C 다시 BCC. 304·316 은 니켈 덕분에 상온까지 FCC 가 남아 자석에 거의 안 붙어요(가공하면 조금 붙을 수 있어요).</p>
      </Sec>

      <Sec id="mt-crd" title="결정 구조로 밀도 계산 (입방정)">
        <Presets items={[
          { label: '철 BCC a = 0.2866 nm', sub: 'MT01 풀이 ① → 약 7.88 g/cm³', on: () => { setDk('bcc'); dz.load({ a: 0.2866, M: 55.845 }); } },
        ]} />
        <Seg label="밀도 계산의 결정 구조" value={dk} onChange={setDk} options={[{ v: 'bcc', label: 'BCC (2개)' }, { v: 'fcc', label: 'FCC (4개)' }]} />
        <fieldset className="conv-box">
          <legend>{CRYSTALS[dk].abbr} 칸 길이(그 구조에서 잰 값)와 원자량</legend>
          <div className="mt-row3">
            <NumField id="mt-crd-a" label="칸 길이 a (X선 측정값)" unit="nm" value={dz.d.a} onChange={dz.set('a')} />
            <NumField id="mt-crd-m" label="원자량 M" unit="g/mol" value={dz.d.M} onChange={dz.set('M')} />
          </div>
        </fieldset>
        {!rd.ok ? <Errors errors={rd.errors} /> : (
          <>
            <Out items={[{ k: '밀도', v: f(rd.rho, 2), u: 'g/cm³', id: 'mt-crd-rho' }, { k: '한 칸 부피', v: g(rd.V, 4), u: 'cm³' }]} />
            <Steps steps={rd.steps} formula="ρ = n × M ÷ (N_A × a³)" />
            <p className="muted small">철(BCC, 상온)의 실측 밀도는 약 7.87 g/cm³ — 계산이 거의 같다는 것이 «원자가 이렇게 쌓여 있다»는 증거예요(MT01). 칸 길이는 온도에 따라 조금 늘어나니, 상온에서 잰 a 를 넣어요.</p>
          </>
        )}
        <SeeAlso items={[
          { href: '#/tool/matllab/fec', label: 'Fe–C 상태도(재료 실험실)', sub: '727 °C·912 °C 에서 BCC ↔ FCC 가 어디서 바뀌나' },
        ]} />
      </Sec>
    </>
  );
}
