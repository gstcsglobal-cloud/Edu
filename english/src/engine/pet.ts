// 펫 — 처음 고른 알이 학습(정답)과 먹이(별)로 5단계 진화한다. 굶겨도 줄지 않는다(벌 없음).
import type { Pet, PetKind } from './types';

export const PET_STAGES = [0, 40, 150, 400, 1000];
export const STAGE_NAMES = ['알', '아기', '꼬마', '청소년', '어른'];

export const PET_KINDS: Record<PetKind, { label: string; stages: string[] }> = {
  dragon: { label: '용', stages: ['🥚', '🦎', '🐊', '🐉', '🐲'] },
  cat: { label: '고양이', stages: ['🥚', '🐱', '😺', '🐈', '🦁'] },
  bird: { label: '새', stages: ['🥚', '🐣', '🐥', '🐦', '🦚'] },
  dino: { label: '공룡', stages: ['🥚', '🦎', '🦕', '🦖', '🐲'] }
};

export function petStage(xp: number): number {
  let s = 0;
  for (let i = 0; i < PET_STAGES.length; i++) if (xp >= PET_STAGES[i]) s = i;
  return s;
}

export const petEmoji = (p: Pet) => PET_KINDS[p.kind].stages[petStage(p.xp)];

/** 다음 단계까지 진행률 0–1 (마지막 단계면 1) */
export function petProgress(xp: number): number {
  const s = petStage(xp);
  if (s >= PET_STAGES.length - 1) return 1;
  return (xp - PET_STAGES[s]) / (PET_STAGES[s + 1] - PET_STAGES[s]);
}

export function addPetXp(p: Pet, n: number): { pet: Pet; evolved: boolean } {
  if (n <= 0) return { pet: p, evolved: false };
  const pet = { ...p, xp: p.xp + n };
  return { pet, evolved: petStage(pet.xp) > petStage(p.xp) };
}
