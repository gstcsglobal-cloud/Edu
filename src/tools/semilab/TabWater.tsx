// 탭 — 흡수탑 경향(SE12) · 적정 곡선(SE13) · CaF2 침전(SE14·SE16) · 함수율–부피(SE15).
import { useState } from 'react';
import { autoChem } from '../../components/Formula';
import {
  KSP_CAF2, M, caf2Daily, caf2Pure, caf2WithCa, doseBetween, f, fFree, fracForPh, g, henderson, lg, makeupScale, sludgeVol,
  surfaceLoad, titrPh, towerHeight, wetMass, type AcidKind,
} from './calc';
import { Axes, C, Legend, scales, type Frame } from './plot';
import { Errors, Hero, NumField, Out, Presets, Sec, SeeAlso, Seg, Slider, Steps, useDraft } from './ui';

// ── 흡수 ────────────────────────────────────────────────────────────
type AGas = 'HF' | 'HCl' | 'NH3' | 'Cl2' | 'CF4';
const AGASES: readonly { v: AGas; label: string }[] = [
  { v: 'HF', label: 'HF' }, { v: 'HCl', label: 'HCl' }, { v: 'NH3', label: 'NH3' }, { v: 'Cl2', label: 'Cl2' }, { v: 'CF4', label: 'CF4' },
];
type Eff = { d: -1 | 0 | 1; why: string };
/** 조건 하나가 출구 농도를 올리나(+1) 내리나(−1) — SE12 본문 그대로의 방향만 */
function absorbEffects(gas: AGas, lgPct: number, ph: number, temp: number, clog: boolean): { k: string; e: Eff }[] {
  if (gas === 'CF4') return [{ k: '모든 조건', e: { d: 0, why: '물에 거의 안 녹아요 — 물 쪽 손잡이로는 안 잡혀요. 먼저 버너·플라스마로 깨서 HF 로 바꿔요(SE07·SE12).' } }];
  const out: { k: string; e: Eff }[] = [];
  out.push({ k: `L/G 설계의 ${lgPct} %`, e: lgPct < 100 ? { d: 1, why: '물이 적으면(L/G ↓) 덜 잡혀요 — 펌프 마모·노즐 막힘, 또는 공정 N2·CDA 증가로 가스가 늘었나?' } : lgPct > 100 ? { d: -1, why: '설계보다 물이 많아요 — 닿는 물이 늘어 잡히는 쪽.' } : { d: 0, why: '설계 L/G.' } });
  if (gas === 'NH3') out.push({ k: `pH ${ph}`, e: ph > 7 ? { d: 1, why: 'NH3 는 알칼리 물에서 다시 가스로 나오기 쉬워요 — 산성 물에서 잘 잡혀요(NH3 + H⁺ → NH4⁺).' } : { d: -1, why: '산성 물에서 NH4⁺ 로 바뀌어 잘 잡혀요.' } });
  else if (gas === 'Cl2') out.push({ k: `pH ${ph}`, e: ph > 7 ? { d: -1, why: '알칼리에서 반응해 잡혀요(Cl2 + 2 NaOH → NaCl + NaOCl + H2O).' } : { d: 1, why: '물만으로는 조금만 녹아요 — 알칼리가 있어야 반응으로 잡혀요.' } });
  else out.push({ k: `pH ${ph}`, e: ph < 4 ? { d: 1, why: `pH 가 너무 낮으면 ${gas === 'HF' ? 'HF 가 분자(HF)로 많이 남아(pKa 3.17)' : '산이 쌓여'} 다시 빠져나가기 쉬워요 — 알칼리 물에서 중화로 잘 잡혀요.` } : { d: -1, why: '알칼리 쪽 물에서 중화(반응 흡수)로 잘 잡혀요.' } });
  out.push({ k: `세정수 ${temp} °C`, e: temp > 35 ? { d: 1, why: '물이 따뜻하면 덜 녹고 되돌아가는 압력이 커요(퀜치·냉각 상태 확인).' } : { d: 0, why: '평소 온도로 봤어요.' } });
  if (clog) out.push({ k: '충전물 막힘·편류', e: { d: 1, why: '물과 가스가 덜 만나요 — 타워 차압과 함께 봐요(SE10).' } });
  return out;
}

