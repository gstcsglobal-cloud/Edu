// 한 판 끝 — 답 기록을 받아 SRS·별·코인·펫·통계·난이도·기록·배지·가족 퀘스트를 한 번에 반영한다(순수 함수).
// 코인 규칙(DESIGN §4.1): 새 항목을 처음 익힐 때만 2코인(열쇠마다 평생 한 번 · 아이 수준 아래 월드는 별만) · 너무 빠른 답이 반복된 판은 코인 없음 ·
// 익힘 코인만 하루 상한 · 말하기 «자기 체크»는 SRS·코인에 들어가지 않음 · 기기 시계가 이상하면 코인 쉼 · 틀려도 줄지 않음.
import type { AppState, GameId, Profile } from './types';
import { STARS_ONLY } from './types';
import { review } from './srs';
import { adapt } from './adaptive';
import { COIN, awardCoins, isTapFlagged, earnedReasonOn, earnedReasonInWeek, FAST_MS, RUSH_FAST_MS } from './wallet';
import { observeClock } from './clock';
import { defaultStartWorld } from './profile';
import { addPetXp } from './pet';
import { evaluateBadges, type BadgeDef } from './badges';
import { checkFamily } from './family';
import { bumpDay, getProfile, updateProfile, dayStat } from './profile';
import { dueIds } from './srs';
import { dayKey, weekKey, daysBetween, isSunday } from './time';

/** selfCheck: 아이가 스스로 «말했어요»를 누른 답(음성 인식이 확인한 것이 아님) — 별만, SRS·코인에는 들어가지 않는다 */
/** retryOk: 첫 답은 틀렸지만 다시 해서 찾음 — 별 반쪽(두 개에 별 1), SRS·코인에는 «틀림» 그대로 */
export type Answer = { itemId: string; correct: boolean; ms?: number; selfCheck?: boolean; retryOk?: boolean };
export type RoundKind = GameId | 'warmup' | 'learn' | 'review' | 'weekly';
export type RoundInput = {
  kind: RoundKind;
  answers: Answer[];
  /** 콤보 등 덤 별(답 수와 3 중 큰 쪽보다 많이 줄 수 없다) */
  bonusStars?: number;
  /** 게임 점수(개인 최고 기록) — 게임만 */
  score?: number;
  bossWon?: boolean;
  /** 이긴 보스(도감 «보스 카드») */
  bossId?: string;
  /** 끝까지 한 판(중간에 나간 판이 아님) — 끝낸 판은 별을 적어도 1개 */
  completed?: boolean;
  /** false 면 SRS 를 건드리지 않는다(이야기 퀴즈 등) */
  srs?: boolean;
  /** SRS 열쇠 → 월드(문제 은행). 주면 아이 수준(시작 월드·학년 기본 중 큰 쪽) 아래 월드는 익힘 코인 없음 · 모르는 열쇠도 없음 */
  worldOf?: (key: string) => number | undefined;
  /** 지금 문제 은행에 있는 열쇠인가(콘텐츠에서 빠진 열쇠가 «복습 남음»으로 영영 남지 않게) */
  known?: (key: string) => boolean;
};
export type RoundSummary = {
  stars: number;
  coins: number;
  coinsVoided: boolean; // 너무 빨라서 코인 없음
  capped: boolean; // 하루 상한에 걸림
  untrusted: boolean; // 기기 시계가 이상해서 코인 쉼
  newlyMastered: string[];
  newBest: boolean;
  evolved: boolean;
  badges: BadgeDef[];
  family: boolean;
  correct: number;
  total: number;
};

