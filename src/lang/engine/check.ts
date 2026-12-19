// 답 맞추기 — 사람이 «맞게 쓴» 답을 틀렸다고 하지 않는 것이 먼저다.
// 대소문자 · 문장부호 · 전각/반각 · 가타카나/히라가나 · 병음 성조 숫자/부호 · 영어 축약형을 같게 본다.
import type { LangCode, BuildItem, FillItem } from '../schema';
import { isChinese } from '../schema';
import { pinyinKey } from './pinyin';

const CONTRACTIONS: Array<[RegExp, string]> = [
  [/\bi'm\b/g, 'i am'], [/\b(you|we|they)'re\b/g, '$1 are'], [/\b(it|that|there|he|she|what)'s\b/g, '$1 is'],
  [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\b(\w+)n't\b/g, '$1 not'],
  [/\b(i|you|we|they|he|she|it)'ll\b/g, '$1 will'], [/\b(i|you|we|they)'ve\b/g, '$1 have'], [/\blet's\b/g, 'let us'],
];

/** 가타카나 → 히라가나(장음 ー 는 그대로). */
export function kataToHira(s: string): string {
  return s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

/** 비교용으로 다듬기. */
export function normText(input: string, lang: LangCode): string {
  let s = input.normalize('NFKC').toLowerCase().replace(/[‘’`´]/g, "'");
  if (lang === 'en') {
    for (const [re, rep] of CONTRACTIONS) s = s.replace(re, rep);
    return s.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  if (lang === 'ja') s = kataToHira(s);
  return s.replace(/[^\p{L}\p{N}ー]/gu, '');
}

/** 입력이 받아 줄 답들 중 하나와 같은가. readings: 병음·가나 읽기로 써도 맞게. */
export function matchesAny(input: string, accepted: readonly string[], lang: LangCode, readings: readonly string[] = []): boolean {
  const n = normText(input, lang);
  if (!n) return false;
  if (accepted.some((a) => normText(a, lang) === n)) return true;
  if (lang === 'ja' && readings.some((r) => normText(r, 'ja') === n)) return true;
  if (isChinese(lang)) {
    const k = pinyinKey(input);
    if (k && [...readings, ...accepted].some((r) => pinyinKey(r) === k)) return true;
  }
  return false;
}

export function checkFill(item: FillItem, input: string, lang: LangCode): boolean {
  return matchesAny(input, [item.answer, ...(item.alts ?? [])], lang, item.reading ? [item.reading] : []);
}

export function checkBuild(item: BuildItem, picked: readonly string[]): boolean {
  const join = (xs: readonly string[]) => xs.join('\u0001');
  if (join(picked) === join(item.tiles)) return true;
  return (item.alts ?? []).some((a) => join(a) === join(picked));
}

/** 최장 공통 부분열 길이 */
function lcs<T>(a: readonly T[], b: readonly T[]): number {
  const dp = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let prev = 0;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** 음성 인식 결과가 목표 문장과 얼마나 닮았나(0–1). 영어는 낱말, 일본어·중국어는 글자 단위. */
export function similarity(heard: string, target: string, lang: LangCode): number {
  const a = normText(heard, lang);
  const b = normText(target, lang);
  if (!a || !b) return 0;
  const ta = lang === 'en' ? a.split(' ') : [...a];
  const tb = lang === 'en' ? b.split(' ') : [...b];
  return lcs(ta, tb) / Math.max(ta.length, tb.length);
}

export type SpeakVerdict = 'great' | 'close' | 'retry';
export function speakVerdict(score: number): SpeakVerdict {
  return score >= 0.8 ? 'great' : score >= 0.5 ? 'close' : 'retry';
}
