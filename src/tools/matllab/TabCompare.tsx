// 탭 — 재질 변경 비교(MT07·MT16): 같은 판의 무게, 1년 비용 지수(교체 횟수 × (부품 + 정지))
import { plateMass, yearCost } from './compare';
import { f } from './fmt';
import { Errors, Hero, NumField, Presets, Sec, SeeAlso, Steps, useDraft } from './ui';

export default function TabCompare() {
  const m = useDraft({ L: 1000, W: 500, t: 4 });
  const rm = plateMass(m.n.L, m.n.W, m.n.t);
  const c = useDraft({ p1: 1, m1: 6, p2: 5, m2: 24, stop: 1.5 });
  const rc = yearCost([{ name: '지금 재질', part: c.n.p1, months: c.n.m1 }, { name: '바꿀 재질', part: c.n.p2, months: c.n.m2 }], c.n.stop);
  const max = rm.ok ? Math.max(...rm.rows.map((r) => r.kg)) : 1;
  return (
    <>
      <Sec id="mt-cw" title="같은 판, 재질만 바꾸면 무게는?">
        <Presets items={[
          { label: '1.0 m × 0.5 m × 4 mm', sub: 'MT07 풀이 ① → Ti 9.0 · 316L 16.0 · C-276 17.8 kg', on: () => m.load({ L: 1000, W: 500, t: 4 }) },
          { label: '0.6 m × 0.5 m × 5 mm', sub: 'MT07 q5 → C-276 류 13.3 kg', on: () => m.load({ L: 600, W: 500, t: 5 }) },
        ]} />
        <div className="mt-row3">
          <NumField id="mt-cw-l" label="가로" unit="mm" value={m.d.L} onChange={m.set('L')} />
          <NumField id="mt-cw-w" label="세로" unit="mm" value={m.d.W} onChange={m.set('W')} />
          <NumField id="mt-cw-t" label="두께" unit="mm" value={m.d.t} onChange={m.set('t')} />
        </div>
        {!rm.ok ? <Errors errors={rm.errors} /> : (
          <>
            <div className="mt-bars" role="img" aria-label={`재질별 무게: ${rm.rows.map((r) => `${r.name} ${f(r.kg, 1)} kg`).join(', ')}`}>
              {rm.rows.map((r) => (
                <div key={r.name} className="mt-bar">
                  <span>{r.name}</span>
                  <span className="mt-bar-track"><span className="mt-bar-fill" style={{ display: 'block', width: `${(r.kg / max) * 100}%` }} /></span>
                  <b data-testid={`mt-cw-${r.name}`}>{f(r.kg, 1)}</b>
                </div>
              ))}
            </div>
            <p className="muted small">단위 kg. 밀도(g/cm³): 알루미늄 2.70 · 티타늄 4.51 · 철 7.87 · 316L 약 8.0 · C-276 류 약 8.89 · 니켈 8.90 · 구리 8.96(MT07).</p>
            <Steps steps={[...rm.steps, ...rm.rows.map((r) => `${r.name}: ${r.line}`), `함정: ${rm.trap}`]} formula="질량 m = 밀도 ρ × 부피 V (두께 mm → cm 는 ÷ 10)" />
          </>
        )}
      </Sec>

      <Sec id="mt-cc" title="비싼 합금이 오히려 싼 경우 — 1년 비용 지수">
        <Presets items={[
          { label: '316L ↔ C-276 류 노즐', sub: 'MT07 풀이 ② → 5.0 vs 3.25', on: () => c.load({ p1: 1, m1: 6, p2: 5, m2: 24, stop: 1.5 }) },
          { label: 'q7 조건', sub: '→ 9.0 vs 4.0', on: () => c.load({ p1: 1, m1: 4, p2: 6, m2: 24, stop: 2 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>지금 재질(부품값 = 1.0 기준)</legend>
          <div className="mt-row3">
            <NumField id="mt-cc-p1" label="부품 지수" unit="" value={c.d.p1} onChange={c.set('p1')} />
            <NumField id="mt-cc-m1" label="수명" unit="개월" value={c.d.m1} onChange={c.set('m1')} />
          </div>
        </fieldset>
        <fieldset className="conv-box">
          <legend>바꿀 재질</legend>
          <div className="mt-row3">
            <NumField id="mt-cc-p2" label="부품 지수" unit="" value={c.d.p2} onChange={c.set('p2')} />
            <NumField id="mt-cc-m2" label="수명" unit="개월" value={c.d.m2} onChange={c.set('m2')} />
          </div>
        </fieldset>
        <NumField id="mt-cc-s" label="교체 한 번의 정지·작업 비용 지수" unit="" value={c.d.stop} onChange={c.set('stop')} />
        {!rc.ok ? <Errors errors={rc.errors} /> : (
          <>
            <Hero label="1년 비용 지수 — 지금 vs 바꿀 재질" value={`${f(rc.rows[0].total, 2)} vs ${f(rc.rows[1].total, 2)}`} unit="" testId="mt-cc-out"
              tone={rc.rows[1].total < rc.rows[0].total ? 'ok' : 'bad'} sub={rc.rows[1].total < rc.rows[0].total ? '바꾸는 쪽이 1년 비용이 적어요' : '바꾸는 쪽이 1년 비용이 많아요'} />
            <Steps steps={rc.steps} formula="1년 비용 = (12 ÷ 수명 개월) × (부품 + 정지)" />
          </>
        )}
        <p className="muted small">재질을 바꾸면 부작용도 같이 봐요 — 이종 금속 맞닿음(갈바닉), 열팽창, 용접성(MT16).</p>
        <SeeAlso items={[
          { href: '#/tool/matllab/galv', label: '갈바닉 쌍 탭', sub: '새 재질과 이웃 금속의 짝 확인' },
          { href: '#/tool/matllab/select', label: '재질 고르기 탭', sub: '그 환경에서 후보가 맞는지' },
        ]} />
      </Sec>
    </>
  );
}
