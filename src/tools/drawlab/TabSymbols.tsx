// 기호 사전(DR06·DR08·DR11·DR01·DR02) — 검색·분류, 그리고 IEC ↔ ANSI 짝 맞추기.
import { useId, useState } from 'react';
import { getLessonMeta } from '../../content/load';
import { CAT_NAME, SYMBOLS, search, symById, type Cat, type Sym } from './symbols';
import { SymbolSvg } from './SymbolSvg';
import { Seg } from './ui';

const CATS: (Cat | 'all')[] = ['all', 'elec', 'sld', 'weld', 'pipe', 'thread', 'view'];

export default function TabSymbols() {
  const [mode, setMode] = useState<'dict' | 'pair'>('dict');
  return (
    <section className="dl-sec" aria-labelledby="dl-sym-h">
      <h2 id="dl-sym-h" className="dl-h">레슨에 나온 기호만 모았어요</h2>
      <Seg label="방식" value={mode} onChange={setMode} options={[{ v: 'dict', label: '사전 검색' }, { v: 'pair', label: 'IEC ↔ ANSI 짝 맞추기' }]} />
      {mode === 'dict' ? <Dict /> : <Pair />}
    </section>
  );
}

function Dict() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Cat | 'all'>('all');
  const id = useId();
  const list = search(q, cat);
  return (
    <>
      <label className="conv-field" htmlFor={id}>
        <span className="calc-label">찾기 (예: b접점, NC, 깃발, 플랜지, 52)</span>
        <input id={id} type="search" className="sim-input dl-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="낱말 입력" />
      </label>
      <div className="dl-chips" role="radiogroup" aria-label="분류">
        {CATS.map((c) => (
          <button key={c} type="button" role="radio" aria-checked={cat === c} className={`dl-chip${cat === c ? ' on' : ''}`} onClick={() => setCat(c)}>
            {c === 'all' ? '전체' : CAT_NAME[c]}
          </button>
        ))}
      </div>
      <p className="small muted" aria-live="polite">{list.length}개</p>
      <ul className="dl-symlist">
        {list.map((s) => <SymCard key={s.id} s={s} />)}
      </ul>
      {list.length === 0 && <p className="small muted">찾는 기호가 없어요. P&ID 기호(밸브 종류·계기 태그)는 P&ID 도구에서 찾아요.</p>}
    </>
  );
}

function SymCard({ s }: { s: Sym }) {
  const pair = s.pair ? symById(s.pair) : undefined;
  const m = getLessonMeta(s.lesson);
  return (
    <li className="dl-symcard">
      <div className="dl-symhead">
        <SymbolSvg id={s.id} label={`${s.sys} ${s.name} 기호`} size={96} />
        {pair && <span className="dl-pairmini"><span className="small muted">{pair.sys}</span><SymbolSvg id={pair.id} label={`${pair.sys} ${pair.name} 기호`} size={64} /></span>}
      </div>
      <p className="dl-symname"><span className="dl-badge">{s.sys}</span> {s.name}</p>
      <p className="small dl-symtext">{s.meaning}</p>
      <a className="small dl-lessonlink" href={`#/lesson/${s.lesson}`}>{s.lesson}{m ? ` ${m.title}` : ''} →</a>
    </li>
  );
}

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

function makePairQ() {
  const pairs = SYMBOLS.filter((s) => s.cat === 'elec' && s.pair);
  const q = pairs[Math.floor(Math.random() * pairs.length)];
  const target = symById(q.pair!)!;
  const pool = SYMBOLS.filter((s) => s.cat === 'elec' && s.sys === target.sys && s.id !== target.id);
  const opts = shuffle([target, ...shuffle(pool).slice(0, 3)]);
  return { q, opts, answer: opts.indexOf(target) };
}

function Pair() {
  const [st, setSt] = useState(makePairQ);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, tried: 0 });
  const { q, opts, answer } = st;
  const target = opts[answer];
  return (
    <div className="dl-sub">
      <div className="dl-row-between">
        <p className="dl-q">이 <b>{q.sys}</b> 기호와 뜻이 같은 <b>{target.sys}</b> 기호는?</p>
        <span className="small muted" aria-live="polite">{score.right} / {score.tried}</span>
      </div>
      <div className="dl-card"><SymbolSvg id={q.id} label={`${q.sys} 기호 (문제)`} size={140} /></div>
      <div className="dl-opts" role="radiogroup" aria-label="보기">
        {opts.map((o, i) => {
          const s2 = pick === null ? '' : i === answer ? ' is-ok' : i === pick ? ' is-bad' : ' is-dim';
          return (
            <button key={o.id} type="button" role="radio" aria-checked={pick === i} className={`dl-opt${s2}`}
              onClick={() => { if (pick === null) { setPick(i); setScore((x) => ({ right: x.right + (i === answer ? 1 : 0), tried: x.tried + 1 })); } }}>
              <SymbolSvg id={o.id} label={`보기 ${i + 1}`} size={110} />
              {pick !== null && <span className="small">{o.name}</span>}
            </button>
          );
        })}
      </div>
      {pick !== null && (
        <p className={`dl-verdict ${pick === answer ? 'is-ok' : 'is-bad'}`} role="status">
          <b>{pick === answer ? '✓ 맞아요. ' : '✗ '}</b>{q.sys} «{q.name}» = {target.sys} «{target.name}». {target.meaning}
        </p>
      )}
      <button type="button" className="btn btn-primary btn-wide" onClick={() => { setSt(makePairQ()); setPick(null); }}>다음 문제 →</button>
      <p className="small muted">정본은 도면 묶음 앞쪽의 범례(LEGEND) 장이에요. 기호가 달라도 단자 번호(13–14 · 21–22)는 실물과 같아요.</p>
    </div>
  );
}
