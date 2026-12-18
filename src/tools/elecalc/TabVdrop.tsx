// 탭 4 — 전압 강하(간이식·정밀식) · KEC 232.3.9 한도 · 과부하 보호 조건(I₂ ≤ 1.45 Iz) · 차단 용량 어림 (EL28)
import { useState } from 'react';
import {
  DEVICES, EXAM_K, f, g, protection, shortCircuit, SYS_LABEL, vdLimit, vdrop,
  type Device, type Supply, type Sys, type Use,
} from './elec';
import { Errors, Hero, NumField, Out, Presets, Seg, Steps, useDraft } from './ui';

const V_LABEL: Record<Sys, string> = { '1p2w': '공칭 전압 (단상)', '3p3w': '선간 전압 V_L', '3p4w': '상전압 (선–중성선)' };
const V_DEF: Record<Sys, number> = { '1p2w': 220, '3p3w': 380, '3p4w': 220 };

export default function TabVdrop() {
  const [sys, setSys] = useState<Sys>('3p3w');
  const [method, setMethod] = useState<'exam' | 'exact'>('exam');
  const [supply, setSupply] = useState<Supply>('lv');
  const [use, setUse] = useState<Use>('other');
  const v = useDraft({ V: 380, L: 50, I: 30, A: 6, R: 3.08, X: 0.1, pf: 0.85 });
  const r = vdrop({ sys, method, V: v.n.V, L: v.n.L, I: v.n.I, A: v.n.A, R: v.n.R, X: v.n.X, pf: v.n.pf });
  const lim = vdLimit(supply, use, v.n.L);
  const pass = r.ok && r.pct <= lim.limit + 1e-9;
  const load = (s: Sys, m: 'exam' | 'exact', vals: Partial<Record<'V' | 'L' | 'I' | 'A' | 'R' | 'X' | 'pf', number>>) => { setSys(s); setMethod(m); v.load(vals); };

  return (
    <>
      <section className="ec-sec" aria-labelledby="ec-vd-h">
        <h2 id="ec-vd-h" className="ec-h">전압 강하 — 전선도 전압을 먹는다</h2>
        <Presets items={[
          { label: '펌프 50 m·30 A·6 mm²', sub: 'EL28 풀이 ① 간이식 → 7.7 V', on: () => load('3p3w', 'exam', { V: 380, L: 50, I: 30, A: 6 }) },
          { label: '같은 선을 2.5 mm² 로', sub: 'EL28 → 18.48 V (4.86 %)', on: () => load('3p3w', 'exam', { V: 380, L: 50, I: 30, A: 2.5 }) },
          { label: '정밀식 R 3.08·X 0.1', sub: 'EL28 → 6.94 V (1.83 %)', on: () => load('3p3w', 'exact', { V: 380, L: 50, I: 30, R: 3.08, X: 0.1, pf: 0.85 }) },
          { label: '단상 20 m·10 A·7.4 Ω/km', sub: 'EL28 기초 → 2.96 V', on: () => load('1p2w', 'exact', { V: 220, L: 20, I: 10, R: 7.4, X: 0, pf: 1 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>배전 방식과 계산법</legend>
          <label className="conv-field" htmlFor="ec-vd-sys">
            <span className="calc-label">배전 방식</span>
            <select id="ec-vd-sys" className="conv-select" value={sys}
              onChange={(e) => { const s = e.target.value as Sys; setSys(s); v.load({ V: V_DEF[s] }); }}>
              {(Object.keys(SYS_LABEL) as Sys[]).map((s) => <option key={s} value={s}>{SYS_LABEL[s]}</option>)}
            </select>
          </label>
          <Seg label="계산법" value={method} onChange={setMethod}
            options={[{ v: 'exam', label: `시험 간이식 (${EXAM_K[sys]})` }, { v: 'exact', label: '정밀식 R·X' }]} />
          <div className="conv-row2">
            <NumField id="ec-vd-v" label={V_LABEL[sys]} unit="V" value={v.d.V} onChange={v.set('V')} />
            <NumField id="ec-vd-i" label="부하 전류 I" unit="A" value={v.d.I} onChange={v.set('I')} />
          </div>
          <NumField id="ec-vd-l" label="길이 L (편도, 판넬 → 부하)" unit="m" value={v.d.L} onChange={v.set('L')} />
          {method === 'exam' ? (
            <NumField id="ec-vd-a" label="전선 굵기 A (구리)" unit="mm²" value={v.d.A} onChange={v.set('A')} />
          ) : (
            <>
              <div className="conv-row2">
                <NumField id="ec-vd-r" label="도체 저항 R" unit="Ω/km" value={v.d.R} onChange={v.set('R')} />
                <NumField id="ec-vd-x" label="리액턴스 X" unit="Ω/km" value={v.d.X} onChange={v.set('X')} />
              </div>
              <NumField id="ec-vd-pf" label="역률 cos θ" unit="" value={v.d.pf} onChange={v.set('pf')} />
              <p className="muted small conv-hint">R·X 는 도체 저항표(IEC 60228)·제조사 자료의 값을 넣어요. X 를 모르면 0(작은 굵기에선 작아요).</p>
            </>
          )}
        </fieldset>
        <fieldset className="conv-box">
          <legend>한도 — KEC 232.3.9 (인입구 → 기기)</legend>
          <Seg label="수전 방식" value={supply} onChange={setSupply} options={[{ v: 'lv', label: '저압 수전' }, { v: 'hv', label: '고압 이상 수전' }]} />
          <Seg label="용도" value={use} onChange={setUse} options={[{ v: 'light', label: '조명' }, { v: 'other', label: '기타' }]} />
        </fieldset>
        {!r.ok ? <Errors errors={r.errors} /> : (
          <>
            <Hero label="전압 강하" value={f(r.e, 2)} unit="V" testId="ec-vd-e" tone={pass ? 'ok' : 'bad'}
              sub={<><span data-testid="ec-vd-pct">{f(r.pct, 2)} %</span> — 한도 {f(lim.limit, 3)} % {pass ? '안 ✓' : '넘음 ✗'}</>} />
            {lim.extra > 0 && <p className="muted small conv-hint">100 m 를 넘는 {f(v.n.L - 100, 0)} m 에 1 m 당 0.005 % → +{f(lim.extra, 3)} % (최대 0.5 %).</p>}
            {pass && r.pct > lim.limit * 0.9 && <p className="warn small" role="status">한도에 거의 닿아요 — 인입구~판넬 사이 강하가 더해지면 넘을 수 있어요(EL28).</p>}
            <Steps steps={r.steps} formula={r.formula} />
            {method === 'exam' && <p className="muted small conv-hint">간이식은 역률을 1 로 보아 정밀식보다 조금 크게 나와요. 운전 중 전선이 데워지면 R 이 커져요(EL02).</p>}
            <p className="muted small conv-hint">전압 강하와 허용 전류는 <b>다른 시험</b>이에요 — 아래에서 Iz 로 따로 확인해요.</p>
          </>
        )}
      </section>
      <Protect />
      <ShortCirc />
    </>
  );
}

function Protect() {
  const [dev, setDev] = useState<Device>('ind');
  const p = useDraft({ Ib: 22, In: 25, Iz: 27 });
  const r = protection(dev, p.n.Ib, p.n.In, p.n.Iz);
  const d = DEVICES[dev];
  return (
    <section className="ec-sec" aria-labelledby="ec-pr-h">
      <h2 id="ec-pr-h" className="ec-h">차단기·퓨즈 고르기 — Ib ≤ In ≤ Iz, I₂ ≤ 1.45 Iz</h2>
      <Presets items={[
        { label: '산업용 차단기 25 A', sub: 'EL28 풀이 ② → 적합', on: () => { setDev('ind'); p.load({ Ib: 22, In: 25, Iz: 27 }); } },
        { label: 'gG 퓨즈 25 A', sub: 'EL28 풀이 ② → I₂ 40 A ✗', on: () => { setDev('gG'); p.load({ Ib: 22, In: 25, Iz: 27 }); } },
      ]} />
      <fieldset className="conv-box">
        <legend>보호 장치와 세 숫자</legend>
        <label className="conv-field" htmlFor="ec-pr-dev">
          <span className="calc-label">보호 장치</span>
          <select id="ec-pr-dev" className="conv-select" value={dev} onChange={(e) => setDev(e.target.value as Device)}>
            {(Object.keys(DEVICES) as Device[]).map((k) => <option key={k} value={k}>{DEVICES[k].label} (I₂ = {DEVICES[k].k2} In)</option>)}
          </select>
        </label>
        <p className="muted small conv-hint">{d.note}</p>
        <div className="ec-row3">
          <NumField id="ec-pr-ib" label="부하 Ib" unit="A" value={p.d.Ib} onChange={p.set('Ib')} />
          <NumField id="ec-pr-in" label="정격 In" unit="A" value={p.d.In} onChange={p.set('In')} />
          <NumField id="ec-pr-iz" label="허용 Iz" unit="A" value={p.d.Iz} onChange={p.set('Iz')} />
        </div>
        <p className="muted small conv-hint">Iz = 이 설치 조건(피복·설치 방법·주위 온도·묶음)의 허용 전류 — 규정 표(KEC·IEC 60364-5-52)에서 찾아 넣어요. 이 도구는 표를 담지 않아요.</p>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label={r.pass ? '세 조건 모두 만족' : '조건을 못 맞춰요'} value={r.pass ? '적합 ✓' : '부적합 ✗'} unit="" tone={r.pass ? 'ok' : 'bad'} testId="ec-pr-verdict"
            sub={`I₂ ${f(r.I2, 2)} A · 1.45 Iz ${f(r.lim, 2)} A`} />
          <Out items={[
            { k: '이 장치로 고를 수 있는 In 상한', v: f(r.maxIn, 2), u: 'A' },
            { k: '안 끊는 전류 (참고)', v: f(d.knf * (p.n.In || 0), 2), u: 'A' },
          ]} />
          <Steps steps={r.steps} formula="Ib ≤ In ≤ Iz   ·   I₂ ≤ 1.45 × Iz (KEC 212.4 · IEC 60364-4-43)" />
        </>
      )}
    </section>
  );
}

function ShortCirc() {
  const s = useDraft({ kVA: 500, V: 380, z: 5, cap: 10 });
  const r = shortCircuit(s.n.kVA, s.n.V, s.n.z);
  const fine = r.ok && Number.isFinite(s.n.cap) ? s.n.cap * 1000 >= r.Isc : undefined;
  return (
    <section className="ec-sec" aria-labelledby="ec-sc-h">
      <h2 id="ec-sc-h" className="ec-h">차단 용량 — 변압기 바로 아래 단락 전류 어림</h2>
      <fieldset className="conv-box">
        <legend>변압기 명판</legend>
        <div className="conv-row2">
          <NumField id="ec-sc-k" label="용량" unit="kVA" value={s.d.kVA} onChange={s.set('kVA')} />
          <NumField id="ec-sc-v" label="2차 선간 전압" unit="V" value={s.d.V} onChange={s.set('V')} />
        </div>
        <div className="conv-row2">
          <NumField id="ec-sc-z" label="%임피던스" unit="%" value={s.d.z} onChange={s.set('z')} />
          <NumField id="ec-sc-c" label="차단기 차단 용량" unit="kA" value={s.d.cap} onChange={s.set('cap')} />
        </div>
      </fieldset>
      {!r.ok ? <Errors errors={r.errors} /> : (
        <>
          <Hero label="예상 단락 전류" value={f(r.Isc / 1000, 1)} unit="kA" testId="ec-sc-isc" tone={fine === undefined ? undefined : fine ? 'ok' : 'bad'}
            sub={fine === undefined ? `정격 전류 ${f(r.In, 1)} A` : fine ? `차단 용량 ${g(s.n.cap, 3)} kA ≥ 단락 전류 ✓` : `차단 용량 ${g(s.n.cap, 3)} kA 로는 못 끊어요 ✗`} />
          <Steps steps={r.steps} formula="단락 전류 ≈ 정격 전류 ÷ (%Z ÷ 100)   ·   정격 전류 = 용량 ÷ (√3 × V_L)" />
          <p className="muted small conv-hint">전원 쪽 임피던스를 0 으로 본 어림이라 크게(안전 쪽으로) 나와요. 변압기에서 멀수록 전선 임피던스로 작아져요.</p>
        </>
      )}
    </section>
  );
}