export function TabAbsorb() {
  const [gas, setGas] = useState<AGas>('HF');
  const [lgPct, setLg] = useState(100);
  const [ph, setPh] = useState(8);
  const [temp, setTemp] = useState(30);
  const [clog, setClog] = useState(false);
  const eff = absorbEffects(gas, lgPct, ph, temp, clog);
  const up = eff.filter((x) => x.e.d > 0).length, down = eff.filter((x) => x.e.d < 0).length;
  const o = useDraft({ liq: 40, gas: 1000, t: 40, design: 40, rem: 99, htu: 0.3 });
  const r = lg(o.n.liq, o.n.gas, o.n.t, o.n.design);
  const h = towerHeight(o.n.rem, o.n.htu);
  return (
    <>
      <Sec id="sl-ab" title="흡수탑 경향 — 조건을 바꾸면 출구는 어느 쪽으로">
        <p className="small muted">정성 판정이에요 — 오르나·내리나만 보여 줘요. 얼마나 바뀌는지는 충전물·설계값(HTU)과 실측이 정해요(SE12).</p>
        <Seg label="가스" value={gas} options={AGASES} onChange={setGas} cols={5} />
        <Slider id="sl-ab-lg" label="순환수 L/G — 설계 대비" unit="%" min={40} max={140} step={10} value={lgPct} onChange={setLg} />
        <Slider id="sl-ab-ph" label="세정수 pH" unit="" min={2} max={12} step={1} value={ph} onChange={setPh} />
        <Slider id="sl-ab-t" label="세정수 온도" unit="°C" min={15} max={60} step={5} value={temp} onChange={setTemp} />
        <label className="sl-check"><input type="checkbox" checked={clog} onChange={(e) => setClog(e.target.checked)} /> 충전물 막힘·편류(타워 차압 ↑)</label>
        <div className={`sl-card${up ? ' sl-warnbox' : ''}`} aria-live="polite" data-testid="sl-ab-verdict">
          <b>{gas === 'CF4' ? '물로는 거의 안 잡혀요' : up ? `출구 ${gas} ↑ 쪽 요인 ${up}개` : down ? `출구 ${gas} ↓ 쪽(잘 잡히는 조건)` : '설계 조건'}</b>
          <ul className="small">{eff.map((x) => <li key={x.k}><b>{x.e.d > 0 ? '↑ 나빠짐' : x.e.d < 0 ? '↓ 좋아짐' : '— 그대로'}</b> {x.k}: {autoChem(x.e.why)}</li>)}</ul>
        </div>
        <p className="muted small">용해도: HF·HCl·NH3 ≫ Cl2 ≫ CF4. 출구 HF ↑ + pH 정상 → 순환 유량·노즐·가스 증가·편류를 먼저 봐요. 점검은 HF 보호구·사이트 절차로(SE11·SE12).</p>
      </Sec>
      <Sec id="sl-lg" title="L/G — 실제 가스 부피로">
        <Presets items={[{ label: '1,000 SLM · 40 °C · 순환 40 L/min', sub: 'SE12 풀이 ① → 34.9 L/m³ (설계 40 → 45.9 L/min)', on: () => o.load({ liq: 40, gas: 1000, t: 40, design: 40 }) }]} />
        <div className="sl-row3">
          <NumField id="sl-lg-l" label="순환수" unit="L/min" value={o.d.liq} onChange={o.set('liq')} />
          <NumField id="sl-lg-g" label="가스(0 °C 기준)" unit="SLM" value={o.d.gas} onChange={o.set('gas')} />
          <NumField id="sl-lg-t" label="탑 안 온도" unit="°C" value={o.d.t} onChange={o.set('t')} />
          <NumField id="sl-lg-d" label="설계 L/G" unit="L/m³" value={o.d.design} onChange={o.set('design')} />
        </div>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="L/G" value={g(r.ratio, 3)} unit="L/m³" testId="sl-lg" sub={`설계를 맞추려면 순환수 ${g(r.need, 3)} L/min — 지금은 ${f(r.frac * 100, 0)} %`} tone={r.frac < 1 ? 'bad' : 'ok'} />
            <Steps steps={r.steps} formula="L/G = 순환수(L/min) ÷ 실제 가스(m³/min)" />
          </>
        )}
        <h3 className="sl-h3">탑 높이 어림 — Z = HTU × NTU</h3>
        <div className="sl-row3">
          <NumField id="sl-h-r" label="잡을 몫(제거율)" unit="%" value={o.d.rem} onChange={o.set('rem')} />
          <NumField id="sl-h-u" label="HTU" unit="m" value={o.d.htu} onChange={o.set('htu')} />
        </div>
        {!h.ok ? <Errors errors={h.errors} /> : <Out items={[{ k: 'NTU ≈ ln(입구/출구)', v: g(h.ntu, 3) }, { k: '높이 Z', v: g(h.z, 3), u: 'm', id: 'sl-h-z' }]} />}
        <p className="muted small">묽고 물 쪽에서 곧바로 중화되는 가스(HF 등)의 어림이에요. «9» 하나를 더할 때마다 NTU 가 ln 10 ≈ 2.30 씩 늘어요. HTU 는 충전물 제조사 자료와 실측으로(SE12).</p>
      </Sec>
    </>
  );
}

