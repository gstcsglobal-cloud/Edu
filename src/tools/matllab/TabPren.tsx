// 탭 — PREN 계산기와 등급 줄 세우기(MT06), 젖음–마름 농축(MT06 풀이 ② · MT14 풀이 ②)
import { concentrate, GRADES, pren, prenCalc } from './pren';
import { f } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, SeeAlso, Steps, useDraft } from './ui';

export default function TabPren() {
  const p = useDraft({ Cr: 22.5, Mo: 3.2, N: 0.17 });
  const r = prenCalc(p.n.Cr, p.n.Mo, p.n.N);
  const c = useDraft({ c1: 200, pct: 5, pH: 3 });
  const rc = concentrate(c.n.c1, c.n.pct / 100, Number.isFinite(c.n.pH) ? c.n.pH : undefined);
  const bars = [...GRADES.map((g) => ({ k: g.label, v: pren(g.Cr, g.Mo, g.N), me: false })), ...(r.ok ? [{ k: '지금 성분', v: r.P, me: true }] : [])].sort((a, b) => a.v - b.v);
  const max = Math.max(45, ...bars.map((b) => b.v));
  return (
    <>
      <Sec id="mt-pr" title="PREN — 염화물 점 부식에 버티는 점수">
        <Presets items={GRADES.map((g) => ({ label: g.label, sub: `Cr ${g.Cr} · Mo ${g.Mo} · N ${g.N}`, on: () => p.load({ Cr: g.Cr, Mo: g.Mo, N: g.N }) }))} />
        <fieldset className="conv-box">
          <legend>성분(질량 %, 재질 증명서 값)</legend>
          <div className="mt-row3">
            <NumField id="mt-pr-cr" label="크롬 Cr" unit="%" value={p.d.Cr} onChange={p.set('Cr')} />
            <NumField id="mt-pr-mo" label="몰리브덴 Mo" unit="%" value={p.d.Mo} onChange={p.set('Mo')} />
            <NumField id="mt-pr-n" label="질소 N" unit="%" value={p.d.N} onChange={p.set('N')} />
          </div>
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="PREN" value={f(r.P, 1)} unit="" sub={r.band} testId="mt-pr-out" />
            <div className="mt-bars" role="img" aria-label={`PREN 비교: ${bars.map((b) => `${b.k} ${f(b.v, 1)}`).join(', ')}`}>
              {bars.map((b) => (
                <div key={b.k} className={`mt-bar${b.me ? ' me' : ''}`}>
                  <span>{b.me ? '▶ ' : ''}{b.k}</span>
                  <span className="mt-bar-track"><span className="mt-bar-fill" style={{ display: 'block', width: `${(Math.max(0, b.v) / max) * 100}%` }} /></span>
                  <b>{f(b.v, 1)}</b>
                </div>
              ))}
            </div>
            <Steps steps={r.steps} formula="PREN = Cr + 3.3 × Mo + 16 × N" />
            <p className="warn small">PREN 은 «순위»예요. 염산·불산에는 스테인리스가 기본적으로 약해서 점수를 올려도 «조금 덜 빠르게» 녹을 뿐이에요(MT06) — 그런 자리는 «재질 고르기» 탭에서.</p>
          </>
        )}
      </Sec>

      <Sec id="mt-cn" title="젖었다 마르면 — 염화물·산이 진해진다">
        <Presets items={[
          { label: 'Cl⁻ 200 mg/L, 부피 5 %', sub: 'MT06 풀이 ② → 4,000', on: () => c.load({ c1: 200, pct: 5, pH: NaN }) },
          { label: 'pH 3.00, 20배', sub: 'MT14 풀이 ② → 1.70', on: () => c.load({ c1: 0, pct: 5, pH: 3 }) },
          { label: 'pH 3.70, 25배', sub: 'MT14 q5 → 2.30', on: () => c.load({ c1: 0, pct: 4, pH: 3.7 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>처음 액과 남는 부피</legend>
          <div className="mt-row3">
            <NumField id="mt-cn-c" label="처음 Cl⁻" unit="mg/L" value={c.d.c1} onChange={c.set('c1')} />
            <NumField id="mt-cn-p" label="남는 부피" unit="%" value={c.d.pct} onChange={c.set('pct')} />
            <NumField id="mt-cn-ph" label="처음 pH(비우면 생략)" unit="" value={c.d.pH} onChange={c.set('pH')} />
          </div>
        </fieldset>
        {!rc.ok ? <Errors errors={rc.errors} /> : (
          <>
            <Out items={[
              { k: '농축 배수', v: `${f(rc.factor, 2)}배`, id: 'mt-cn-x' },
              { k: '남은 액 Cl⁻', v: f(rc.c2, 1), u: 'mg/L', id: 'mt-cn-c2' },
              ...(rc.pH2 !== undefined ? [{ k: '남은 액 pH', v: f(rc.pH2, 2), id: 'mt-cn-ph2' }] : []),
            ]} />
            <Steps steps={rc.steps} formula="C₂ = C₁ × V₁ ÷ V₂ · pH₂ = pH₁ − log(배수)" />
            <p className="muted small">다 마르면 염이 고체로 남고, 다시 젖을 때 처음부터 진한 용액이 돼요 — 젖음–마름 반복 구간(데미스터 하류·덕트 저점)이 가장 빨리 망가지는 이유.</p>
          </>
        )}
        <SeeAlso items={[
          { href: '#/tool/heatlab/pipe', label: '배관·결로(열 계산기)', sub: '덕트 벽 온도 프로파일 + 맺힘(노점) 선 — MT14 «벽 온도 < 노점 → 응축»' },
          { href: '#/tool/heatlab/psychro', label: '습공기(열 계산기)', sub: '배기의 물 이슬점 — 산 노점은 이보다 높을 수 있어요' },
        ]} />
      </Sec>
    </>
  );
}
