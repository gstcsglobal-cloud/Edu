// «이미 아는 사람» 빠른 배치 — 본 과정 단계마다 카드 네 장을 고르기 문제로 묻는다.
// 앞 단계부터 3/4 이상 맞힌 단계까지 «통과», 처음 못 넘은 단계가 추천 시작점. 잠금은 없다(언제든 아무 데나 들어간다).
import type { Course, Item, ScriptItem, Unit, VocabItem } from '../schema';
import { cardQuestion, shuffle, type ChoiceQ, type Rng } from './quiz';

export const PER_STAGE = 4;
export const PASS = 3;

export interface PlacementQ { stageId: string; q: ChoiceQ }

export function buildPlacement(course: Course, units: ReadonlyMap<string, Unit>, rng: Rng): PlacementQ[] {
  const out: PlacementQ[] = [];
  for (const st of course.stages) {
    if (st.track !== 'main') continue;
    const cards: Array<ScriptItem | VocabItem> = [];
    for (const uid of st.units) {
      const u = units.get(uid);
      if (!u) continue;
      for (const l of u.lessons) for (const it of l.items) if (it.type === 'script' || it.type === 'vocab') cards.push(it);
    }
    if (cards.length < PER_STAGE) continue;
    const pool: Item[] = cards;
    for (const it of shuffle(cards, rng).slice(0, PER_STAGE)) {
      out.push({ stageId: st.id, q: cardQuestion(it, 'meaning', [pool], rng) });
    }
  }
  return out;
}

export interface PlacementResult {
  /** 통과한 단계(앞에서부터 이어진 것만) */
  passed: string[];
  /** 추천 시작 단계 — 다 통과하면 null */
  start: string | null;
  perStage: Record<string, { right: number; total: number }>;
}

export function scorePlacement(qs: readonly PlacementQ[], answers: readonly (string | null)[]): PlacementResult {
  const perStage: Record<string, { right: number; total: number }> = {};
  const order: string[] = [];
  qs.forEach((p, i) => {
    if (!perStage[p.stageId]) { perStage[p.stageId] = { right: 0, total: 0 }; order.push(p.stageId); }
    perStage[p.stageId].total++;
    if (answers[i] === p.q.answer) perStage[p.stageId].right++;
  });
  const passed: string[] = [];
  let start: string | null = null;
  for (const id of order) {
    const s = perStage[id];
    if (start === null && s.right >= Math.min(PASS, s.total)) passed.push(id);
    else if (start === null) start = id;
  }
  return { passed, start, perStage };
}
