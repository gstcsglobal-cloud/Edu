// 대응 분기(SF07 누출 · SF14 비상) — 그래프 형식·검사·진행은 고장 분기 시뮬레이터(src/tools/cases/engine.ts)를 그대로 쓴다.
// 다른 점은 채점뿐이다: 누출·비상에는 «시간·근거 점수»가 맞지 않아, 안전 통과 + 아쉬운 선택 수 + 끝마다 근거 레슨만 본다.
// 선택지 성격은 셋만 쓴다 — fix(레슨이 적은 바른 행동) · guess(안전하지만 늦거나 빠뜨림) · unsafe(안전 실패로 끝남).
import {
  choiceOf, getNode, validateCase,
  type CaseDef, type CaseNode, type ChoiceKind, type Outcome, type Play,
} from '../cases/engine';

export { choose, getNode, startPlay, takenHere, reachableFrom, caseTexts, numberTokens } from '../cases/engine';
export type { Play } from '../cases/engine';

export interface DrillEnd extends Outcome {
  /** 이 끝의 근거 레슨 — 화면이 링크로 보인다(검사: 끝마다 하나 이상) */
  lessons: string[];
}
export interface DrillNode extends CaseNode { end?: DrillEnd }
export interface DrillDef extends CaseDef { nodes: DrillNode[] }

export const DRILL_KINDS: readonly ChoiceKind[] = ['fix', 'guess', 'unsafe'];
export const KIND_LABEL: Partial<Record<ChoiceKind, string>> = { fix: '바른 행동', guess: '아쉬움', unsafe: '안전 위반' };

/** 사례 엔진 검사 + 대응 분기 규칙(성격 셋만 · 끝마다 레슨 · 마디마다 바른 길 하나 이상 · 해결 끝 하나 이상) */
export function validateDrill(d: DrillDef): string[] {
  const errs = validateCase(d);
  for (const n of d.nodes) {
    if (n.end && !(n.end.lessons?.length)) errs.push(`«${n.id}»: 끝에 근거 레슨이 없음`);
    for (const ch of n.choices ?? []) if (!DRILL_KINDS.includes(ch.kind)) errs.push(`«${n.id}»/«${ch.id}»: 쓰지 않는 성격 ${ch.kind}`);
    if (n.choices && !n.choices.some((ch) => ch.kind === 'fix')) errs.push(`«${n.id}»: 바른 행동 선택지가 없음`);
  }
  if (!d.nodes.some((n) => n.end?.kind === 'solved')) errs.push('해결 끝이 없음');
  return errs;
}

export interface DrillResult {
  end: DrillEnd;
  safe: boolean;
  /** 안전 실패를 부른 선택 */
  unsafe?: string;
  /** 안전하지만 아쉬운 선택 수 */
  weak: number;
  path: { title: string; label: string; kind: ChoiceKind; feedback: string }[];
  summary: string;
}

export function drillResult(d: DrillDef, p: Play): DrillResult {
  const end = (getNode(d, p.at) as DrillNode).end;
  if (!end) throw new Error('아직 끝나지 않았어요');
  const chs = p.steps.map((s) => choiceOf(d, s));
  const bad = chs.find((c) => c.kind === 'unsafe');
  const weak = chs.filter((c) => c.kind === 'guess').length;
  const summary = bad
    ? `안전 실패 — «${bad.label}»`
    : end.kind === 'solved'
      ? (weak ? `해결 — 다만 아쉬운 선택이 ${weak}번 있었어요.` : '해결 — 바른 순서로 끝까지 갔어요.')
      : '부분 해결 — 빠뜨린 일이 있어요.';
  return {
    end, safe: !bad, unsafe: bad?.label, weak,
    path: chs.map((c, i) => ({ title: getNode(d, p.steps[i].node).title, label: c.label, kind: c.kind, feedback: c.feedback })),
    summary,
  };
}

/** 지나온 길을 글로(복사용) */
export function drillText(d: DrillDef, r: DrillResult): string {
  return [
    `[대응 연습] ${d.title}`,
    `결과: ${r.summary}`,
    ...r.path.map((s, i) => `${i + 1}. ${s.title} — ${s.label} (${KIND_LABEL[s.kind] ?? s.kind})`),
    `끝: ${r.end.title} — ${r.end.text}`,
    `근거 레슨: ${r.end.lessons.join(' · ')}`,
    '(연습용 가상 상황 — 실제 대응은 사이트 비상 절차·제조사 매뉴얼 우선)',
  ].join('\n');
}
