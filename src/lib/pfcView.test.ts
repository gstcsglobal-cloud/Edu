import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_PFC, fmtAuto, loadPfc, N2_PRESETS, parseNum, PFC_KEY, pfcRows, sanitizePfc, savePfc } from './pfcView';

const g = globalThis as { localStorage?: unknown };
afterEach(() => { delete g.localStorage; });

function memStore(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m };
}

describe('PFC 계산기 입력 저장', () => {
  it('기본값: CF4 · 10,000 ppm · 1,400 °C · CDA · λ 1.2', () => {
    expect(DEFAULT_PFC).toMatchObject({ gas: 'CF4', ppm: 10000, targetC: 1400, oxidizer: 'cda', lambda: 1.2 });
    expect(N2_PRESETS).toEqual([50, 100, 150, 200, 300, 400, 500]);
  });

  it('깨진 칸만 기본값으로 — λ<1·음수·문자·모르는 가스', () => {
    const s = sanitizePfc({ gas: 'XX', ppm: -5, targetC: 'hot', oxidizer: 'air', lambda: 0.8, customN2: 300 });
    expect(s).toEqual({ ...DEFAULT_PFC, customN2: 300 });
    expect(sanitizePfc({ gas: 'NF3', targetC: 1100, oxidizer: 'o2', lambda: 1.5 })).toMatchObject({ gas: 'NF3', targetC: 1100, oxidizer: 'o2', lambda: 1.5 });
    expect(sanitizePfc(null)).toEqual(DEFAULT_PFC);
    expect(sanitizePfc('x')).toEqual(DEFAULT_PFC);
  });

  it('저장소가 없거나 깨진 JSON·던지는 저장소여도 죽지 않는다', () => {
    expect(loadPfc()).toEqual(DEFAULT_PFC);
    g.localStorage = memStore({ [PFC_KEY]: '{not json' });
    expect(loadPfc()).toEqual(DEFAULT_PFC);
    g.localStorage = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); } };
    expect(loadPfc()).toEqual(DEFAULT_PFC);
    expect(() => savePfc(DEFAULT_PFC)).not.toThrow();
  });

  it('저장 → 다시 읽기', () => {
    const st = memStore();
    g.localStorage = st;
    savePfc({ ...DEFAULT_PFC, gas: 'SF6', ppm: 5000, customN2: 250 });
    expect(loadPfc()).toMatchObject({ gas: 'SF6', ppm: 5000, customN2: 250 });
    expect(st.m.has(PFC_KEY)).toBe(true);
  });
});

describe('표 행·표시', () => {
  it('프리셋 7줄이 모두 풀리고 N2 순서대로 연료가 는다', () => {
    const rows = pfcRows(DEFAULT_PFC, N2_PRESETS);
    expect(rows.every((x) => x.r.ok)).toBe(true);
    for (let i = 1; i < rows.length; i++) expect(rows[i].r.ch4Lpm).toBeGreaterThan(rows[i - 1].r.ch4Lpm);
  });

  it('parseNum · fmtAuto', () => {
    expect(parseNum('10,000')).toBe(10000);
    expect(Number.isNaN(parseNum(' '))).toBe(true);
    expect(fmtAuto(1234.5)).toBe('1,235');
    expect(fmtAuto(22.71)).toBe('22.7');
    expect(fmtAuto(1.0101)).toBe('1.01');
    expect(fmtAuto(0.50505)).toBe('0.505');
    expect(fmtAuto(NaN)).toBe('—');
  });
});
