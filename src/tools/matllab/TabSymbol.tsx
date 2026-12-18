// 탭 — 재질 기호 해독기 · 볼트 최소 파단 하중 · 탄소 당량(MT05·MT02)
import { useState } from 'react';
import { AS, boltClass, boltLoad, carbonEq, decode, PEERS } from './symbol';
import { f } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, useDraft } from './ui';

const EXAMPLES = ['SCM440', 'STS316L', 'SS275', 'SS400', 'S45C', '4140', 'A4-80', 'A2-70', '10.9', 'B8M', 'ASTM A182 F316L', '1.4404', '42CrMo4', '2205'];
const BOLTS = [
  { v: 'A4-80', label: 'A4-80' }, { v: 'A2-70', label: 'A2-70' }, { v: '8.8', label: '8.8' }, { v: '10.9', label: '10.9' }, { v: '12.9', label: '12.9' },
] as const;
const RM = (b: string) => (b.startsWith('A') ? Number(b.slice(3)) * 10 : boltClass(b)!.Rm);

export default function TabSymbol() {
  const [txt, setTxt] = useState('SCM440');
  const d = decode(txt);
  const [size, setSize] = useState('M12');
  const [bolt, setBolt] = useState<string>('A4-80');
  const bl = boltLoad(size, RM(bolt), bolt);
  const ce = useDraft({ C: 0.4, Mn: 0.75, Cr: 1.05, Mo: 0.2, V: 0, Ni: 0, Cu: 0 });
  const rc = carbonEq(ce.n);
  return (
    <>
      <Sec id="mt-sy" title="재질 기호 해독기 — 이름표를 문장으로">
        <label className="conv-field" htmlFor="mt-sy-in">
          <span className="calc-label">기호(볼트 머리 표시·도면·재질 증명서 규격란)</span>
          <input id="mt-sy-in" className="sim-input mt-input" type="text" autoCapitalize="characters" autoComplete="off" spellCheck={false}
            value={txt} onChange={(e) => setTxt(e.target.value)} />
        </label>
        <div className="mt-chips" aria-label="예시 기호 넣기">
          {EXAMPLES.map((x) => (
            <button key={x} type="button" className="mt-chip" aria-pressed={txt === x} onClick={() => setTxt(x)}>{x}</button>
          ))}
        </div>
        {!d.ok ? <Errors errors={d.errors} /> : (
          <div className="mt-res" aria-live="polite" data-testid="mt-sy-out">
            <div className="mt-res-head"><b>{d.code}</b><span className="muted small">{d.std}</span></div>
            <p className="mt-grp"><b>{d.what}</b></p>
            <ul>{d.lines.map((l) => <li key={l}>{l}</li>)}</ul>
            {d.partial && <p className="warn small">이 등급의 세부는 이 도구 표에 없어요 — 규격 표를 확인해요.</p>}
            {d.peers && <p className="small"><b>대응 기호</b> {d.peers.join(' · ')} <span className="muted">(«대응» ≠ «같다»)</span></p>}
          </div>
        )}
        <div className="mt-scroll">
          <table className="mt-ctable">
            <caption className="small">자주 쓰는 대응(MT05) — 같은 이름이라도 판·배관·플랜지·볼트 규격 번호가 달라요</caption>
            <thead><tr><th scope="col">계열</th><th scope="col">이름들</th></tr></thead>
            <tbody>{PEERS.map((p) => <tr key={p.key}><th scope="row">{p.label}</th><td style={{ textAlign: 'left' }}>{p.names.join(' · ')}</td></tr>)}</tbody>
          </table>
        </div>
      </Sec>

      <Sec id="mt-bl" title="볼트 한 개가 버티는 최소 인장 하중">
        <Presets items={[
          { label: 'M12 A4-80', sub: '풀이 ① → 67.4 kN', on: () => { setSize('M12'); setBolt('A4-80'); } },
          { label: 'M12 A2-70', sub: 'q5 → 59.0 kN', on: () => { setSize('M12'); setBolt('A2-70'); } },
        ]} />
        <Seg label="볼트 표시" value={bolt} options={BOLTS} onChange={setBolt} />
        <label className="conv-field" htmlFor="mt-bl-size">
          <span className="calc-label">나사 크기(보통 나사)</span>
          <select id="mt-bl-size" className="sim-input" value={size} onChange={(e) => setSize(e.target.value)}>
            {Object.entries(AS).map(([k, v]) => <option key={k} value={k}>{k} — Aₛ {f(v, 1)} mm²</option>)}
          </select>
        </label>
        {!bl.ok ? <Errors errors={bl.errors} /> : (
          <>
            <Hero label={`${size} ${bolt} 최소 파단 하중`} value={f(bl.F / 1000, 1)} unit="kN" sub={`${f(bl.F)} N`} testId="mt-bl-F" />
            <Steps steps={bl.steps} formula="최소 파단 하중 = 최소 인장 강도 × 유효 단면적 Aₛ" />
          </>
        )}
      </Sec>

      <Sec id="mt-ce" title="탄소 당량 — 용접성 어림(IIW)">
        <Presets items={[
          { label: '구조용 강판', sub: 'C 0.16 · Mn 0.80 → 0.29', on: () => ce.load({ C: 0.16, Mn: 0.8, Cr: 0, Mo: 0, V: 0, Ni: 0, Cu: 0 }) },
          { label: 'SCM440 축재', sub: '→ 0.78', on: () => ce.load({ C: 0.4, Mn: 0.75, Cr: 1.05, Mo: 0.2, V: 0, Ni: 0, Cu: 0 }) },
          { label: 'q6 성분', sub: '→ 0.49', on: () => ce.load({ C: 0.18, Mn: 1.2, Cr: 0.3, Mo: 0.1, V: 0, Ni: 0.3, Cu: 0.15 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>재질 증명서의 성분(질량 %)</legend>
          <div className="mt-row3">
            {(['C', 'Mn', 'Cr', 'Mo', 'V', 'Ni', 'Cu'] as const).map((k) => (
              <NumField key={k} id={`mt-ce-${k}`} label={k} unit="%" value={ce.d[k]} onChange={ce.set(k)} />
            ))}
          </div>
        </fieldset>
        {!rc.ok ? <Errors errors={rc.errors} /> : (
          <>
            <Hero label="탄소 당량 CE" value={f(rc.CE, 2)} unit="" sub={rc.easy ? '약 0.40 이하 — 대체로 용접이 쉬운 쪽' : '약 0.40 초과 — 예열·후열 등 별도 용접 절차(WPS)'} tone={rc.easy ? 'ok' : 'bad'} testId="mt-ce-out" />
            <Out items={[{ k: '판단', v: rc.easy ? '보통 절차' : 'WPS 없으면 용접하지 않음' }]} />
            <Steps steps={rc.steps} formula="CE = C + Mn/6 + (Cr + Mo + V)/5 + (Ni + Cu)/15" />
          </>
        )}
      </Sec>
    </>
  );
}
