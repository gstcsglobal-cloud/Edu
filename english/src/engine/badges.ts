// 배지 — «처음 100단어», «보스 10마리», «이야기 5편» … 한 번 받으면 그대로(빼앗지 않는다).
import type { Profile } from './types';
import { petStage } from './pet';

export type BadgeDef = { id: string; emoji: string; name: string; desc: string; test: (p: Profile) => boolean };

const mastered = (p: Profile) => Object.values(p.srs).filter((c) => c.mastered).length;
const rare = (p: Profile) => Object.values(p.srs).filter((c) => c.rare).length;

export const BADGES: BadgeDef[] = [
  { id: 'first-step', emoji: '👣', name: '첫걸음', desc: '첫 문제를 풀었어요', test: (p) => Object.values(p.stats).some((d) => d.answered > 0) },
  { id: 'words-10', emoji: '🌱', name: '새싹 10', desc: '10개를 익혔어요', test: (p) => mastered(p) >= 10 },
  { id: 'words-100', emoji: '🌳', name: '나무 100', desc: '처음 100개를 익혔어요', test: (p) => mastered(p) >= 100 },
  { id: 'words-300', emoji: '🏔️', name: '산 300', desc: '300개를 익혔어요', test: (p) => mastered(p) >= 300 },
  { id: 'rare-1', emoji: '💎', name: '극복', desc: '잘 틀리던 단어를 익혔어요', test: (p) => rare(p) >= 1 },
  { id: 'boss-1', emoji: '⚔️', name: '첫 보스', desc: '보스를 처음 이겼어요', test: (p) => p.bossesBeaten >= 1 },
  { id: 'boss-10', emoji: '🛡️', name: '보스 10', desc: '보스 10마리를 이겼어요', test: (p) => p.bossesBeaten >= 10 },
  { id: 'story-1', emoji: '📖', name: '첫 이야기', desc: '이야기 한 편을 읽었어요', test: (p) => p.storiesRead.length >= 1 },
  { id: 'story-5', emoji: '📚', name: '책벌레', desc: '이야기 5편을 읽었어요', test: (p) => p.storiesRead.length >= 5 },
  { id: 'streak-3', emoji: '🔥', name: '3일 불꽃', desc: '3일 연속', test: (p) => p.streak.best >= 3 },
  { id: 'streak-7', emoji: '🌟', name: '7일 불꽃', desc: '7일 연속', test: (p) => p.streak.best >= 7 },
  { id: 'streak-30', emoji: '🏆', name: '30일 불꽃', desc: '30일 연속', test: (p) => p.streak.best >= 30 },
  { id: 'pet-adult', emoji: '🐲', name: '다 컸어요', desc: '펫이 어른이 됐어요', test: (p) => petStage(p.pet.xp) >= 4 },
  { id: 'rush-15', emoji: '⚡', name: '번개', desc: '스피드 퀴즈 15개', test: (p) => (p.bests.rush ?? 0) >= 15 },
  { id: 'weekly', emoji: '🗓️', name: '주간 도전', desc: '주간 도전 통과', test: (p) => !!p.weeklyChallenge?.passed }
];

/** 새로 받은 배지 id 들과 갱신된 프로필 */
export function evaluateBadges(p: Profile): { profile: Profile; earned: BadgeDef[] } {
  const earned = BADGES.filter((b) => !p.badges.includes(b.id) && b.test(p));
  if (!earned.length) return { profile: p, earned };
  return { profile: { ...p, badges: [...p.badges, ...earned.map((b) => b.id)] }, earned };
}
