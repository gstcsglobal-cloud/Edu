// 고장 분기 시뮬레이터 — 사례 엔진(순수 함수). 화면(index.tsx)은 이 모듈만 부른다.
// 사례 하나 = 마디(node)들의 그래프. 마디마다 상황 글·데이터·선택지가 있고, 선택지마다 시간·위험·되먹임·다음 마디가 있다.
// 끝 마디(end)에 닿으면 지나온 길로 안전·효율·근거를 채점하고, MN14·L35 뼈대의 보고서 초안을 만든다.
// 숫자는 모두 레슨에 이미 적힌 값이다(cases.test.ts 가 레슨 JSON 과 대조).

/** 표 한 줄 — 값은 레슨에 적힌 글자 그대로(쉼표·소수점까지) */
export interface Reading {
  label: string;
  /** 평소(기준) 값 — 없으면 한 칸만 */
  before?: string;
  now: string;
  unit?: string;
  /** 짧은 꼬리표(예: «계산», «측정») */
  note?: string;
}

/** 작은 추세 그림 — 점은 엔진이 from·to·모양으로 만든다(모양 예시). 글자로 보이는 숫자는 from·to 뿐 */
export interface TrendSpec {
  title: string;
  unit: string;
  from: number;
  to: number;
  /** 끝 값 대신 보일 글(예: «수십 ppm») — 있으면 그 숫자는 모양에만 쓰고 글자로 보이지 않는다 */
  fromLabel?: string;
  toLabel?: string;
  /** step: 한순간 바뀜 · ramp: 서서히 · wave: from↔to 사이 출렁임 · saw: 서서히 오르다 툭 떨어짐을 되풀이 ·
   *  pulse: band 구간에서만 to(밖은 from) */
  shape: 'step' | 'ramp' | 'wave' | 'saw' | 'pulse';
  /** step·ramp 가 시작되는 자리(0–1). 기본 0.5 */
  at?: number;
  /** 가로축 양 끝 글(예: «지난달», «지금») */
  xLabels?: [string, string];
  /** 세로 띠로 표시할 구간(0–1)과 이름 — 예: 공정 N₂ 퍼지 시간대 */
  band?: { from: number; to: number; label: string };
}

export interface DataPanel {
  title: string;
  readings?: Reading[];
  trend?: TrendSpec;
  /** 표·그림 아래 한 줄(가정·출처) */
  note?: string;
}

/** 선택지의 성격 — 채점에 쓴다 */
export type ChoiceKind =
  | 'evidence' // 데이터·측정·판별로 후보를 지우는 일
  | 'swap' // 부품을 갈거나 설정을 바꾸는 일(근거 없이 먼저 하면 감점)
  | 'guess' // 판별이 안 되는 시도(감으로 흔들기)
  | 'fix' // 근거를 갖춘 조치·검증
  | 'unsafe'; // 안전 규칙 위반 — 고르면 안전 실패

export type Method = '반분법' | '변경점' | '판별 측정' | '트렌드' | '양으로 보기' | '복귀 확인' | '안전 먼저';

export type ReportField = '조사' | '원인' | '조치' | '근거' | '재발';

export interface Choice {
  id: string;
  label: string;
  /** 이 선택에 드는 시간(분) — 게임용 어림, 레슨 숫자 아님 */
  minutes: number;
  kind: ChoiceKind;
  methods?: Method[];
  /** 고른 뒤 바로 보이는 되먹임 */
  feedback: string;
  next: string;
  /** 보고서 초안에 이 선택이 남기는 줄 */
  report?: Partial<Record<ReportField, string>>;
}

export type OutcomeKind = 'solved' | 'partial' | 'unsafe';

export interface Outcome {
  kind: OutcomeKind;
  title: string;
  text: string;
  /** 보고서 요약 셋째 줄 — 지금 상태와 남은 일 */
  status: string;
  /** 안전 실패일 때 «왜»(규칙과 레슨) */
  why?: string;
}

export interface CaseNode {
  id: string;
  title: string;
  text: string;
  data?: DataPanel[];
  choices?: Choice[];
  end?: Outcome;
}

