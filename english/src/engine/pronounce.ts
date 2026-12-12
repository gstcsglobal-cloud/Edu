// 발음 놀이의 규칙(순수 함수) — 발음 챌린지 계단 · 억양 세계여행.
// 둘 다 «별만»: 말소리는 기기 음성 인식이 흉내만 낼 수 있어 코인·SRS 익힘의 근거가 되지 못한다(applyRound 가 막는다 — STARS_ONLY).
import type { Profile } from './types';
import type { PronounceContent, MinimalPair, LadderItem, Accent, WordDiff } from '../content/pronounce';
import { shuffle, sample, type Rng } from './rng';

// ── 발음 챌린지 계단 ──
// 6계단: 소리 구별 → 낱말 → 두 낱말 → 문장 → 잰말놀이 → 빠른 잰말놀이. 한국 아이가 헷갈리는 소리(r/l · f/p · v/b · th/s · z/j · i/ee)를
// 귀로 먼저 가르고, 그 소리를 점점 긴 덩어리 속에서 말하게 한다. 마지막 계단만 «말도 안 되게» 어렵다.
export const LADDER_STEPS = [
  { step: 1, name: '소리 알', emoji: '🐣', desc: '헷갈리는 두 소리 듣고 고르기' },
  { step: 2, name: '새싹 단어', emoji: '🌱', desc: '까다로운 소리가 든 낱말' },
  { step: 3, name: '두 단어 줄기', emoji: '🌿', desc: '두 낱말 이어 말하기' },
  { step: 4, name: '문장 나무', emoji: '🌳', desc: '짧은 문장' },
  { step: 5, name: '꼬마 용', emoji: '🐲', desc: '잰말놀이 시작' },
  { step: 6, name: '혀꼬임 드래곤', emoji: '🐉', desc: '빠르고 긴 잰말놀이' }
] as const;
export const LADDER_TOP = 6;
/** 잰말놀이 계단(5·6) */
export const isTwisterStep = (step: number) => step >= 5;

/** 한 계단에서 맞는 «정확도» 기준 — 잰말놀이는 기기 인식이 자주 놓쳐서 느슨하게 */
export const passMark = (step: number) => (isTwisterStep(step) ? 0.6 : 0.8);
/** 3학년 이하는 한 계단에 2줄, 그 위는 3줄 */
export const itemsPerStep = (grade: number) => (grade <= 4 ? 2 : 3);
/** 다시 들려줄 빠르기 — 마지막 계단은 빠르게 */
export const stepRate = (step: number) => (step >= LADDER_TOP ? 1.1 : isTwisterStep(step) ? 0.95 : 0.85);

const words = (t: string) => t.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean);

/**
 * 들은 말 → 목표 낱말이 몇 %나 들렸나(0–1). 여러 후보 중 가장 좋은 것. 같은 낱말이 여러 번 나오는 잰말놀이는 «개수»까지 센다.
 */
export function speechScore(heard: string[], target: string): number {
  const want = words(target);
  if (!want.length) return 0;
  let best = 0;
  for (const h of heard) {
    const got = new Map<string, number>();
    for (const w of words(h)) got.set(w, (got.get(w) ?? 0) + 1);
    let hit = 0;
    for (const w of want) { const n = got.get(w) ?? 0; if (n > 0) { hit++; got.set(w, n - 1); } }
    best = Math.max(best, hit / want.length);
  }
  return best;
}

export type LadderQ =
  | { kind: 'pair'; id: string; pair: MinimalPair; word: number; target: 0 | 1 }
  | { kind: 'say'; id: string; item: LadderItem };

/** 한 계단의 문제 — 1계단은 소리 구별(듣고 고르기), 2계단부터 따라 말하기. 3학년 이하는 짧은 줄(level 1)만. */
export function ladderRound(c: PronounceContent, step: number, grade: number, rng: Rng): LadderQ[] {
  const n = itemsPerStep(grade);
  if (step === 1) {
    return sample(c.pairs, n, rng).map((pair) => {
      const word = Math.floor(rng() * pair.words.length);
      return { kind: 'pair' as const, id: `${pair.id}:${word}`, pair, word, target: (rng() < 0.5 ? 0 : 1) as 0 | 1 };
    });
  }
  const pool = (c.steps.find((s) => s.step === step)?.items ?? []).filter((i) => grade >= 5 || i.level === 1);
  return sample(pool, n, rng).map((item) => ({ kind: 'say' as const, id: item.id, item }));
}

/** 그 단계 통과? — 정확도 평균이 기준 이상(자기 체크는 1로 친다: 마이크가 없는 아이도 끝까지 오를 수 있게) */
export function stepPassed(scores: number[], step: number): boolean {
  if (!scores.length) return false;
  return scores.reduce((a, b) => a + b, 0) / scores.length >= passMark(step);
}

export type LadderRecord = NonNullable<Profile['ladder']>;
export const freshLadder = (): LadderRecord => ({ top: 0, acc: {}, plays: 0 });

