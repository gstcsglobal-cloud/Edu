// 진도 — 어느 월드가 열렸나, 오늘의 모험에 무엇을 넣나, 수준 확인 퀴즈.
import type { Profile, GameId } from './types';
import type { Bank, Item } from './bank';
import { worldItems, isSeen, isMasteredItem, itemKeys } from './bank';
import { dueIds } from './srs';
import { type Rng, shuffle, sample } from './rng';
import type { GQ } from './questions';
import { questionFor } from './questions';

export const AUTO_UNLOCK_RATIO = 0.6;

export function worldMastery(p: Profile, bank: Bank, w: number): { total: number; seen: number; mastered: number } {
  const items = worldItems(bank, w);
  let seen = 0, mastered = 0;
  for (const it of items) {
    if (isSeen(p.srs, it)) { seen++; if (isMasteredItem(p.srs, it)) mastered++; }
  }
  return { total: items.length, seen, mastered };
}

/** 열린 월드 — 1..시작 월드 + 부모가 연 것 + 앞 월드를 60 % 익히면 다음 월드가 저절로 */
export function unlockedWorlds(p: Profile, bank: Bank): number[] {
  const set = new Set<number>(p.unlocked);
  for (let w = 1; w <= p.startWorld; w++) set.add(w);
  for (let w = 1; w < 8; w++) {
    if (!set.has(w)) continue;
    const m = worldMastery(p, bank, w);
    if (m.total === 0 || m.mastered / m.total >= AUTO_UNLOCK_RATIO) set.add(w + 1);
  }
  return [...set].filter((w) => w >= 1 && w <= 8).sort((a, b) => a - b);
}

/** 새로 배울 월드 — 시작 월드부터 열린 월드 중 아직 안 본 항목이 있는 첫 곳 */
export function currentWorld(p: Profile, bank: Bank): number {
  const open = unlockedWorlds(p, bank);
  for (const w of open) if (w >= p.startWorld && worldItems(bank, w).some((it) => !isSeen(p.srs, it))) return w;
  for (const w of open) if (worldItems(bank, w).some((it) => !isSeen(p.srs, it))) return w;
  return open[open.length - 1] ?? 1;
}

export type LearnKind = 'letters' | 'phonics' | 'words' | 'pattern' | 'grammar';
export type Learn = { kind: LearnKind; world: number; items: Item[]; phonicsId?: string };

/** 오늘 새로 배울 것: 글자 5 · 파닉스 1단원 · 단어 5 · 패턴 1 · 문법 1 (월드 4–6 은 단어와 패턴/문법을 번갈아) */
export function newLearning(p: Profile, bank: Bank): Learn | null {
  const w = currentWorld(p, bank);
  const unseen = worldItems(bank, w).filter((it) => !isSeen(p.srs, it));
  if (!unseen.length) return null;
  const letters = unseen.filter((i) => i.type === 'letter');
  if (letters.length) return { kind: 'letters', world: w, items: letters.slice(0, 5) };
  // 파닉스 수업은 파닉스 숲(W2)에서만 — 다른 월드 단어가 파닉스 단원에 걸려 있어도 그 월드에서는 «단어»로 배운다
  const ph = w === 2 ? unseen.find((i) => i.type === 'word' && i.phonics) : undefined;
  if (ph) {
    const unit = ph.phonics!;
    return { kind: 'phonics', world: w, phonicsId: unit, items: unseen.filter((i) => i.phonics === unit).slice(0, 5) };
  }
  const words = unseen.filter((i) => i.type === 'word');
  const structs = unseen.filter((i) => i.type === 'pattern' || i.type === 'grammar');
  const wantStruct = structs.length > 0 && (words.length === 0 || p.learnToggle % 2 === 1);
  if (wantStruct) return { kind: structs[0].type === 'pattern' ? 'pattern' : 'grammar', world: w, items: [structs[0]] };
  return { kind: 'words', world: w, items: words.slice(0, 5) };
}

/** 오늘 배운 것에 맞는 놀이를 고른다(학년도 본다) */
export function pickGame(learn: Learn | null, grade: number, rng: Rng): GameId {
  const k = learn?.kind;
  const young = grade <= 4;
  const opts: GameId[] =
    k === 'letters' ? ['pop', 'match', 'bingo'] :
    k === 'phonics' ? ['phonics', 'pop', 'spell'] :
    k === 'pattern' || k === 'grammar' ? ['train', 'speak'] :
    young ? ['pop', 'match', 'bingo', 'spell'] : ['match', 'spell', 'rush', 'bingo'];
  const g = opts[Math.floor(rng() * opts.length)];
  // 가끔(약 1/8) 발음 챌린지 계단 미니판(1–3계단) — 낱말 카드가 필요 없고 별만 준다. 글자 배우는 날은 빼고
  if (k !== 'letters' && k !== 'phonics' && rng() < LADDER_CHANCE) return 'ladder';
  return g;
}
export const LADDER_CHANCE = 0.125;

export const WARMUP_MAX = 20;

export type AdventurePlan = {
  warmup: string[]; // 오늘 복습(최대 20 — 복습이 많이 밀린 날도 «복습 완료»에 닿을 수 있게)
  learn: Learn | null;
  game: GameId;
  boss: string[]; // 3–8, 밤에는 없음
  /** 계획할 때 정한 밤 여부 — 모험 도중 시각이 넘어가도 바뀌지 않는다 */
  night: boolean;
};

