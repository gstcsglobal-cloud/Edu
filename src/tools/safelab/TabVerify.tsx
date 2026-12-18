// 확인 경로 카드(SF02) — 상황을 고르면 «무엇을·누구에게·어떤 표시를» 볼지 단계 카드가 나온다. 눌러서 «확인함»을 표시하고,
// 아래 짧은 자기 점검으로 마무리한다. 카드·문항은 verify.ts(SF02 본문 그대로).
import { useMemo, useState } from 'react';
import { PATHS, buildQuiz, gradeQuiz, pathText, progress } from './verify';
import { rng } from './ppe';
import { ExportBar, ScoreLine, Sec, Seg, SiteFirst } from './ui';

export default function TabVerify() {
  const [pid, setPid] = useState(PATHS[0].id);
  const [checked, setChecked] = useState<Record<string, number[]>>({});
  const path = PATHS.find((p) => p.id === pid)!;
  const on = new Set(checked[pid] ?? []);
  const pr = progress(path, on);
  const toggle = (i: number) => setChecked((c) => {
    const cur = new Set(c[pid] ?? []);
    if (cur.has(i)) cur.delete(i); else cur.add(i);
    return { ...c, [pid]: [...cur] };
  });

  return (
    <>
      <p className="small">숫자를 외우기보다 <b>어디서 확인하나</b>. 상황을 고르고, 카드를 눌러 하나씩 «확인함»으로 바꿔요.</p>
      <Sec id="vf-pick" title="어떤 상황?">
        <Seg label="상황 고르기" value={pid} cols={1} options={PATHS.map((p) => ({ v: p.id, label: p.title }))} onChange={setPid} />
      </Sec>

      <Sec id="vf-cards" title={path.title}>
        <p className="small muted">{path.lead}</p>
        <ol className="sl-vlist">
          {path.steps.map((s, i) => {
            const done = on.has(i);
            return (
              <li key={s.title}>
                <button type="button" className={`sl-vcard${done ? ' on' : ''}`} aria-pressed={done} onClick={() => toggle(i)}>
                  <span className="sl-onum" aria-hidden="true">{done ? '✓' : i + 1}</span>
                  <span className="sl-vbody">
                    <span className={`sl-vkind sl-vk-${s.kind}`}>{s.kind}</span>
                    <b>{s.title}</b>
                    <span className="small">{s.detail}</span>
                    <span className="small muted">{done ? '확인함 — 다시 누르면 지워져요' : '눌러서 확인함'}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="sl-score" aria-live="polite"><b>확인</b> {pr.done} / {pr.total}{pr.all ? ' — 다 봤어요.' : ''}</p>
        <ExportBar name={`확인경로-${path.id}.txt`} text={() => pathText(path)} />
      </Sec>

      <SelfCheck />
      <SiteFirst>법령 숫자는 개정되니 출제·작업 시점 원문으로 확인해요. 이 카드는 «확인 습관» 연습이에요.</SiteFirst>
    </>
  );
}

function SelfCheck() {
  const [seed, setSeed] = useState(() => (Date.now() & 0xffff) + 3);
  const items = useMemo(() => buildQuiz(rng(seed)), [seed]);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [shown, setShown] = useState(false);
  const g = gradeQuiz(items, picks);
  const all = items.every((it) => picks[it.id]);
  const again = () => { setSeed((s) => s + 97); setPicks({}); setShown(false); };

  return (
    <Sec id="vf-quiz" title="자기 점검">
      {items.map((it, k) => (
        <fieldset key={it.id} className={`sl-q${shown ? (picks[it.id] === it.answer ? ' ok' : ' bad') : ''}`}>
          <legend>{k + 1}. {it.q}</legend>
          {it.options.map((o) => {
            const sel = picks[it.id] === o;
            const st = shown ? (o === it.answer ? ' ok' : sel ? ' bad' : '') : '';
            return (
              <button key={o} type="button" aria-pressed={sel} disabled={shown} className={`sl-opt${sel ? ' on' : ''}${st}`}
                onClick={() => setPicks((p) => ({ ...p, [it.id]: o }))}>
                {shown && o === it.answer ? '정답 · ' : shown && sel ? '내 답 · ' : ''}{o}
              </button>
            );
          })}
          {shown && <p className="small sl-why">{picks[it.id] === it.answer ? '맞았어요. ' : '다시 보기: '}{it.why}</p>}
        </fieldset>
      ))}
      <div className="sl-row2">
        {!shown
          ? <button type="button" className="btn btn-primary" disabled={!all} onClick={() => setShown(true)}>채점</button>
          : <button type="button" className="btn btn-primary" onClick={again}>새로 섞어 다시</button>}
        <button type="button" className="btn" onClick={again}>처음부터</button>
      </div>
      {shown && <ScoreLine right={g.right} total={g.total} />}
    </Sec>
  );
}