// ── 적정 곡선 ───────────────────────────────────────────────────────
function TitrFig({ C0, kind, target }: { C0: number; kind: AcidKind; target: number }) {
  const fr: Frame = { W: 340, H: 230, ML: 34, MR: 10, MT: 26, MB: 30, x0: 0, x1: 200, y0: 0, y1: 14 };
  const { sx, sy, path } = scales(fr);
  const curve = (k: AcidKind) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 400; i++) { const x = i * 0.5; pts.push([x, titrPh(k, C0, x / 100)]); }
    for (let i = -20; i <= 20; i++) { const x = 100 + i * 0.01; pts.push([x, titrPh(k, C0, x / 100)]); }
    return pts.sort((a, b) => a[0] - b[0]);
  };
  const other: AcidKind = kind === 'HCl' ? 'HF' : 'HCl';
  const tx = fracForPh(kind, C0, target) * 100;
  return (
    <figure className="sl-fig">
      <svg viewBox={`0 0 ${fr.W} ${fr.H}`} role="img" aria-label={`${kind} ${g(C0, 3)} mol/L 적정 곡선 — 당량점 근처에서 pH 가 절벽처럼 뛴다`}>
        <Axes fr={fr} xLabel="중화 정도 (NaOH mol ÷ 산 mol, %)" yLabel="pH" yt={[0, 2, 4, 6, 7, 8, 10, 12, 14]} xt={[0, 50, 100, 150, 200]}>
          <path d={path(curve(other))} fill="none" stroke={C.grey} strokeWidth="1.5" strokeDasharray="4 3" />
          <path d={path(curve(kind))} fill="none" stroke={kind === 'HCl' ? C.blue : C.orange} strokeWidth="2.5" />
          {Number.isFinite(tx) && tx >= 0 && tx <= 200 && <circle cx={sx(tx)} cy={sy(target)} r="4.5" fill={C.green} />}
        </Axes>
        <Legend x={fr.W - 110} y={fr.MT + 120} items={[{ label: `${kind} (지금)`, color: kind === 'HCl' ? C.blue : C.orange }, { label: `${other} (비교)`, color: C.grey, dash: '4 3' }, { label: `목표 pH ${target}`, color: C.green, dot: true }]} />
      </svg>
      <figcaption>평평 → 당량점 근처 절벽 → 평평. 중성 근처에선 한 방울에 pH 가 뛰어요 — 그래서 목표는 한 점이 아니라 범위로(값은 사이트 기준).</figcaption>
    </figure>
  );
}

