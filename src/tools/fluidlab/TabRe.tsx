// 탭 — 레이놀즈 수(FL07): 유체·지름·유속(또는 유량) → Re 와 층류/천이/난류, 로그 눈금 위의 자리.
import { useState } from 'react';
import { airMu, airRho, fx, FLOW_UNITS, g, REGIME_LABEL, reynolds, waterMu, waterRho, type FlowUnit } from './fluid';
import { Errors, Hero, NumField, Presets, Sec, Seg, Select, Steps, useDraft } from './ui';

type Fl = 'water' | 'air' | 'nu';

export default function TabRe() {
  const [fl, setFl] = useState<Fl>('water');
  const [shape, setShape] = useState<'round' | 'rect'>('round');
  const [by, setBy] = useState<'v' | 'q'>('v');
  const [qu, setQu] = useState<FlowUnit>('Lmin');
  const s = useDraft({ t: 20, nu: 1, d: 50, a: 300, b: 200, v: 1.7, q: 200 });
  const nu = fl === 'water' ? waterMu(s.n.t) / waterRho(s.n.t) : fl === 'air' ? airMu(s.n.t) / airRho(s.n.t) : s.n.nu * 1e-6;
  const tOk = Number.isFinite(s.n.t) && s.n.t >= 0 && s.n.t <= 100;
  const qM3s = s.n.q * FLOW_UNITS.find((u) => u.id === qu)!.toM3s;
  const r = fl !== 'nu' && !tOk
    ? { ok: false as const, errors: ['온도는 0~100 °C 로 넣어 주세요.'] }
    : reynolds({ shape, dMm: s.n.d, aMm: s.n.a, bMm: s.n.b, by, v: s.n.v, qM3s, nu });
  const preset = (o: { fl: Fl; shape?: 'round' | 'rect'; by?: 'v' | 'q'; qu?: FlowUnit; vals: Partial<Record<'t' | 'nu' | 'd' | 'a' | 'b' | 'v' | 'q', number>> }) => {
    setFl(o.fl); setShape(o.shape ?? 'round'); setBy(o.by ?? 'v'); if (o.qu) setQu(o.qu); s.load(o.vals);
  };

  return (
    <Sec id="fl-re-h" title="레이놀즈 수 — 층류인가 난류인가">
      <Presets items={[
        { label: '물 50 mm·1.70 m/s', sub: 'FL07 → 85,000 난류', on: () => preset({ fl: 'nu', vals: { nu: 1, d: 50, v: 1.7 } }) },
        { label: '공기 150 mm·10 m/s', sub: 'FL07 → 100,000', on: () => preset({ fl: 'nu', vals: { nu: 15, d: 150, v: 10 } }) },
        { label: '덕트 300 × 200 mm', sub: 'FL07 → D_h 0.24 m', on: () => preset({ fl: 'air', shape: 'rect', vals: { t: 20, a: 300, b: 200, v: 10 } }) },
        { label: '기름 ν 1×10⁻⁴, 100 mm', sub: 'FL07 풀이 ① → 2.3 m/s 에서 2,300', on: () => preset({ fl: 'nu', vals: { nu: 100, d: 100, v: 2.3 } }) },
      ]} />
      <fieldset className="conv-box">
        <legend>유체</legend>
        <Seg label="유체" value={fl} onChange={setFl} options={[{ v: 'water', label: '물' }, { v: 'air', label: '공기' }, { v: 'nu', label: 'ν 직접' }]} />
        {fl === 'nu'
          ? <NumField id="fl-re-nu" label="동점성 계수 ν" unit="cSt (10⁻⁶ m²/s)" value={s.d.nu} onChange={s.set('nu')} />
          : <NumField id="fl-re-t" label="온도" unit="°C" value={s.d.t} onChange={s.set('t')} />}
        <p className="muted small conv-hint">지금 ν = {g(nu, 3)} m²/s{fl === 'air' ? ' (1기압)' : ''} — 물 20 °C 약 1.0×10⁻⁶, 공기 약 1.5×10⁻⁵ (FL01).</p>
      </fieldset>
      <fieldset className="conv-box">
        <legend>관과 흐름</legend>
        <Seg label="단면" value={shape} onChange={setShape} options={[{ v: 'round', label: '원관' }, { v: 'rect', label: '사각 덕트' }]} />
        {shape === 'round'
          ? <NumField id="fl-re-d" label="안지름" unit="mm" value={s.d.d} onChange={s.set('d')} />
          : (
            <div className="conv-row2">
              <NumField id="fl-re-a" label="가로" unit="mm" value={s.d.a} onChange={s.set('a')} />
              <NumField id="fl-re-b" label="세로" unit="mm" value={s.d.b} onChange={s.set('b')} />
            </div>
          )}
        <Seg label="속도를 무엇으로" value={by} onChange={setBy} options={[{ v: 'v', label: '유속' }, { v: 'q', label: '유량(실제)' }]} />
        {by === 'v'
          ? <NumField id="fl-re-v" label="평균 유속" unit="m/s" value={s.d.v} onChange={s.set('v')} />
          : (
            <div className="conv-row2">
              <NumField id="fl-re-q" label="유량" unit="" value={s.d.q} onChange={s.set('q')} />
              <Select id="fl-re-qu" label="단위" value={qu} onChange={setQu} options={FLOW_UNITS.filter((u) => !u.std).map((u) => ({ v: u.id, label: u.label }))} />
            </div>
          )}
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="레이놀즈 수 Re" value={g(r.Re, 3)} unit="" testId="fl-re-re" sub={`${REGIME_LABEL[r.regime]}${shape === 'rect' ? ` · 수력 직경 ${fx(r.Dh, 3)} m` : ''}`} tone={r.regime === 'transition' ? 'bad' : undefined} />
          <ReScale Re={r.Re} />
          <Steps steps={r.steps} formula="Re = v D ÷ ν = ρ v D ÷ μ · D_h = 4A ÷ P" />
        </>
      )}
    </Sec>
  );
}

