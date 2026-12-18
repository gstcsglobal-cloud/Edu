// 고장 분기 시뮬레이터 — 화면만. 그래프·진행·채점·보고서는 engine.ts 한 곳, 사례 글은 cases/*.ts.
import { useEffect, useRef, useState } from 'react';
import type { ToolMeta } from '../registry';
import { getLessonMeta } from '../../content/load';
import { InlineText, RichText } from '../../components/RichText';
import { CASES } from './cases';
import {
  choiceOf, choose, debrief, DIFFICULTY_TEXT, getNode, startPlay, takenHere,
  type CaseDef, type ChoiceKind, type DataPanel, type Play,
} from './engine';
import { TrendChart } from './TrendChart';
import './cases.css';

export const meta: ToolMeta = { title: '고장 분기 시뮬레이터', back: '#/s/maint', kicker: '설비 보전·신뢰성' };

const KIND_TEXT: Record<ChoiceKind, string> = {
  evidence: '확인', swap: '교체·변경', guess: '판별 안 됨', fix: '조치', unsafe: '안전 위반',
};

export default function CasesTool() {
  const [caseId, setCaseId] = useState<string | null>(null);
  const c = CASES.find((x) => x.id === caseId);
  return (
    <div className="cs" data-noswipe>
      {c ? <CaseRun key={c.id} c={c} onExit={() => setCaseId(null)} /> : <CaseList onPick={setCaseId} />}
    </div>
  );
}

function CaseList({ onPick }: { onPick: (id: string) => void }) {
  return (
    <>
      <p className="muted small cs-lead">
        고장 하나를 처음부터 끝까지 골라 가며 풀어요. 고를 때마다 시간이 쌓이고, 끝나면 <b>안전 · 시간 · 근거</b>로 채점하고 보고서 초안을 만들어 줘요.
        어떤 길에는 그럴듯한 <b>위험한 지름길</b>이 숨어 있어요.
      </p>
      <ol className="cs-list">
        {CASES.map((c) => (
          <li key={c.id}>
            <button type="button" className="cs-pick" onClick={() => onPick(c.id)}>
              <span className="cs-pick-top">
                <span className="cs-no">{c.no}</span>
                <span className={`cs-diff cs-d${c.difficulty}`}>난이도 {DIFFICULTY_TEXT[c.difficulty]}</span>
              </span>
              <span className="cs-pick-title"><InlineText text={c.title} /></span>
              <span className="cs-pick-sum small muted"><InlineText text={c.summary} /></span>
            </button>
          </li>
        ))}
      </ol>
      <Premise />
    </>
  );
}

function Premise() {
  return (
    <p className="calc-note warn small">
      <b>이 사례의 전제</b>: 모든 설비·사건은 연습용 가상이에요. 숫자는 관련 레슨의 예시 데이터를 그대로 썼고(검사로 대조), «분»은 길을 비교하려는 어림일 뿐 실제 작업 시간이 아니에요.
      판단 순서는 레슨(MN13 트러블슈팅)의 원칙이고, <b>실제 작업은 사이트 절차·제조사 매뉴얼이 우선</b>이에요.
    </p>
  );
}

function CaseRun({ c, onExit }: { c: CaseDef; onExit: () => void }) {
  const [play, setPlay] = useState<Play>(() => startPlay(c));
  const top = useRef<HTMLDivElement>(null);
  const node = getNode(c, play.at);
  const lastStep = play.steps[play.steps.length - 1];
  const last = lastStep ? choiceOf(c, lastStep) : undefined;

  useEffect(() => {
    if (play.steps.length) top.current?.scrollIntoView({ block: 'start' });
  }, [play.steps.length]);

  const restart = () => { setPlay(startPlay(c)); top.current?.scrollIntoView({ block: 'start' }); };

  return (
    <div className="cs-run" ref={top}>
      <div className="cs-head">
        <button type="button" className="btn cs-back" onClick={onExit}>사례 목록</button>
        <span className="cs-meter" aria-label={`지금까지 ${play.steps.length}번 고름, ${play.minutes}분`}>
          {play.steps.length}걸음 · {play.minutes}분
        </span>
      </div>
      <h2 className="cs-title"><span className="cs-no">{c.no}</span> <InlineText text={c.title} /></h2>

      {last && (
        <div className={`cs-fb cs-k-${last.kind}`} role="status" aria-live="polite">
          <p className="cs-fb-head">
            <span className="cs-tag">{KIND_TEXT[last.kind]}</span> <span className="small">+{last.minutes}분</span>
          </p>
          <p className="cs-fb-choice"><b>고른 것</b>: <InlineText text={last.label} /></p>
          <p className="cs-fb-text"><InlineText text={last.feedback} /></p>
        </div>
      )}

      {node.end ? <Debrief c={c} play={play} onRestart={restart} onExit={onExit} /> : (
        <section className="cs-node" aria-label={node.title}>
          <h3 className="cs-node-title">{node.title}</h3>
          <div className="cs-text"><RichText text={node.text} /></div>
          {(node.data ?? []).map((d, i) => <DataBox key={i} d={d} />)}
          <fieldset className="cs-choices">
            <legend>무엇을 할까요?</legend>
            {(node.choices ?? []).map((ch) => {
              const done = takenHere(play, node.id).has(ch.id);
              return (
                <button key={ch.id} type="button" className="cs-choice" onClick={() => setPlay(choose(c, play, ch.id))}>
                  <span className="cs-choice-label"><InlineText text={ch.label} /></span>
                  <span className="cs-choice-meta small muted">약 {ch.minutes}분{done ? ' · 이미 해 본 것' : ''}</span>
                </button>
              );
            })}
          </fieldset>
        </section>
      )}
    </div>
  );
}

