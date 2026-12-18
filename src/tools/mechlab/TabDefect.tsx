// 탭 — 결함 카드 맞히기(MD22). 문제·보기 섞기·채점은 defect.ts, 그림은 DefectSvg.tsx.
import { useState } from 'react';
import { DEFECTS, addScore, defectOf, grade, makeDeck, rng, type Defect, type DefectId, type Question, type Score } from './defect';
import { DefectSvg } from './DefectSvg';
import { Seg } from './ui';

function Explain({ d }: { d: Defect }) {
  return (
    <dl className="ml-dec ml-defect-dl">
      <div><dt>무엇</dt><dd>{d.what}</dd></div>
      <div><dt>어디</dt><dd>{d.where === '속' ? '속에 숨은 결함 — 겉이 예뻐도 안 보여요' : d.where === '겉' ? '겉에서 보이는 결함' : '스테인리스 용접부 겉'}</dd></div>
      {d.cause && <div><dt>흔한 원인</dt><dd>{d.cause}</dd></div>}
      {d.check && <div><dt>잘 보이는 검사</dt><dd>{d.check}</dd></div>}
      {d.note && <div><dt>덧붙임</dt><dd>{d.note}</dd></div>}
    </dl>
  );
}

const newDeck = () => makeDeck(rng((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0));

export function TabDefect() {
  const [mode, setMode] = useState<'quiz' | 'cards'>('quiz');
  const [deck, setDeck] = useState<Question[]>(newDeck);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<DefectId | null>(null);
  const [score, setScore] = useState<Score>({ right: 0, done: 0, total: DEFECTS.length });
  const [best, setBest] = useState<number | null>(null);
  const q = deck[i];
  const finished = i >= deck.length;

  const choose = (id: DefectId) => {
    if (pick) return;
    setPick(id);
    setScore((s) => addScore(s, grade(q, id)));
  };
  const next = () => {
    setPick(null);
    const ni = i + 1;
    if (ni >= deck.length) setBest((b) => Math.max(b ?? 0, score.right));
    setI(ni);
  };
  const restart = () => { setDeck(newDeck()); setI(0); setPick(null); setScore({ right: 0, done: 0, total: DEFECTS.length }); };

  return (
    <section className="ml-sec" aria-labelledby="ml-defect-h">
      <h2 id="ml-defect-h" className="ml-h">결함 카드 맞히기 — 그림을 보고 이름 고르기</h2>
      <Seg label="방식" value={mode} onChange={setMode} options={[{ v: 'quiz', label: '맞히기' }, { v: 'cards', label: '카드 모아 보기' }]} />
      <p className="muted small">사진 대신 손으로 그린 그림이에요 — 크기·모양은 알아보기 쉽게 과장했어요. 실제 판정은 자격 있는 사람이 정해진 기준으로 해요(MD22).</p>

      {mode === 'quiz' && !finished && (
        <>
          <p className="small ml-defect-score" aria-live="polite"><b>{i + 1} / {deck.length}</b> 번째 카드 · 점수 {score.right} / {score.done}</p>
          <figure className="ml-fig">
            <DefectSvg id={q.id} />
            <figcaption className="muted small">{defectOf(q.id).view} — 화살표 자리의 결함은?</figcaption>
          </figure>
          <div className="ml-defect-opts" role="group" aria-label="보기">
            {q.options.map((o) => {
              const isAns = o === q.id;
              const state = !pick ? '' : isAns ? ' right' : o === pick ? ' wrong' : ' dim';
              return (
                <button key={o} type="button" className={`ml-defect-opt${state}`} disabled={!!pick && !isAns && o !== pick} aria-pressed={pick === o} onClick={() => choose(o)}>
                  {pick && isAns ? '✓ ' : pick && o === pick ? '✗ ' : ''}{defectOf(o).name}
                </button>
              );
            })}
          </div>
          {pick && (
            <div className={`ml-verdict ml-defect-res ${pick === q.id ? 'ml-good' : 'ml-bad'}`} role="status">
              <p className="ml-p"><b>{pick === q.id ? '맞아요!' : `아쉬워요 — 정답은 «${defectOf(q.id).name}»`}</b></p>
              <Explain d={defectOf(q.id)} />
              {pick !== q.id && <p className="small ml-p">고른 «{defectOf(pick).name}»: {defectOf(pick).what}</p>}
              <p className="small ml-p"><a href="#/lesson/MD22">MD22 용접 결함 카드에서 다시 보기</a></p>
              <button type="button" className="btn btn-primary btn-wide" onClick={next}>{i + 1 < deck.length ? '다음 카드' : '결과 보기'}</button>
            </div>
          )}
        </>
      )}

      {mode === 'quiz' && finished && (
        <div className="ml-verdict ml-defect-res ml-good" role="status">
          <p className="ml-p"><b>{score.right} / {score.total}</b> 맞혔어요{best !== null ? ` · 이번 접속 최고 ${best}` : ''}</p>
          <p className="small ml-p">{score.right === score.total ? '모든 카드를 맞혔어요. 다음은 «이 결함은 어떤 검사로 잘 보이나»까지 떠올려 봐요.' : '틀린 카드는 «카드 모아 보기»에서 원인·검사와 함께 다시 봐요.'}</p>
          <button type="button" className="btn btn-primary btn-wide" onClick={restart}>새로 섞어 다시</button>
        </div>
      )}

      {mode === 'cards' && (
        <ul className="ml-defect-cards">
          {DEFECTS.map((d) => (
            <li key={d.id} className="ml-defect-card">
              <h3 className="ml-h3">{d.name} <span className="muted small">· {d.where}</span></h3>
              <figure className="ml-fig">
                <DefectSvg id={d.id} label={`${d.name} — ${d.view}`} />
                <figcaption className="muted small">{d.view}</figcaption>
              </figure>
              <Explain d={d} />
            </li>
          ))}
        </ul>
      )}

      <div className="ml-defect-ndt">
        <h3 className="ml-h3">비파괴 검사 한 줄 정리(MD22)</h3>
        <ul className="small">
          <li>육안(VT): 모든 검사의 시작 — 언더컷·기공·균열·크기·덧살.</li>
          <li>침투 탐상(PT): 표면에 열린 금. 스테인리스·비철도 돼요. 속은 못 봐요.</li>
          <li>자분 탐상(MT): 표면·바로 아래 금. 자석에 붙는 탄소강만 — 304·316 같은 오스테나이트계 스테인리스는 안 돼요.</li>
          <li>방사선 투과(RT): 기공·슬래그처럼 부피 있는 결함.</li>
          <li>초음파 탐상(UT): 융합 불량·균열처럼 납작한 결함.</li>
        </ul>
        <p className="muted small">«이 방법으로 못 보는 결함은 무엇인가»를 함께 적어요.</p>
      </div>
    </section>
  );
}
