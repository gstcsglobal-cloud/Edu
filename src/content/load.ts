// 레슨·용어집 읽기 — 파일이 하나도 없거나 일부만 있어도 화면이 떠야 한다.
// import.meta.glob 은 «맞는 파일이 없으면 빈 객체»라서 용어집도 glob 으로 읽는다(파일이 없어도 빌드가 깨지지 않게).
import type { GlossaryEntry, Lesson, Quiz } from './schema';
import { normalizeGlossary } from '../lib/glossary';

export interface CurriculumItem { no: number; part: 1 | 2 | 3 | 4; title: string }
export interface CurriculumPart { part: 1 | 2 | 3 | 4; title: string; items: CurriculumItem[] }

const PART_TITLES: Record<1 | 2 | 3 | 4, string> = { 1: '기초', 2: '핵심', 3: '연소 공학', 4: '현장 적용' };

const TITLES: string[] = [
  // Part 1 (1–7)
  '물질과 혼합물', '원자와 분자', '원소기호와 화학식', '물질의 상태', '물리 변화와 화학 변화', '질량 보존', '화학 반응식 맞추기',
  // Part 2 (8–17)
  '몰', '기체 법칙과 22.4 L', '부피비=분자수비(LPM)', '화학량론', '발열 반응과 결합 에너지', '열과 온도(비열·발열량)',
  '반응 속도(아레니우스)', '평형과 해리', '산화·환원', '산과 염기',
  // Part 3 (18–28)
  '연소 삼각형과 3T', '발열량 HHV/LHV와 LNG 조성', '이론 산소량·이론 공기량', '공기비 λ와 당량비 φ',
  '단열 화염 온도(공기 vs 순산소)', 'N2 희석', '불완전 연소와 CO', '연소 한계(LFL/UFL/LOC)',
  '반응 메커니즘(GRI-Mech·CHEMKIN)', 'NOx', 'PFC(CF4·NF3) 분해',
  // Part 4 (29–35)
  'MFC와 단위(LPM·SLM·표준상태·영점)', '배기 측정(ppm·wet/dry·희석 보정)', '산소 기준 보정',
  '사례: N2 200 LPM·저화력·CO 1000 ppm', '사례: CDA 차단 시 CO 감소', '안전(LNG 누설·LEL·리크 테스트·인터록)', '트러블슈팅 보고서 쓰기',
];

// 35강 확정(사용자 결정 — 처음 목록은 «34»라 했지만 Part 3 제목이 11개라 버리지 않고 35강으로 간다).
// Part 3 = 18–28, Part 4 = 29–35. 레슨 JSON 의 no 가 다르면 그 레슨 제목이 그 자리에 우선 보인다.
const PART_SIZES = [7, 10, 11, 7];
function partOf(no: number): 1 | 2 | 3 | 4 {
  let acc = 0;
  for (let p = 0; p < PART_SIZES.length; p++) { acc += PART_SIZES[p]; if (no <= acc) return (p + 1) as 1 | 2 | 3 | 4; }
  return 4;
}
export const CURRICULUM_COUNT = TITLES.length;

export const CURRICULUM: CurriculumPart[] = ([1, 2, 3, 4] as const).map((part) => ({
  part,
  title: PART_TITLES[part],
  items: TITLES.map((title, i) => ({ no: i + 1, part: partOf(i + 1), title })).filter((it) => it.part === part),
}));

function isLessonLike(v: unknown): v is Lesson {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return typeof o.id === 'string' && typeof o.no === 'number' && Array.isArray(o.cards) && Array.isArray(o.quiz);
}

const lessonMods = import.meta.glob('./lessons/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;

export const lessons: Lesson[] = Object.entries(lessonMods)
  .filter(([path, v]) => {
    if (isLessonLike(v)) return true;
    console.warn(`[chem-lab] 레슨 형식이 아니어서 건너뜀: ${path}`);
    return false;
  })
  .map(([, v]) => v as Lesson)
  .sort((a, b) => a.no - b.no);

const lessonById = new Map(lessons.map((l) => [l.id, l]));
const lessonByNo = new Map(lessons.map((l) => [l.no, l]));

export function getLesson(id: string): Lesson | undefined { return lessonById.get(id); }
export function getLessonByNo(no: number): Lesson | undefined { return lessonByNo.get(no); }
export function nextLesson(id: string): Lesson | undefined {
  const i = lessons.findIndex((l) => l.id === id);
  return i >= 0 ? lessons[i + 1] : undefined;
}

// 용어집은 glossary.json + glossary-parts/*.json 을 합친다(작성자별로 나눠 쓴 파일). 같은 용어는 먼저 나온 것이 이긴다.
const glossaryMods = import.meta.glob(['./glossary.json', './glossary-parts/*.json'], { eager: true, import: 'default' }) as Record<string, unknown>;
export const glossaryList: GlossaryEntry[] = (() => {
  const keys = Object.keys(glossaryMods).sort((a, b) => (a === './glossary.json' ? -1 : b === './glossary.json' ? 1 : a.localeCompare(b)));
  const seen = new Set<string>();
  return keys.flatMap((k) => normalizeGlossary(glossaryMods[k])).filter((g) => (seen.has(g.term) ? false : (seen.add(g.term), true)));
})();
export const glossary: Map<string, GlossaryEntry> = new Map(glossaryList.map((g) => [g.term, g]));

export interface QuizRef { quiz: Quiz; lesson: Lesson }
const quizIndex = new Map<string, QuizRef>();
for (const lesson of lessons) for (const quiz of lesson.quiz) quizIndex.set(quiz.id, { quiz, lesson });
export function findQuiz(id: string): QuizRef | undefined { return quizIndex.get(id); }
