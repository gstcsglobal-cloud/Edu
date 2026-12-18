// 순서 맞추기 카드 — 섞인 카드를 순서대로 누르면 줄이 쌓이고, 확인하면 자리마다 맞았는지 보인다. 덱·채점은 order.ts.
import { useMemo, useState } from 'react';
import { DECKS, checkOrder, type OrderResult } from './order';
import { rng, shuffle } from './ppe';
import { Sec, SiteFirst, ScoreLine } from './ui';

export default function TabOrder() {
  const [di, setDi] = useState(0);
  const [seed, setSeed] = useState(() => (Date.now() & 0xffff) + 7);
  const [seq, setSeq] = useState<string[]>([]);
  const [res, setRes] = useState<OrderResult | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const deck = DECKS[di];
  const cards = useMemo(() => {
    // 섞은 결과가 정답과 같으면 한 번 더 섞는다(문제가 안 되니까)
    let s = shuffle(deck.steps, rng(seed + di));
    if (s.join() === deck.steps.join()) s = [...s.slice(1), s[0]];
    return s;
  }, [deck, seed, di]);

  const go = (k: number) => { setDi(k); setSeq([]); setRes(null); };
  const tap = (c: string) => { if (res) return; setSeq((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c])); };
  const check = () => {
    const r = checkOrder(deck, seq);
    setRes(r);
    setScore((x) => ({ right: x.right + (r.perfect ? 1 : 0), total: x.total + 1 }));
  };

  return (
    <>
      <Sec id="od-pick" title="어떤 절차?">
        <label className="sl-field"><span className="calc-label">절차 고르기</span>
          <select className="sim-input" value={di} onChange={(e) => go(Number(e.target.value))}>
            {DECKS.map((d, k) => <option key={d.id} value={k}>{d.title} ({d.lesson})</option>)}
          </select>
        </label>
      </Sec>
      <Sec id="od-cards" title={deck.title}>
        <p className="small">카드를 <b>첫 단계부터</b> 차례로 눌러요. 다시 누르면 빠져요.</p>
        <div className="sl-cards">
          {cards.map((c) => {
            const k = seq.indexOf(c);
            return (
              <button key={c} type="button" className={`sl-ocard${k >= 0 ? ' on' : ''}`} aria-pressed={k >= 0} onClick={() => tap(c)} disabled={!!res}>
                <span className="sl-onum" aria-hidden="true">{k >= 0 ? k + 1 : ''}</span><span>{c}</span>
              </button>
            );
          })}
        </div>
        <p className="sl-h3">내 순서</p>
        <ol className="sl-list sl-seq">
          {seq.map((c, k) => (
            <li key={c} className={res ? (res.at[k] ? 'ok' : 'bad') : ''}>
              {c}{res && <b> — {res.at[k] ? '맞음' : `바른 자리: ${deck.steps[k]}`}</b>}
            </li>
          ))}
          {seq.length === 0 && <li className="muted">아직 없음</li>}
        </ol>
        <div className="sl-row2">
          {!res ? (
            <button type="button" className="btn btn-primary" disabled={seq.length !== deck.steps.length} onClick={check}>확인</button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => { setSeed((s) => s + 13); setSeq([]); setRes(null); }}>다시 섞기</button>
          )}
          <button type="button" className="btn" onClick={() => go((di + 1) % DECKS.length)}>다음 절차</button>
        </div>
        {res && (
          <div aria-live="polite">
            <p><b>{res.perfect ? '순서가 모두 맞았어요.' : `${res.right} / ${res.total} 자리가 맞았어요.`}</b></p>
            <p className="small">바른 순서: {deck.steps.join(' → ')}</p>
            <p className="small">{deck.why}</p>
          </div>
        )}
        <ScoreLine label="완벽한 판" right={score.right} total={score.total} />
      </Sec>
      <SiteFirst>실제 단계·세부는 사이트 절차가 정해요 — 이 카드는 «순서의 생각»만 연습해요.</SiteFirst>
    </>
  );
}
