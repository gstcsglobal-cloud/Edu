// 자격증 사다리(리드 결정 — 연소·화학): 위험물산업기사 → 가스(산업)기사 → 대기환경기사 → 화공기사 → 기술사.
// 문항의 cert 라벨은 «시험 · 과목» 꼴이라 앞 시험 이름으로 줄을 세운다. 사다리에 없는 시험(다른 과목들)은 그 뒤에
// 등급 순(기능사 → 산업기사 → 기사 → 기술사)으로 선다.
import type { Quiz } from '../content/schema';

export const CERT_LADDER_TEXT = '위험물산업기사 → 가스기사 → 대기환경기사 → 화공기사 → 기술사';

const LADDER: ((exam: string) => boolean)[] = [
  (e) => e.startsWith('위험물산업기사'),
  (e) => e.startsWith('가스산업기사'),
  (e) => e.startsWith('가스기사'),
  (e) => e.startsWith('대기환경기사'),
  (e) => e.startsWith('화공기사'),
  (e) => e.includes('기술사'),
];

/** 사다리 밖 시험의 등급 — 이름 끝으로 가른다(«산업기사»가 «기사»보다 먼저 맞아야 한다). */
export function certGrade(exam: string): number {
  if (exam.endsWith('기능사')) return 0;
  if (exam.endsWith('산업기사')) return 1;
  if (exam.endsWith('기술사')) return 3;
  if (exam.endsWith('기사')) return 2;
  return 4;
}

export function certRank(label: string): number {
  const exam = label.split('·')[0].trim();
  const i = LADDER.findIndex((f) => f(exam));
  return i < 0 ? LADDER.length + certGrade(exam) : i;
}

export interface CertCount { label: string; count: number }

export function certCounts(quizzes: Iterable<Pick<Quiz, 'cert'>>): CertCount[] {
  const m = new Map<string, number>();
  for (const q of quizzes) {
    if (!Array.isArray(q.cert)) continue;
    for (const c of new Set(q.cert)) if (typeof c === 'string' && c.trim()) m.set(c, (m.get(c) ?? 0) + 1);
  }
  return [...m].map(([label, count]) => ({ label, count }))
    .sort((a, b) => certRank(a.label) - certRank(b.label) || a.label.localeCompare(b.label, 'ko'));
}
