import { describe, expect, it } from 'vitest';
import { MODELS, PUZZLE_COUNT, makePuzzle, model, project, rotateZ, viewKey, type View } from './proj';

const has = (v: View, kind: 'visible' | 'hidden', x1: number, y1: number, x2: number, y2: number) =>
  v.segs.some((s) => s.kind === kind && s.x1 === x1 && s.y1 === y1 && s.x2 === x2 && s.y2 === y2);

describe('투상 계산', () => {
  it('정육면체 한 칸 — 세 그림 모두 정사각형 외형선 네 줄, 숨은선 없음', () => {
    const m = model('c', 'cube', [['#']]);
    for (const d of ['front', 'top', 'right'] as const) {
      const v = project(m, d);
      expect(v.w).toBe(1); expect(v.h).toBe(1);
      expect(v.segs).toHaveLength(4);
      expect(v.segs.every((s) => s.kind === 'visible')).toBe(true);
    }
  });

  it('DR01 풀이 — 가운데 세로 관통 구멍: 정면도·우측면도에 위에서 아래까지 파선 두 줄, 평면도엔 보이는 구멍 테두리', () => {
    const m = model('hole', 'hole', [
      ['###', '#.#', '###'],
      ['###', '#.#', '###'],
    ]);
    const f = project(m, 'front');
    expect(f.w).toBe(3); expect(f.h).toBe(2);
    expect(has(f, 'hidden', 1, 0, 1, 2)).toBe(true);
    expect(has(f, 'hidden', 2, 0, 2, 2)).toBe(true);
    expect(f.segs.filter((s) => s.kind === 'hidden')).toHaveLength(2);
    const r = project(m, 'right');
    expect(has(r, 'hidden', 1, 0, 1, 2)).toBe(true);
    expect(has(r, 'hidden', 2, 0, 2, 2)).toBe(true);
    const t = project(m, 'top');
    expect(t.segs.every((s) => s.kind === 'visible')).toBe(true);
    expect(has(t, 'visible', 1, 1, 1, 2)).toBe(true); // 구멍 왼쪽 벽
    expect(has(t, 'visible', 1, 1, 2, 1)).toBe(true); // 구멍 뒤쪽 벽
  });

  it('L 브래킷 — 정면도는 L 외곽, 평면도에는 세운 판의 모서리가 보이는 선', () => {
    const m = MODELS.find((x) => x.id === 'lbrk')!;
    const f = project(m, 'front');
    expect(f.segs.every((s) => s.kind === 'visible')).toBe(true);
    expect(has(f, 'visible', 1, 0, 1, 2)).toBe(true); // 세운 판의 오른쪽 면(높이 1~3)
    const t = project(m, 'top');
    expect(has(t, 'visible', 1, 0, 1, 3)).toBe(true);
  });

  it('제3각법 평면도: 그림 아래 가장자리 = 물체의 앞 (앞쪽 홈이 아래쪽에 나온다)', () => {
    const m = MODELS.find((x) => x.id === 'notch')!; // 위층 앞줄 가운데가 비었다
    const t = project(m, 'top');
    // 홈의 바닥 모서리: 앞(그림 아래쪽, y=1~2 줄)에 세로선 x=1, x=2
    expect(has(t, 'visible', 1, 1, 1, 2)).toBe(true);
    expect(has(t, 'visible', 2, 1, 2, 2)).toBe(true);
    expect(has(t, 'visible', 1, 0, 1, 1)).toBe(false);
  });

  it('돌려도 칸 수는 같다', () => {
    for (const m of MODELS) for (let k = 0; k < 4; k++) expect(rotateZ(m, k).vox.length).toBe(m.vox.length);
    const m = MODELS[0];
    expect(viewKey(project(rotateZ(m, 4), 'front'))).toBe(viewKey(project(m, 'front')));
  });
});

describe('퍼즐 보기', () => {
  it(`${PUZZLE_COUNT}문제 — 보기 4개가 모두 다르고, 정답은 모형에서 계산한 그림, 제1각법 함정이 늘 들어 있다`, () => {
    expect(PUZZLE_COUNT).toBeGreaterThanOrEqual(10);
    for (let i = 0; i < PUZZLE_COUNT; i++) {
      const p = makePuzzle(i);
      expect(p.options).toHaveLength(4);
      const keys = p.options.map((o) => viewKey(o.view));
      expect(new Set(keys).size).toBe(4);
      expect(keys[p.answer]).toBe(viewKey(project(p.model, p.ask)));
      const trap = p.options.find((o) => o.tag === 'firstAngle');
      expect(trap, p.model.id).toBeTruthy();
      expect(viewKey(trap!.view)).toBe(viewKey(project(p.model, p.ask === 'top' ? 'bottom' : 'left')));
      expect(p.options.filter((o) => o.tag === 'correct')).toHaveLength(1);
    }
  });
  it('같은 번호는 같은 순서(다시 열어도 보기가 안 바뀐다)', () => {
    expect(makePuzzle(3).options.map((o) => o.tag)).toEqual(makePuzzle(3).options.map((o) => o.tag));
  });
});
