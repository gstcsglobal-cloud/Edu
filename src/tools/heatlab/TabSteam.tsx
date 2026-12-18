// 탭 — 증기(TH09): IF⁠97 포화 p↔T · 레슨 증기표 보간 · 습증기 건도 · 플래시
import { useState } from 'react';
import { COL_LABEL, COL_UNIT, FULL_ROWS, LESSON_ROWS, flash, interp, psatLinTrap, satFromP, satFromT, wetSteam, type Col } from './steam';
import { f, g } from './fmt';
import { Errors, Hero, NumField, Out, Presets, Sec, Seg, Steps, useDraft } from './ui';

const COLS: readonly Col[] = ['hf', 'hfg', 'hg', 'vf', 'vg'];

export default function TabSteam() {
  const [dir, setDir] = useState<'T' | 'p'>('T');
  const s = useDraft({ T: 100, p: 101.325 });
  const rs = dir === 'T' ? satFromT(s.n.T) : satFromP(s.n.p);

  const [col, setCol] = useState<Col>('hfg');
  const it = useDraft({ T: 45 });
  const ri = interp(col, it.n.T);
  const trap = psatLinTrap(40, 50, 45);

  const [rowT, setRowT] = useState(100);
  const [by, setBy] = useState<'x' | 'v'>('x');
  const w = useDraft({ x: 0.9, v: 0.25, m: 1 });
  const row = FULL_ROWS.find((r) => r.T === rowT)!;
  const rw = wetSteam(row, by, by === 'x' ? w.n.x : w.n.v);

  const fl = useDraft({ hf: 632.3 });
  const rf = flash(fl.n.hf, LESSON_ROWS.find((r) => r.T === 100)!);

  return (
    <>
      <Sec id="hl-sat" title="끓는점 ↔ 압력 — 포화 온도·포화 압력(IF⁠97)">
        <Presets items={[
          { label: '100 °C', sub: 'TH09 → 101.42 kPa', on: () => { setDir('T'); s.load({ T: 100 }); } },
          { label: '1 atm 101.325 kPa', sub: 'TH09 → 99.97 °C', on: () => { setDir('p'); s.load({ p: 101.325 }); } },
          { label: '60 °C 세정수', sub: 'TH09 캐비테이션 → 19.95 kPa', on: () => { setDir('T'); s.load({ T: 60 }); } },
          { label: '25 °C 물', sub: 'TH09 → 3.170 kPa 에서 끓음', on: () => { setDir('T'); s.load({ T: 25 }); } },
        ]} />
        <fieldset className="conv-box">
          <legend>무엇을 아나요</legend>
          <Seg label="아는 값" value={dir} options={[{ v: 'T', label: '온도 → 압력' }, { v: 'p', label: '압력 → 온도' }]} onChange={setDir} />
          {dir === 'T'
            ? <NumField id="hl-sat-t" label="온도" unit="°C" value={s.d.T} onChange={s.set('T')} />
            : <NumField id="hl-sat-p" label="압력(절대압)" unit="kPa" value={s.d.p} onChange={s.set('p')} />}
        </fieldset>
        {!rs.ok ? <Errors errors={rs.errors} /> : (
          <>
            {dir === 'T'
              ? <Hero label="포화 압력(절대)" value={g(rs.p, 5)} unit="kPa" sub={`${f(rs.p / 1000, 4)} MPa · 게이지압 ${f(rs.p - 101.325, 2)} kPa(대기 101.325 기준)`} testId="hl-sat-out" />
              : <Hero label="포화 온도(끓는점)" value={f(rs.T, 2)} unit="°C" testId="hl-sat-out" />}
            <Steps steps={rs.steps} formula="IAPWS-IF⁠97 region 4: 식 (30) p_s(T), 역식 (31) T_s(p)" />
          </>
        )}
      </Sec>

      <Sec id="hl-tab" title="레슨 증기표와 선형 보간">
        <table className="hl-table">
          <caption className="muted">TH09 가 적은 포화수 값(빈칸 = 레슨에 없는 값, 만들지 않아요)</caption>
          <thead><tr><th scope="col">T °C</th>{COLS.map((c) => <th key={c} scope="col">{COL_LABEL[c]}</th>)}</tr></thead>
          <tbody>
            {LESSON_ROWS.map((r) => (
              <tr key={r.T}><th scope="row">{r.T}</th>{COLS.map((c) => <td key={c}>{r[c] === undefined ? '' : (c.startsWith('v') ? String(r[c]) : f(r[c] as number, 2))}</td>)}</tr>
            ))}
          </tbody>
        </table>
        <p className="muted small">h 는 kJ/kg, v 는 m³/kg.</p>
        <Presets items={[
          { label: '45 °C 의 h_fg', sub: 'TH09 → 2,394.0', on: () => { setCol('hfg'); it.load({ T: 45 }); } },
          { label: '55 °C 의 h_f', sub: 'TH09 q5 → 230.2', on: () => { setCol('hf'); it.load({ T: 55 }); } },
        ]} />
        <fieldset className="conv-box">
          <legend>보간할 값</legend>
          <Seg label="열" value={col} options={COLS.map((c) => ({ v: c, label: COL_LABEL[c] }))} onChange={setCol} cols={5} />
          <NumField id="hl-tab-t" label="온도" unit="°C" value={it.d.T} onChange={it.set('T')} />
        </fieldset>
        {!ri.ok ? <Errors errors={ri.errors} /> : (
          <>
            <Out items={[{ k: `${COL_LABEL[col]} (${f(it.n.T, 2)} °C)`, v: g(ri.y, 5), u: COL_UNIT[col], id: 'hl-tab-out' }]} />
            <Steps steps={ri.steps} formula="y = y₁ + (T − T₁)/(T₂ − T₁) × (y₂ − y₁)" />
          </>
        )}
        <p className="warn small" role="note">
          함정 — 포화 압력은 직선이 아니에요: 40·50 °C 값({f(trap.p1, 3)}·{f(trap.p2, 3)} kPa)으로 45 °C 를 보간하면 {f(trap.lin, 2)} kPa, IF⁠97 은 {f(trap.exact, 3)} kPa(약 {f(trap.err * 100, 0)} % 높게). 압력은 위의 IF⁠97 칸으로 구해요.
        </p>
      </Sec>

      <Sec id="hl-wet" title="습증기 — 건도 x 만큼 섞기">
        <Presets items={[
          { label: '100 °C, x 0.9', sub: 'TH09 → 2,450.0 kJ/kg', on: () => { setRowT(100); setBy('x'); w.load({ x: 0.9 }); } },
          { label: '120 °C 용기 0.5 m³ 에 2 kg', sub: 'TH09 풀이 ① → x 0.280', on: () => { setRowT(120); setBy('v'); w.load({ v: 0.25, m: 2 }); } },
        ]} />
        <fieldset className="conv-box">
          <legend>상태</legend>
          <Seg label="포화 온도(레슨 표에 값이 다 있는 줄)" value={rowT} options={FULL_ROWS.map((r) => ({ v: r.T, label: `${r.T} °C` }))} onChange={setRowT} />
          <Seg label="아는 값" value={by} options={[{ v: 'x', label: '건도 x 를 앎' }, { v: 'v', label: '비체적 v 를 앎' }]} onChange={setBy} />
          <div className="conv-row2">
            {by === 'x'
              ? <NumField id="hl-wet-x" label="건도 x" unit="(0–1)" value={w.d.x} onChange={w.set('x')} />
              : <NumField id="hl-wet-v" label="비체적 v" unit="m³/kg" value={w.d.v} onChange={w.set('v')} />}
            <NumField id="hl-wet-m" label="질량" unit="kg" value={w.d.m} onChange={w.set('m')} />
          </div>
        </fieldset>
        {!rw.ok ? <Errors errors={rw.errors} /> : (
          <>
            <Out items={[
              { k: '건도 x', v: f(rw.x, 4), id: 'hl-wet-x-out' }, { k: '엔탈피 h', v: f(rw.h, 1), u: 'kJ/kg', id: 'hl-wet-h' },
              { k: '증기 / 물', v: `${g(rw.x * w.n.m, 3)} / ${g((1 - rw.x) * w.n.m, 3)}`, u: 'kg' }, { k: '전체 H', v: g(rw.h * w.n.m, 4), u: 'kJ' },
            ]} />
            <Steps steps={rw.steps} formula="h = h_f + x·h_fg,   v = v_f + x(v_g − v_f)" />
          </>
        )}
      </Sec>

      <Sec id="hl-fl" title="플래시 — 뜨거운 물을 대기압 탱크로 빼면">
        <Presets items={[
          { label: '150 °C 포화수 (h_f 632.3)', sub: 'TH09 풀이 ② → 9.4 %', on: () => fl.load({ hf: 632.3 }) },
          { label: '120 °C 포화수 (h_f 503.8)', sub: 'TH09 q6 → 3.8 %', on: () => fl.load({ hf: 503.8 }) },
        ]} />
        <fieldset className="conv-box">
          <legend>들어오는 물 → 100 °C 탱크(101.42 kPa 로 봄)</legend>
          <NumField id="hl-fl-h" label="들어오는 물 엔탈피 h_f" unit="kJ/kg" value={fl.d.hf} onChange={fl.set('hf')} />
        </fieldset>
        {!rf.ok ? <Errors errors={rf.errors} /> : (
          <>
            <Hero label="순간 증기가 되는 몫" value={f(rf.x * 100, 1)} unit="%" testId="hl-fl-out" />
            <Steps steps={rf.steps} formula="교축: h 그대로 → x = (h − h_f) ÷ h_fg (탱크 쪽 값)" />
          </>
        )}
      </Sec>
    </>
  );
}
