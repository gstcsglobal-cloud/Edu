// 파트 한 장 요약 읽기 — 연소·화학 src/content/summaries/P1.json … P4.json · 그 밖의 과목 src/content/subjects/<id>/summaries/P<n>.json.
// 파일이 없거나(아직 집필 중) 형식이 어긋나도 화면은 떠야 한다: 없으면 undefined → «요약 준비 중».
// 빠진 배열 필드는 빈 배열로 채워 화면이 한 칸이 비어도 나머지는 보이게 한다.
import type { PartSummary } from '../content/schema';

const mods = import.meta.glob(['../content/summaries/P*.json', '../content/subjects/*/summaries/P*.json'], { eager: true, import: 'default' }) as Record<string, unknown>;

const arr = <T>(v: unknown, ok: (x: unknown) => x is T): T[] => (Array.isArray(v) ? v.filter(ok) : []);
const isStr = (x: unknown): x is string => typeof x === 'string';
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object';

export function normalizeSummary(raw: unknown, part: number): PartSummary | undefined {
  if (!isObj(raw)) return undefined;
  const lessons = arr(raw.lessons, isObj)
    .filter((l) => isStr(l.id))
    .map((l) => ({ id: l.id as string, title: isStr(l.title) ? l.title : '', points: arr(l.points, isStr) }));
  const formulas = arr(raw.formulas, isObj)
    .filter((f) => isStr(f.formula))
    .map((f) => ({ formula: f.formula as string, meaning: isStr(f.meaning) ? f.meaning : '' }));
  const numbers = arr(raw.numbers, isObj)
    .filter((n) => isStr(n.label) && (isStr(n.value) || typeof n.value === 'number'))
    .map((n) => ({ label: n.label as string, value: String(n.value), ...(isStr(n.note) ? { note: n.note } : {}) }));
  const exam = arr(raw.exam, isObj)
    .filter((e) => isStr(e.cert))
    .map((e) => ({ cert: e.cert as string, lessons: arr(e.lessons, isStr) }));
  return {
    part,
    title: isStr(raw.title) ? raw.title : '',
    oneLine: isStr(raw.oneLine) ? raw.oneLine : '',
    lessons, formulas, numbers, pitfalls: arr(raw.pitfalls, isStr), exam,
  };
}

// 열쇠 = "<과목 id>/<파트>" (chem 은 옛 자리 summaries/ 에서)
const byKey = new Map<string, PartSummary>();
for (const [path, v] of Object.entries(mods)) {
  const m = /(?:\/subjects\/([^/]+))?\/summaries\/P(\d+)\.json$/.exec(path);
  if (!m) continue;
  const n = Number(m[2]);
  if (!(n >= 1)) continue;
  const s = normalizeSummary(v, n);
  if (s) byKey.set(`${m[1] ?? 'chem'}/${n}`, s);
}

export function getSummary(part: number, subjectId = 'chem'): PartSummary | undefined { return byKey.get(`${subjectId}/${part}`); }
export function hasSummary(part: number, subjectId = 'chem'): boolean { return byKey.has(`${subjectId}/${part}`); }