export function planAdventure(p: Profile, bank: Bank, today: string, rng: Rng, opts: { night?: boolean } = {}): AdventurePlan {
  const night = !!opts.night;
  const warmup = dueIds(p.srs, today).filter((id) => bank.byKey.has(id)).slice(0, WARMUP_MAX);
  if (night) return { warmup, learn: null, game: pickGame(null, p.grade, rng), boss: [], night };
  const learn = newLearning(p, bank);
  const game = pickGame(learn, p.grade, rng);
  const pool = [...(learn?.items.flatMap((i) => itemKeys(i)) ?? []), ...warmup];
  let boss = [...new Set(pool)];
  if (boss.length < 3) {
    // 모자라면 이미 아는 것에서 채운다
    const known = Object.keys(p.srs).filter((id) => bank.byKey.has(id) && !boss.includes(id));
    boss.push(...sample(known, 3 - boss.length, rng));
  }
  if (boss.length < 3) {
    const open = unlockedWorlds(p, bank).flatMap((w) => worldItems(bank, w)).flatMap((i) => itemKeys(i)).filter((id) => !boss.includes(id));
    boss.push(...sample(open, 3 - boss.length, rng));
  }
  boss = shuffle(boss, rng).slice(0, p.grade <= 4 ? 5 : 8);
  return { warmup, learn, game, boss, night };
}

/** 수준 확인 퀴즈 — 레벨 1–3 은 2문제, 4–6 은 3문제(그중 «문장»(패턴·문법) 1개 이상 — 단어만 알아서는 위로 못 간다) */
export type PlacementQ = { level: number; q: GQ; sentence?: boolean };
export type PlacementResult = { level: number; correct: boolean; sentence?: boolean };
const isSentence = (it: Item) => it.type === 'pattern' || it.type === 'grammar';

export function buildPlacement(bank: Bank, rng: Rng, perLevel = 2): PlacementQ[] {
  const out: PlacementQ[] = [];
  for (let lv = 1; lv <= 6; lv++) {
    const items = worldItems(bank, lv).filter((i) => i.type !== 'word' || i.emoji || lv > 2);
    const n = lv >= 4 ? perLevel + 1 : perLevel;
    const sent = lv >= 4 ? sample(items.filter(isSentence), 1, rng) : [];
    const rest = sample(items.filter((i) => !sent.includes(i) && !isSentence(i)), n - sent.length, rng);
    const picked = [...sent, ...rest];
    // 단어가 모자라면 문장으로 채운다
    if (picked.length < n) picked.push(...sample(items.filter((i) => !picked.includes(i)), n - picked.length, rng));
    for (const it of shuffle(picked, rng)) {
      let q = questionFor(bank, it, 2, rng);
      if (q.kind === 'spell') q = questionFor(bank, it, 1, rng);
      out.push({ level: lv, q, sentence: isSentence(it) });
    }
  }
  return out;
}

/** 학년 바닥·천장 — 5학년 이상은 W2 아래로 내려가지 않고, 4학년 이하는 «문장» 문제를 W5 이상에서 맞히지 않으면 W5 까지 */
export const PLACEMENT_FLOOR = (grade: number) => (grade >= 5 ? 2 : 1);
export const PLACEMENT_YOUNG_MAX = 5;

/**
 * 시작 월드: 아래 레벨부터 2/3 이상 맞힌 곳까지 «통과», 처음 막힌 레벨이 시작점(최대 6).
 * 레벨 4 이상은 그 레벨에 문장 문제가 있었으면 그중 하나는 맞혀야 통과(단어만으로 W6 에 가지 않게).
 */
export function scorePlacement(results: PlacementResult[], grade?: number): number {
  let passed = 0;
  for (let lv = 1; lv <= 6; lv++) {
    const rs = results.filter((r) => r.level === lv);
    if (!rs.length) { if (passed === lv - 1) passed = lv; continue; } // 그 레벨 문제가 없으면 건너뜀
    const ratio = rs.filter((r) => r.correct).length / rs.length;
    const sents = rs.filter((r) => r.sentence);
    const sentOk = lv < 4 || !sents.length || sents.some((r) => r.correct);
    if (ratio >= 2 / 3 && sentOk) passed = lv;
    else break;
  }
  let w = Math.max(1, Math.min(6, passed + 1));
  if (grade !== undefined) {
    if (grade <= 4 && w > PLACEMENT_YOUNG_MAX && !results.some((r) => r.sentence && r.correct && r.level >= 5)) w = PLACEMENT_YOUNG_MAX;
    w = Math.max(PLACEMENT_FLOOR(grade), w);
  }
  return w;
}

/** 놀이터에서 쓸 항목 — 오늘 복습 → 아직 덜 익힌 것 → 익힌 것 → 현재 월드의 새것 몇 개(열린 월드 안에서만) */
export function playItems(p: Profile, bank: Bank, today: string, rng: Rng, n: number, filter: (it: Item) => boolean = () => true): Item[] {
  const open = new Set(unlockedWorlds(p, bank));
  const ok = (it: Item | undefined): it is Item => !!it && open.has(Math.max(1, Math.min(8, it.world))) && filter(it);
  const out: Item[] = [];
  const add = (it: Item | undefined) => { if (ok(it) && !out.includes(it) && out.length < n) out.push(it); };
  for (const k of dueIds(p.srs, today)) add(bank.byKey.get(k)?.item);
  const seen = shuffle(Object.keys(p.srs), rng).map((k) => bank.byKey.get(k)?.item).filter(ok);
  for (const it of seen.filter((i) => !isMasteredItem(p.srs, i))) add(it);
  for (const it of seen) add(it);
  const w = currentWorld(p, bank);
  for (const it of worldItems(bank, w).filter((i) => !isSeen(p.srs, i)).slice(0, 3)) add(it);
  // 그래도 모자라면 열린 월드 아무거나
  for (const it of shuffle([...open].flatMap((x) => worldItems(bank, x)), rng)) { if (out.length >= n) break; add(it); }
  return shuffle(out, rng);
}
