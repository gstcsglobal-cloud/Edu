// 탭 — Modbus RTU 프레임 해독기 (EL26). 계산은 modbus.ts.
import { useState } from 'react';
import { decode, hex2, hex4, parseHex, withCrc, type Dir } from './modbus';
import { f } from './fmt';
import { Chips, Seg } from './ui';

const RESP = withCrc([0x01, 0x03, 0x04, 0x01, 0xf4, 0xff, 0x9c]);

export default function TabModbus() {
  const [text, setText] = useState('01 03 00 00 00 0A C5 CD');
  const [dir, setDir] = useState<Dir>('auto');
  const [scale, setScale] = useState(0.1);
  const [signed, setSigned] = useState(true);
  const [start, setStart] = useState('0');
  const p = parseHex(text);
  const d = p.ok ? decode(p.bytes, dir) : null;
  const st = Number(start);

  return (
    <section className="cl-sec" aria-labelledby="cl-mb-h">
      <h2 id="cl-mb-h" className="cl-h">16진수 프레임을 한 바이트씩 읽기</h2>
      <Chips items={[
        { label: '읽기 요청', sub: 'EL26 → 01 03 00 00 00 0A C5 CD', on: () => { setText('01 03 00 00 00 0A C5 CD'); setDir('auto'); } },
        { label: '응답 두 칸', sub: '0x01F4 → 50.0 · 0xFF9C → −10.0 °C', on: () => { setText(RESP); setDir('auto'); setScale(0.1); setSigned(true); } },
        { label: '예외 응답', sub: '03 + 0x80 = 0x83, 02 없는 주소', on: () => { setText(withCrc([0x01, 0x83, 0x02])); setDir('auto'); } },
        { label: 'CRC 한 글자 틀림', sub: '받는 쪽은 버린다', on: () => { setText('01 03 00 00 00 0A C5 CE'); setDir('auto'); } },
      ]} />
      <label className="conv-field" htmlFor="cl-mb-in">
        <span className="calc-label">프레임(16진수, 띄어 써도 붙여 써도 돼요)</span>
        <textarea id="cl-mb-in" className="sim-input cl-hexin" rows={2} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="cl-row2">
        <button type="button" className="btn" disabled={!p.ok || p.bytes.length < 3} onClick={() => p.ok && setText(withCrc(p.bytes.slice(0, -2)))}>끝 2바이트를 CRC 로 다시 계산</button>
        <button type="button" className="btn" disabled={!p.ok} onClick={() => p.ok && setText(withCrc(p.bytes))}>CRC 없이 넣었으면 붙이기</button>
      </div>
      <Seg label="방향" value={dir} onChange={setDir} options={[{ v: 'auto', label: '자동' }, { v: 'req', label: '요청' }, { v: 'resp', label: '응답' }]} />

      {!p.ok ? <p className="warn small" role="alert">{p.error}</p> : d && (
        <>
          <div className={`cl-verdict ${d.crcOk ? 'ok' : 'bad'}`} role="status" data-testid="cl-mb-kind">
            <span><b>{d.kind}</b> · {p.bytes.length}바이트 · CRC {d.crcOk === null ? '—' : d.crcOk ? '맞음' : `틀림(계산 ${d.crcCalc})`}</span>
          </div>
          <table className="cl-table">
            <caption className="small muted">바이트 → 뜻</caption>
            <thead><tr><th scope="col">바이트</th><th scope="col">칸</th><th scope="col">뜻</th></tr></thead>
            <tbody>
              {d.fields.map((x, i) => <tr key={i}><td className="cl-mono">{x.bytes}</td><th scope="row">{x.name}</th><td>{x.value}</td></tr>)}
            </tbody>
          </table>
          {d.regs.length > 0 && (
            <fieldset className="conv-box">
              <legend>레지스터 값</legend>
              <div className="cl-row2">
                <Seg label="배율" value={scale} onChange={setScale} options={[{ v: 1, label: '×1' }, { v: 0.1, label: '×0.1' }, { v: 0.01, label: '×0.01' }]} />
                <Seg label="부호" value={signed ? 's' : 'u'} onChange={(v) => setSigned(v === 's')} options={[{ v: 's', label: '부호 있음' }, { v: 'u', label: '없음' }]} />
              </div>
              {d.regs[0].addr === null && (
                <label className="conv-field" htmlFor="cl-mb-st">
                  <span className="calc-label">요청했던 시작 주소(응답엔 주소가 없어요)</span>
                  <input id="cl-mb-st" className="sim-input" inputMode="numeric" value={start} onChange={(e) => setStart(e.target.value)} />
                </label>
              )}
              <table className="cl-table">
                <thead><tr><th scope="col">주소</th><th scope="col">16진</th><th scope="col">10진</th><th scope="col">값</th></tr></thead>
                <tbody>
                  {d.regs.map((r, i) => {
                    const a = r.addr ?? (Number.isFinite(st) ? st + i : i);
                    const v = (signed ? r.signed : r.raw) * scale;
                    return (
                      <tr key={i}>
                        <th scope="row">{a}<br /><small className="muted">{40001 + a}</small></th>
                        <td className="cl-mono">{hex4(r.raw)}</td>
                        <td>{f(r.raw, 0)}{signed && r.signed < 0 ? <><br /><small>→ {f(r.signed, 0)}</small></> : null}</td>
                        <td data-testid={`cl-mb-v${i}`}><b>{f(v, scale === 1 ? 0 : scale === 0.1 ? 1 : 2)}</b></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="small cl-p">부호 있는 값: 0x8000(32,768) 이상이면 65,536 을 빼요 — 0xFF9C = 65,436 → −100. 부호를 잘못 고르면 −10.0 °C 가 6,543.6 °C 로 보여요(EL26).</p>
            </fieldset>
          )}
          {d.notes.length > 0 && <ul className="small cl-notes">{d.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
          <p className="small muted cl-p">CRC 는 앞 {Math.max(0, p.bytes.length - 2)}바이트로 계산한 값 {d.crcCalc}(16비트 0x{d.crcCalc.split(' ').reverse().join('')}, 보낼 땐 낮은 바이트 {d.crcCalc.split(' ')[0] ?? ''} 먼저). 바이트 {p.bytes.map(hex2).join(' ')}</p>
        </>
      )}
    </section>
  );
}
