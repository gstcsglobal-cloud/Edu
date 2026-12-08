// 레슨 «목차 한 줄» — 첫 화면·과목 홈·용어 시트가 레슨 본문(카드·문항 전체) 없이 쓸 수 있는 것만.
// 빌드 때 indexPlugin 이 레슨 JSON 마다 이 함수로 줄여 싣고(본문은 과목별 묶음으로 나중에), 검사도 같은 함수로 대조한다.
// 화면에 필요한 값이 늘면 여기에만 더한다(플러그인·load.ts 가 그대로 따라온다).
// vite.config 가 (플러그인을 거쳐) 이 파일을 그대로 읽으므로 다른 모듈을 import 하지 않는다 — «왜?» 판정은 lib/whys 의
// sanitizeWhys 맨 윗단 규칙과 같게 두고, 같은지는 lessonMeta.test.ts 가 모든 레슨으로 대조한다.

/** sanitizeWhys(raw).length > 0 과 같다: q 가 빈칸 아닌 글자이고 a 가 글자인 항목이 하나라도 있나 */
export function hasWhys(raw: unknown): boolean {
  return Array.isArray(raw) && raw.some((it) => {
    if (!it || typeof it !== 'object') return false;
    const o = it as Record<string, unknown>;
    return typeof o.q === 'string' && o.q.trim() !== '' && typeof o.a === 'string';
  });
}

export interface QuizMeta { id: string; cert?: string[] }

export interface LessonMeta {
  id: string;
  no: number;
  part: number;
  title: string;
  minutes: number;
  /** 문항 id 와 자격증 라벨 — 복습 수·자격증 수를 본문 없이 센다 */
  quiz: QuizMeta[];
  /** 카드에 «왜?» 질문이 하나라도 있나(왜? 모아 보기의 과목 칩) */
  whys: boolean;
}

/** 레슨처럼 생겼나 — 아니면 화면에 올리지 않는다(load.ts 의 옛 판정 그대로). */
export function isLessonLike(v: unknown): v is { id: string; no: number; cards: unknown[]; quiz: unknown[] } {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return typeof o.id === 'string' && typeof o.no === 'number' && Array.isArray(o.cards) && Array.isArray(o.quiz);
}

/** 레슨 JSON → 목차 한 줄. 레슨 형식이 아니면 null. */
export function lessonMeta(raw: unknown): LessonMeta | null {
  if (!isLessonLike(raw)) return null;
  const o = raw as unknown as Record<string, unknown>;
  const quiz: QuizMeta[] = [];
  for (const q of raw.quiz) {
    if (!q || typeof q !== 'object' || typeof (q as { id?: unknown }).id !== 'string') continue;
    const { id, cert } = q as { id: string; cert?: unknown };
    const labels = Array.isArray(cert) ? cert.filter((c): c is string => typeof c === 'string') : [];
    quiz.push(labels.length ? { id, cert: labels } : { id });
  }
  return {
    id: raw.id,
    no: raw.no,
    part: typeof o.part === 'number' ? o.part : 0,
    title: typeof o.title === 'string' ? o.title : '',
    minutes: typeof o.minutes === 'number' ? o.minutes : 0,
    quiz,
    whys: raw.cards.some((c) => !!c && typeof c === 'object' && hasWhys((c as { whys?: unknown }).whys)),
  };
}
