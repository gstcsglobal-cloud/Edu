// 파트 한 장 요약 — 연소·화학 #/summary/1 … #/summary/4 · 그 밖의 과목 #/s/<과목>/summary/<n>.
// 인쇄해도 겹치는 고정 요소가 없게(상단 막대는 print 에서 숨김).
import { curriculumOf, getLessonMeta as getLesson } from '../content/load';
import { useSummary } from '../content/useContent';
import { Pending } from '../components/Pending';
import { getSubject, summaryHref } from '../content/subjects';
import { TopBar } from '../components/TopBar';
import { Formula, autoChem } from '../components/Formula';
import { InlineText, RichText } from '../components/RichText';

function LessonChip({ id }: { id: string }) {
  const lesson = getLesson(id);
  return lesson
    ? <a className="sum-chip" href={`#/lesson/${id}`} title={lesson.title}>{id}</a>
    : <span className="sum-chip sum-chip-off" title="준비 중">{id}</span>;
}

export function SummaryPage({ part, subject: subjectId = 'chem' }: { part: number; subject?: string }) {
  const subject = getSubject(subjectId);
  const home = subject ? `#/s/${subject.id}` : '#/';
  const kicker = subject?.title;
  const parts = subject ? curriculumOf(subject.id) : [];
  const meta = parts.find((p) => p.part === part);
  const sum = useSummary(part, subject?.id ?? '');
  const s = subject ? sum.data : undefined;
  const at = parts.findIndex((p) => p.part === part);
  const prev = at > 0 ? parts[at - 1].part : undefined;
  const next = at >= 0 && at < parts.length - 1 ? parts[at + 1].part : undefined;
  const nav = subject && (
    <nav className="sum-nav no-print" aria-label="다른 파트 요약">
      {prev ? <a className="btn" href={summaryHref(subject.id, prev)}>‹ Part {prev}</a> : <span />}
      <button type="button" className="btn" onClick={() => window.print()}>인쇄</button>
      {next ? <a className="btn" href={summaryHref(subject.id, next)}>Part {next} ›</a> : <span />}
    </nav>
  );

  if (!meta) {
    return (
      <main className="page">
        <TopBar title="한 장 요약" back={home} kicker={kicker} />
        <p className="empty">그런 파트는 없어요.{parts.length > 0 && ` Part ${parts[0].part}–${parts[parts.length - 1].part} 중에서 골라 주세요.`}</p>
      </main>
    );
  }

  if (subject && (sum.loading || sum.error)) {
    return (
      <main className="page summary">
        <TopBar title={`Part ${part} 한 장 요약`} back={home} kicker={kicker} />
        <h1 className="sum-title"><span className="part-no">Part {part}</span> {meta.title}</h1>
        <Pending error={sum.error} retry={sum.retry} />
      </main>
    );
  }

  if (!s) {
    return (
      <main className="page summary">
        <TopBar title={`Part ${part} 한 장 요약`} back={home} kicker={kicker} />
        <h1 className="sum-title"><span className="part-no">Part {part}</span> {meta.title}</h1>
        <p className="empty">요약 준비 중이에요. 그동안 레슨을 차례로 보세요.</p>
        {meta.items.length > 0 && <ol className="sum-todo">
          {meta.items.map((it) => <li key={it.no}>{it.no}. {autoChem(it.title)}</li>)}
        </ol>}
        {nav}
      </main>
    );
  }

  return (
    <main className="page summary">
      <TopBar title={`Part ${part} 한 장 요약`} back={home} kicker={kicker} />
      <header className="sum-head">
        <h1 className="sum-title"><span className="part-no">Part {part}</span> {s.title || meta.title}</h1>
        {s.oneLine && <div className="sum-one"><RichText text={s.oneLine} /></div>}
      </header>

      {s.lessons.length > 0 && (
        <section className="sum-sec">
          <h2>레슨별 핵심</h2>
          {s.lessons.map((l) => (
            <article key={l.id} className="sum-lesson">
              <h3>
                {getLesson(l.id) ? <a href={`#/lesson/${l.id}`}>{l.id}</a> : <span>{l.id}</span>}{' '}
                {autoChem(l.title || getLesson(l.id)?.title || '')}
              </h3>
              <ul>{l.points.map((p, i) => <li key={i}><InlineText text={p} /></li>)}</ul>
            </article>
          ))}
        </section>
      )}

      {s.formulas.length > 0 && (
        <section className="sum-sec">
          <h2>외워 둘 식</h2>
          <ul className="sum-formulas">
            {s.formulas.map((f, i) => (
              <li key={i}>
                <div className="formula sum-formula"><Formula text={f.formula} /></div>
                {f.meaning && <p className="sum-meaning"><InlineText text={f.meaning} /></p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {s.numbers.length > 0 && (
        <section className="sum-sec">
          <h2>꼭 알아 둘 숫자</h2>
          <table className="sum-table">
            <colgroup><col className="c1" /><col className="c2" /><col /></colgroup>
            <thead><tr><th scope="col">무엇</th><th scope="col">값</th><th scope="col">조건·출처</th></tr></thead>
            <tbody>
              {s.numbers.map((n, i) => (
                <tr key={i}>
                  <th scope="row"><InlineText text={n.label} /></th>
                  <td className="sum-val"><InlineText text={n.value} /></td>
                  <td className="muted">{n.note ? <InlineText text={n.note} /> : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {s.pitfalls.length > 0 && (
        <section className="sum-sec">
          <h2>자주 틀리는 함정</h2>
          <ul className="sum-pitfalls">{s.pitfalls.map((p, i) => <li key={i}><InlineText text={p} /></li>)}</ul>
        </section>
      )}

      {s.exam.length > 0 && (
        <section className="sum-sec">
          <h2>자격증 연결</h2>
          <ul className="sum-exam">
            {s.exam.map((e, i) => (
              <li key={i}>
                <a className="sum-cert" href={`#/cert/${subject ? `${subject.id}/` : ''}${encodeURIComponent(e.cert)}`}>{e.cert}</a>
                <span className="sum-chips">{e.lessons.map((id) => <LessonChip key={id} id={id} />)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {nav}
    </main>
  );
}
