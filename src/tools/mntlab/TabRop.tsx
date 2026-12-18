// 탭 — 재주문점 계산기(MN11): 리드 타임 동안 사용량 + 안전 재고 · 포아송 확인 · EOQ
import { useState } from 'react';
import { reorderPoint, simpleRop, eoq, Z_TABLE } from './rop';
import { f, fx } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, useDraft } from './ui';

export default function TabRop() {
  const d = useDraft({ perYear: 24, leadWeeks: 6, leadSd: 0 });
  const [sl, setSl] = useState(0.95);
  const z = Z_TABLE.find((x) => x.sl === sl)!.z;
  const r = reorderPoint({ perYear: d.n.perYear, leadWeeks: d.n.leadWeeks, leadSdWeeks: d.n.leadSd, sl, z });

  const s = useDraft({ use: 3, lead: 4, ss: 4 });
  const sr = simpleRop(s.n.use, s.n.lead, s.n.ss);
  const e = useDraft({ D: 24, S: 10, H: 7.5 });
  const eq = eoq(e.n.D, e.n.S, e.n.H);

  return (
    <>
      <Sec id="mn-rop" title="재주문점 — 서비스 수준으로">
        <Presets items={[
          { label: 'UV 센서 연 24개 · 6주', sub: 'MN11 풀이 ① → 6개', on: () => { d.load({ perYear: 24, leadWeeks: 6, leadSd: 0 }); setSl(0.95); } },
          { label: '리드 타임이 ±3주 흔들리면', sub: 'MN11 → 7개', on: () => { d.load({ perYear: 24, leadWeeks: 6, leadSd: 3 }); setSl(0.95); } },
        ]} />
        <div className="conv-row2">
          <NumField id="mn-rop-y" label="연간 사용량" unit="개/년" value={d.d.perYear} onChange={d.set('perYear')} />
          <NumField id="mn-rop-l" label="리드 타임" unit="주" value={d.d.leadWeeks} onChange={d.set('leadWeeks')} />
        </div>
        <NumField id="mn-rop-sd" label="리드 타임 흔들림 σ (없으면 0)" unit="주" value={d.d.leadSd} onChange={d.set('leadSd')} />
        <Seg label="서비스 수준(받기 전에 바닥나지 않을 확률)" value={sl} options={Z_TABLE.map((x) => ({ v: x.sl, label: `${f(x.sl * 100, 1)} %` }))} onChange={setSl} cols={4} />
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="재주문점(포아송으로 확인)" value={String(r.ropPoisson)} unit="개" sub={`정규 근사 ${fx(r.ropNormal, 2)} → ${r.ropNormalUp}개 · 리드 타임 평균 사용 ${fx(r.m, 2)}개`} testId="mn-rop-out" tone="ok" />
            {d.n.leadSd > 0 && <p className="small mn-feedback">리드 타임 흔들림은 정규 근사({r.ropNormalUp}개)에만 들어가요 — 포아송 표는 평균 리드 타임 기준이라 이때는 정규 근사 값을 쓰세요.</p>}
            <table className="mn-table">
              <caption>재고를 k 개 두면 리드 타임 동안 버틸 확률(포아송, m = {fx(r.m, 2)})</caption>
              <thead><tr><th scope="col">재고 k</th><th scope="col">버틸 확률</th><th scope="col">판정</th></tr></thead>
              <tbody>
                {r.cdf.map((c, k) => (
                  <tr key={k}><td>{k}개</td><td>{fx(c * 100, 2)} %</td><td className={c >= sl ? 'mn-ok' : 'mn-bad'}>{c >= sl ? '충분' : '부족'}</td></tr>
                ))}
              </tbody>
            </table>
            <Steps steps={r.steps} formula="재주문점 = 리드 타임 동안 사용량 m + 안전 재고 z·σ" />
          </>
        )}
      </Sec>

      <Sec id="mn-rop2" title="가장 단순한 꼴">
        <Presets items={[
          { label: '주 3개 · 4주 · 안전 4', sub: 'MN11 → 16개', on: () => s.load({ use: 3, lead: 4, ss: 4 }) },
          { label: '주 5개 · 3주 · 안전 6', sub: 'MN11 q2 → 21개', on: () => s.load({ use: 5, lead: 3, ss: 6 }) },
        ]} />
        <div className="mn-row3">
          <NumField id="mn-rs-u" label="기간당 사용" unit="개" value={s.d.use} onChange={s.set('use')} />
          <NumField id="mn-rs-l" label="리드 타임" unit="기간" value={s.d.lead} onChange={s.set('lead')} />
        </div>
        <NumField id="mn-rs-s" label="안전 재고" unit="개" value={s.d.ss} onChange={s.set('ss')} />
        <Out items={[{ k: '재주문점', v: Number.isFinite(sr) ? `${f(s.n.use)} × ${f(s.n.lead)} + ${f(s.n.ss)} = ${f(sr, 2)}` : '—', u: '개' }]} />
      </Sec>

      <Sec id="mn-eoq" title="한 번에 몇 개 주문? — EOQ">
        <Presets items={[
          { label: '연 24개 · 주문 10만 · 보관 7.5만', sub: 'MN11 풀이 ② → 8개', on: () => e.load({ D: 24, S: 10, H: 7.5 }) },
          { label: '연 200개 · 5만 · 2만', sub: 'MN11 q4 → 약 32개', on: () => e.load({ D: 200, S: 5, H: 2 }) },
        ]} />
        <div className="conv-row2">
          <NumField id="mn-eoq-d" label="연간 사용량 D" unit="개" value={e.d.D} onChange={e.set('D')} />
          <NumField id="mn-eoq-s" label="1회 주문 비용 S" unit="만 원" value={e.d.S} onChange={e.set('S')} />
        </div>
        <NumField id="mn-eoq-h" label="1개 1년 보관 비용 H" unit="만 원" value={e.d.H} onChange={e.set('H')} />
        {!eq.ok ? <Errors errors={eq.errors} /> : <><Out items={[{ k: 'EOQ', v: fx(eq.q, 1), u: '개' }, { k: '연 주문', v: f(eq.orders, 1), u: '번' }]} /><Steps steps={eq.steps} formula="EOQ = √(2·D·S ÷ H)" /></>}
      </Sec>
    </>
  );
}
