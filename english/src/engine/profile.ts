// 프로필 — 아이마다 하나(이름·아바타·학년). 형제 «순위»는 없다: 각자 자기 기록만.
import type { AppState, PetKind, Profile, DayStat } from './types';
import { defaultDifficulty } from './adaptive';
import { uid } from './rng';
import { dayKey } from './time';

export const AVATARS = ['🦊', '🐼', '🐯', '🐰', '🐨', '🐸', '🦄', '🐧', '🐻', '🐵', '🦁', '🐹'];

/** 이름 길이(윗줄에 별·코인과 같이 들어가게) */
export const NAME_MAX = 8;

export const defaultStartWorld = (grade: number) => (grade <= 3 ? 1 : grade <= 4 ? 2 : 3);

export function newProfile(input: { name: string; avatar: string; grade: number; pet: PetKind; petName?: string }, now: Date, id = uid()): Profile {
  const name = input.name.trim().slice(0, NAME_MAX);
  if (!name) throw new Error('이름을 적어 주세요');
  const g = Math.max(1, Math.min(9, Math.round(input.grade)));
  return {
    id, name, avatar: input.avatar, grade: g, createdAt: now.toISOString(), placementDone: false,
    startWorld: defaultStartWorld(g), unlocked: [], srs: {}, stars: 0, starsTotal: 0, starsWeek: { week: '', n: 0 },
    streak: { count: 0, best: 0 }, pet: { kind: input.pet, name: (input.petName ?? '').trim().slice(0, 10) || '몽이', xp: 0 },
    inventory: [], equipped: {}, badges: [], bests: {}, stats: {}, difficulty: defaultDifficulty(g), recent: [], sinceChange: 0,
    bossesBeaten: 0, storiesRead: [], prefs: { rate: g <= 3 ? 0.8 : 0.9, koHints: g <= 4, showKo: g <= 4 }, learnToggle: 0, coinedKeys: []
  };
}

export function addProfile(s: AppState, p: Profile): AppState {
  if (s.profiles.length >= 6) throw new Error('프로필은 6개까지');
  return { ...s, profiles: [...s.profiles, p], activeId: p.id };
}

export const getProfile = (s: AppState, id: string | undefined) => s.profiles.find((p) => p.id === id);

export function updateProfile(s: AppState, id: string, fn: (p: Profile) => Profile): AppState {
  return { ...s, profiles: s.profiles.map((p) => (p.id === id ? fn(p) : p)) };
}

export const emptyDay = (): DayStat => ({ answered: 0, correct: 0, learned: 0, newSeen: 0, ms: 0, coins: 0, stars: 0 });

export function dayStat(p: Profile, day: string): DayStat {
  return p.stats[day] ?? emptyDay();
}

export function bumpDay(p: Profile, day: string, patch: Partial<DayStat>): Profile {
  const cur = dayStat(p, day);
  const next: DayStat = { ...cur };
  for (const [k, v] of Object.entries(patch) as [keyof DayStat, number | boolean][]) {
    if (typeof v === 'number') (next[k] as number) = ((cur[k] as number) ?? 0) + v;
    else (next[k] as boolean) = v;
  }
  return { ...p, stats: { ...p.stats, [day]: next } };
}

export const todayKey = (now: Date) => dayKey(now);