export interface CaseDef {
  id: string;
  no: number;
  title: string;
  /** 1 쉬움 · 2 보통 · 3 어려움 */
  difficulty: 1 | 2 | 3;
  summary: string;
  /** 관련 레슨(화면 아래 링크) */
  lessons: string[];
  /** 숫자의 출처 레슨 — 사례 글의 모든 숫자가 이 레슨들의 글에 있어야 한다(검사) */
  numberSources: string[];
  start: string;
  /** 보고서 머리 — 설비 이름과 현상 한 줄 */
  report: { equipment: string; symptom: string };
  nodes: CaseNode[];
}

export const DIFFICULTY_TEXT: Record<1 | 2 | 3, string> = { 1: '쉬움', 2: '보통', 3: '어려움' };

// ───────────────────────── 그래프 ─────────────────────────

export function nodeMap(c: CaseDef): Map<string, CaseNode> {
  return new Map(c.nodes.map((n) => [n.id, n]));
}

export function getNode(c: CaseDef, id: string): CaseNode {
  const n = c.nodes.find((x) => x.id === id);
  if (!n) throw new Error(`${c.id}: 마디 «${id}» 없음`);
  return n;
}

/** 그래프 검사 — 문제를 글로 돌려준다(빈 배열 = 문제 없음). 검사 파일과 개발 중 확인용. */
export function validateCase(c: CaseDef): string[] {
  const errs: string[] = [];
  const m = nodeMap(c);
  if (m.size !== c.nodes.length) errs.push('같은 마디 id 가 둘 이상');
  if (!m.has(c.start)) errs.push(`시작 마디 «${c.start}» 없음`);
  for (const n of c.nodes) {
    const hasChoices = (n.choices?.length ?? 0) > 0;
    if (n.end && hasChoices) errs.push(`«${n.id}»: 끝 마디에 선택지가 있음`);
    if (!n.end && !hasChoices) errs.push(`«${n.id}»: 끝도 아니고 선택지도 없음(막다른 길)`);
    const ids = new Set<string>();
    for (const ch of n.choices ?? []) {
      if (ids.has(ch.id)) errs.push(`«${n.id}»: 선택지 id «${ch.id}» 중복`);
      ids.add(ch.id);
      const t = m.get(ch.next);
      if (!t) { errs.push(`«${n.id}»/«${ch.id}»: 다음 마디 «${ch.next}» 없음`); continue; }
      if (ch.kind === 'unsafe' && t.end?.kind !== 'unsafe') errs.push(`«${n.id}»/«${ch.id}»: 위험한 선택이 안전 실패로 끝나지 않음`);
      if (ch.kind !== 'unsafe' && t.end?.kind === 'unsafe') errs.push(`«${n.id}»/«${ch.id}»: 안전한 선택이 안전 실패로 감`);
      if (!(ch.minutes >= 0)) errs.push(`«${n.id}»/«${ch.id}»: 시간이 음수`);
    }
    if (n.end?.kind === 'unsafe' && !n.end.why) errs.push(`«${n.id}»: 안전 실패에 이유(why)가 없음`);
  }
  // 시작에서 모든 마디에 닿나
  const seen = reachableFrom(c, c.start);
  for (const n of c.nodes) if (!seen.has(n.id)) errs.push(`«${n.id}»: 시작에서 닿지 않음`);
  // 모든 마디에서 끝에 닿나(갇힌 고리 없음)
  for (const n of c.nodes) {
    const r = reachableFrom(c, n.id);
    if (![...r].some((id) => m.get(id)?.end)) errs.push(`«${n.id}»: 끝으로 가는 길이 없음(갇힌 고리)`);
  }
  if (!c.nodes.some((n) => n.choices?.some((ch) => ch.kind === 'unsafe'))) errs.push('위험한 지름길 선택지가 하나도 없음');
  if (bestPath(c) === null) errs.push('안전한 길로 «해결»에 닿을 수 없음');
  return errs;
}

