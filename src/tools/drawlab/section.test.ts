import { describe, expect, it } from 'vitest';
import { PARTS, foreshorten, outline, sectionAt, wallsAt } from './section';

const pipe = PARTS.find((p) => p.id === 'pipe')!;
const boss = PARTS.find((p) => p.id === 'boss')!;

describe('단면 자르기', () => {
  it('DR02 풀이 ① — φ60/φ50 관을 중심으로 자르면 해칭 띠 둘, 한쪽 벽 두께 5 mm', () => {
    const s = sectionAt(pipe, 30);
    expect(s.cut).toHaveLength(2);
    const w = wallsAt(s, 20);
    expect(w).toHaveLength(2);
    for (const t of w) expect(t).toBeCloseTo(5, 9);
  });
  it('중심을 벗어나 자르면 벽이 두껍게 보인다(참 두께가 아니다)', () => {
    const w = wallsAt(sectionAt(pipe, 40), 20);
    // 바깥 반현 √(30²−10²) − 안 반현 √(25²−10²)
    expect(w[0]).toBeCloseTo(Math.sqrt(800) - Math.sqrt(525), 9);
    expect(w[0]).toBeGreaterThan(5);
  });
  it('구멍보다 바깥을 자르면 해칭 띠 하나(빈 곳이 없다)', () => {
    const s = sectionAt(pipe, 3);
    expect(s.cut).toHaveLength(1);
  });
  it('받침판 중심 단면 — 볼트 구멍·자리파기·관통 구멍이 빈칸, 볼트는 해칭하지 않는 부품으로 따로', () => {
    const s = sectionAt(boss, 25);
    // 판 높이(z 6): 0–10 | 20–42 | 58–80 | 90–100 (구멍 φ10 두 개, 가운데 φ16)
    expect(wallsAt(s, 6).map((v) => +v.toFixed(6))).toEqual([10, 22, 22, 10]);
    // 보스 아래쪽(z 20): 30–42, 58–70 → 12, 12
    expect(wallsAt(s, 20).map((v) => +v.toFixed(6))).toEqual([12, 12]);
    // 자리파기(z 35): 30–37, 63–70 → 7, 7
    expect(wallsAt(s, 35).map((v) => +v.toFixed(6))).toEqual([7, 7]);
    expect(s.noCut.length).toBeGreaterThanOrEqual(2);
    expect(s.noCut.every((r) => r.label === '볼트')).toBe(true);
  });
  it('DR02 풀이 ② — 45° 경사면 50 mm 는 평면도에서 약 35.4 mm, φ10 구멍은 7.07 mm 로 줄어 보인다', () => {
    expect(foreshorten(50, 45)).toBeCloseTo(35.36, 2);
    expect(foreshorten(10, 45)).toBeCloseTo(7.07, 2);
    expect(foreshorten(10, 0)).toBe(10);
  });
  it('테두리 — 관 중심 단면은 직사각형 둘(변 8개), 받침판 단면에는 판·보스 사이(z 12) 안쪽 선이 없다', () => {
    expect(outline(sectionAt(pipe, 30).cut)).toHaveLength(8);
    const e = outline(sectionAt(boss, 25).cut);
    // 보스 살(30–42) 구간 위 z = 12 에 가로선이 있으면 안 된다
    const inner = e.filter((g) => g.z1 === 12 && g.z2 === 12 && g.x1 < 41 && g.x2 > 31);
    expect(inner).toEqual([]);
    // 판 윗면 중 보스 밖(20–30)은 외형선이 남는다
    expect(e.some((g) => g.z1 === 12 && g.z2 === 12 && g.x1 <= 20 + 1e-9 && g.x2 >= 30 - 1e-9)).toBe(true);
  });
});
