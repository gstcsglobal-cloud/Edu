// 레슨 → 도구 역색인이 도구 TABS 와 어긋나지 않는지, 가리키는 레슨이 실제로 있는지.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
// @ts-expect-error — 스크립트는 .mjs(타입 없음)
import { build, render } from '../../scripts/gen-lesson-tools.mjs';
import { LESSON_TOOLS } from './lessonTools.gen';
import { getLessonMeta } from '../content/load';
import { TOOL_IDS } from './registry';

describe('lessonTools.gen', () => {
  it('최신이다 (아니면 node scripts/gen-lesson-tools.mjs)', () => {
    expect(fs.readFileSync(new URL('./lessonTools.gen.ts', import.meta.url), 'utf8')).toBe(render(build()));
  });
  it('레슨 id 와 도구 id 가 모두 실제로 있다', () => {
    for (const [lesson, list] of Object.entries(LESSON_TOOLS)) {
      expect(getLessonMeta(lesson), lesson).toBeTruthy();
      for (const t of list) expect(TOOL_IDS, t.href).toContain(t.href.split('/')[2]);
    }
  });
});