export function reachableFrom(c: CaseDef, from: string): Set<string> {
  const m = nodeMap(c);
  const seen = new Set<string>();
  const stack = [from];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id) || !m.has(id)) continue;
    seen.add(id);
    for (const ch of m.get(id)!.choices ?? []) stack.push(ch.next);
  }
  return seen;
}

export interface Step { node: string; choice: string }

/** 안전한 선택만으로 «해결» 끝까지 가는 가장 짧은(분) 길 — 효율 점수의 기준. 없으면 null */
export function bestPath(c: CaseDef): { minutes: number; steps: Step[] } | null {
  const m = nodeMap(c);
  const dist = new Map<string, number>([[c.start, 0]]);
  const prev = new Map<string, Step>();
  const done = new Set<string>();
  for (;;) {
    let cur: string | null = null;
    let best = Infinity;
    for (const [id, d] of dist) if (!done.has(id) && d < best) { best = d; cur = id; }
    if (cur === null) return null;
    done.add(cur);
    const n = m.get(cur)!;
    if (n.end?.kind === 'solved') {
      const steps: Step[] = [];
      let at = cur;
      while (prev.has(at)) { const s = prev.get(at)!; steps.unshift(s); at = s.node; }
      return { minutes: best, steps };
    }
    for (const ch of n.choices ?? []) {
      if (ch.kind === 'unsafe') continue;
      const nd = best + ch.minutes;
      if (nd < (dist.get(ch.next) ?? Infinity)) { dist.set(ch.next, nd); prev.set(ch.next, { node: cur, choice: ch.id }); }
    }
  }
}

// ───────────────────────── 진행 ─────────────────────────

export interface Play {
  caseId: string;
  at: string;
  steps: Step[];
  minutes: number;
}

export function startPlay(c: CaseDef): Play {
  return { caseId: c.id, at: c.start, steps: [], minutes: 0 };
}

export function choose(c: CaseDef, p: Play, choiceId: string): Play {
  const n = getNode(c, p.at);
  if (n.end) throw new Error('이미 끝났어요');
  const ch = n.choices?.find((x) => x.id === choiceId);
  if (!ch) throw new Error(`«${p.at}» 에 선택지 «${choiceId}» 없음`);
  return { caseId: p.caseId, at: ch.next, steps: [...p.steps, { node: p.at, choice: ch.id }], minutes: p.minutes + ch.minutes };
}

export function choiceOf(c: CaseDef, s: Step): Choice {
  const ch = getNode(c, s.node).choices?.find((x) => x.id === s.choice);
  if (!ch) throw new Error(`선택 «${s.node}/${s.choice}» 없음`);
  return ch;
}

/** 길 위에서 이미 고른 선택지(같은 마디로 돌아왔을 때 «이미 함» 표시용) */
export function takenHere(p: Play, nodeId: string): Set<string> {
  return new Set(p.steps.filter((s) => s.node === nodeId).map((s) => s.choice));
}

// ───────────────────────── 채점 ─────────────────────────

export interface Debrief {
  outcome: Outcome;
  minutes: number;
  parMinutes: number;
  safety: { pass: boolean; text: string };
  efficiency: { score: number; text: string };
  evidence: { score: number; text: string; methods: Method[]; swapsBeforeEvidence: number; guesses: number };
  path: { title: string; label: string; kind: ChoiceKind; minutes: number }[];
  report: string;
}

const uniq = <T,>(a: T[]): T[] => [...new Set(a)];

