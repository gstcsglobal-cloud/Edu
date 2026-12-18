// 대응 분기 화면 — 누출(SF07)·비상(SF14) 두 탭이 같이 쓴다. 그래프·진행은 사례 엔진(drill.ts → cases/engine.ts),
// 화면은 안전 실험실 모양. 선택지 자리는 판마다 섞는다(바른 답이 늘 첫 줄이 아니게).
import { useEffect, useMemo, useRef, useState } from 'react';
import { getLessonMeta } from '../../content/load';
import {
  KIND_LABEL, choose, drillResult, drillText, getNode, startPlay,
  type DrillDef, type DrillNode, type Play,
} from './drill';
import { rng, shuffle } from './ppe';
import { ExportBar, ScoreLine, Sec, Seg } from './ui';

export default function TabDrill({ drills, intro }: { drills: readonly DrillDef[]; intro: string }) {
  const [id, setId] = useState(drills[0].id);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const d = drills.find((x) => x.id === id)!;
  return (
    <>
      <p className="sl-site" role="note"><b>사이트 절차·제조사 매뉴얼이 우선</b>이에요. {intro}</p>
      <Sec id="dr-pick" title="어떤 상황?">
        <Seg label="상황 고르기" value={id} cols={1} options={drills.map((x) => ({ v: x.id, label: `${x.no}. ${x.title}` }))} onChange={setId} />
      </Sec>
      <Run key={d.id} d={d} onEnd={(ok) => setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }))} />
      <ScoreLine right={score.right} total={score.total} label="안전하게 해결한 판" />
    </>
  );
}

function Run({ d, onEnd }: { d: DrillDef; onEnd: (solvedSafely: boolean) => void }) {
  const [play, setPlay] = useState<Play>(() => startPlay(d));
  const [seed, setSeed] = useState(() => (Date.now() & 0xffff) + 11);
  const top = useRef<HTMLDivElement>(null);
  const node = getNode(d, play.at) as DrillNode;
  const step = play.steps.length;
  const opts = useMemo(() => shuffle(node.choices ?? [], rng(seed + step * 13)), [node, seed, step]);
  const last = play.steps.length ? play.steps[play.steps.length - 1] : undefined;
  const lastCh = last ? getNode(d, last.node).choices?.find((c) => c.id === last.choice) : undefined;
  const ended = !!node.end;

  useEffect(() => {
    if (ended) {
      const r = drillResult(d, play);
      onEnd(r.safe && r.end.kind === 'solved');
    }
    // 끝에 닿을 때 한 번만 센다
  }, [ended]);
  useEffect(() => { if (step) top.current?.scrollIntoView({ block: 'nearest' }); }, [step]);

  const restart = () => { setPlay(startPlay(d)); setSeed((s) => s + 31); };

  return (
    <div className="sl-sec" ref={top}>
      <p className="small muted">{d.summary}</p>
      {lastCh && (
        <div className={`sl-dfb sl-dk-${lastCh.kind}`} role="status" aria-live="polite">
          <p className="sl-dtag">{KIND_LABEL[lastCh.kind]}</p>
          <p className="small"><b>고른 것</b>: {lastCh.label}</p>
          <p>{lastCh.feedback}</p>
        </div>
      )}
      {!ended ? (
        <section className="sl-dnode" aria-labelledby="dr-node-h">
          <h2 id="dr-node-h" className="sl-h">{step + 1}. {node.title}</h2>
          <p>{node.text}</p>
          <fieldset className="sl-q">
            <legend>무엇을 할까요?</legend>
            {opts.map((c) => (
              <button key={c.id} type="button" className="sl-opt" onClick={() => setPlay(choose(d, play, c.id))}>{c.label}</button>
            ))}
          </fieldset>
        </section>
      ) : <End d={d} play={play} onRestart={restart} />}
    </div>
  );
}

function End({ d, play, onRestart }: { d: DrillDef; play: Play; onRestart: () => void }) {
  const r = drillResult(d, play);
  const tone = !r.safe ? 'bad' : r.end.kind === 'solved' ? 'ok' : 'mid';
  return (
    <section className="sl-dend" aria-label="결과">
      <div className={`sl-dout sl-do-${tone}`}>
        <p className="sl-dtag">{!r.safe ? '안전 실패' : r.end.kind === 'solved' ? '해결' : '부분 해결'}</p>
        <h2 className="sl-h">{r.end.title}</h2>
        <p>{r.end.text}</p>
        {r.end.why && <p className="small"><b>왜?</b> {r.end.why}</p>}
        <p className="small">{r.summary}</p>
      </div>
      <p className="sl-h3">지나온 길</p>
      <ol className="sl-list">
        {r.path.map((s, i) => <li key={i} className={s.kind === 'unsafe' ? 'bad' : s.kind === 'fix' ? 'ok' : ''}><b>[{KIND_LABEL[s.kind]}]</b> {s.title} — {s.label}</li>)}
      </ol>
      <p className="sl-h3">근거 레슨</p>
      <div className="sl-see">
        {r.end.lessons.map((id) => {
          const m = getLessonMeta(id);
          return <a key={id} className="sl-see-link" href={`#/lesson/${id}`}><b>{id}</b><span className="muted small"> — {m?.title ?? ''}</span></a>;
        })}
      </div>
      <button type="button" className="btn btn-primary btn-wide" onClick={onRestart}>이 상황 다시 하기</button>
      <ExportBar name={`${d.id}.txt`} text={() => drillText(d, r)} />
    </section>
  );
}
