// 투상 퍼즐(DR01) — 등각도를 돌려 보고, 제3각법 평면도·우측면도를 보기 중에서 고른다.
import { useMemo, useState } from 'react';
import { PUZZLE_COUNT, makePuzzle, optionWhy, project, rotateZ } from './proj';
import { IsoSvg, ProjSymbol, ViewSvg } from './ui';

const LETTER = ['가', '나', '다', '라'];

export default function TabProj() {
  const [idx, setIdx] = useState(0);
  const [rot, setRot] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, tried: 0 });
  const p = useMemo(() => makePuzzle(idx), [idx]);
  const m = p.model;
  const shown = useMemo(() => rotateZ(m, rot), [m, rot]);
  const front = useMemo(() => {
    // 원래 모형의 앞면 가운데에서 바깥(−y) 쪽 — 돌린 만큼 같이 돌린다
    let x = m.W / 2, y = 0, dx = 0, dy = -1, D = m.D, W = m.W;
    for (let i = 0; i < rot; i++) { [x, y] = [D - y, x]; [dx, dy] = [-dy, dx]; [W, D] = [D, W]; }
    return { x, y, dx, dy };
  }, [m, rot]);
  const fv = useMemo(() => project(m, 'front'), [m]);
  const askName = p.ask === 'top' ? '평면도' : '우측면도';
  const answered = pick !== null;

  const choose = (i: number) => {
    if (answered) return;
    setPick(i);
    setScore((s) => ({ right: s.right + (i === p.answer ? 1 : 0), tried: s.tried + 1 }));
  };
  const go = (d: number) => { setIdx((i) => (i + d + PUZZLE_COUNT) % PUZZLE_COUNT); setRot(0); setPick(null); };

  return (
    <section className="dl-sec" aria-labelledby="dl-proj-h">
      <div className="dl-row-between">
        <h2 id="dl-proj-h" className="dl-h">퍼즐 {idx + 1} / {PUZZLE_COUNT} · {m.name}</h2>
        <span className="small muted" aria-live="polite">맞힘 {score.right} / {score.tried}</span>
      </div>

      <figure className="dl-fig dl-isobox">
        <IsoSvg model={shown} rot={rot} front={front} />
        <figcaption className="small muted">블록 한 칸 = 정육면체. 주황 화살표 쪽이 «정면»이에요.</figcaption>
      </figure>
      <div className="dl-btnrow">
        <button type="button" className="btn" onClick={() => setRot((r) => (r + 3) % 4)}>↺ 왼쪽으로 돌리기</button>
        <button type="button" className="btn" onClick={() => setRot((r) => (r + 1) % 4)}>오른쪽으로 돌리기 ↻</button>
      </div>

      <div className="dl-ask">
        <ProjSymbol kind="third" />
        <p className="dl-ask-text"><b>제3각법</b> 도면이에요. 정면도는 아래와 같아요. <b>{askName}</b>는 어느 것일까요?</p>
      </div>
      <figure className="dl-fig dl-given">
        <ViewSvg view={fv} title="주어진 정면도" />
        <figcaption className="small muted">정면도(주어짐)</figcaption>
      </figure>

      <div className="dl-opts" role="radiogroup" aria-label={`${askName} 보기`}>
        {p.options.map((o, i) => {
          const state = !answered ? '' : i === p.answer ? ' is-ok' : i === pick ? ' is-bad' : ' is-dim';
          return (
            <button key={i} type="button" role="radio" aria-checked={pick === i} className={`dl-opt${state}`} onClick={() => choose(i)}>
              <span className="dl-opt-l">{LETTER[i]}</span>
              <ViewSvg view={o.view} cell={18} title={`보기 ${LETTER[i]}`} />
              {answered && (i === p.answer || i === pick) && <span className="dl-opt-tag small">{i === p.answer ? '정답' : '고른 것'}</span>}
            </button>
          );
        })}
      </div>

      {answered && (
        <>
          <p className={`dl-verdict ${pick === p.answer ? 'is-ok' : 'is-bad'}`} role="status">
            <b>{pick === p.answer ? '✓ ' : '✗ '}</b>{optionWhy(p.options[pick!].tag, p.ask)}
          </p>
          <ThreeViews m={m} />
        </>
      )}

      <div className="dl-btnrow">
        <button type="button" className="btn" onClick={() => go(-1)}>← 이전 퍼즐</button>
        <button type="button" className="btn btn-primary" onClick={() => go(1)}>다음 퍼즐 →</button>
      </div>
    </section>
  );
}

/** 정답 배치 — 제3각법: 평면도 위, 우측면도 오른쪽 (폭·높이 줄이 맞는다) */
function ThreeViews({ m }: { m: ReturnType<typeof makePuzzle>['model'] }) {
  const cell = Math.min(20, Math.floor(300 / (m.W + m.D + 1)));
  const f = project(m, 'front'), t = project(m, 'top'), r = project(m, 'right');
  return (
    <figure className="dl-fig">
      <div className="dl-three" style={{ gridTemplateColumns: `${m.W * cell + 12}px ${m.D * cell + 12}px` }}>
        <div className="dl-three-cell"><ViewSvg view={t} cell={cell} title="평면도" /><span className="small muted">평면도</span></div>
        <div />
        <div className="dl-three-cell"><ViewSvg view={f} cell={cell} title="정면도" /><span className="small muted">정면도</span></div>
        <div className="dl-three-cell"><ViewSvg view={r} cell={cell} title="우측면도" /><span className="small muted">우측면도</span></div>
      </div>
      <figcaption className="small muted">제3각법 배치 — 정면도와 평면도는 가로 폭이, 정면도와 우측면도는 높이가 줄을 맞춰요. 파선 = 숨은선.</figcaption>
    </figure>
  );
}