export function debrief(c: CaseDef, p: Play): Debrief {
  const end = getNode(c, p.at).end;
  if (!end) throw new Error('아직 끝나지 않았어요');
  const chs = p.steps.map((s) => choiceOf(c, s));
  const par = bestPath(c)?.minutes ?? p.minutes;

  // 안전 — 위험한 선택이 하나라도 있으면 실패(점수로 메우지 않는다)
  const bad = chs.find((ch) => ch.kind === 'unsafe');
  const safety = bad
    ? { pass: false, text: `안전 실패 — «${bad.label}». ${end.why ?? ''}`.trim() }
    : { pass: true, text: '안전 통과 — 위험한 지름길을 고르지 않았어요.' };

  // 효율 — 가장 짧은 안전한 해결 길(분) ÷ 쓴 시간
  const effScore = p.minutes <= 0 ? 100 : Math.max(0, Math.min(100, Math.round((par / p.minutes) * 100)));
  const efficiency = {
    score: bad ? 0 : effScore,
    text: bad
      ? '안전 실패라 시간 점수는 매기지 않아요.'
      : `쓴 시간 ${p.minutes}분 · 가장 짧은 안전한 해결 길 ${par}분.` + (effScore >= 90 ? ' 군더더기 없이 갔어요.' : effScore >= 60 ? ' 조금 돌아갔어요.' : ' 많이 돌아갔어요 — 어느 선택이 시간만 썼는지 아래 길을 봐요.'),
  };

  // 근거 — 부품·설정을 바꾸기 전에 데이터를 봤나(반분법·변경점·판별 측정, MN13)
  const firstEvidence = chs.findIndex((ch) => ch.kind === 'evidence');
  const swapsBefore = chs.filter((ch, i) => ch.kind === 'swap' && (firstEvidence < 0 || i < firstEvidence)).length;
  const swapsAfter = chs.filter((ch) => ch.kind === 'swap').length - swapsBefore;
  const guesses = chs.filter((ch) => ch.kind === 'guess').length;
  const methods = uniq(chs.flatMap((ch) => ch.methods ?? []));
  let ev = firstEvidence < 0 ? 0 : 100 - 35 * swapsBefore - 20 * swapsAfter - 15 * guesses;
  ev = Math.max(0, Math.min(100, ev));
  const evParts: string[] = [];
  if (firstEvidence < 0) evParts.push('데이터를 한 번도 보지 않았어요 — 원인을 «안다»고 말할 근거가 없어요.');
  if (swapsBefore > 0) evParts.push(`데이터를 보기 전에 부품·설정을 ${swapsBefore}번 바꿨어요(첫 가설 고착 — MN13).`);
  if (swapsAfter > 0) evParts.push(`데이터가 가리키지 않는 부품·설정을 ${swapsAfter}번 바꿨어요(한 번에 한 가지, 근거 있는 것만 — MN13).`);
  if (guesses > 0) evParts.push(`판별이 안 되는 시도가 ${guesses}번 있었어요(결과가 어느 가설도 가르지 못해요).`);
  if (!evParts.length) evParts.push('바꾸기 전에 먼저 보고, 가설마다 «무엇이 보여야 하나»로 갈랐어요.');
  if (methods.length) evParts.push(`쓴 방법: ${methods.join(' · ')}.`);

  const path = chs.map((ch, i) => ({ title: getNode(c, p.steps[i].node).title, label: ch.label, kind: ch.kind, minutes: ch.minutes }));

  return {
    outcome: end,
    minutes: p.minutes,
    parMinutes: par,
    safety,
    efficiency,
    evidence: { score: ev, text: evParts.join(' '), methods, swapsBeforeEvidence: swapsBefore, guesses },
    path,
    report: reportDraft(c, chs, end),
  };
}