/** 한 단계 결과 기록 — 단계마다 최고 정확도(%) · 지금까지 오른 가장 높은 단계 */
export function recordStep(p: Profile, step: number, accuracy: number, passed: boolean): { profile: Profile; newBest: boolean; newTop: boolean } {
  const cur = p.ladder ?? freshLadder();
  const pct = Math.round(Math.max(0, Math.min(1, accuracy)) * 100);
  const prev = cur.acc[String(step)] ?? -1;
  const newBest = pct > prev;
  const newTop = passed && step > cur.top;
  const ladder: LadderRecord = { ...cur, acc: newBest ? { ...cur.acc, [String(step)]: pct } : cur.acc, top: newTop ? step : cur.top };
  return { profile: { ...p, ladder }, newBest, newTop };
}
export const countPlay = (p: Profile): Profile => ({ ...p, ladder: { ...(p.ladder ?? freshLadder()), plays: (p.ladder?.plays ?? 0) + 1 } });

/** 별 — 오른 단계마다 2, 꼭대기 5 더(코인 없음) */
export const ladderStars = (stepsPassed: number, reachedTop: boolean) => stepsPassed * 2 + (reachedTop ? 5 : 0);

/** «친구·가족에게 도전» 글 */
export function ladderShare(name: string, top: number): string {
  const s = LADDER_STEPS.find((x) => x.step === top);
  return top >= LADDER_TOP
    ? `🐉 ${name}: 영어 발음 챌린지 계단 꼭대기 — «혀꼬임 드래곤»을 길들였어요!\n너도 도전해 볼래? — 영어 모험`
    : `🪜 ${name}: 영어 발음 챌린지 계단 ${top}계단${s ? `(${s.emoji} ${s.name})` : ''}까지 올랐어요!\n너는 몇 계단까지 갈 수 있을까? — 영어 모험`;
}

// ── 목소리 찾기 ──
export type VoiceLike = { lang: string; name: string; voiceURI?: string; localService?: boolean };
const normLang = (l: string) => l.replace('_', '-').toLowerCase();

/** 그 언어(지역까지)의 목소리 — 정확히 같은 지역을 먼저, 없으면 같은 언어(allowBase) */
export function voiceFor<V extends VoiceLike>(voices: readonly V[], lang: string, allowBase = false): V | undefined {
  const want = normLang(lang);
  const exact = voices.filter((v) => normLang(v.lang) === want);
  if (exact.length) return exact.find((v) => v.localService) ?? exact[0];
  if (!allowBase) return undefined;
  const base = want.split('-')[0];
  return voices.find((v) => normLang(v.lang).split('-')[0] === base);
}

/** 이 기기에 실제로 있는 영어 억양들(내용의 순서대로, 억양마다 목소리 하나) */
export function detectAccents<V extends VoiceLike>(voices: readonly V[], accents: readonly Accent[]): { accent: Accent; voice: V }[] {
  const out: { accent: Accent; voice: V }[] = [];
  for (const a of accents) { const v = voiceFor(voices, a.lang); if (v) out.push({ accent: a, voice: v }); }
  return out;
}
/** 억양 듣기 퀴즈를 열 수 있나 — 다른 억양이 둘 이상 */
export const accentQuizReady = (found: readonly unknown[]) => found.length >= 2;

export type AccentQ = { sentence: { id: string; en: string; ko: string }; answer: number; options: number[] };
/** 억양 퀴즈 — found 의 번호로 답·보기(최대 4) */
export function accentQuiz(found: readonly unknown[], sentences: readonly { id: string; en: string; ko: string }[], n: number, rng: Rng): AccentQ[] {
  if (!accentQuizReady(found)) return [];
  const idx = found.map((_, i) => i);
  return Array.from({ length: n }, (_, k) => {
    const answer = Math.floor(rng() * found.length);
    const others = shuffle(idx.filter((i) => i !== answer), rng).slice(0, 3);
    return { sentence: sentences[k % sentences.length], answer, options: shuffle([answer, ...others], rng) };
  });
}

export type WordQ = { diff: WordDiff; ask: 'us' | 'uk'; options: string[] };
/** 낱말 차이 퀴즈(목소리 없이도) — «영국에서는 엘리베이터를 뭐라고 할까?» */
export function wordDiffQuiz(list: readonly WordDiff[], n: number, rng: Rng): WordQ[] {
  return sample(list, Math.min(n, list.length), rng).map((diff) => {
    const ask: 'us' | 'uk' = rng() < 0.6 ? 'uk' : 'us';
    const right = diff[ask];
    const wrong = shuffle(list.filter((d) => d.id !== diff.id), rng).slice(0, 2).map((d) => d[ask]);
    return { diff, ask, options: shuffle([right, diff[ask === 'uk' ? 'us' : 'uk'], ...wrong].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4), rng) };
  });
}
