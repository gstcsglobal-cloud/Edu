// 탭 — 물성(FL01): 온도 슬라이더 → 물·공기의 밀도·점성·동점성, 그리고 «액체는 묽어지고 기체는 끈적해진다» 그림.
import { useState } from 'react';
import { airMu, fx, fluidProps, g, waterMu } from './fluid';
import { Errors, NumField, Presets, Sec, Steps, useDraft } from './ui';

export default function TabProps() {
  const [t, setT] = useState(20);
  const p = useDraft({ p: 101.325 });
  const r = fluidProps(t, p.n.p);
  return (
    <Sec id="fl-pr-h" title="물·공기 물성 — 온도를 바꿔 보세요">
      <Presets items={[
        { label: '0 °C', sub: 'FL01 물 μ 1.79 mPa·s', on: () => setT(0) },
        { label: '20 °C', sub: 'FL01 998 kg/m³ · 1.20 kg/m³', on: () => setT(20) },
        { label: '60 °C', sub: 'FL01 물 μ 0.47 mPa·s', on: () => setT(60) },
        { label: '100 °C', sub: 'FL01 공기 μ 2.17×10⁻⁵', on: () => setT(100) },
      ]} />
      <fieldset className="conv-box">
        <legend>조건</legend>
        <label className="sim-slider" htmlFor="fl-pr-t">
          <span>온도 <b className="num">{fx(t, 0)}</b> °C</span>
          <input id="fl-pr-t" type="range" min={0} max={100} step={1} value={t} onChange={(e) => setT(Number(e.target.value))} />
        </label>
        <NumField id="fl-pr-p" label="공기 압력(절대) — 물은 1기압" unit="kPa" value={p.d.p} onChange={p.set('p')} />
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <table className="fl-table">
            <caption className="muted small">{fx(t, 0)} °C 의 값</caption>
            <thead><tr><th scope="col">물성</th><th scope="col">물</th><th scope="col">공기</th></tr></thead>
            <tbody>
              <tr><th scope="row">밀도 ρ</th><td data-testid="fl-pr-rw">{fx(r.water.rho, 1)} kg/m³</td><td data-testid="fl-pr-ra">{fx(r.air.rho, 3)} kg/m³</td></tr>
              <tr><th scope="row">점성 μ</th><td data-testid="fl-pr-mw">{fx(r.water.mu * 1000, 3)} mPa·s</td><td>{g(r.air.mu, 3)} Pa·s</td></tr>
              <tr><th scope="row">동점성 ν</th><td>{g(r.water.nu, 3)} m²/s</td><td>{g(r.air.nu, 3)} m²/s</td></tr>
              <tr><th scope="row">cSt</th><td>{fx(r.water.nu * 1e6, 3)}</td><td>{fx(r.air.nu * 1e6, 2)}</td></tr>
            </tbody>
          </table>
          <p className="muted small conv-hint">물은 공기보다 약 {fx(r.ratioRho, 0)}배 무겁고 μ 는 약 {fx(r.ratioMu, 0)}배 크지만, ν(= μ/ρ)는 공기가 약 {fx(r.ratioNu, 0)}배 커요 — 흐름이 «얼마나 쉽게 소용돌이치나»(Re, FL07)는 ν 로 봐요.</p>
          <MuChart t={t} />
          <Steps closed steps={r.steps} formula="ρ_공기 = PM ÷ (RT) · ν = μ ÷ ρ · 1 mPa·s = 1 cP · 1 cSt = 10⁻⁶ m²/s" />
        </>
      )}
    </Sec>
  );
}

/** 20 °C 를 1 로 둔 점성 변화 — 물은 내려가고 공기는 올라간다 */
function MuChart({ t }: { t: number }) {
  const W = 340, H = 170, L = 34, R = 10, T = 12, B = 28;
  const x = (c: number) => L + (c / 100) * (W - L - R);
  const y = (v: number) => T + (1 - v / 2) * (H - T - B);
  const w20 = waterMu(20), a20 = airMu(20);
  const pts = (fn: (c: number) => number) => Array.from({ length: 51 }, (_, i) => i * 2).map((c) => `${x(c).toFixed(1)},${y(fn(c)).toFixed(1)}`).join(' ');
  const wv = waterMu(t) / w20, av = airMu(t) / a20;
  return (
    <figure className="fl-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`20 °C 를 1 로 둔 점성: ${fx(t, 0)} °C 에서 물 ${fx(wv, 2)}배, 공기 ${fx(av, 2)}배`}>
        {[0, 0.5, 1, 1.5, 2].map((v) => (
          <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e3e7ec" /><text x={L - 4} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#5b6472">{v}</text></g>
        ))}
        {[0, 20, 40, 60, 80, 100].map((c) => <text key={c} x={x(c)} y={H - 12} textAnchor="middle" fontSize="10" fill="#5b6472">{c}</text>)}
        <text x={W - R} y={H - 1} textAnchor="end" fontSize="10" fill="#5b6472">온도 °C</text>
        <polyline points={pts((c) => waterMu(c) / w20)} fill="none" stroke="#2563eb" strokeWidth="2.5" />
        <polyline points={pts((c) => airMu(c) / a20)} fill="none" stroke="#c2410c" strokeWidth="2.5" strokeDasharray="6 4" />
        <line x1={x(t)} x2={x(t)} y1={T} y2={H - B} stroke="#1f2937" strokeDasharray="2 3" />
        <circle cx={x(t)} cy={y(wv)} r="4.5" fill="#2563eb" /><circle cx={x(t)} cy={y(av)} r="4.5" fill="#c2410c" />
        <text x={x(8)} y={y(1.75)} fontSize="11" fill="#2563eb" fontWeight="700">물 (실선) ↓</text>
        <text x={x(62)} y={y(1.45)} fontSize="11" fill="#c2410c" fontWeight="700">공기 (점선) ↑</text>
      </svg>
      <figcaption className="muted small">점성 μ 를 20 °C 값으로 나눈 배수 — 지금 물 {fx(wv, 2)}배 · 공기 {fx(av, 2)}배</figcaption>
    </figure>
  );
}