function ReScale({ Re }: { Re: number }) {
  const W = 340, L = 8, R = 8, lo = 1, hi = 8; // 10¹ ~ 10⁸
  const x = (v: number) => L + ((Math.log10(Math.min(Math.max(v, 10 ** lo), 10 ** hi)) - lo) / (hi - lo)) * (W - L - R);
  return (
    <figure className="fl-fig">
      <svg viewBox={`0 0 ${W} 74`} role="img" aria-label={`Re ${g(Re, 3)} 의 자리: 2,300 아래 층류, 4,000 위 난류`}>
        <rect x={x(10)} y="18" width={x(2300) - x(10)} height="18" fill="#dbeafe" />
        <rect x={x(2300)} y="18" width={x(4000) - x(2300)} height="18" fill="#fef3c7" />
        <rect x={x(4000)} y="18" width={x(1e8) - x(4000)} height="18" fill="#fee2e2" />
        <text x={(x(10) + x(2300)) / 2} y="31" textAnchor="middle" fontSize="11" fill="#1f2937">층류</text>
        <text x={(x(4000) + x(1e8)) / 2} y="31" textAnchor="middle" fontSize="11" fill="#1f2937">난류</text>
        {[1, 2, 3, 4, 5, 6, 7, 8].map((e) => <text key={e} x={x(10 ** e)} y="50" textAnchor="middle" fontSize="9.5" fill="#5b6472">10{['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸'][e]}</text>)}
        <text x={x(3000)} y="12" textAnchor="middle" fontSize="9.5" fill="#92400e">천이 2,300~4,000</text>
        <path d={`M${x(Re)},40 l-6,-14 h12 z`} fill="#1f2937" transform={`translate(0,-22)`} />
        <line x1={x(Re)} x2={x(Re)} y1="18" y2="40" stroke="#1f2937" strokeWidth="2.5" />
        <text x={Math.min(W - 40, Math.max(40, x(Re)))} y="68" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1f2937">지금 {g(Re, 3)}</text>
      </svg>
    </figure>
  );
}
