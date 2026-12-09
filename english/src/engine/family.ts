// 가족 퀘스트 — 두 아이가 «함께» 이번 주 별 합계 목표를 채운다(협력, 형제 순위표 없음).
import type { AppState } from './types';
import { dayKey, weekKey } from './time';

export const FAMILY_BONUS_STARS = 50;

export function weekStars(s: AppState, week: string): number {
  return s.profiles.reduce((a, p) => a + (p.starsWeek.week === week ? p.starsWeek.n : 0), 0);
}

export function familyProgress(s: AppState, now: Date) {
  const week = weekKey(dayKey(now));
  const n = weekStars(s, week);
  const goal = s.settings.familyGoalStars;
  return { week, n, goal, ratio: goal > 0 ? Math.min(1, n / goal) : 1, claimed: s.family.week === week && s.family.claimed };
}

/** 목표를 채웠으면 한 번만: 모두에게 별 보너스 + 가족 배지 수 +1. 코인은 주지 않는다. */
export function checkFamily(s: AppState, now: Date): { state: AppState; reached: boolean } {
  const fp = familyProgress(s, now);
  if (fp.claimed || fp.n < fp.goal || s.profiles.length === 0) return { state: s, reached: false };
  return {
    state: {
      ...s,
      family: { week: fp.week, claimed: true, badges: s.family.badges + 1 },
      profiles: s.profiles.map((p) => ({ ...p, stars: p.stars + FAMILY_BONUS_STARS, starsTotal: p.starsTotal + FAMILY_BONUS_STARS }))
    },
    reached: true
  };
}
