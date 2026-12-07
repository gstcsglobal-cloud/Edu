// 레슨 한 개만 깊이를 올린 기록(«심화로 더 들어가기»). 전역 설정은 건드리지 않고, 이번 실행 동안만 기억한다 —
// 레슨에서 올린 깊이를 같은 레슨 퀴즈도 따라가게 하려는 것.
import type { Level } from '../content/schema';
import { maxLevel } from './level';

const raised = new Map<string, Level>();

export function lessonLevel(lessonId: string, global: Level): Level {
  const r = raised.get(lessonId);
  return r ? maxLevel(global, r) : global;
}

export function raiseLessonLevel(lessonId: string, level: Level): void {
  const cur = raised.get(lessonId);
  raised.set(lessonId, cur ? maxLevel(cur, level) : level);
}
