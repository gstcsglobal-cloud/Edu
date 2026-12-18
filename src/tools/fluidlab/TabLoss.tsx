// 탭 — 관 마찰 손실(FL08): 유량·지름·길이·조도 → Re·fx(층류 64/Re · 난류 콜브룩, 스와미–제인 비교) → h_f·ΔP, 무디 선도 한 줄.
import { useState } from 'react';
import { colebrook, fx, FLOW_UNITS, g, pipeLoss, REGIME_LABEL, ROUGHNESS, waterMu, waterRho, type FlowUnit } from './fluid';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Select, Steps, useDraft } from './ui';

type Fl = 'water' | 'custom';
type Mat = string;

export default function TabLoss() {
  const [qu, setQu] = useState<FlowUnit>('Ls');
  const [fl, setFl] = useState<Fl>('water');
  const [mat, setMat] = useState<Mat>('steel');
  const [fm, setFm] = useState<'auto' | 'given'>('auto');
  const s = useDraft({ q: 20, d: 100, L: 200, eps: 0.045, t: 20, rho: 900, nu: 100, f: 0.02 });
  const qM3s = s.n.q * FLOW_UNITS.find((u) => u.id === qu)!.toM3s;
  const tOk = Number.isFinite(s.n.t) && s.n.t >= 0 && s.n.t <= 100;
  const rho = fl === 'water' ? waterRho(s.n.t) : s.n.rho;
  const nu = fl === 'water' ? waterMu(s.n.t) / waterRho(s.n.t) : s.n.nu * 1e-6;
  const eps = mat === 'custom' ? s.n.eps : ROUGHNESS.find((m) => m.id === mat)!.mm;
  const r = fl === 'water' && !tOk
    ? { ok: false as const, errors: ['물 온도는 0~100 °C 로 넣어 주세요.'] }
    : pipeLoss({ qM3s, dMm: s.n.d, L: s.n.L, epsMm: eps, rho, nu, fGiven: fm === 'given' ? s.n.f : undefined });

  const preset = (o: { qu: FlowUnit; fl: Fl; mat: Mat; fm: 'auto' | 'given'; vals: Partial<Record<'q' | 'd' | 'L' | 'eps' | 't' | 'rho' | 'nu' | 'f', number>> }) => {
    setQu(o.qu); setFl(o.fl); setMat(o.mat); setFm(o.fm); s.load(o.vals);
  };
  // 레슨 예제는 ν 를 1.0×10⁻⁶ 로 어림 → «직접» 으로 그 값을 넣는다
  return (
    <Sec id="fl-ls-h" title="관 마찰 손실 — 다르시–바이스바흐">
      <Presets items={[
        { label: '100 mm·200 m·f 0.02', sub: 'FL08 풀이 ① → 13.22 m', on: () => preset({ qu: 'Ls', fl: 'custom', mat: 'steel', fm: 'given', vals: { q: 20, d: 100, L: 200, rho: 1000, nu: 1, f: 0.02 } }) },
        { label: '같은 관, 콜브룩', sub: 'FL08 → f 0.0182, 12.0 m', on: () => preset({ qu: 'Ls', fl: 'custom', mat: 'steel', fm: 'auto', vals: { q: 20, d: 100, L: 200, rho: 1000, nu: 1 } }) },
        { label: '기름 50 mm·1 m/s', sub: 'FL08 풀이 ② → 층류 11,520 Pa', on: () => preset({ qu: 'Ls', fl: 'custom', mat: 'steel', fm: 'auto', vals: { q: 1.9635, d: 50, L: 10, rho: 900, nu: 100 } }) },
        { label: '3 L/s·50 mm·30 m', sub: 'FL08 q6 → 약 1.78 m', on: () => preset({ qu: 'Ls', fl: 'custom', mat: 'steel', fm: 'given', vals: { q: 3, d: 50, L: 30, rho: 1000, nu: 1, f: 0.025 } }) },
      ]} />
      <fieldset className="conv-box">
        <legend>관과 유량</legend>
        <div className="conv-row2">
          <NumField id="fl-ls-q" label="유량" unit="" value={s.d.q} onChange={s.set('q')} />
          <Select id="fl-ls-qu" label="단위" value={qu} onChange={setQu} options={FLOW_UNITS.filter((u) => !u.std).map((u) => ({ v: u.id, label: u.label }))} />
        </div>
        <div className="conv-row2">
          <NumField id="fl-ls-d" label="안지름" unit="mm" value={s.d.d} onChange={s.set('d')} />
          <NumField id="fl-ls-l" label="길이" unit="m" value={s.d.L} onChange={s.set('L')} />
        </div>
        <Select id="fl-ls-mat" label="관 재질(조도 ε)" value={mat} onChange={setMat}
          options={[...ROUGHNESS.map((m) => ({ v: m.id, label: `${m.label} ${m.mm} mm` })), { v: 'custom', label: '직접 넣기' }]} />
        {mat === 'custom' && <NumField id="fl-ls-eps" label="조도 ε" unit="mm" value={s.d.eps} onChange={s.set('eps')} />}
      </fieldset>
      <fieldset className="conv-box">
        <legend>유체와 f</legend>
        <Seg label="유체" value={fl} onChange={setFl} options={[{ v: 'water', label: '물 (온도로)' }, { v: 'custom', label: 'ρ·ν 직접' }]} />
        {fl === 'water'
          ? <NumField id="fl-ls-t" label="물 온도" unit="°C" value={s.d.t} onChange={s.set('t')} />
          : (
            <div className="conv-row2">
              <NumField id="fl-ls-rho" label="밀도 ρ" unit="kg/m³" value={s.d.rho} onChange={s.set('rho')} />
              <NumField id="fl-ls-nu" label="동점성 ν" unit="cSt" value={s.d.nu} onChange={s.set('nu')} />
            </div>
          )}
        <Seg label="마찰 계수 f" value={fm} onChange={setFm} options={[{ v: 'auto', label: 'f 계산 (64/Re · 콜브룩)' }, { v: 'given', label: 'f 직접 (시험 문제)' }]} />
        {fm === 'given' && <NumField id="fl-ls-f" label="마찰 계수 f (다르시)" unit="" value={s.d.f} onChange={s.set('f')} />}
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="압력 강하 ΔP" value={fx(r.dP / 1000, 2)} unit="kPa" testId="fl-ls-dp" sub={`손실 수두 h_f ${fx(r.hf, 3)} m · ${fx(r.dP, 0)} Pa`} />
          <Out items={[
            { k: '유속 v', v: fx(r.v, 3), u: 'm/s' },
            { k: `Re (${REGIME_LABEL[r.regime]})`, v: g(r.Re, 3), id: 'fl-ls-re' },
            { k: '마찰 계수 f', v: fx(r.f, 4), id: 'fl-ls-f' },
            { k: '상대 조도 ε/D', v: g(r.eD, 3) },
          ]} />
          {r.regime === 'transition' && <p className="warn small" role="status">Re 가 천이 영역(2,300~4,000)이에요 — 흐름이 층류와 난류를 오가서 f 를 믿기 어려워요. 콜브룩 값은 안전 쪽(큰 쪽) 어림으로만 써요.</p>}
          {r.how === 'given' && r.fCB !== undefined && <p className="muted small conv-hint">참고: 이 조도·Re 에서 콜브룩 f = {fx(r.fCB, 4)} — 주어진 f {fx(r.f, 4)} 와 {fx(Math.abs(r.f / r.fCB - 1) * 100, 0)} % 차이.</p>}
          <Moody eD={r.eD} Re={r.Re} f={r.f} />
          <Steps steps={r.steps} formula="h_f = f (L/D) v²/2g · 층류 f = 64/Re · 1/√f = −2 log₁₀(ε/3.7D + 2.51/(Re√f))" />
          <p className="muted small conv-hint">같은 유량에서 지름이 절반이면 손실은 약 32배(난류, ∝ 1/D⁵) — 스케일이 안지름을 조금만 줄여도 노즐 압력이 떨어져요(FL08).</p>
        </>
      )}
    </Sec>
  );
}