export function applyRound(s0: AppState, pid: string, r: RoundInput, now: Date): { state: AppState; summary: RoundSummary } {
  const p0 = getProfile(s0, pid);
  if (!p0) throw new Error('프로필 없음');
  const today = dayKey(now);
  const week = weekKey(today);
  let p: Profile = p0;

  // 발음 놀이는 «별만» — 부른 쪽이 무엇을 넘기든 SRS·코인(익힘·복습 완료)에 들어가지 않는다
  const starsOnly = (STARS_ONLY as readonly string[]).includes(r.kind);
  // 1) SRS — 같은 항목은 그 판의 «첫 답»만 센다
  const newlyMastered: string[] = [];
  let newSeen = 0;
  if (r.srs !== false && !starsOnly) {
    const srs = { ...p.srs };
    const seen = new Set<string>();
    for (const a of r.answers) {
      if (a.selfCheck || seen.has(a.itemId)) continue;
      seen.add(a.itemId);
      if (!srs[a.itemId]) newSeen++;
      const out = review(srs[a.itemId], a.correct, today);
      srs[a.itemId] = out.card;
      if (out.newlyMastered) newlyMastered.push(a.itemId);
    }
    p = { ...p, srs };
  }

  // 2) 별 — 정답마다 1 + 덤(상한: 답 수)
  const correct = r.answers.filter((a) => a.correct).length;
  const bonus = Math.max(0, Math.min(Math.max(3, r.answers.length), Math.floor(r.bonusStars ?? 0)));
  const retryStars = Math.floor(r.answers.filter((a) => !a.correct && a.retryOk).length / 2);
  let stars = correct + bonus + (r.bossWon ? 5 : 0) + retryStars;
  if (r.completed && r.answers.length && stars < 1) stars = 1;
  p = {
    ...p, stars: p.stars + stars, starsTotal: p.starsTotal + stars,
    starsWeek: p.starsWeek.week === week ? { week, n: p.starsWeek.n + stars } : { week, n: stars }
  };

  // 3) 난이도·펫·기록·통계
  if (r.kind !== 'learn' && r.answers.length) p = { ...p, ...adapt(p, r.answers.map((a) => a.correct)) };
  const pet = addPetXp(p.pet, correct);
  p = { ...p, pet: pet.pet };
  let newBest = false;
  const g = r.kind as GameId;
  if (typeof r.score === 'number' && r.score > 0 && (r.score > (p.bests[g] ?? 0))) {
    newBest = true;
    p = { ...p, bests: { ...p.bests, [g]: r.score } };
  }
  if (r.bossWon) p = { ...p, bossesBeaten: p.bossesBeaten + 1, ...(r.bossId && !(p.bossDex ?? []).includes(r.bossId) ? { bossDex: [...(p.bossDex ?? []), r.bossId] } : {}) };
  const ms = r.answers.reduce((a, x) => a + Math.min(60000, x.ms ?? 4000), 0);
  p = bumpDay(p, today, { answered: r.kind === 'learn' ? 0 : r.answers.length, correct: r.kind === 'learn' ? 0 : correct, learned: newlyMastered.length, newSeen, ms, stars });

  let s = updateProfile(s0, pid, () => p);

  // 4) 코인 — 이 판에서 «처음 익힌» 것만(열쇠마다 평생 한 번 · 수준 아래 월드 제외). 너무 빠른 답이 반복되면 이 판 코인은 없다.
  const coinsVoided = isTapFlagged(r.answers.filter((a) => !a.selfCheck), r.kind === 'rush' ? RUSH_FAST_MS : FAST_MS);
  let coins = 0, capped = false, untrusted = false;
  const floor = Math.max(p0.startWorld, defaultStartWorld(p0.grade));
  const coined = new Set(p0.coinedKeys ?? []);
  const payable = newlyMastered.filter((k) => !coined.has(k) && (!r.worldOf || (r.worldOf(k) ?? 0) >= floor));
  if (!starsOnly && !coinsVoided && payable.length) {
    const a = awardCoins(s, pid, 'mastered', payable.length * COIN.mastered, now, `${payable.length}개`);
    s = a.state; coins += a.granted; capped = a.capped; untrusted ||= a.untrusted;
    const paid = payable.slice(0, Math.floor(a.granted / COIN.mastered));
    if (paid.length) s = updateProfile(s, pid, (x) => ({ ...x, coinedKeys: [...(x.coinedKeys ?? []), ...paid] }));
  }
  // 오늘 복습을 다 했으면(남은 복습 0) 하루 한 번 10코인 — 어느 놀이로 끝냈든
  if (!starsOnly && !coinsVoided) {
    const rv = rewardReviewDone(s, pid, now, r.known);
    s = rv.state; coins += rv.granted; capped ||= rv.capped; untrusted ||= rv.untrusted;
  }
  if (coins) s = updateProfile(s, pid, (x) => bumpDay(x, today, { coins }));
  s = observeClock(s, now);

  // 5) 배지·가족
  const ev = evaluateBadges(getProfile(s, pid)!);
  s = updateProfile(s, pid, () => ev.profile);
  const fam = checkFamily(s, now);
  s = fam.state;

  return {
    state: s,
    summary: { stars, coins, coinsVoided, capped, untrusted, newlyMastered, newBest, evolved: pet.evolved, badges: ev.earned, family: fam.reached,
      correct: r.kind === 'learn' ? 0 : correct, total: r.kind === 'learn' ? 0 : r.answers.length }
  };
}

export function rewardReviewDone(s: AppState, pid: string, now: Date, known?: (key: string) => boolean) {
  const p = getProfile(s, pid)!;
  const today = dayKey(now);
  const reviewedToday = Object.values(p.srs).some((c) => c.last === today && c.first !== today);
  const left = dueIds(p.srs, today).filter((k) => !known || known(k));
  if (!reviewedToday || left.length > 0 || earnedReasonOn(s, pid, today, 'reviewDone')) return { state: s, granted: 0, capped: false, untrusted: false };
  const a = awardCoins(s, pid, 'reviewDone', COIN.reviewDone, now);
  const st = updateProfile(a.state, pid, (x) => bumpDay(x, today, { reviewDone: true }));
  return { ...a, state: st };
}

