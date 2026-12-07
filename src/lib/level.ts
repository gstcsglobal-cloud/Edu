// 깊이 계단 — «기초만 / 심화까지 / 전문까지». 카드·문항에 level 이 없으면 basic 으로 본다(schema.ts 약속).
// 순수 함수만 둔다(저장은 storage.ts 의 prefs).
import type { Level } from '../content/schema';

export const LEVELS: readonly Level[] = ['basic', 'deep', 'expert'];

/** 설정 단추 글자. */
export const LEVEL_SETTING_LABEL: Record<Level, string> = { basic: '기초만', deep: '심화까지', expert: '전문까지' };
/** 카드·문항에 붙는 작은 표 글자(basic 은 표를 달지 않는다). */
export const LEVEL_CHIP: Record<Level, string> = { basic: '기초', deep: '심화', expert: '전문' };

export function isLevel(v: unknown): v is Level {
  return typeof v === 'string' && (LEVELS as readonly string[]).includes(v);
}

/** 모르는 값·빠진 값 → basic(0). */
export function levelRank(l: unknown): number {
  return isLevel(l) ? LEVELS.indexOf(l) : 0;
}

export function maxLevel(a: Level, b: Level): Level {
  return levelRank(a) >= levelRank(b) ? a : b;
}

export function visibleAt(item: { level?: unknown }, setting: Level): boolean {
  return levelRank(item.level) <= levelRank(setting);
}

export function filterByLevel<T extends { level?: unknown }>(items: readonly T[], setting: Level): T[] {
  return items.filter((it) => visibleAt(it, setting));
}

/** 지금 설정보다 한 칸 위 — 그 칸을 열면 새로 보일 개수. 더 열 것이 없으면 null.
 *  한 칸 위에 아무것도 없고 두 칸 위에만 있으면 거기까지 건너뛴다(빈 계단을 누르게 하지 않는다). */
export function nextLevelReveal(items: readonly { level?: unknown }[], setting: Level): { level: Level; count: number } | null {
  for (let r = levelRank(setting) + 1; r < LEVELS.length; r++) {
    const lv = LEVELS[r];
    const count = items.filter((it) => levelRank(it.level) > levelRank(setting) && levelRank(it.level) <= r).length;
    if (count > 0) return { level: lv, count };
  }
  return null;
}
