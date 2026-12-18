import { describe, expect, it } from 'vitest';
import { LESSON_EXAMPLES, VERNIERS, check, coincident, microParts, micBase, randomReading, vernierParts, vernierReading, type VernierType } from './gauge';

describe('버니어', () => {
  it('최소 눈금 — 39 mm/20 칸 → 0.05, 49 mm/50 칸 → 0.02 (MD24)', () => {
    for (const t of ['0.05', '0.02'] as VernierType[]) {
      const v = VERNIERS[t];
      expect(v.pitch - v.span / v.n).toBeCloseTo(v.lc, 12);
    }
  });
  it('MD24 예 — 23 + 7 × 0.05 = 23.35 · 41 + 18 × 0.02 = 41.36 · 39 + 49 × 0.02 = 39.98', () => {
    expect(vernierReading(23, 7, '0.05')).toBeCloseTo(23.35, 12);
    expect(vernierReading(41, 18, '0.02')).toBeCloseTo(41.36, 12);
    expect(vernierReading(39, 49, '0.02')).toBeCloseTo(39.98, 12);
    expect(vernierParts(23.35, '0.05')).toMatchObject({ main: 23, k: 7 });
    expect(vernierParts(41.36, '0.02')).toMatchObject({ main: 41, k: 18 });
  });
  it('그려진 눈금에서 «한 줄로 맞는 선»은 언제나 정답 번호 하나뿐(다음으로 가까운 선은 최소 눈금만큼 어긋남)', () => {
    for (const t of ['0.05', '0.02'] as VernierType[]) {
      const { n, lc } = VERNIERS[t];
      for (let k = 0; k < n; k++) {
        const R = 37 + k * lc;
        const c = coincident(R, t);
        expect(c.i === k || (k === 0 && c.i === n)).toBe(true);
        expect(c.gap).toBeLessThan(1e-9);
      }
    }
  });
});

describe('마이크로미터', () => {
  it('MD24 — 12.5 + 0.28 = 12.78 · 39.5 + 0.48 = 39.98', () => {
    expect(microParts(12.78)).toEqual({ mm: 12, half: true, sleeve: 12.5, thimble: 28 });
    expect(microParts(39.98)).toEqual({ mm: 39, half: true, sleeve: 39.5, thimble: 48 });
    expect(microParts(7.21)).toEqual({ mm: 7, half: false, sleeve: 7, thimble: 21 });
    expect(micBase(39.98)).toBe(25);
    expect(micBase(12.78)).toBe(0);
  });
});

describe('채점', () => {
  it('맞음 · 0.5 놓침 · 0.1 곱함 · 빈칸', () => {
    expect(check('mic', 12.78, '12.78')).toEqual({ ok: true });
    expect(check('mic', 12.78, '12.28')).toMatchObject({ ok: false });
    expect((check('mic', 12.78, '12.28') as { hint: string }).hint).toContain('0.5');
    expect((check('v05', 23.35, '23.7') as { hint: string }).hint).toContain('0.1');
    expect(check('v05', 23.35, '23.35')).toEqual({ ok: true });
    expect(check('v05', 23.35, '23.30')).toMatchObject({ ok: false });
    expect(check('v02', 41.36, '')).toBeNull();
  });
  it('무작위 읽음은 최소 눈금의 배수', () => {
    let s = 1;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 200; i++) {
      for (const [tool, lc] of [['v05', 0.05], ['v02', 0.02], ['mic', 0.01]] as const) {
        const R = randomReading(tool, rnd);
        expect(Math.abs(R / lc - Math.round(R / lc))).toBeLessThan(1e-6);
      }
    }
  });
  it('레슨 예제는 자기 채점을 통과', () => {
    for (const e of LESSON_EXAMPLES) expect(check(e.tool, e.R, e.R.toFixed(2))).toEqual({ ok: true });
  });
});