function DataBox({ d }: { d: DataPanel }) {
  const hasBefore = (d.readings ?? []).some((r) => r.before !== undefined);
  return (
    <section className="cs-data" aria-label={d.title}>
      <p className="cs-data-title"><InlineText text={d.title} /></p>
      {d.readings && (
        <table className="cs-table">
          <thead>
            <tr>
              <th scope="col">항목</th>
              {hasBefore && <th scope="col">평소</th>}
              <th scope="col">{hasBefore ? '지금' : '값'}</th>
            </tr>
          </thead>
          <tbody>
            {d.readings.map((r, i) => (
              <tr key={i}>
                <th scope="row">
                  <InlineText text={r.label} />
                  {r.note && <span className="cs-note"> (<InlineText text={r.note} />)</span>}
                </th>
                {hasBefore && <td>{r.before ?? '—'}{r.before !== undefined && r.unit ? <span className="cs-unit"> {r.unit}</span> : ''}</td>}
                <td><b><InlineText text={r.now} /></b>{r.unit ? <span className="cs-unit"> {r.unit}</span> : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {d.trend && <TrendChart t={d.trend} />}
      {d.note && <p className="small muted cs-data-note"><InlineText text={d.note} /></p>}
    </section>
  );
}

function Debrief({ c, play, onRestart, onExit }: { c: CaseDef; play: Play; onRestart: () => void; onExit: () => void }) {
  const d = debrief(c, play);
  const [copied, setCopied] = useState<'' | 'ok' | 'fail'>('');
  const pre = useRef<HTMLPreElement>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(d.report);
      setCopied('ok');
    } catch {
      // 클립보드를 못 쓰면 글을 골라 두어 손으로 복사하게 한다
      const el = pre.current;
      if (el) {
        const r = document.createRange();
        r.selectNodeContents(el);
        const s = window.getSelection();
        s?.removeAllRanges(); s?.addRange(r);
      }
      setCopied('fail');
    }
  };
  const tone = d.outcome.kind === 'solved' ? 'ok' : d.outcome.kind === 'unsafe' ? 'bad' : 'mid';
  const OUT_TEXT = { solved: '해결', partial: '부분 해결', unsafe: '안전 실패' } as const;

  return (
    <section className="cs-debrief" aria-label="결과">
      <div className={`cs-out cs-out-${tone}`}>
        <p className="cs-out-kind">{OUT_TEXT[d.outcome.kind]}</p>
        <h3 className="cs-out-title"><InlineText text={d.outcome.title} /></h3>
        <p><InlineText text={getNode(c, play.at).text} /></p>
        <p className="small"><InlineText text={d.outcome.text} /></p>
      </div>

      <div className="cs-scores">
        <div className={`cs-score ${d.safety.pass ? 'cs-pass' : 'cs-fail'}`}>
          <p className="cs-score-k">안전</p>
          <p className="cs-score-v">{d.safety.pass ? '통과' : '실패'}</p>
        </div>
        <div className="cs-score">
          <p className="cs-score-k">시간</p>
          <p className="cs-score-v">{d.safety.pass ? `${d.efficiency.score}점` : '—'}</p>
        </div>
        <div className="cs-score">
          <p className="cs-score-k">근거</p>
          <p className="cs-score-v">{d.evidence.score}점</p>
        </div>
      </div>
      <ul className="cs-score-notes small">
        <li><b>안전</b> — <InlineText text={d.safety.text} /></li>
        <li><b>시간</b> — <InlineText text={d.efficiency.text} /></li>
        <li><b>근거</b> — <InlineText text={d.evidence.text} /></li>
      </ul>

      <h3 className="cs-h">지나온 길</h3>
      <ol className="cs-path">
        {d.path.map((s, i) => (
          <li key={i} className={`cs-k-${s.kind}`}>
            <span className="cs-tag">{KIND_TEXT[s.kind]}</span> <span className="small muted">{s.title} · {s.minutes}분</span>
            <br /><InlineText text={s.label} />
          </li>
        ))}
      </ol>

      <h3 className="cs-h">보고서 초안</h3>
      <p className="small muted cs-rep-lead">MN14·L35 뼈대예요. 고른 길에서 나온 줄만 들어가요 — 빈 칸은 «하지 않은 일»이에요.</p>
      <pre className="cs-report" ref={pre}>{d.report}</pre>
      <button type="button" className="btn btn-wide" onClick={copy}>보고서 초안 복사</button>
      {copied && (
        <p className="small muted" role="status">{copied === 'ok' ? '복사했어요.' : '자동 복사가 막혀 있어요 — 글을 골라 두었으니 길게 눌러 복사해 주세요.'}</p>
      )}

      <div className="cs-again">
        <button type="button" className="btn btn-primary" onClick={onRestart}>이 사례 다시 하기</button>
        <button type="button" className="btn" onClick={onExit}>다른 사례</button>
      </div>

      <Premise />

      <section className="tools" aria-label="관련 레슨">
        <p className="tools-head">관련 레슨</p>
        <div className="tool-grid">
          {c.lessons.map((id) => {
            const m = getLessonMeta(id);
            if (!m) return null;
            return (
              <a key={id} className="tool-tile" href={`#/lesson/${id}`}>
                <span className="tool-ico" aria-hidden="true">{id.replace(/\d+$/, '')}</span>
                <span className="tool-name">{id} {m.title}</span>
              </a>
            );
          })}
        </div>
      </section>
    </section>
  );
}