export function TabTitr() {
  const [kind, setKind] = useState<AcidKind>('HCl');
  const o = useDraft({ c: 0.01, v: 1000, a: 2, b: 3, target: 7 });
  const okIn = o.n.c > 0 && o.n.v > 0;
  const d = okIn ? doseBetween(kind, o.n.c, o.n.v, o.n.a, o.n.b) : { mol: NaN, g: NaN };
  const rows = [0, 50, 90, 99, 99.9, 100, 100.1, 101];
  return (
    <>
      <Sec id="sl-ti" title="적정 곡선 — 산 종류·농도 → pH 곡선과 필요 NaOH">
        <Seg label="산" value={kind} options={[{ v: 'HCl', label: 'HCl (강산)' }, { v: 'HF', label: 'HF (약산 pKa 3.17)' }]} onChange={setKind} />
        <Presets items={[
          { label: 'HCl 0.01 mol/L · 1,000 L', sub: 'SE13 → pH 2→3 에 360 g', on: () => { setKind('HCl'); o.load({ c: 0.01, v: 1000, a: 2, b: 3 }); } },
          { label: '같은 물, pH 5 → 9', sub: 'SE13 → 겨우 0.80 g', on: () => { setKind('HCl'); o.load({ c: 0.01, v: 1000, a: 5, b: 9 }); } },
          { label: 'HF 0.01 mol/L', sub: 'SE13 → 시작 2.64 · 당량점 약 7.6', on: () => { setKind('HF'); o.load({ c: 0.01, v: 1000, a: 3.17, b: 7 }); } },
        ]} />
        <div className="sl-row3">
          <NumField id="sl-ti-c" label="산 농도" unit="mol/L" value={o.d.c} onChange={o.set('c')} />
          <NumField id="sl-ti-v" label="물 부피" unit="L" value={o.d.v} onChange={o.set('v')} />
          <NumField id="sl-ti-t" label="목표 pH(점)" unit="" value={o.d.target} onChange={o.set('target')} />
        </div>
        {!okIn ? <Errors errors={['농도·부피는 0 보다 커야 해요.']} /> : (
          <>
            <TitrFig C0={o.n.c} kind={kind} target={o.n.target} />
            <table className="sl-table" data-testid="sl-ti-table">
              <caption className="muted">{kind} {g(o.n.c, 3)} mol/L — 정확해(전하 수지){kind === 'HF' ? ' · 레슨 어림(헨더슨)' : ''}</caption>
              <thead><tr><th scope="col">중화</th><th scope="col">pH</th>{kind === 'HF' && <th scope="col">pKa + log(중화/남음)</th>}</tr></thead>
              <tbody>{rows.map((x) => (
                <tr key={x}><td>{x} %</td><td>{f(titrPh(kind, o.n.c, x / 100), 2)}</td>{kind === 'HF' && <td>{x > 0 && x < 100 ? f(henderson(x), 2) : '—'}</td>}</tr>
              ))}</tbody>
            </table>
            <h3 className="sl-h3">pH a → b 에 드는 NaOH</h3>
            <div className="sl-row3">
              <NumField id="sl-ti-a" label="지금 pH" unit="" value={o.d.a} onChange={o.set('a')} />
              <NumField id="sl-ti-b" label="목표 pH" unit="" value={o.d.b} onChange={o.set('b')} />
            </div>
            <Out items={[{ k: 'NaOH', v: g(d.mol, 4), u: 'mol' }, { k: 'NaOH(100 %)', v: g(d.g, 4), u: 'g', id: 'sl-ti-dose' }]} />
            <Steps steps={[
              `전하 수지: [H⁺] + [Na⁺] = [${kind === 'HF' ? 'F⁻' : 'Cl⁻'}] + [OH⁻] → [Na⁺] = [${kind === 'HF' ? 'F⁻' : 'Cl⁻'}] + Kw/[H⁺] − [H⁺]`,
              kind === 'HF' ? `[F⁻] = C × Ka ÷ (Ka + [H⁺]), Ka = 10^−3.17` : `[Cl⁻] = C (강산은 다 떨어져 있어요)`,
              `pH ${g(o.n.a)} 의 Na⁺ = ${g(fracForPh(kind, o.n.c, o.n.a) * o.n.c, 4)} mol/L · pH ${g(o.n.b)} 의 Na⁺ = ${g(fracForPh(kind, o.n.c, o.n.b) * o.n.c, 4)} mol/L`,
              `차이 × ${g(o.n.v)} L = ${g(d.mol, 4)} mol × ${M.NaOH.toFixed(3)} g/mol = ${g(d.g, 4)} g`,
            ]} />
          </>
        )}
        <p className="muted small">NaOH 는 강한 알칼리 — 약품 보충·펌프 분해는 SDS 와 사이트 절차가 우선이고 보안면·장갑을 갖춰요. 하루 부하(kg) → 약액 kg·L/h 는 <a href="#/tool/dilution">희석·혼합 계산기</a>의 중화 칸에서(SE13).</p>
      </Sec>
    </>
  );
}

