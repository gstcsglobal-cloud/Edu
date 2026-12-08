// 과목 거르기 칩 — 모든 과목을 가로지르는 화면(복습·용어집·왜?·자격증)에서 «전체 / 과목»을 고른다.
// 칩은 링크(#/glossary/elec 등)라 뒤로 가기·공유가 그대로 된다. 내용이 있는 과목만 보인다.
import { SUBJECTS } from '../content/subjects';

export function SubjectChips({ base, current, has }: { base: string; current?: string; has: (subjectId: string) => boolean }) {
  const list = SUBJECTS.filter((s) => has(s.id) || s.id === current);
  if (list.length < 2 && !current) return null;
  return (
    <nav className="subj-chips" aria-label="과목 거르기">
      <a className={`subj-chip${current ? '' : ' on'}`} href={base} aria-current={current ? undefined : 'page'}>전체</a>
      {list.map((s) => (
        <a key={s.id} className={`subj-chip${current === s.id ? ' on' : ''}`} href={`${base}/${s.id}`} aria-current={current === s.id ? 'page' : undefined}>
          {s.title}
        </a>
      ))}
    </nav>
  );
}