/** 무디 선도 한 줄: 지금 ε/D 의 f–Re 곡선(층류 64/Re + 콜브룩)과 지금 점 */
function Moody({ eD, Re, f: fNow }: { eD: number; Re: number; f: number }) {
  const W = 340, H = 180, L = 40, R = 8, T = 10, B = 26;
  const lx0 = 2.5, lx1 = 8, ly0 = Math.log10(0.008), ly1 = Math.log10(0.2);
  const x = (re: number) => L + ((Math.log10(re) - lx0) / (lx1 - lx0)) * (W - L - R);
  const y = (ff: number) => T + (1 - (Math.log10(Math.min(0.2, Math.max(0.008, ff))) - ly0) / (ly1 - ly0)) * (H - T - B);
  const lam = [320, 1000, 2300].map((re) => `${x(re).toFixed(1)},${y(64 / re).toFixed(1)}`).join(' ');
  const tur = Array.from({ length: 41 }, (_, i) => 10 ** (Math.log10(4000) + (i / 40) * (8 - Math.log10(4000))))
    .map((re) => `${x(re).toFixed(1)},${y(colebrook(eD, re)).toFixed(1)}`).join(' ');
  const inView = Re >= 10 ** lx0 && Re <= 1e8;
  return (
    <figure className="fl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`무디 선도: ε/D ${g(eD, 2)} 곡선 위의 지금 점 Re ${g(Re, 3)}, f ${fx(fNow, 4)}`}>
        {[0.01, 0.02, 0.04, 0.08, 0.16].map((v) => (
          <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e3e7ec" /><text x={L - 4} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#5b6472">{v}</text></g>
        ))}
        {[3, 4, 5, 6, 7, 8].map((e) => (
          <g key={e}><line x1={x(10 ** e)} x2={x(10 ** e)} y1={T} y2={H - B} stroke="#e3e7ec" /><text x={x(10 ** e)} y={H - 12} textAnchor="middle" fontSize="10" fill="#5b6472">10{'³⁴⁵⁶⁷⁸'[e - 3]}</text></g>
        ))}
        <rect x={x(2300)} y={T} width={x(4000) - x(2300)} height={H - T - B} fill="#fef3c7" opacity="0.7" />
        <polyline points={lam} fill="none" stroke="#2563eb" strokeWidth="2.5" />
        <polyline points={tur} fill="none" stroke="#c2410c" strokeWidth="2.5" />
        {inView && <circle cx={x(Re)} cy={y(fNow)} r="5.5" fill="#1f2937" stroke="#fff" strokeWidth="2" />}
        <text x={L + 4} y={T + 12} fontSize="10.5" fill="#2563eb">층류 64/Re</text>
        <text x={W - R - 2} y={T + 12} textAnchor="end" fontSize="10.5" fill="#c2410c">콜브룩 ε/D = {g(eD, 2)}</text>
        <text x={W - R} y={H - 1} textAnchor="end" fontSize="10" fill="#5b6472">Re (로그)</text>
        <text x="2" y={T + 4} fontSize="10" fill="#5b6472">f</text>
      </svg>
      <figcaption className="muted small">검은 점이 지금 관이에요{inView ? '' : ' (그림 범위 밖)'}. 오른쪽으로 갈수록 곡선이 눕는 곳이 완전 난류 — f 가 ε/D 만으로 정해져요.</figcaption>
    </figure>
  );
}