// ── CaF2 ────────────────────────────────────────────────────────────
export function TabCaf2() {
  const o = useDraft({ m3: 10, f: 500, ca: 0.001, ph: 5, mkCa: 20, mkL: 125 });
  const r = caf2Daily(o.n.m3, o.n.f);
  const pure = caf2Pure();
  const withCa = o.n.ca > 0 ? caf2WithCa(o.n.ca) : null;
  const ms = makeupScale(o.n.mkCa, o.n.mkL);
  return (
    <>
      <Sec id="sl-ca" title="CaF2 침전 — 불소 폐수 하루치 → 칼슘·CaF2">
        <Presets items={[{ label: '10 m³/일 · F 500 mg/L', sub: 'SE14 풀이 ② → CaF2 10.27 kg', on: () => o.load({ m3: 10, f: 500 }) }]} />
        <div className="sl-row3">
          <NumField id="sl-ca-q" label="폐수" unit="m³/일" value={o.d.m3} onChange={o.set('m3')} />
          <NumField id="sl-ca-f" label="불소(F)" unit="mg/L" value={o.d.f} onChange={o.set('f')} />
        </div>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="CaF2(마른 무게)" value={g(r.CaF2, 4)} unit="kg/일" testId="sl-ca-caf2" sub={`F ${g(r.F, 4)} kg/일`} />
            <Out items={[
              { k: '이론 Ca', v: g(r.Ca, 3), u: 'kg/일' },
              { k: 'Ca(OH)2(소석회)', v: g(r.CaOH2, 3), u: 'kg/일', id: 'sl-ca-lime' },
              { k: 'CaCl2', v: g(r.CaCl2, 3), u: 'kg/일' },
            ]} />
            <Steps steps={r.steps} formula="Ca²⁺ + 2 F⁻ → CaF2↓" />
            <p className="muted small">실제 약품은 과잉 칼슘·중화 몫만큼 더 들어요. 슬러지·케이크 무게는 <a href="#/tool/semilab/sludge">함수율–부피 탭</a>.</p>
          </>
        )}
      </Sec>
      <Sec id="sl-res" title="이론 잔류 불소 — 용해도곱">
        <Out items={[
          { k: 'Ksp(25 °C, CRC)', v: g(KSP_CAF2, 3) },
          { k: '순수 포화 잔류 F', v: g(pure.fMgL, 2), u: 'mg/L', id: 'sl-res-pure' },
        ]} />
        <div className="sl-row3">
          <NumField id="sl-res-ca" label="남겨 둔 Ca²⁺" unit="mol/L" value={o.d.ca} onChange={o.set('ca')} />
          <NumField id="sl-res-ph" label="pH" unit="" value={o.d.ph} onChange={o.set('ph')} />
        </div>
        <Out items={[
          { k: '그때 잔류 F(이론)', v: withCa ? g(withCa.fMgL, 3) : '—', u: `mg/L (Ca ${g(o.n.ca * 40.078 * 1000, 3)} mg/L)`, id: 'sl-res-ca' },
          { k: 'F 중 F⁻ 몫', v: f(fFree(o.n.ph) * 100, 1), u: '% (나머지는 HF 로 숨음)' },
        ]} />
        <Steps steps={[
          `순수 포화: Ksp = s × (2s)² = 4s³ → s = ∛(${g(KSP_CAF2, 3)} ÷ 4) = ${g(pure.s, 3)} mol/L → [F⁻] = 2s = ${g(pure.fMol, 3)} mol/L × 18.998 g/mol = ${g(pure.fMgL, 3)} mg/L`,
          withCa ? `공통 이온: [F⁻] = √(Ksp ÷ [Ca²⁺]) = √(${g(KSP_CAF2, 3)} ÷ ${g(o.n.ca)}) = ${g(withCa.fMol, 3)} mol/L = ${g(withCa.fMgL, 3)} mg/L — 칼슘 10배 → 불소 1/√10` : '남겨 둔 Ca 를 넣으면 공통 이온 효과를 계산해요.',
          `F⁻ 몫 = Ka ÷ (Ka + [H⁺]) = 10^−3.17 ÷ (10^−3.17 + 10^−${g(o.n.ph)}) = ${f(fFree(o.n.ph) * 100, 1)} %`,
        ]} />
        <p className="muted small">활동도·착물(SiF6²⁻·Al)·과포화·떠 있는 미세 입자 때문에 실제 잔류는 이론보다 높은 일이 흔해요 — «바닥의 감»이고 목표는 실측으로. 방류 기준은 그 시설의 허가 조건과 최신 법령으로 확인해요(SE14).</p>
      </Sec>
      <Sec id="sl-mk" title="보충수 칼슘 → CaF2 스케일 (순환수)">
        <div className="sl-row3">
          <NumField id="sl-mk-c" label="보충수 Ca" unit="mg/L" value={o.d.mkCa} onChange={o.set('mkCa')} />
          <NumField id="sl-mk-q" label="보충수" unit="L/h" value={o.d.mkL} onChange={o.set('mkL')} />
        </div>
        <Out items={[{ k: '들어오는 Ca', v: g(ms.caGh, 3), u: 'g/h' }, { k: 'CaF2', v: g(ms.caf2Gh, 3), u: 'g/h' }, { k: '하루', v: g(ms.caf2Gd, 3), u: 'g/일', id: 'sl-mk-day' }]} />
        <p className="muted small">불소가 많은 순환수(F 1.0 g/L 면 녹을 수 있는 Ca 는 사실상 0)에서는 보충수의 칼슘이 거의 다 CaF2 로 나와요 — 그래서 연수·순수 보충을 쓰는 곳이 많아요(SE16). 보충·블로우다운 물수지는 <a href="#/tool/dilution">희석·혼합 계산기</a>의 농축 배수 칸에서.</p>
      </Sec>
    </>
  );
}

