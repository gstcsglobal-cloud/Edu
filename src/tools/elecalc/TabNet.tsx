// 탭 2 — 직렬·병렬 합성 저항, 분압·분류 (EL03)
import { useState } from 'react';
import { f, g, network, type NetMode, type SourceKind } from './elec';
import { Errors, Hero, NumField, Presets, Seg, Steps, parse, show } from './ui';

const SCALE = { 'Ω': 1, 'kΩ': 1e3, 'MΩ': 1e6 } as const;
type Scale = keyof typeof SCALE;
const MAX = 6;

/** 전류·전압을 읽기 쉬운 단위로 (mA 등) */
function amp(I: number) { return Math.abs(I) < 1 ? `${g(I * 1000, 4)} mA` : `${g(I, 4)} A`; }
function ohmTxt(R: number) { return R >= 1e6 ? `${g(R / 1e6, 4)} MΩ` : R >= 1e3 ? `${g(R / 1e3, 4)} kΩ` : `${g(R, 4)} Ω`; }

export default function TabNet() {
  const [mode, setMode] = useState<NetMode>('series');
  const [scale, setScale] = useState<Scale>('Ω');
  const [rs, setRs] = useState<string[]>(['10', '20', '30']);
  const [src, setSrc] = useState<SourceKind>('V');
  const [sv, setSv] = useState('24');

  const k = SCALE[scale];
  const r = network(mode, rs.map((s) => parse(s) * k), src, parse(sv));
  const load = (m: NetMode, sc: Scale, list: number[], s: SourceKind, v: number) => {
    setMode(m); setScale(sc); setRs(list.map(show)); setSrc(s); setSv(show(v));
  };

  return (
    <section className="ec-sec" aria-labelledby="ec-net-h">
      <h2 id="ec-net-h" className="ec-h">직렬·병렬 — 합성 저항과 나눠 갖기</h2>
      <Presets items={[
        { label: '24 V, 10·20·30 Ω 직렬', sub: 'EL03 → 0.4 A', on: () => load('series', 'Ω', [10, 20, 30], 'V', 24) },
        { label: '32 Ω ∥ 32 Ω', sub: 'EL03 → 16 Ω', on: () => load('parallel', 'Ω', [32, 32], 'V', 220) },
        { label: '24 V 분압 4.7k·1k', sub: 'EL03 풀이 ① → 4.21 V', on: () => load('series', 'kΩ', [4.7, 1], 'V', 24) },
        { label: '10 A 가 6 Ω ∥ 3 Ω', sub: 'EL03 풀이 ② → 3.33·6.67 A', on: () => load('parallel', 'Ω', [6, 3], 'I', 10) },
      ]} />
      <fieldset className="conv-box">
        <legend>이음</legend>
        <Seg label="잇는 방법" value={mode} onChange={(m) => { setMode(m); if (m === 'series' && src === 'I') setSrc('V'); }}
          options={[{ v: 'series', label: '직렬 (한 줄)' }, { v: 'parallel', label: '병렬 (나란히)' }]} />
        <Seg label="저항 단위" value={scale} onChange={setScale} options={(['Ω', 'kΩ', 'MΩ'] as Scale[]).map((s) => ({ v: s, label: s }))} />
        <div className="ec-rlist">
          {rs.map((s, i) => (
            <div key={i} className="ec-rrow">
              <NumField id={`ec-r-${i}`} label={`R${sub(i + 1)}`} unit={scale} value={s}
                onChange={(v) => setRs((p) => p.map((x, j) => (j === i ? v : x)))} />
              <button type="button" className="btn ec-del" aria-label={`R${i + 1} 빼기`} disabled={rs.length <= 1}
                onClick={() => setRs((p) => p.filter((_, j) => j !== i))}>빼기</button>
            </div>
          ))}
        </div>
        <button type="button" className="btn" disabled={rs.length >= MAX} onClick={() => setRs((p) => [...p, ''])}>+ 저항 더하기</button>
      </fieldset>
      <fieldset className="conv-box">
        <legend>전원</legend>
        <Seg label="전원 종류" value={src} onChange={setSrc}
          options={[{ v: 'none', label: '없음' }, { v: 'V', label: '전압' }, ...(mode === 'parallel' ? [{ v: 'I' as const, label: '전체 전류' }] : [])]} />
        {src !== 'none' && <NumField id="ec-net-sv" label={src === 'V' ? '전원 전압' : '들어가는 전체 전류'} unit={src === 'V' ? 'V' : 'A'} value={sv} onChange={setSv} />}
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="합성 저항" value={ohmTxt(r.Rt)} unit="" testId="ec-net-rt"
            sub={r.I !== undefined ? `전체 전류 ${amp(r.I)} · 전압 ${g(r.V!, 4)} V` : r.check} />
          {r.parts[0].V !== undefined && (
            <table className="ec-table">
              <caption className="small muted">{mode === 'series' ? '전류는 같고 전압을 나눠 가져요(큰 저항이 많이)' : '전압은 같고 전류를 나눠 가져요(작은 저항이 많이)'}</caption>
              <thead><tr><th scope="col">저항</th><th scope="col">전압</th><th scope="col">전류</th><th scope="col">전력</th></tr></thead>
              <tbody>
                {r.parts.map((p, i) => (
                  <tr key={i}>
                    <th scope="row">R{sub(i + 1)} {ohmTxt(p.R)}</th>
                    <td data-testid={`ec-net-v${i}`}>{g(p.V!, 4)} V</td>
                    <td data-testid={`ec-net-i${i}`}>{amp(p.I!)}</td>
                    <td>{p.P! < 1 ? `${f(p.P! * 1000, 2)} mW` : `${g(p.P!, 4)} W`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Steps steps={r.steps} formula={mode === 'series' ? 'R = R₁ + R₂ + …   ·   분압 Vₖ = V × Rₖ ÷ R' : '1/R = 1/R₁ + 1/R₂ + …   ·   분류 I₁ = I × R₂ ÷ (R₁ + R₂)'} />
          {mode === 'parallel' && rs.length === 1 && <p className="muted small conv-hint">병렬 소자 하나가 끊기면 OL 이 아니라 «저항 두 배·전류 절반»으로 나타나요(EL03 현장).</p>}
        </>
      )}
    </section>
  );
}

const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number) => String(n).split('').map((c) => SUBS[Number(c)]).join('');
