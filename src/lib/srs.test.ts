import { describe, it, expect } from 'vitest';
import { recordWrong, recordRight, dueQuestions, sanitizeSrs, DAY_MS, LAST_BOX, type SrsState } from './srs';

const T0 = Date.UTC(2026, 0, 1);

describe('srs', () => {
  it('wrong → box 1, due in same session', () => {
    const s = recordWrong({}, 'L01-q1', T0);
    expect(s['L01-q1']).toEqual({ box: 1, due: T0 });
    expect(dueQuestions(s, T0)).toEqual(['L01-q1']);
  });

  it('right in review climbs 1 → 2 → 3 → 4 → 5 with 1/3/7/14 day gaps, then graduates', () => {
    let s: SrsState = recordWrong({}, 'q', T0);
    const gaps = [1, 3, 7, 14];
    let now = T0;
    for (let i = 0; i < gaps.length; i++) {
      s = recordRight(s, 'q', now);
      expect(s.q.box).toBe(i + 2);
      expect(s.q.due).toBe(now + gaps[i] * DAY_MS);
      expect(dueQuestions(s, now)).toEqual([]);
      expect(dueQuestions(s, s.q.due)).toEqual(['q']);
      now = s.q.due;
    }
    expect(s.q.box).toBe(LAST_BOX);
    s = recordRight(s, 'q', now);
    expect(s.q).toBeUndefined();
  });

  it('wrong again resets to box 1', () => {
    let s = recordWrong({}, 'q', T0);
    s = recordRight(s, 'q', T0);
    s = recordRight(s, 'q', T0 + DAY_MS);
    expect(s.q.box).toBe(3);
    s = recordWrong(s, 'q', T0 + 5 * DAY_MS);
    expect(s.q).toEqual({ box: 1, due: T0 + 5 * DAY_MS });
  });

  it('right on unknown id is a no-op and pure', () => {
    const s: SrsState = { a: { box: 2, due: T0 } };
    const r = recordRight(s, 'zzz', T0);
    expect(r).toBe(s);
    const w = recordWrong(s, 'b', T0);
    expect(s.b).toBeUndefined();
    expect(w.b.box).toBe(1);
  });

  it('dueQuestions sorts by due time, excludes future', () => {
    const s: SrsState = {
      late: { box: 2, due: T0 - 10 },
      early: { box: 2, due: T0 - 1000 },
      future: { box: 1, due: T0 + 1 },
    };
    expect(dueQuestions(s, T0)).toEqual(['early', 'late']);
  });

  it('sanitizeSrs drops corrupt items', () => {
    expect(sanitizeSrs({ a: { box: 2, due: 5 }, b: { box: 9, due: 1 }, c: 'x', d: { box: 1 } })).toEqual({ a: { box: 2, due: 5 } });
    expect(sanitizeSrs(null)).toEqual({});
    expect(sanitizeSrs('nope')).toEqual({});
  });
});