// ── 슬러지 ──────────────────────────────────────────────────────────
export function TabSludge() {
  const o = useDraft({ v1: 10, w1: 98, w2: 80, dry: 10.27, ws: 98, wc: 60, days: 30, q: 120, a: 10, vs: 0.2 });
  const r = sludgeVol(o.n.v1, o.n.w1, o.n.w2);
  const sl = surfaceLoad(o.n.q, o.n.a, o.n.vs);
  return (
    <>
      <Sec id="sl-sd" title="함수율–부피 — 물만 빠져도 부피가 확 준다">
        <Presets items={[
          { label: '10 m³ · 98 % → 80 %', sub: 'SE15 → 1.0 m³ (1/10)', on: () => o.load({ v1: 10, w1: 98, w2: 80 }) },
          { label: '10 m³ · 98 % → 60 %', sub: 'SE15 → 0.5 m³ (1/20)', on: () => o.load({ v1: 10, w1: 98, w2: 60 }) },
        ]} />
        <div className="sl-row3">
          <NumField id="sl-sd-v" label="탈수 전 부피" unit="m³" value={o.d.v1} onChange={o.set('v1')} />
          <NumField id="sl-sd-w1" label="탈수 전 함수율" unit="%" value={o.d.w1} onChange={o.set('w1')} />
          <NumField id="sl-sd-w2" label="탈수 뒤 함수율" unit="%" value={o.d.w2} onChange={o.set('w2')} />
        </div>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="탈수 뒤 부피" value={g(r.v2, 4)} unit="m³" testId="sl-sd-v2" sub={`빠진 물 ${g(r.removed, 4)} m³`} />
            <div className="sl-bars" aria-hidden="true">
              <span style={{ width: '100%' }}>전 {g(o.n.v1, 3)} m³</span>
              <span style={{ width: `${Math.max(4, Math.min(100, r.ratio * 100))}%` }}>뒤</span>
            </div>
            <Steps steps={r.steps} formula="V₂ ÷ V₁ = (100 − w₁) ÷ (100 − w₂)" />
          </>
        )}
        <p className="muted small">밀도 ≈ 물 가정 — 무거운 고체가 많은 케이크는 공식보다 부피가 작아요(SE15).</p>
      </Sec>
      <Sec id="sl-ck" title="마른 고체 → 슬러지 · 케이크 무게">
        <Presets items={[{ label: 'CaF2 10.27 kg/일 · 98 % → 60 %', sub: 'SE15 풀이 ② → 513.5 → 25.7 kg/일', on: () => o.load({ dry: 10.27, ws: 98, wc: 60, days: 30 }) }]} />
        <div className="sl-row3">
          <NumField id="sl-ck-d" label="마른 고체" unit="kg/일" value={o.d.dry} onChange={o.set('dry')} />
          <NumField id="sl-ck-s" label="침전 슬러지 함수율" unit="%" value={o.d.ws} onChange={o.set('ws')} />
          <NumField id="sl-ck-c" label="케이크 함수율" unit="%" value={o.d.wc} onChange={o.set('wc')} />
          <NumField id="sl-ck-n" label="기간" unit="일" value={o.d.days} onChange={o.set('days')} />
        </div>
        <Out items={[
          { k: '슬러지', v: g(wetMass(o.n.dry, o.n.ws), 4), u: 'kg/일' },
          { k: '케이크', v: g(wetMass(o.n.dry, o.n.wc), 4), u: 'kg/일', id: 'sl-ck-cake' },
          { k: `${g(o.n.days)}일 케이크`, v: g(wetMass(o.n.dry, o.n.wc) * o.n.days, 4), u: 'kg' },
        ]} />
        <p className="muted small">젖은 무게 = 고체 ÷ 고체 몫(1 − 함수율). 실제는 과잉 칼슘·응집제·SiO2 고체가 더해져 더 많아요. 처분은 성분 분석·폐기물 법령·사이트 절차로.</p>
      </Sec>
      <Sec id="sl-sf" title="침전조 표면 부하율 — 잡히나, 넘치나">
        <div className="sl-row3">
          <NumField id="sl-sf-q" label="유량" unit="m³/일" value={o.d.q} onChange={o.set('q')} />
          <NumField id="sl-sf-a" label="수면 넓이" unit="m²" value={o.d.a} onChange={o.set('a')} />
          <NumField id="sl-sf-v" label="플록 침강 속도" unit="m/h" value={o.d.vs} onChange={o.set('vs')} />
        </div>
        <Out items={[
          { k: '표면 부하율', v: `${g(sl.q, 3)} m/일 = ${g(sl.qh, 3)}`, u: 'm/h' },
          { k: '잡히는 몫(이상적)', v: f(sl.capture * 100, 0), u: '%', id: 'sl-sf-cap' },
        ]} />
        <p className="muted small">침강 속도가 표면 부하율 이상이면 잡혀요. 응집으로 플록을 키우면 같은 조로 더 많은 물을 처리해요(SE15). 탱크 청소는 밀폐 공간·LOTO·HF 보호구 — 사이트 절차 우선.</p>
      </Sec>
      <SeeAlso items={[{ href: '#/tool/semilab/caf2', label: 'CaF2 침전', sub: '하루 CaF2 마른 무게(SE14)' }]} />
    </>
  );
}