/** 연속 학습일 — 하루 빠지면 이번 주 방패(1개)로 지킨다. 끊겨도 코인은 빼앗지 않는다. */
export function updateStreak(p: Profile, today: string): { profile: Profile; shieldUsed: boolean; increased: boolean } {
  const st = p.streak;
  if (st.last === today) return { profile: p, shieldUsed: false, increased: false };
  const gap = st.last ? daysBetween(st.last, today) : Infinity;
  const week = weekKey(today);
  let count: number, shieldUsed = false, shieldWeek = st.shieldWeek;
  if (gap === 1) count = st.count + 1;
  else if (gap === 2 && st.shieldWeek !== week) { count = st.count + 1; shieldUsed = true; shieldWeek = week; }
  else count = 1;
  return { profile: { ...p, streak: { count, best: Math.max(st.best, count), last: today, shieldWeek } }, shieldUsed, increased: true };
}

/** 화면에 보일 연속일(오늘 아직 안 했어도 어제까지 이어져 있으면 유지) */
export function liveStreak(p: Profile, today: string): { count: number; atRisk: boolean; shieldLeft: boolean } {
  const shieldLeft = p.streak.shieldWeek !== weekKey(today);
  if (!p.streak.last) return { count: 0, atRisk: false, shieldLeft };
  const gap = daysBetween(p.streak.last, today);
  if (gap <= 1) return { count: p.streak.count, atRisk: gap === 1, shieldLeft };
  if (gap === 2 && shieldLeft) return { count: p.streak.count, atRisk: true, shieldLeft };
  return { count: 0, atRisk: false, shieldLeft };
}

export type AdventureSummary = { coins: number; capped: boolean; untrusted: boolean; streak: number; shieldUsed: boolean; streakBonus: boolean; first: boolean };
export type AdventureOpts = {
  /** 점수 난 판이 모두 너무 빨랐다(adventureVoid) — 완주·연속 보너스 코인 없음 */
  flagged?: boolean;
  /** 밤(계획할 때 정함) — 복습만 했어도 연속일은 잇고, 코인은 없다 */
  night?: boolean;
  /** 모험을 «시작한 날»(자정을 넘겨 끝나도 그날로) */
  day?: string;
};

/** 오늘의 모험 완주 — 하루 한 번 10코인 + 연속일 + 7일마다 30코인 */
export function completeAdventure(s0: AppState, pid: string, now: Date, opts: AdventureOpts | boolean = {}): { state: AppState; summary: AdventureSummary } {
  const o: AdventureOpts = typeof opts === 'boolean' ? { flagged: opts } : opts;
  const today = o.day ?? dayKey(now);
  let p = getProfile(s0, pid)!;
  const first = !dayStat(p, today).adventure;
  const st = updateStreak(p, today);
  p = bumpDay(st.profile, today, { adventure: true });
  let s = updateProfile(s0, pid, () => p);
  let coins = 0, capped = false, streakBonus = false, untrusted = false;
  const pay = !o.flagged && !o.night;
  if (pay && first && !earnedReasonOn(s, pid, today, 'adventure')) {
    const a = awardCoins(s, pid, 'adventure', COIN.adventure, now, undefined, today);
    s = a.state; coins += a.granted; capped ||= a.capped; untrusted ||= a.untrusted;
  }
  const count = getProfile(s, pid)!.streak.count;
  if (pay && st.increased && count > 0 && count % 7 === 0) {
    const a = awardCoins(s, pid, 'streak7', COIN.streak7, now, `${count}일`, today);
    s = a.state; coins += a.granted; capped ||= a.capped; streakBonus = a.granted > 0; untrusted ||= a.untrusted;
  }
  if (coins) s = updateProfile(s, pid, (x) => bumpDay(x, today, { coins }));
  const ev = evaluateBadges(getProfile(s, pid)!);
  s = observeClock(updateProfile(s, pid, () => ev.profile), now);
  return { state: s, summary: { coins, capped, untrusted, streak: count, shieldUsed: st.shieldUsed, streakBonus, first } };
}

export const WEEKLY_N = 20;
export const WEEKLY_PASS = 0.8;

export function weeklyAvailable(p: Profile, now: Date): boolean {
  const today = dayKey(now);
  return isSunday(today) && p.weeklyChallenge?.week !== weekKey(today);
}

