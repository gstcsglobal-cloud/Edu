// 부모용 주간 리포트 + 밤 시간 잠금.
import type { AppState, Settings } from './types';
import { getProfile, dayStat } from './profile';
import { addDays, dayKey, inWindow } from './time';

export type WeeklyReport = {
  days: { day: string; answered: number; correct: number; learned: number; minutes: number; adventure: boolean }[];
  studyDays: number;
  answered: number;
  accuracy: number; // 0–1
  learned: number;
  minutes: number;
  coins: number;
  stars: number;
  mastered: number; // 지금까지 익힌 총수
};

/** 최근 7일(오늘 포함) */
export function weeklyReport(s: AppState, pid: string, now: Date): WeeklyReport {
  const p = getProfile(s, pid)!;
  const today = dayKey(now);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((day) => {
    const d = dayStat(p, day);
    return { day, answered: d.answered, correct: d.correct, learned: d.learned, minutes: Math.round(d.ms / 60000), adventure: !!d.adventure, coins: d.coins, stars: d.stars };
  });
  const answered = days.reduce((a, d) => a + d.answered, 0);
  const correct = days.reduce((a, d) => a + d.correct, 0);
  return {
    days,
    studyDays: days.filter((d) => d.answered > 0 || d.adventure).length,
    answered,
    accuracy: answered ? correct / answered : 0,
    learned: days.reduce((a, d) => a + d.learned, 0),
    minutes: days.reduce((a, d) => a + d.minutes, 0),
    coins: days.reduce((a, d) => a + d.coins, 0),
    stars: days.reduce((a, d) => a + d.stars, 0),
    mastered: Object.values(p.srs).filter((c) => c.mastered).length
  };
}

/** 밤 잠금 — 놀이터·이야기는 잠기고, 복습은 된다 */
export function isNightLocked(settings: Settings, now: Date): boolean {
  return settings.nightLock.enabled && inWindow(now, settings.nightLock.start, settings.nightLock.end);
}

export function minutesToday(s: AppState, pid: string, now: Date): number {
  const p = getProfile(s, pid);
  return p ? Math.round(dayStat(p, dayKey(now)).ms / 60000) : 0;
}
