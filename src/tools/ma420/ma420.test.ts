import { describe, expect, it } from 'vitest';
import { compute, DEFAULT_MA420, PRESETS, quickTable, zoneOf, type Ma420Input } from './ma420';

const run = (over: Partial<Ma420Input>) => compute({ ...DEFAULT_MA420, ...over });

describe('ma420 — IN03 기본 환산', () => {
  it('0–100 kPa, 12 mA → 50 % → 50 kPa', () => {
    const r = run({ kind: 'mA', value: 12 });
    expect(r.proc).toBeCloseTo(0.5, 12);
    expect(r.value).toBeCloseTo(50, 12);
  });
  it('거꾸로 75 kPa → 16 mA', () => {
    expect(run({ kind: 'eng', value: 75 }).mA).toBeCloseTo(16, 12);
  });
  it('자주 쓰는 점: 4·8·12·16·20 mA = 0·25·50·75·100 %', () => {
    expect(quickTable(DEFAULT_MA420).map((x) => Math.round(x.pct))).toEqual([0, 25, 50, 75, 100]);
  });
  it('풀이 ①: −1,000–0 Pa, 13.6 mA → −400 Pa · −250 Pa → 16.0 mA', () => {
    const base = { lrv: -1000, urv: 0, unit: 'Pa' };
    expect(run({ ...base, kind: 'mA', value: 13.6 }).value).toBeCloseTo(-400, 9);
    expect(run({ ...base, kind: 'eng', value: -250 }).mA).toBeCloseTo(16, 12);
  });
  it('현장: 0 mA → −25 % → −25 kPa (단선의 지문)', () => {
    const r = run({ kind: 'mA', value: 0 });
    expect(r.proc).toBeCloseTo(-0.25, 12);
    expect(r.value).toBeCloseTo(-25, 12);
    expect(r.zone).toBe('open');
  });
  it('% 입력: 50 % → 12 mA', () => { expect(run({ kind: 'pct', value: 50 }).mA).toBeCloseTo(12, 12); });
  it('하한 = 상한이면 오류', () => { expect(run({ lrv: 5, urv: 5 }).ok).toBe(false); });
});

describe('ma420 — NAMUR NE43(IN03 전문)', () => {
  it('3.8 mA = −1.25 %, 20.5 mA ≈ 103.1 %', () => {
    expect(run({ kind: 'mA', value: 3.8 }).proc * 100).toBeCloseTo(-1.25, 9);
    expect(run({ kind: 'mA', value: 20.5 }).proc * 100).toBeCloseTo(103.125, 9);
  });
  it('구간: ≤3.6 고장 · 3.6–3.8 틈 · 3.8–4 아래 · 4–20 정상 · 20–20.5 위 · 20.5–21 틈 · ≥21 고장', () => {
    expect(zoneOf(3.6)).toBe('failLow');
    expect(zoneOf(3.7)).toBe('gapLow');
    expect(zoneOf(3.8)).toBe('under');
    expect(zoneOf(4)).toBe('normal');
    expect(zoneOf(20)).toBe('normal');
    expect(zoneOf(20.5)).toBe('over');
    expect(zoneOf(20.8)).toBe('gapHigh');
    expect(zoneOf(21)).toBe('failHigh');
    expect(zoneOf(0)).toBe('open');
  });
  it('고장 신호를 값으로 읽으면 −2.5 % · 106.25 % (IN03 «받는 쪽도 맞춰야»)', () => {
    expect(run({ kind: 'mA', value: 3.6 }).proc * 100).toBeCloseTo(-2.5, 9);
    expect(run({ kind: 'mA', value: 21 }).proc * 100).toBeCloseTo(106.25, 9);
  });
});

describe('ma420 — 개평(IN07)', () => {
  it('12 mA(차압 50 %) → 유량 70.7 %', () => {
    const r = run({ kind: 'mA', value: 12, sqrt: true });
    expect(r.sig).toBeCloseTo(0.5, 12);
    expect(r.proc * 100).toBeCloseTo(70.71, 2);
  });
  it('유량 50 % → 차압 25 % → 8 mA', () => {
    const r = run({ kind: 'pct', value: 50, sqrt: true });
    expect(r.sig).toBeCloseTo(0.25, 12);
    expect(r.mA).toBeCloseTo(8, 12);
  });
  it('4 mA 아래는 유량 0 으로', () => { expect(run({ kind: 'mA', value: 3.9, sqrt: true }).proc).toBe(0); });
});

describe('ma420 — 역동작', () => {
  it('4 mA = 상한, 20 mA = 하한 · 12 mA 는 가운데', () => {
    expect(run({ kind: 'mA', value: 4, reverse: true }).value).toBeCloseTo(100, 12);
    expect(run({ kind: 'mA', value: 20, reverse: true }).value).toBeCloseTo(0, 12);
    expect(run({ kind: 'mA', value: 8, reverse: true }).value).toBeCloseTo(75, 12);
    expect(run({ kind: 'eng', value: 75, reverse: true }).mA).toBeCloseTo(8, 12);
  });
});

describe('ma420 — PLC 원시값(EL23)', () => {
  const el23 = { lrv: 0, urv: 150, unit: '°C', rawOn: true, rawMin: 0, rawMax: 4000 };
  it('원시값 2,400 → 13.6 mA → 90 °C', () => {
    const r = run({ ...el23, kind: 'raw', value: 2400 });
    expect(r.mA).toBeCloseTo(13.6, 12);
    expect(r.value).toBeCloseTo(90, 12);
  });
  it('120 °C 알람 → 원시값 3,200 · 한 칸 = 0.0375 °C · 16 mA ÷ 4,000 = 0.004 mA', () => {
    const r = run({ ...el23, kind: 'eng', value: 120 });
    expect(r.raw).toBeCloseTo(3200, 9);
    expect(r.perCount?.eng).toBeCloseTo(0.0375, 12);
    expect(r.perCount?.mA).toBeCloseTo(0.004, 12);
  });
  it('0–27,648: 12 mA = 13,824', () => {
    expect(run({ ...el23, rawMax: 27648, kind: 'mA', value: 12 }).raw).toBeCloseTo(13824, 9);
  });
  it('레슨 예제 바로 넣기 네 개가 모두 계산된다', () => {
    for (const p of PRESETS) expect(compute(p.inp).ok, p.id).toBe(true);
    expect(compute(PRESETS[3]!.inp).value).toBeCloseTo(90, 9);
  });
});
