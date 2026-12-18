import { describe, expect, it } from 'vitest';
import { CARDS, CHARS, mmcBonus, readFrame, squareToDia } from './gdt';

describe('기하 공차', () => {
  it('ISO 1101 기호 14가지 — 모양 4 · 자세 3 · 위치 3 · 흔들림 2 · 윤곽 2', () => {
    expect(CHARS).toHaveLength(14);
    const n = (g: string) => CHARS.filter((c) => c.group === g).length;
    expect([n('form'), n('orientation'), n('location'), n('runout'), n('profile')]).toEqual([4, 3, 3, 2, 2]);
  });
  it('DR05 풀이 ① — ±0.05 네모 → 모서리 0.0707, 위치도 φ0.141, 원이 π/2 ≈ 1.57 배 넓다', () => {
    const s = squareToDia(0.05);
    expect(s.corner).toBeCloseTo(0.0707, 4);
    expect(s.dia).toBeCloseTo(0.141, 3);
    expect(s.sqArea).toBeCloseTo(0.01, 12);
    expect(s.circArea).toBeCloseTo(0.0157, 4);
    expect(s.ratio).toBeCloseTo(Math.PI / 2, 12);
  });
  it('DR05 보너스 공차 — 구멍 φ10(+0.1/0), 위치도 φ0.2Ⓜ, 실측 10.08 → 보너스 0.08, 허용 φ0.28, 가상 조건 9.8', () => {
    const b = mmcBonus({ feature: 'hole', mmcSize: 10, lmcSize: 10.1, actual: 10.08, tol: 0.2 });
    expect(b.inSize).toBe(true);
    expect(b.bonus).toBeCloseTo(0.08, 12);
    expect(b.allowed).toBeCloseTo(0.28, 12);
    expect(b.virtual).toBeCloseTo(9.8, 12);
    const out = mmcBonus({ feature: 'hole', mmcSize: 10, lmcSize: 10.1, actual: 10.15, tol: 0.2 });
    expect(out.inSize).toBe(false);
  });
  it('축은 반대 — MMC = 가장 큰 크기, 작아질수록 보너스', () => {
    const b = mmcBonus({ feature: 'shaft', mmcSize: 20, lmcSize: 19.9, actual: 19.95, tol: 0.1 });
    expect(b.bonus).toBeCloseTo(0.05, 12);
    expect(b.allowed).toBeCloseTo(0.15, 12);
    expect(b.virtual).toBeCloseTo(20.1, 12);
  });
  it('틀 읽기 — [⊥|0.05|A] 는 두 평행 평면, 경고 없음 / 모양 공차에 데이텀을 달면 경고 / 자세 공차에 데이텀이 없으면 경고', () => {
    const r = readFrame({ char: 'perpendicularity', tol: 0.05, dia: false, mmc: false, datums: ['A'] });
    expect(r.warnings).toEqual([]);
    expect(r.lines.join(' ')).toContain('0.05 mm 떨어진 두 평행 평면');
    expect(readFrame({ char: 'flatness', tol: 0.05, dia: false, mmc: false, datums: ['A'] }).warnings.length).toBe(1);
    expect(readFrame({ char: 'parallelism', tol: 0.05, dia: false, mmc: false, datums: [] }).warnings.length).toBe(1);
    expect(readFrame({ char: 'position', tol: 0.2, dia: true, mmc: true, datums: ['A', 'B', 'C'] }).lines.join(' ')).toContain('지름 0.2 mm 원통');
  });
  it('레슨 카드는 모두 경고 없이 읽힌다', () => {
    for (const c of CARDS) expect(readFrame(c.frame).warnings).toEqual([]);
  });
});