/** 주간 도전을 «시작»하면 이번 주 한 번을 쓴 것 — 중간에 나갔다 다시 들어와 좋은 문제를 고르는 길을 막는다 */
export function startWeekly(s: AppState, pid: string, now: Date): AppState {
  const week = weekKey(dayKey(now));
  return updateProfile(s, pid, (p) => (p.weeklyChallenge?.week === week ? p : { ...p, weeklyChallenge: { week, score: 0, passed: false, done: false } }));
}

/** 코인을 못 받은 까닭(통과했는데 코인이 없을 때 화면에 말해 준다) */
export type WeeklyNoCoin = 'fast' | 'already' | 'day' | 'clock' | 'cap';

/** 주간 도전(일요일 20문제) — 80 % 이상이면 주 1회 50코인 */
export function completeWeekly(s0: AppState, pid: string, correct: number, total: number, now: Date, flagged: boolean) {
  const today = dayKey(now);
  const week = weekKey(today);
  const passed = total >= WEEKLY_N && correct / total >= WEEKLY_PASS;
  let s = updateProfile(s0, pid, (p) => ({ ...p, weeklyChallenge: { week, score: correct, done: true, passed: passed || (p.weeklyChallenge?.week === week && p.weeklyChallenge.passed) } }));
  let coins = 0;
  let reason: WeeklyNoCoin | undefined;
  if (passed) {
    if (flagged) reason = 'fast';
    else if (!isSunday(today)) reason = 'day';
    else if (earnedReasonInWeek(s, pid, week, 'weekly')) reason = 'already';
    else {
      const a = awardCoins(s, pid, 'weekly', COIN.weekly, now);
      s = a.state; coins = a.granted;
      if (!coins) reason = a.untrusted ? 'clock' : 'cap';
    }
  }
  const ev = evaluateBadges(getProfile(s, pid)!);
  s = observeClock(updateProfile(s, pid, () => ev.profile), now);
  return { state: s, passed, coins, reason };
}

/** 모험이 끝난 뒤 하루 한 번 «깜짝 상자» — 별 경제 안에서만(코인 없음). 7일 도장판은 stats 의 adventure 로 그린다. */
export type ChestPrize = { kind: 'stars'; n: number } | { kind: 'item'; id: string } | { kind: 'snack'; xp: number };
export const CHEST_ITEMS = ['hat-cap', 'hat-bow', 'hat-top', 'theme-mint', 'theme-peach', 'theme-grape', 'theme-sun'];
export const chestReady = (p: Profile, today: string) => !!dayStat(p, today).adventure && p.chestDay !== today;

export function openChest(s: AppState, pid: string, today: string, roll: number): { state: AppState; prize: ChestPrize | null } {
  const p = getProfile(s, pid);
  if (!p || !chestReady(p, today)) return { state: s, prize: null };
  const notOwned = CHEST_ITEMS.filter((id) => !p.inventory.includes(id));
  let prize: ChestPrize;
  let np: Profile = { ...p, chestDay: today };
  if (roll < 0.15 && notOwned.length) {
    prize = { kind: 'item', id: notOwned[Math.floor((roll / 0.15) * notOwned.length) % notOwned.length] };
    np = { ...np, inventory: [...np.inventory, prize.id] };
  } else if (roll < 0.35) {
    prize = { kind: 'snack', xp: 15 };
    np = { ...np, pet: addPetXp(np.pet, 15).pet };
  } else {
    const n = 5 + Math.floor(roll * 100) % 11; // 5–15
    prize = { kind: 'stars', n };
    np = { ...np, stars: np.stars + n, starsTotal: np.starsTotal + n };
  }
  return { state: updateProfile(s, pid, () => np), prize };
}

/** 최근 7일 도장판(오늘 포함, 오래된 날부터) */
export function stampWeek(p: Profile, today: string): { day: string; done: boolean }[] {
  const out: { day: string; done: boolean }[] = [];
  const base = new Date(`${today}T12:00:00`);
  for (let k = 6; k >= 0; k--) {
    const d = new Date(base.getTime() - k * 86400000);
    const day = dayKey(d);
    out.push({ day, done: !!dayStat(p, day).adventure });
  }
  return out;
}

/** 같은 날 다시 읽은 이야기인가(덤 별을 줄인다) */
export const storyReadOn = (p: Profile, storyId: string, day: string) => p.storyLast?.[storyId] === day;

export function markStoryRead(s: AppState, pid: string, storyId: string, day?: string): AppState {
  return updateProfile(s, pid, (p) => ({
    ...p,
    storiesRead: p.storiesRead.includes(storyId) ? p.storiesRead : [...p.storiesRead, storyId],
    storyLast: day ? { ...p.storyLast, [storyId]: day } : p.storyLast
  }));
}
