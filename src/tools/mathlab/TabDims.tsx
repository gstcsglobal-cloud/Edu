// 탭 — 단위 맞추기 퍼즐(MA06): 카드를 «누르고 → 칸을 누르면» 놓인다(끌기가 아니라 눌러 놓기 — 손가락·키보드 모두).
import { useState } from 'react';
import { g } from './calc';
import { check, PUZZLES, UNITS } from './dims';
import { Steps, Verdict } from './ui';

export default function TabDims() {
  const [pid, setPid] = useState(PUZZLES[0].id);
  const p = PUZZLES.find((z) => z.id === pid)!;
  const [chosen, setChosen] = useState<(string | null)[]>(() => p.slots.map(() => null));
  const [card, setCard] = useState<string | null>(null);
  const [armed, setArmed] = useState<number | null>(null);
  const c = check(p, chosen);

  const pickPuzzle = (id: string) => {
    const z = PUZZLES.find((q) => q.id === id)!;
    setPid(id); setChosen(z.slots.map(() => null)); setCard(null); setArmed(null);
  };
  const place = (slot: number, unit: string) => {
    setChosen((cur) => cur.map((u, i) => (i === slot ? unit : u)));
    setCard(null); setArmed(null);
  };
  const tapSlot = (i: number) => {
    if (card) return place(i, card);
    if (chosen[i]) { setChosen((cur) => cur.map((u, k) => (k === i ? null : u))); setArmed(null); return; }
    setArmed(armed === i ? null : i);
  };
  const tapCard = (u: string) => {
    if (armed !== null) return place(armed, u);
    setCard(card === u ? null : u);
  };
  const free = p.pool.filter((u) => !chosen.includes(u));
  const tgt = UNITS[p.target];

  return (
    <section className="mth-sec" aria-labelledby="mth-d-h">
      <h2 id="mth-d-h" className="mth-h">단위 맞추기 — 양변의 단위가 같아야 식이 맞다</h2>
      <label className="conv-field" htmlFor="mth-d-pick">
        <span className="calc-label">식 고르기</span>
        <select id="mth-d-pick" className="conv-select" value={pid} onChange={(e) => pickPuzzle(e.target.value)}>
          {PUZZLES.map((z) => <option key={z.id} value={z.id}>{z.title} ({z.lesson})</option>)}
        </select>
      </label>
      <p className="muted small" style={{ margin: 0 }}>
        아래 단위 카드를 누른 뒤 빈칸을 누르세요(칸을 먼저 눌러도 돼요). 놓인 칸을 다시 누르면 카드가 돌아와요. 좌변이 <b>{tgt.label}</b> 가 되게 맞춰요.
      </p>
      <div className="mth-eq" aria-label="식">
        <span>{p.formula.split('=')[0].trim()} [{tgt.label}] =</span>
        {p.coef && <span>{p.coef} ×</span>}
        {p.slots.map((s, i) => (
          <span key={s.sym} style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
            {i > 0 && <span aria-hidden="true">{s.power < 0 ? '÷' : '×'}</span>}
            <button type="button" className={`mth-slot${chosen[i] ? ' filled' : ''}${armed === i ? ' armed' : ''}`} onClick={() => tapSlot(i)}
              aria-label={`${s.name} ${s.sym} 칸${s.power === 2 ? ' (제곱)' : ''}: ${chosen[i] ? `${UNITS[chosen[i]!].label} 놓임 — 누르면 빼기` : card ? `${UNITS[card].label} 놓기` : '비어 있음'}`}>
              <span>{s.sym}{Math.abs(s.power) === 2 ? '²' : ''}</span>
              <small>{chosen[i] ? UNITS[chosen[i]!].label : '［　］'}</small>
            </button>
          </span>
        ))}
      </div>
      <div className="mth-cards" role="group" aria-label="단위 카드">
        {free.map((u) => (
          <button key={u} type="button" className="mth-card" aria-pressed={card === u} onClick={() => tapCard(u)}>{UNITS[u].label}</button>
        ))}
        {!free.length && <span className="muted small">카드를 다 놓았어요.</span>}
      </div>
      {c.verdict === 'ok' && <Verdict tone="ok">맞아요 — 차원도, 숫자도 그대로 {tgt.label} 가 나와요.</Verdict>}
      {c.verdict === 'scale' && <Verdict tone="mid">차원은 맞지만 그 단위 숫자를 그대로 넣으면 답이 참값의 <b>{g(c.factor, 4)}배</b>로 나와요 — SI(kg·m·s)로 바꿔 넣어요.</Verdict>}
      {c.verdict === 'dim' && <Verdict tone="bad">차원이 달라요 — 이 단위로는 좌변 {tgt.label} 가 될 수 없어요.</Verdict>}
      {c.verdict !== 'empty' && <Steps steps={c.steps} formula={`${p.formula} → 좌변 ${tgt.label}`} />}
      <div className="mth-btnrow">
        <button type="button" className="btn" onClick={() => pickPuzzle(pid)}>다시</button>
        <button type="button" className="btn" onClick={() => { setChosen([...p.answer]); setCard(null); setArmed(null); }}>정답 보기</button>
      </div>
    </section>
  );
}