/** 보고서 초안 — MN14 뼈대(요약 세 줄 → 현상 → 조사 → 원인 → 조치 → 근거 → 재발 방지), L35 의 «확인/추정» 꼬리표 */
export function reportDraft(c: CaseDef, chs: Choice[], end: Outcome): string {
  const col = (f: ReportField) => uniq(chs.map((ch) => ch.report?.[f]).filter((s): s is string => !!s));
  const 조사 = col('조사'), 원인 = col('원인'), 조치 = col('조치'), 근거 = col('근거'), 재발 = col('재발');
  const unsafe = end.kind === 'unsafe';
  const causeLine = 원인.length ? 원인[원인.length - 1] : '원인 미확인(추정도 근거 부족)';
  const actLine = 조치.length ? 조치[조치.length - 1] : '조치 없음';
  const list = (a: string[], empty: string) => (a.length ? a.map((s) => `- ${s}`).join('\n') : `- ${empty}`);
  const lines = [
    `[보고서 초안] ${c.report.equipment} — ${c.title}`,
    '',
    '■ 요약(세 줄)',
    `① ${c.report.symptom}`,
    `② 원인: ${causeLine} → 조치: ${actLine}`,
    `③ 상태: ${end.status}`,
    '',
    '1. 현상',
    `- ${c.report.symptom}`,
    '2. 조사(확인한 것·지운 것)',
    list(조사, '조사 기록 없음 — 데이터를 보지 않았다'),
    '3. 원인(확인/추정 꼬리표)',
    list(원인, '원인 미확인'),
    '4. 조치',
    list(조치, '조치 없음'),
    '5. 근거·복귀 확인',
    list(근거, '전후 비교 없음 — «고쳤다»고 말할 근거가 없다'),
    '6. 재발 방지·수평 전개',
    list(재발, '재발 방지 없음 — 같은 보고서를 다시 쓰게 된다(L35)'),
  ];
  if (unsafe) {
    lines.push('', '※ 이 경로에는 안전 규칙 위반이 있어 작업을 멈췄다. 기술 보고와 별개로 사이트 절차대로 보고한다.');
  }
  lines.push('', '(연습용 가상 사례 — 실제 작업은 사이트 절차·제조사 매뉴얼 우선)');
  return lines.join('\n');
}

// ───────────────────────── 추세 그림 점 ─────────────────────────

/** 추세 모양을 점 n 개로 — 결정적(난수 없음), 값은 from·to 사이(wave·saw 는 from↔to 범위) */
export function trendPoints(t: TrendSpec, n = 49): number[] {
  const at = t.at ?? 0.5;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 0 : i / (n - 1);
    let v: number;
    switch (t.shape) {
      case 'step':
        v = x < at ? t.from : t.to;
        break;
      case 'ramp':
        v = x < at ? t.from : t.from + (t.to - t.from) * ((x - at) / Math.max(1e-9, 1 - at));
        break;
      case 'wave': {
        const mid = (t.from + t.to) / 2, amp = (t.to - t.from) / 2;
        v = mid - amp * Math.cos(2 * Math.PI * 4 * x);
        break;
      }
      case 'pulse':
        v = t.band && x >= t.band.from && x <= t.band.to ? t.to : t.from;
        break;
      case 'saw': {
        const k = (x * 3) % 1;
        v = t.from + (t.to - t.from) * k;
        break;
      }
    }
    out.push(Number(v.toFixed(6)));
  }
  return out;
}

/** 사례 글 속 숫자 낱말(천 단위 쉼표·소수 포함) — 검사가 레슨 글과 대조할 때 쓴다 */
export function numberTokens(s: string): string[] {
  return s.match(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g) ?? [];
}

/** 사례 하나에 적힌 모든 글(숫자 대조용) */
export function caseTexts(c: CaseDef): string[] {
  const out: string[] = [c.title, c.summary, c.report.equipment, c.report.symptom];
  for (const n of c.nodes) {
    out.push(n.title, n.text);
    for (const d of n.data ?? []) {
      out.push(d.title, d.note ?? '');
      for (const r of d.readings ?? []) out.push(r.label, r.before ?? '', r.now, r.unit ?? '', r.note ?? '');
      if (d.trend) out.push(d.trend.title, d.trend.unit, d.trend.fromLabel ?? '', d.trend.toLabel ?? '', ...(d.trend.xLabels ?? []), d.trend.band?.label ?? '');
    }
    for (const ch of n.choices ?? []) out.push(ch.label, ch.feedback, ...Object.values(ch.report ?? {}));
    if (n.end) out.push(n.end.title, n.end.text, n.end.status, n.end.why ?? '');
  }
  return out.filter(Boolean);
}

/** 추세 그림에서 글자로 보이는 숫자(글 꼬리표가 없는 from·to) */
export function trendNumbers(c: CaseDef): number[] {
  return c.nodes.flatMap((n) => (n.data ?? []).flatMap((d) => {
    const t = d.trend;
    if (!t) return [];
    return [...(t.fromLabel ? [] : [t.from]), ...(t.toLabel ? [] : [t.to])];
  }));
}
